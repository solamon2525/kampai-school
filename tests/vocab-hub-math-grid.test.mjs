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

    const cellCount = await page.locator('[data-grid-cell]').count();
    assert.equal(cellCount, 25, 'Should render 25 grid cells');
    const picImgCount = await page.locator('[data-grid-cell] .math-cell-pic img').count();
    assert.equal(picImgCount, 25, 'All 25 cells should render a picture image');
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
        picHeight: pic.height,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    assert.equal(desktop1920.deviceAttr, 'desktop', 'Should detect desktop grid device on 1920x1080');
    assert.ok(desktop1920.boardWidth >= desktop1920.innerWidth * 0.94, `Expected full-width board >= 94% of 1920px, got ${desktop1920.boardWidth}`);
    assert.ok(desktop1920.cellWidth >= 340, `Expected large square cell >= 340px on 1920px, got ${desktop1920.cellWidth}`);
    assert.ok(Math.abs(desktop1920.cellWidth - desktop1920.cellHeight) <= 2, 'Cell must be 1:1 square');
    assert.ok(desktop1920.picWidth >= desktop1920.cellWidth * 0.95, 'Picture wrapper must fill cell width edge-to-edge');
    assert.ok(desktop1920.scrollWidth <= desktop1920.innerWidth, 'No horizontal overflow on 1920x1080');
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
    assert.ok(desktop1280.boardWidth >= desktop1280.innerWidth * 0.94, `Expected full-width board >= 94% of 1280px, got ${desktop1280.boardWidth}`);
    assert.ok(desktop1280.cellWidth >= 225, `Expected cellWidth >= 225px on 1280x720, got ${desktop1280.cellWidth}`);
    assert.ok(desktop1280.scrollWidth <= desktop1280.innerWidth, 'No horizontal overflow on 1280x720');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-grid-desktop-1280.png') });

    // Scroll down to row 5 (#25) and verify sticky bar remains visible & scrollTop preserved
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
    assert.ok(stickyMetrics.scrollTop > 100, `Expected play scrollTop preserved > 100px, got ${stickyMetrics.scrollTop}`);
    assert.ok(stickyMetrics.gateTop >= 0 && stickyMetrics.gateBottom <= stickyMetrics.innerHeight, 'Sticky picture gate bar must stay visible when scrolled to row 5');
    assert.equal(await page.evaluate(() => window.__spokenCount), spokenBefore25, 'Entering pic_asking must not auto-speak math question');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-grid-scrolled-sticky-1280.png') });

    // Scroll back to top and verify full Math Grid Cell #1 flow (reveal -> unlock -> 3 replays -> solve)
    await page.evaluate(() => { document.getElementById('play').scrollTop = 0; });
    await page.click('[data-grid-cell="0"]');
    const spokenDuringPic = await page.evaluate(() => window.__spokenCount);
    await page.click('#math-grid-pic-reveal');
    await page.waitForSelector('.math-pic-answer-en');
    await page.waitForSelector('#math-grid-pic-speak');
    await page.waitForSelector('[data-grid-cell="0"] .math-cell-pic-label');
    const revealAnswerText = await page.textContent('.math-pic-answer-en');
    assert.ok(revealAnswerText.includes('เฉลย #1:'), `Expected picture reveal text, got '${revealAnswerText}'`);
    await page.waitForFunction((prev) => window.__spokenCount > prev, spokenDuringPic);

    await page.click('#math-grid-pic-pass');
    await page.waitForSelector('#math-grid-speak');
    assert.ok((await page.getAttribute('[data-grid-cell="0"]', 'class')).includes('asking'), 'Cell #1 should enter asking state');
    assert.ok((await page.textContent('#math-grid-speak')).includes('เหลือ 3 ครั้ง'));

    await page.click('#math-grid-speak');
    assert.ok((await page.textContent('#math-grid-speak')).includes('เหลือ 2 ครั้ง'));
    await page.click('#math-grid-speak');
    assert.ok((await page.textContent('#math-grid-speak')).includes('เหลือ 1 ครั้ง'));
    await page.click('#math-grid-speak');
    assert.equal(await page.isDisabled('#math-grid-speak'), true, 'Replay button must disable after 3 replays');

    await page.click('[data-grid-cell="0"]');
    assert.ok((await page.getAttribute('[data-grid-cell="0"]', 'class')).includes('solved'), 'Cell #1 should become solved');

    // 3. Test 28-Topic Vocabulary Picture Bingo + Shuffle Reset (#animals:bingo, #colors:bingo, #days:bingo)
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#animals:bingo`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.math-grid-board');
    assert.equal(await page.locator('[data-grid-cell] .math-cell-pic img').count(), 25, 'Animals Bingo must render 25 picture cells');
    assert.equal(await page.locator('[data-grid-cell]:has-text("❓")').count(), 0, 'Animals Bingo must not show ❓');
    await page.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img'));
      return imgs.length === 25 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    });

    const initialAnimalOrder = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img')).map((img) => img.getAttribute('src'))
    );
    assert.equal(new Set(initialAnimalOrder).size, 25, 'Animals Bingo should pick 25 unique animal illustrations');

    // Click reset and verify board actually shuffles!
    await page.click('#math-grid-reset');
    const resetAnimalOrder = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-grid-cell] .math-cell-pic img')).map((img) => img.getAttribute('src'))
    );
    assert.notDeepEqual(resetAnimalOrder, initialAnimalOrder, 'Reset button must shuffle vocabulary Bingo cells');

    // Switch to 2-Team Battle mode in Animals Bingo, reveal cell #1, then claim it for Red Team
    await page.click('[data-grid-mode="battle"]');
    await page.waitForSelector('.battle-status-bar');
    const spokenBeforeAnimal = await page.evaluate(() => window.__spokenCount);
    await page.click('[data-grid-cell="0"]');
    await page.waitForSelector('#math-pic-gate-bar');
    assert.equal(await page.evaluate(() => window.__spokenCount), spokenBeforeAnimal, 'First click on Animals Bingo cell must not spoil English answer');
    await page.click('#math-grid-pic-reveal');
    await page.waitForSelector('.math-pic-answer-en');
    await page.waitForFunction((prev) => window.__spokenCount > prev, spokenBeforeAnimal);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-animals-battle-1280.png') });

    await page.click('#math-grid-pic-pass');
    const animalCell0Class = await page.getAttribute('[data-grid-cell="0"]', 'class');
    assert.ok(animalCell0Class.includes('solved') && animalCell0Class.includes('team-red'), 'Claimed cell should belong to Red Team');
    assert.ok((await page.textContent('.badge-turn')).includes('ทีมน้ำเงิน'), 'Turn should advance to Blue Team');

    // Colors Bingo (#colors:bingo) -> 25 color swatches, no ❓
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#colors:bingo`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.math-grid-board');
    assert.equal(await page.locator('[data-grid-cell] .math-cell-swatch').count(), 25, 'Colors Bingo should render 25 color swatches');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-colors-1280.png') });

    // Days Bingo (#days:bingo) -> 25 Thai clue cards, no ❓
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#days:bingo`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.math-grid-board');
    assert.equal(await page.locator('[data-grid-cell] .math-cell-clue').count(), 25, 'Days Bingo should render 25 Thai clue cells');

    // 4. Tablet (768x1024) & Mobile (360x800) checks
    await page.goto(`${baseUrl}/games/english/vocab-hub.html#fruits:bingo`, { waitUntil: 'networkidle' });
    await page.setViewportSize({ width: 768, height: 1024 });
    const tabletMetrics = await page.evaluate(() => ({
      deviceAttr: document.getElementById('play').dataset.gridDevice,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.equal(tabletMetrics.deviceAttr, 'compact', '768px portrait tablet uses compact fit');
    assert.ok(tabletMetrics.scrollWidth <= tabletMetrics.innerWidth, 'No horizontal overflow on 768x1024');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-fruits-tablet-768.png') });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.click('[data-grid-cell="1"]');
    await page.waitForSelector('#math-pic-gate-bar');
    const mobileMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(mobileMetrics.scrollWidth <= mobileMetrics.innerWidth, `Mobile horizontal overflow: ${mobileMetrics.scrollWidth} > ${mobileMetrics.innerWidth}`);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'bingo-fruits-mobile-360.png') });

    console.log('✅ All PC Full-Width Bingo Grid & 28-Topic Picture Bingo E2E checks passed!', {
      desktop1920,
      desktop1280,
      stickyMetrics,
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
