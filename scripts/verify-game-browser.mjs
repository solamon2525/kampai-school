#!/usr/bin/env node

import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_DOM_NODES = 2500;
const QUIET_SETTLE_MS = 350;
const DEFAULT_GODOT_TIMEOUT_MS = 45000;
const BRIDGE_OUT_TIMEOUT_MS = 10000;
const SWIFTSHADER_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
];

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = join(repoRoot, 'public');
const cliArgs = process.argv.slice(2);
const godotLive = cliArgs.includes('--godot-live');
const timeoutArg = cliArgs.find((arg) => arg.startsWith('--timeout='));
const godotTimeoutMs = timeoutArg ? Number(timeoutArg.slice('--timeout='.length)) : DEFAULT_GODOT_TIMEOUT_MS;
const targetArg = cliArgs.find((arg) => !arg.startsWith('--'));
const reportArg = cliArgs.find((arg) => arg.startsWith('--report='));
const reportPath = resolve(repoRoot, reportArg ? reportArg.slice('--report='.length) : '.artifacts/game-verify/browser.json');
const artifactDir = dirname(reportPath);

if (timeoutArg && (!Number.isFinite(godotTimeoutMs) || godotTimeoutMs <= 0)) {
  fail(`ค่า --timeout ต้องเป็นตัวเลขมากกว่า 0: ${timeoutArg}`);
}
if (!targetArg) fail('Usage: pnpm verify:game:browser -- <game-path> [--godot-live] [--timeout=<ms>]');

let targetPath = resolve(repoRoot, targetArg);
if (!existsSync(targetPath)) fail(`ไม่พบไฟล์หรือโฟลเดอร์: ${targetArg}`);
if (statSync(targetPath).isDirectory()) targetPath = join(targetPath, 'index.html');
if (!existsSync(targetPath) || extname(targetPath).toLowerCase() !== '.html') fail(`target ต้องเป็นเกม HTML: ${targetArg}`);
if (!targetPath.startsWith(publicRoot)) fail('browser verifier รองรับเฉพาะไฟล์ใต้ public/');

const targetHtml = readFileSync(targetPath, 'utf8');
const siblingGamePath = targetPath.endsWith('index.html') ? join(dirname(targetPath), 'game.js') : '';
const siblingGameJs = siblingGamePath && existsSync(siblingGamePath) ? readFileSync(siblingGamePath, 'utf8') : '';
const isTeachingMedia = /<meta\s+name=["']kampai-content-kind["']\s+content=["']teaching-media["']\s*\/?\s*>/i.test(targetHtml);
const isGodotWrapper = /(?:kampai-godot-loader\.js|KampaiGodot\s*\.\s*boot)/i.test(`${targetHtml}\n${siblingGameJs}`);

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  fail('ไม่พบ Playwright — รัน pnpm install แล้ว pnpm exec playwright install chromium');
}

mkdirSync(artifactDir, { recursive: true });
const gameUrl = '/' + relative(publicRoot, targetPath).replaceAll('\\', '/');
const server = createStaticServer();
await new Promise((resolveReady) => server.listen(0, '127.0.0.1', resolveReady));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;
const viewports = [
  { name: 'phone', width: 360, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 720 },
];
const results = [];
let browser;

try {
  browser = await chromium.launch({
    headless: true,
    args: godotLive ? SWIFTSHADER_ARGS : [],
  });
  if (godotLive) {
    results.push(await verifyGodotLive(browser));
  } else {
    for (const viewport of viewports) results.push(await verifyViewport(browser, viewport));
  }
} catch (error) {
  results.push({ viewport: 'runner', passed: false, errors: [error.stack || error.message] });
} finally {
  await browser?.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}

const failed = results.some((result) => !result.passed);
const report = {
  schemaVersion: 1,
  tool: 'verify-game-browser',
  mode: godotLive ? 'godot-live' : 'browser',
  target: targetArg,
  gameUrl,
  status: failed ? 'failed' : 'passed',
  results,
  generatedAt: new Date().toISOString(),
};
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
process.exit(failed ? 1 : 0);

async function createInstrumentedContext(browserInstance, viewport) {
  const errors = [];
  const context = await browserInstance.newContext({ viewport });
  await context.grantPermissions(['camera'], { origin: baseUrl });
  await context.addInitScript(() => {
    const track = { enabled: true, readyState: 'live', stop() { this.readyState = 'ended'; }, getSettings() { return { width: 640, height: 480 }; } };
    const stream = { active: true, getTracks: () => [track], getVideoTracks: () => [track] };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: async () => stream, enumerateDevices: async () => [{ kind: 'videoinput', deviceId: 'kampai-ci-camera' }] },
    });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query) => ({ matches: query.includes('prefers-reduced-motion'), media: query, addEventListener() {}, removeEventListener() {} }),
    });
  });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error' && !/^Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED/.test(message.text())) {
      errors.push(`console: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    if (['document', 'script', 'xhr', 'fetch'].includes(request.resourceType())) {
      errors.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`);
    }
  });
  return { context, page, errors };
}

async function verifyViewport(browserInstance, viewport) {
  const { context, page, errors } = await createInstrumentedContext(browserInstance, viewport);
  const exemptGodotTestCanvas = isGodotWrapper;
  let perfMetrics = null;

  try {
    await page.goto(`${baseUrl}/__kampai_harness?game=${encodeURIComponent(gameUrl)}&teaching=${isTeachingMedia ? '1' : '0'}`, { waitUntil: 'domcontentloaded' });
    const iframe = await page.locator('#game').elementHandle();
    const frame = await iframe?.contentFrame();
    if (!frame) throw new Error('ไม่พบ game iframe');
    await frame.waitForLoadState('domcontentloaded');
    await frame.waitForTimeout(500);

    const metrics = await frame.evaluate(() => ({
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      bodyText: document.body?.innerText?.trim().length || 0,
      hooks: [...document.querySelectorAll('[data-kampai-action]')].map((node) => node.getAttribute('data-kampai-action')),
      smallControls: [...document.querySelectorAll('button, [role="button"], a')]
        .filter((node) => {
          const rect = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
        }).map((node) => {
          const rect = node.getBoundingClientRect();
          return { label: node.id || node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 30), width: Math.round(rect.width), height: Math.round(rect.height) };
        }),
    }));
    if (metrics.horizontalOverflow) errors.push('horizontal overflow');
    if (metrics.bodyText === 0) errors.push('เกม render เป็นหน้าว่าง');
    if (metrics.smallControls.length > 0) errors.push(`พบ controls เล็กกว่า 44px: ${JSON.stringify(metrics.smallControls)}`);
    for (const hook of ['start', 'finish-test', 'restart']) {
      if (!metrics.hooks.includes(hook)) errors.push(`ขาด data-kampai-action="${hook}"`);
    }

    if (errors.length === 0) {
      await clickHook(frame, 'start');
      await frame.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const activePerf = await measureDomAndCanvas(frame);
      if (activePerf.canvasCount > 0 && !exemptGodotTestCanvas && activePerf.nonZeroCanvases === 0) {
        errors.push(`ไม่พบ <canvas> ขนาดมากกว่า 0 หลังเริ่มรอบ 1 (canvasCount=${activePerf.canvasCount}, zeroSizeCanvases=${activePerf.zeroSizeCanvases})`);
      }
      if (activePerf.domNodeCount > MAX_DOM_NODES) {
        errors.push(`DOM nodes เกินเพดานหลังเริ่มรอบ 1: ${activePerf.domNodeCount} > ${MAX_DOM_NODES}`);
      }

      await clickHook(frame, 'finish-test');
      if (isTeachingMedia) {
        if (!await frame.locator('#win').isVisible()) errors.push('จบรอบฝึกครั้งแรกไม่แสดงผล');
      } else {
        await waitForSubmissions(page, 1);
      }
      await clickHook(frame, 'restart');
      await clickHook(frame, 'finish-test');
      if (isTeachingMedia) {
        if (!await frame.locator('#win').isVisible()) errors.push('จบรอบฝึกครั้งที่สองไม่แสดงผล');
      } else {
        await waitForSubmissions(page, 2);
      }
      const submissions = await page.evaluate(() => window.__kampaiMessages.filter((message) => message?.type === 'gameEnd').length);
      if (submissions !== (isTeachingMedia ? 0 : 2)) errors.push(`จำนวน gameEnd ไม่ถูกต้อง: ${submissions}`);

      await frame.waitForTimeout(QUIET_SETTLE_MS);
      const quietPerf = await measureDomAndCanvas(frame);
      if (quietPerf.canvasCount > 0 && !exemptGodotTestCanvas && quietPerf.nonZeroCanvases === 0) {
        errors.push(`ไม่พบ <canvas> ขนาดมากกว่า 0 หลังจบรอบ 2 (canvasCount=${quietPerf.canvasCount}, zeroSizeCanvases=${quietPerf.zeroSizeCanvases})`);
      }
      if (quietPerf.domNodeCount > MAX_DOM_NODES) {
        errors.push(`DOM nodes เกินเพดานหลังจบรอบ 2 (${QUIET_SETTLE_MS}ms quiet): ${quietPerf.domNodeCount} > ${MAX_DOM_NODES}`);
      }
      perfMetrics = {
        domNodeCount: activePerf.domNodeCount,
        domAfterQuiet: quietPerf.domNodeCount,
        canvasCount: activePerf.canvasCount,
        nonZeroCanvases: activePerf.nonZeroCanvases,
        zeroSizeCanvases: activePerf.zeroSizeCanvases,
      };
    }

    const screenshot = join(artifactDir, `browser-${viewport.name}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
  } catch (error) {
    errors.push(error.message);
  }

  const trace = join(artifactDir, `trace-${viewport.name}.zip`);
  await context.tracing.stop({ path: trace });
  await context.close();
  return {
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    passed: errors.length === 0,
    perfMetrics,
    errors,
  };
}

async function verifyGodotLive(browserInstance) {
  const viewport = { name: 'godot-live-desktop', width: 1280, height: 720 };
  const { context, page, errors } = await createInstrumentedContext(browserInstance, viewport);
  let godotReady = false;
  let canvas = { found: false, width: 0, height: 0, nonZero: false };
  let startSeqBefore = 0;
  let startSeqAfter = 0;
  let bridgeOutReceived = false;
  let bridgeOutEventsCount = 0;
  let bridgeOutSample = null;
  let domNodeCount = 0;
  let perfMetrics = null;

  try {
    await page.goto(`${baseUrl}/__kampai_harness?game=${encodeURIComponent(gameUrl)}&teaching=${isTeachingMedia ? '1' : '0'}&live=1`, { waitUntil: 'domcontentloaded' });
    const iframe = await page.locator('#game').elementHandle();
    const frame = await iframe?.contentFrame();
    if (!frame) throw new Error('ไม่พบ game iframe');
    await frame.waitForLoadState('domcontentloaded');
    await frame.waitForTimeout(500);

    // Spy on KAMPAI_BRIDGE_OUT callbacks and snapshot any initial data keys before starting Godot.
    startSeqBefore = await frame.evaluate(() => {
      window.__kampaiBridgeOutEvents = [];
      const out = window.KAMPAI_BRIDGE_OUT;
      const initialData = {};
      if (out && typeof out === 'object') {
        for (const key of Object.keys(out)) {
          if (typeof out[key] === 'function') {
            if (!out[key].__kampaiSpy) {
              const orig = out[key];
              const wrapped = function (...args) {
                const payload = args[0];
                const keys = payload && typeof payload === 'object' ? Object.keys(payload).slice(0, 12) : [];
                window.__kampaiBridgeOutEvents.push({ channel: key, hasPayload: args.length > 0, keys, at: Date.now() });
                return orig.apply(this, args);
              };
              wrapped.__kampaiSpy = true;
              out[key] = wrapped;
            }
          } else {
            initialData[key] = out[key];
          }
        }
      }
      try {
        window.__kampaiBridgeOutInitialJson = JSON.stringify(initialData);
      } catch {
        window.__kampaiBridgeOutInitialJson = '{}';
      }
      window.__kampaiBridgeOutHadData = Object.keys(initialData).length > 0;
      return window.KAMPAI_BRIDGE_IN ? (Number(window.KAMPAI_BRIDGE_IN.startSeq) || 0) : 0;
    });

    // Real Godot flagships lazy-boot WASM when the player clicks the start hook.
    const startLocator = frame.locator('[data-kampai-action="start"]').first();
    if ((await startLocator.count()) > 0) {
      await startLocator.evaluate((node) => node.click());
    }

    try {
      await frame.waitForFunction(
        () => window.KAMPAI_GODOT_READY === true || Boolean(document.getElementById('kampai-godot-recovery')),
        undefined,
        { timeout: godotTimeoutMs }
      );
    } catch (waitError) {
      const diag = await readGodotDiagnostics(frame);
      throw new Error(`Godot ไม่พร้อมภายใน ${godotTimeoutMs}ms (${waitError.message})${diag ? ` · ${diag}` : ''}`);
    }

    const readyCheck = await frame.evaluate(() => ({
      ready: window.KAMPAI_GODOT_READY === true,
      recoveryText: document.getElementById('kampai-godot-recovery')?.innerText?.trim() || '',
      statusText: document.getElementById('godot-status')?.innerText?.trim() || '',
    }));
    if (!readyCheck.ready) {
      const diag = [readyCheck.statusText && `status=${readyCheck.statusText}`, readyCheck.recoveryText && `recovery=${readyCheck.recoveryText}`].filter(Boolean).join(' · ');
      throw new Error(`Godot boot ล้มเหลวหรือแสดงหน้า recovery ก่อนพร้อม${diag ? ` · ${diag}` : ''}`);
    }
    godotReady = true;

    const canvasInfo = await frame.evaluate(() => {
      const el = document.querySelector('#godot-canvas');
      if (!el) return { found: false, width: 0, height: 0, nonZero: false };
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const width = Math.round(rect.width);
      const height = Math.round(rect.height);
      const nonZero = style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
      return { found: true, width, height, nonZero };
    });
    canvas = canvasInfo;
    if (!canvas.found) errors.push('ไม่พบ #godot-canvas');
    else if (!canvas.nonZero) errors.push(`#godot-canvas มีขนาด 0 (${canvas.width}x${canvas.height})`);

    // Allow wrapper onReady callback to bump startSeq first; only bump manually if unchanged.
    await frame.waitForTimeout(300);
    startSeqAfter = await frame.evaluate((beforeSeq) => {
      if (!window.KAMPAI_BRIDGE_IN || typeof window.KAMPAI_BRIDGE_IN !== 'object') {
        window.KAMPAI_BRIDGE_IN = { startSeq: 0, paused: false };
      }
      const current = Number(window.KAMPAI_BRIDGE_IN.startSeq) || 0;
      if (current <= beforeSeq) {
        window.KAMPAI_BRIDGE_IN.paused = false;
        window.KAMPAI_BRIDGE_IN.startSeq = current + 1;
      }
      return Number(window.KAMPAI_BRIDGE_IN.startSeq) || 0;
    }, startSeqBefore);

    try {
      await frame.waitForFunction(() => {
        if (Array.isArray(window.__kampaiBridgeOutEvents) && window.__kampaiBridgeOutEvents.length > 0) return true;
        const out = window.KAMPAI_BRIDGE_OUT;
        if (!out || typeof out !== 'object') return false;
        const data = {};
        for (const key of Object.keys(out)) {
          if (typeof out[key] !== 'function') data[key] = out[key];
        }
        if (Object.keys(data).length === 0) return false;
        try {
          const json = JSON.stringify(data);
          return !window.__kampaiBridgeOutHadData || json !== window.__kampaiBridgeOutInitialJson;
        } catch {
          return true;
        }
      }, undefined, { timeout: BRIDGE_OUT_TIMEOUT_MS });
    } catch (bridgeError) {
      const diag = await readGodotDiagnostics(frame);
      throw new Error(`ไม่ได้รับอัปเดต KAMPAI_BRIDGE_OUT ภายใน ${BRIDGE_OUT_TIMEOUT_MS}ms (${bridgeError.message})${diag ? ` · ${diag}` : ''}`);
    }

    const outInfo = await frame.evaluate(() => {
      const events = Array.isArray(window.__kampaiBridgeOutEvents) ? window.__kampaiBridgeOutEvents : [];
      if (events.length > 0) {
        return {
          received: true,
          count: events.length,
          sample: { channel: events[0].channel, hasPayload: events[0].hasPayload, keys: events[0].keys },
        };
      }
      const out = window.KAMPAI_BRIDGE_OUT;
      const dataKeys = out && typeof out === 'object' ? Object.keys(out).filter((key) => typeof out[key] !== 'function').slice(0, 12) : [];
      return {
        received: dataKeys.length > 0,
        count: dataKeys.length > 0 ? 1 : 0,
        sample: dataKeys.length > 0 ? { channel: 'state', hasPayload: true, keys: dataKeys } : null,
      };
    });
    bridgeOutReceived = outInfo.received;
    bridgeOutEventsCount = outInfo.count;
    bridgeOutSample = outInfo.sample;

    const perf = await measureDomAndCanvas(frame);
    domNodeCount = perf.domNodeCount;
    perfMetrics = {
      domNodeCount: perf.domNodeCount,
      domAfterQuiet: perf.domNodeCount,
      canvasCount: perf.canvasCount,
      nonZeroCanvases: perf.nonZeroCanvases,
      zeroSizeCanvases: perf.zeroSizeCanvases,
    };
    if (domNodeCount > MAX_DOM_NODES) {
      errors.push(`DOM nodes เกินเพดานในโหมด godot-live: ${domNodeCount} > ${MAX_DOM_NODES}`);
    }

    const screenshot = join(artifactDir, 'browser-godot-live.png');
    await page.screenshot({ path: screenshot, fullPage: true });
  } catch (error) {
    errors.push(error.message);
  }

  const trace = join(artifactDir, 'trace-godot-live.zip');
  await context.tracing.stop({ path: trace });
  await context.close();
  return {
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    mode: 'godot-live',
    godotReady,
    canvas,
    startSeqBefore,
    startSeqAfter,
    bridgeOutReceived,
    bridgeOutEventsCount,
    bridgeOutSample,
    domNodeCount,
    perfMetrics,
    passed: errors.length === 0 && godotReady && canvas.nonZero && bridgeOutReceived && domNodeCount <= MAX_DOM_NODES,
    errors,
  };
}

async function measureDomAndCanvas(frame) {
  return frame.evaluate(() => {
    const canvases = [...document.querySelectorAll('canvas')];
    let nonZeroCanvases = 0;
    let zeroSizeCanvases = 0;
    for (const canvas of canvases) {
      const rect = canvas.getBoundingClientRect();
      const style = getComputedStyle(canvas);
      const visible = style.display !== 'none' && style.visibility !== 'hidden';
      if (visible && rect.width > 0 && rect.height > 0) nonZeroCanvases += 1;
      else zeroSizeCanvases += 1;
    }
    return {
      domNodeCount: document.querySelectorAll('*').length,
      canvasCount: canvases.length,
      nonZeroCanvases,
      zeroSizeCanvases,
    };
  });
}

async function readGodotDiagnostics(frame) {
  try {
    return await frame.evaluate(() => {
      const status = document.getElementById('godot-status')?.innerText?.trim() || '';
      const recovery = document.getElementById('kampai-godot-recovery')?.innerText?.trim() || '';
      const toast = document.getElementById('toast')?.innerText?.trim() || '';
      return [
        status && `godot-status="${status.slice(0, 160)}"`,
        recovery && `recovery="${recovery.slice(0, 200)}"`,
        toast && `toast="${toast.slice(0, 160)}"`,
      ].filter(Boolean).join(' · ');
    });
  } catch {
    return '';
  }
}

async function clickHook(frame, hook) {
  const locator = frame.locator(`[data-kampai-action="${hook}"]`).first();
  await locator.waitFor({ state: 'attached', timeout: 3000 });
  await locator.evaluate((node) => node.click());
}

async function waitForSubmissions(page, count) {
  await page.waitForFunction((expected) => window.__kampaiMessages.filter((message) => message?.type === 'gameEnd').length >= expected, count, { timeout: 5000 });
}

function createStaticServer() {
  return createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/__kampai_harness') {
      const requestedGame = url.searchParams.get('game') || '';
      const isLive = url.searchParams.get('live') === '1';
      const query = isLive ? '?embed=1&godot_live=1' : '?embed=1&kampai_test=1';
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      const initScript = url.searchParams.get('teaching') === '1' ? '' : `document.getElementById('game').addEventListener('load',function(){this.contentWindow.postMessage({type:'init',studentCode:'CI001',student:{id:'ci-student',displayName:'ผู้เล่นทดสอบ'},stats:{playsCount:0,personalBest:0,totalXp:0,level:1},leaderboard:[]},'*');});`;
      response.end(`<!doctype html><html><body style="margin:0"><iframe id="game" style="border:0;width:100vw;height:100vh" src="${escapeHtml(requestedGame)}${query}"></iframe><script>window.__kampaiMessages=[];addEventListener('message',function(e){window.__kampaiMessages.push(e.data);});${initScript}</script></body></html>`);
      return;
    }
    const decoded = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const file = normalize(join(publicRoot, decoded));
    if (!file.startsWith(publicRoot) || !existsSync(file) || statSync(file).isDirectory()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'content-type': mime(extname(file)) });
    createReadStream(file).pipe(response);
  });
}

function mime(extension) {
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.woff2': 'font/woff2',
    '.wasm': 'application/wasm',
    '.pck': 'application/octet-stream',
  })[extension.toLowerCase()] || 'application/octet-stream';
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function fail(message) {
  console.error(`❌ ${message}`);
  process.exit(1);
}
