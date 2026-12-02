import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const PUBLIC_DIR = path.resolve('public');
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || path.resolve('.artifacts/vocab-hub-bingo');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => {
      throw err;
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
    });

    await page.addInitScript(() => {
      window.__spokenCount = 0;
      window.__spokenTexts = [];
      const fakeSynth = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [],
        addEventListener: () => {},
        removeEventListener: () => {},
        cancel: () => {},
        speak: (u) => {
          window.__spokenCount += 1;
          window.__spokenTexts.push(u && u.text ? u.text : '');
          setTimeout(() => {
            if (u && typeof u.onend === 'function') u.onend();
          }, 15);
        },
      };
      try {
        Object.defineProperty(window, 'speechSynthesis', { value: fakeSynth, configurable: true });
      } catch (_) {}
      window.SpeechSynthesisUtterance = function (text) {
        this.text = text;
        this.lang = 'en-US';
        this.rate = 1;
        this.onend = null;
        this.onerror = null;
      };
    });

    // 1. Desktop 1920x1080 Full-Edge Square Grid check (#math -> กระดาน 5×5)
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#math`, { waitUntil: 'networkidle' });
    await page.click('[data-math-format="grid"]');
    await page.waitForSelector('.math-grid-board');

    assert.equal(await page.locator('[data-grid-cell]').count(), 25, 'Should render 25 grid cells');
    assert.equal(await page.locator('[data-grid-cell] .math-cell-pic img').count(), 25, 'All 25 cells should render a picture image');
    await page.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img'));
      return imgs.length === 25 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    });
    assert.equal(await page.locator('[data-grid-cell]:has-text("❓")').count(), 0, 'Closed cells should not show ❓');

    const desktop1920 = await page.evaluate(() => {
      const play = document.getElementById('play');
      const board = document.querySelector('.math-grid-board').getBoundingClientRect();
      const cell = document.querySelector('[data-grid-cell="0"]').getBoundingClientRect();
      const pic = document.querySelector('[data-grid-cell="0"] .math-cell-pic').getBoundingClientRect();
      return {
        deviceAttr: play.dataset.gridDevice,
        boardWidth: board.width,
        cellWidth: cell.width,
        cellHeight: cell.height,
        picWidth: pic.width,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    assert.equal(desktop1920.deviceAttr, 'desktop');
    assert.ok(desktop1920.boardWidth >= desktop1920.innerWidth * 0.94);
    assert.ok(desktop1920.cellWidth >= 340);
    assert.ok(Math.abs(desktop1920.cellWidth - desktop1920.cellHeight) <= 2);
    assert.ok(desktop1920.picWidth >= desktop1920.cellWidth * 0.95);
    assert.ok(desktop1920.scrollWidth <= desktop1920.innerWidth);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-grid-desktop-1920.png') });

    // 2. Desktop 1280x720 + vertical scroll & sticky control bar check
    await page.setViewportSize({ width: 1280, height: 720 });
    const desktop1280 = await page.evaluate(() => {
      const board = document.querySelector('.math-grid-board').getBoundingClientRect();
      const cell = document.querySelector('[data-grid-cell="0"]').getBoundingClientRect();
      return {
        boardWidth: board.width,
        cellWidth: cell.width,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    assert.ok(desktop1280.boardWidth >= desktop1280.innerWidth * 0.94);
    assert.ok(desktop1280.cellWidth >= 225);
    assert.ok(desktop1280.scrollWidth <= desktop1280.innerWidth);

    await page.locator('[data-grid-cell="24"]').scrollIntoViewIfNeeded();
    const spokenBefore25 = await page.evaluate(() => window.__spokenCount);
    await page.click('[data-grid-cell="24"]');
    await page.waitForSelector('#math-pic-gate-bar');
    const stickyMetrics = await page.evaluate(() => {
      const play = document.getElementById('play');
      const gate = document.getElementById('math-pic-gate-bar').getBoundingClientRect();
      return {
        scrollTop: play.scrollTop,
        gateTop: gate.top,
        gateBottom: gate.bottom,
        innerHeight: window.innerHeight,
      };
    });
    assert.ok(stickyMetrics.scrollTop > 100);
    assert.ok(stickyMetrics.gateTop >= 0 && stickyMetrics.gateBottom <= stickyMetrics.innerHeight);
    assert.equal(await page.evaluate(() => window.__spokenCount), spokenBefore25);

    // Solve Cell #1 completely
    await page.evaluate(() => { document.getElementById('play').scrollTop = 0; });
    await page.click('[data-grid-cell="0"]');
    const spokenDuringPic = await page.evaluate(() => window.__spokenCount);
    await page.click('#math-grid-pic-reveal');
    await page.waitForSelector('.math-pic-answer-en');
    await page.waitForFunction((prev) => window.__spokenCount > prev, spokenDuringPic);
    await page.click('#math-grid-pic-pass');
    await page.waitForSelector('#math-grid-speak');
    await page.click('#math-grid-speak');
    await page.click('#math-grid-speak');
    await page.click('#math-grid-speak');
    assert.equal(await page.isDisabled('#math-grid-speak'), true);
    await page.click('[data-grid-cell="0"]');
    assert.ok((await page.getAttribute('[data-grid-cell="0"]', 'class')).includes('solved'));

    // 3. Test 4-Level Live Zoom Presets (fit < medium < large < full) WITHOUT losing solved cell #1!
    const getBoardWidth = () => page.evaluate(() => document.querySelector('.math-grid-board').getBoundingClientRect().width);
    const fullW = await getBoardWidth();

    await page.click('[data-grid-zoom="fit"]');
    await page.waitForTimeout(220);
    const fitMetrics = await page.evaluate(() => {
      const board = document.querySelector('.math-grid-board').getBoundingClientRect();
      const cell25 = document.querySelector('[data-grid-cell="24"]').getBoundingClientRect();
      const bottomBar = document.getElementById('bottom').getBoundingClientRect();
      const play = document.getElementById('play');
      return {
        width: board.width,
        cell25Bottom: cell25.bottom,
        bottomBarTop: bottomBar.top,
        scrollTop: play.scrollTop,
        cell0Class: document.querySelector('[data-grid-cell="0"]').className,
      };
    });
    assert.ok(fitMetrics.cell0Class.includes('solved'), 'Switching zoom to fit must preserve solved cell #1');
    assert.equal(fitMetrics.scrollTop, 0, 'Fit mode should require zero scroll');
    assert.ok(fitMetrics.cell25Bottom <= fitMetrics.bottomBarTop + 4, `Fit mode must show all 25 cells above bottom bar (${fitMetrics.cell25Bottom} <= ${fitMetrics.bottomBarTop})`);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-zoom-fit-1280.png') });

    await page.click('[data-grid-zoom="medium"]');
    await page.waitForTimeout(220);
    const mediumW = await getBoardWidth();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-zoom-medium-1280.png') });

    await page.click('[data-grid-zoom="large"]');
    await page.waitForTimeout(220);
    const largeW = await getBoardWidth();

    await page.click('[data-grid-zoom="full"]');
    await page.waitForTimeout(220);
    const fullWAfter = await getBoardWidth();

    assert.ok(
      fitMetrics.width < mediumW && mediumW < largeW && largeW < fullWAfter,
      `Expected monotonic widths fit (${fitMetrics.width}) < medium (${mediumW}) < large (${largeW}) < full (${fullWAfter})`
    );
    assert.ok((await page.getAttribute('[data-grid-cell="0"]', 'class')).includes('solved'), 'Cell #1 still solved after cycling all zoom modes');

    // 4. Test Dynamic Board Dimensions (3×3 = 9 cells + 3-in-a-row Bingo win, 4×4 = 16 cells, 5×5 = 25 cells)
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#animals:bingo`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.math-grid-board');

    // Switch to 3x3
    await page.click('[data-grid-board-size="3"]');
    assert.equal(await page.locator('[data-grid-cell]').count(), 9, '3x3 board must render 9 cells');
    assert.ok((await page.textContent('.math-grid-meta')).includes('/9 ช่อง'), 'Meta must display /9 ช่อง');
    assert.ok((await page.textContent('#m-bingo')).includes('3×3'), 'Bottom Bingo button must update to 3×3');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-3x3-animals-1280.png') });

    // Play 3x3 2-Team Battle to verify 3-in-a-row win detection (Red: 0, 1, 2; Blue: 3, 4)
    await page.click('[data-grid-mode="battle"]');
    assert.ok((await page.textContent('.math-grid-meta')).includes('เรียง 3 ช่อง'), 'Battle meta must show เรียง 3 ช่อง');
    for (const move of [0, 3, 1, 4, 2]) {
      await page.click(`[data-grid-cell="${move}"]`);
      await page.click('#math-grid-pic-pass');
    }
    assert.equal(await page.locator('.math-cell.bingo-highlight').count(), 3, '3x3 Bingo win must highlight 3 winning cells');
    await page.waitForSelector('#win.show', { timeout: 2500 });
    assert.ok((await page.textContent('#win .win-score')).includes('เรียงต่อกันครบ 3 ช่อง'));
    await page.click('#win-again');

    // Switch to 4x4
    await page.click('[data-grid-board-size="4"]');
    assert.equal(await page.locator('[data-grid-cell]').count(), 16, '4x4 board must render 16 cells');
    assert.ok((await page.textContent('#m-bingo')).includes('4×4'), 'Bottom Bingo button must update to 4×4');
    await page.click('[data-grid-zoom="medium"]');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-4x4-medium-1280.png') });

    // Switch back to 5x5 + full zoom
    await page.click('[data-grid-board-size="5"]');
    await page.click('[data-grid-zoom="full"]');
    assert.equal(await page.locator('[data-grid-cell]').count(), 25, '5x5 board must render 25 cells');

    // Verify reset shuffle on Animals 5x5
    const initialAnimalOrder = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img')).map((img) => img.getAttribute('src'))
    );
    await page.click('#math-grid-reset');
    const resetAnimalOrder = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img')).map((img) => img.getAttribute('src'))
    );
    assert.notDeepEqual(resetAnimalOrder, initialAnimalOrder, 'Reset button must shuffle vocabulary Bingo cells');

    // 5. Mobile (360x800) monotonic zoom & zero horizontal overflow check
    await page.setViewportSize({ width: 360, height: 800 });
    await page.click('[data-grid-zoom="fit"]');
    await page.waitForTimeout(200);
    const mobileFitW = await getBoardWidth();
    await page.click('[data-grid-zoom="medium"]');
    await page.waitForTimeout(200);
    const mobileMedW = await getBoardWidth();
    await page.click('[data-grid-zoom="large"]');
    await page.waitForTimeout(200);
    const mobileLargeW = await getBoardWidth();
    await page.click('[data-grid-zoom="full"]');
    await page.waitForTimeout(200);
    const mobileFullW = await getBoardWidth();
    assert.ok(
      mobileFitW < mobileMedW && mobileMedW < mobileLargeW && mobileLargeW < mobileFullW,
      `Expected monotonic mobile widths fit (${mobileFitW}) < medium (${mobileMedW}) < large (${mobileLargeW}) < full (${mobileFullW})`
    );
    const mobileOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(mobileOverflow.scrollWidth <= mobileOverflow.innerWidth, 'No horizontal overflow on 360x800');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-controls-mobile-360.png') });

    console.log('✅ All Selectable Grid Dimensions (3x3/4x4/5x5) & 4-Level Live Zoom E2E checks passed!', {
      desktopZoomWidths: { fit: fitMetrics.width, medium: mediumW, large: largeW, full: fullWAfter },
      mobileZoomWidths: { fit: mobileFitW, medium: mobileMedW, large: mobileLargeW, full: mobileFullW },
    });
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
