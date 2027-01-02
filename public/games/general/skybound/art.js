// Render the side-scrolling world on a Phaser CanvasTexture. Feet are the animation pivot.
// v2.0: Auto-scales sprite crops to optimized 2x Retina WebPs, renders patch-gg/pixelfx VFX strips,
// guards Boss Shield drawing against null refs, and renders Wisdom Sword Aura.
window.SkyArt = class SkyArt {
  constructor(images) {
    this.images = images;
    this.effects = [];
    this.cam = 0;
    this.shake = 0;
    this.timer = 0;
    this.motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Normalized reference coordinates from original cast (1254x1254) and hero (1448x1086 -> 362 cell)
    this.castRef = [[68, 143, 473, 382], [682, 86, 527, 449], [18, 699, 588, 441], [657, 590, 541, 628]];
    this.pivotsRef = [
      [212, 338], [195, 337], [192, 324], [192, 349], [172, 324], [177, 327],
      [188, 313], [181, 326], [153, 344], [137, 353], [155, 343], [173, 344],
    ];
  }

  reset() { this.cam = NaN; this.effects = []; this.shake = 0; }

  add(type, x, y, color, life, size = 1, dx = 0, dy = 0, label = '') {
    if (this.effects.length >= 170) this.effects.shift();
    this.effects.push({ type, x, y, color, life, size, dx, dy, label, t: 0 });
  }

  spawnSheetFx(key, x, y, scale = 1.15, life = 0.32) {
    if (!this.motion || !this.images[key]) return;
    this.add('sheet', x, y, '#ffffff', life, scale, 0, 0, key);
  }

  burst(x, y, color, n, force = 190) {
    if (!this.motion) n = 2;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const s = (0.22 + Math.random()) * force;
      this.add('spark', x, y, color, 0.2 + Math.random() * 0.34, 3 + Math.random() * 6, Math.cos(a) * s, Math.sin(a) * s - 82);
    }
  }

  effect(event, x, y, n, crit, move) {
    if (event === 'zone') { this.reset(); return; }
    if (event === 'hit') {
      const col = crit ? '#ffcf4e' : '#fffdf0';
      this.add('word', x, y - 12, col, 0.59, crit ? 38 : 27, (Math.random() - 0.5) * 100, -145, (crit ? '✦ ' : '') + n);
      this.burst(x, y + 20, crit ? '#ffbd3e' : '#afffff', crit ? 18 : 9);
      this.spawnSheetFx(crit ? 'fx_crit' : 'fx_slash', x, y + 12, crit ? 1.55 : 1.1, crit ? 0.36 : 0.24);
      this.shake = crit ? 7 : 2.6;
    }
    if (event === 'hurt') { this.add('word', x, y, '#ff887d', 0.63, 27, 25, -126, '−' + n); this.shake = 8; }
    if (event === 'jump' || event === 'land') this.burst(x, y - 3, n ? '#5cf8ff' : '#ffeed1', 8, 90);
    if (event === 'kill' || event === 'level' || event === 'bell' || event === 'treasure' || event === 'heal' || event === 'seal_ok') {
      this.burst(x, y, event === 'kill' ? '#ffefbb' : '#aaffed', 20, 240);
      this.add('ring', x, y, '#ffe089', 0.58, 100);
      if (event === 'bell' || event === 'treasure' || event === 'seal_ok' || event === 'level') {
        this.spawnSheetFx('fx_seal', x, y, 1.55, 0.42);
      }
    }
    if (event === 'cast') {
      const color = ({ cut: '#90fbff', rise: '#7dffe6', wave: '#65bcff', slam: '#ffc155', storm: '#c3a5ff' })[n];
      if (n === 'cut' || n === 'rise') this.add('slash', x, y, color, 0.204, n === 'rise' ? 147 : 126, 0, 0, [crit, n === 'rise' || move === 2]);
      if (n === 'slam' || n === 'storm') {
        this.add('ring', x, y, color, 0.5, n === 'slam' ? 220 : 366);
        this.burst(x, y, color, 25, 470);
        this.spawnSheetFx(n === 'slam' ? 'fx_slam' : 'fx_crit', x, y + 10, n === 'slam' ? 2.1 : 2.3, 0.44);
        this.shake = 6;
        if (n === 'storm') {
          for (let i = 0; i < 6; i++) {
            this.add('slash', x + (i - 2.5) * 64, y - (i % 2) * 50, color, 0.32 + i * 0.04, 149, 0, 0, [i % 2 ? 1 : -1, i % 3 === 0]);
          }
        }
      }
    }
    if (event === 'dash') this.burst(x, y, '#a5ffff', 16, 142);
    if (event === 'boom') {
      this.shake = 8;
      this.burst(x, y, '#ffa546', 24, 322);
      this.spawnSheetFx('fx_slam', x, y - 16, 2.2, 0.46);
    }
  }

  update(run, dt, W, snap) {
    const p = run.hero;
    let target = p.x - W * 0.45 + Math.max(-70, Math.min(70, p.vx * 0.19));
    if (run.zone === 2 && W > run.width) target = (run.width - W) / 2;
    else target = Math.max(0, Math.min(target, run.width - W));
    this.cam = snap || !Number.isFinite(this.cam) ? target : this.cam + (target - this.cam) * (1 - Math.exp(-dt * 10));
    this.shake *= Math.exp(-dt * 16);
    this.timer += dt;
    this.effects = this.effects.filter(a => {
      a.t += dt;
      a.x += a.dx * dt;
      a.y += a.dy * dt;
      if (a.type === 'spark') a.dy += dt * 480;
      return a.t < a.life;
    });
  }

  glow(c, x, y, r, col, alpha = 1) {
    c.save(); c.globalAlpha *= alpha;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.globalCompositeOperation = 'lighter';
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  ellipse(c, x, y, w, h, col) {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fillStyle = col; c.fill();
  }

  word(c, label, x, y, size, color = '#fff9d9') {
    c.font = '900 ' + size + 'px "Leelawadee UI",Tahoma,sans-serif';
    c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = Math.max(3, size * 0.18);
    c.strokeStyle = '#152943'; c.strokeText(label, x, y); c.fillStyle = color; c.fillText(label, x, y);
  }

  star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4, d = j % 2 ? r * 0.29 : r;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.35);
    }
    c.closePath(); c.fill();
  }

  backdrop(c, run, W, H) {
    const z = run.zone, img = this.images[z ? 'woods' : 'sky'], t = this.timer;
    const w = Math.max(W + 230, H * 1.777), h = w / 1.777;
    const n = Math.min(1, Math.max(0, this.cam / Math.max(1, run.width - W)));
    c.drawImage(img, -(w - W) * (z ? 0.15 + n * 0.69 : 0.53 + 0.42 * n), -(h - H) * 0.44, w, h);
    if (z === 2) {
      c.fillStyle = run.mobs[0]?.phase === 3 ? 'rgba(94,19,62,.58)' : 'rgba(10,27,66,.49)';
      c.fillRect(0, 0, W, H);
    }
    const g = c.createLinearGradient(0, H * 0.52, 0, H);
    g.addColorStop(0, 'rgba(30,116,146,0)'); g.addColorStop(1, z ? '#103445' : '#499bbc');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const x = ((i * 437 - this.cam * 0.23 + t * 6 + 2200) % (W + 440)) - 110;
      c.fillStyle = z ? 'rgba(255,247,151,.047)' : 'rgba(255,248,196,.076)';
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22 + i * 5, 0); c.lineTo(x - 385, H); c.lineTo(x - 550, H); c.fill();
    }
    c.restore();
    for (let i = 0; i < 65; i++) {
      const x = ((i * 367 - this.cam * 0.53 + t * 14 + 6400) % (W + 50)) - 25;
      const y = 68 + (i * 129.7) % H + Math.sin(i + t) * 18;
      c.globalAlpha = 0.43 + 0.32 * Math.sin(t * 2 + i * 1.3);
      if (i % 8 === 0) this.star(c, x, y, 6, '#fff6ae');
      else this.ellipse(c, x, y, i % 3 + 1, i % 3 + 1, '#fffdc1');
    }
    c.globalAlpha = 1;
  }

  platform(c, x, y, w, ground = false) {
    const tile = this.images.grass;
    const sx = (tile.naturalWidth || tile.width || 2172) / 2172;
    const sy = (tile.naturalHeight || tile.height || 724) / 724;
    if (ground) {
      c.drawImage(tile, 93 * sx, 226 * sy, 1950 * sx, 259 * sy, x - 1, y - 38, w + 2, 153);
    } else {
      c.drawImage(tile, 0, 219 * sy, 2172 * sx, 288 * sy, x - 5, y - 23, w + 10, 88);
    }
  }

  sign(c, x, y, dir = 1) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.fillStyle = '#694225'; c.fillRect(-5, -68, 10, 68);
    c.fillStyle = '#af6028'; c.strokeStyle = '#562f27'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-31, -78); c.lineTo(21, -78); c.lineTo(43, -61); c.lineTo(21, -44); c.lineTo(-31, -44); c.closePath(); c.fill(); c.stroke();
    this.word(c, '➜', 3, -53, 27); c.restore();
  }

  bell(c, x, y, lit) {
    const t = this.timer;
    c.save(); c.translate(x, y - 64 + Math.sin(t * 3) * 6); c.rotate(0.09 * Math.sin(t * 3));
    const gold = lit ? '#6ae5dd' : '#ffcb3f';
    this.glow(c, 0, 0, 64, gold, 0.7);
    this.ellipse(c, 0, 15, 8, 10, '#b5602c');
    c.strokeStyle = '#623525'; c.fillStyle = gold; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-22, 14); c.bezierCurveTo(-9, -1, -21, -21, 0, -22);
    c.bezierCurveTo(21, -21, 9, -1, 22, 14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff2a9'; c.fillRect(-16, 6, 32, 4); this.ellipse(c, -5, -10, 3, 6, '#fff9cf');
    this.word(c, lit ? '✓' : '✦', 0, -26, 22, lit ? '#8dffee' : '#fff2a9'); c.restore();
  }

  portal(c, x, open) {
    const col = open ? '#86fff1' : '#ffb47b';
    this.glow(c, x, 483, 110, col, 0.85);
    this.ellipse(c, x, 482, 55, 90, 'rgba(19,34,88,.69)');
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i === 1 ? '#fff6be' : col; c.lineWidth = i === 2 ? 2 : 5;
      c.beginPath(); c.ellipse(x, 482, 54 + i * 6, 85 + i * 5, 0, this.timer * 2 + i, this.timer * 2 + i + 5.8); c.stroke();
    }
    this.word(c, open ? '➜' : '×', x, 498, 44, col);
  }

  sprite(c, k, x, y, w, h, face = -1) {
    const img = this.images.cast;
    const sx = (img.naturalWidth || img.width || 1254) / 1254;
    const sy = (img.naturalHeight || img.height || 1254) / 1254;
    const [rx, ry, rw, rh] = this.castRef[k];
    c.save(); c.translate(x, y); c.scale(-face, 1);
    c.drawImage(img, rx * sx, ry * sy, rw * sx, rh * sy, -w / 2, -h, w, h);
    c.restore();
  }

  hero(c, p, i, opacity = 1, offset = 0, wisdomBuff = 0) {
    const img = this.images.hero;
    const cellW = (img.naturalWidth || img.width || 1448) / 4;
    const cellH = (img.naturalHeight || img.height || 1086) / 3;
    const [ax, ay] = this.pivotsRef[i];
    c.save(); c.globalAlpha = opacity; c.translate(p.x - offset * p.face, p.y + 3);
    if (wisdomBuff > 0 && offset === 0) {
      this.glow(c, 0, -48, 66, '#fde047', 0.34 + 0.14 * Math.sin(this.timer * 8));
    }
    c.scale(p.face, 1);
    const bob = i === 0 ? Math.sin(this.timer * 3.5) * 1.6 : 0;
    c.drawImage(img, (i % 4) * cellW, Math.floor(i / 4) * cellH, cellW, cellH, -ax * 0.346, -ay * 0.346 + bob, 125.25, 125.25);
    c.restore();
  }

  mob(c, m) {
    const x = m.x, y = m.y, t = this.timer;
    const boss = m.kind === 3;
    const w = boss ? 353 : m.kind === 1 ? 105 : m.kind === 2 ? 90 : 80;
    const h = boss ? 320 : m.kind === 1 ? 89 : m.kind === 2 ? 68 : 67;
    this.ellipse(c, x, m.kind === 2 ? 572 : y - 3, w * 0.42, 9, 'rgba(7,18,41,.29)');
    c.save();
    if (m.flash > 0.04) c.globalAlpha = 0.66;
    if (m.wind > 0) this.glow(c, x, y - h * 0.48, h * 0.92, '#ff862a', 0.68);
    if (boss) {
      c.save(); c.translate(x, y); c.scale(-m.face, 1);
      c.rotate(m.stun > 0 ? Math.sin(t * 24) * 0.04 : m.wind > 0 ? 0.08 : m.act > 0 ? -0.09 : Math.sin(t * 2) * 0.013);
      c.drawImage(this.images.guardian, -w * 0.5, -h, w, h);
      this.glow(c, -24, -163, 37, m.stun > 0 ? '#38bdf8' : m.phase === 3 ? '#ff2025' : '#ffd057', 0.65 + 0.3 * Math.sin(t * 7));
      c.restore();
      if (m.stun > 0) this.word(c, '✦ มึนงง! โจมตีเลย ✦', x, y - h - 18, 22, '#7dd3fc');
    } else {
      c.save(); c.translate(x, y - h / 2);
      if (m.act && m.kind === 1) c.rotate(m.face * t * 13);
      else c.rotate(m.wind > 0 ? Math.sin(t * 48) * 0.064 : Math.sin(m.age * 5) * 0.06);
      const b = m.kind === 0 && !m.wind ? Math.abs(Math.sin(m.age * 4)) * 6 : 0;
      this.sprite(c, m.kind, 0, h / 2 - b, w, h, m.face); c.restore();
      if (m.hp < m.max) {
        c.fillStyle = '#192840'; c.fillRect(x - 32, y - h - 15, 64, 8);
        c.fillStyle = '#fc6b65'; c.fillRect(x - 30, y - h - 13, 60 * m.hp / m.max, 4);
      }
      if (m.wind > 0) this.word(c, '!', x, y - h - 21, 33, '#ffba4d');
      if (m.ward || m.guard) this.word(c, '★', x + (m.wind > 0 ? 24 : 0), y - h - 25, 23, '#ffe578');
    }
    c.restore();
  }

  loot(c, item) {
    const x = item.x, y = item.y + Math.sin(this.timer * 4 + item.x) * 4;
    this.glow(c, x, y, 30, '#ffd83d', 0.63);
    if (item.kind === 'chest') {
      c.save(); c.translate(x, y + 10);
      c.strokeStyle = '#502749'; c.lineWidth = 4; c.fillStyle = '#b74c2c';
      c.beginPath(); c.roundRect(-22, -19, 44, 36, 7); c.fill(); c.stroke();
      c.fillStyle = '#ffd358'; c.fillRect(-22, -4, 44, 5); c.fillRect(-17, -18, 5, 34); c.fillRect(12, -18, 5, 34);
      c.fillRect(-5, -5, 10, 12); c.fillStyle = '#5b3827'; c.fillRect(-1, -2, 3, 6);
      this.star(c, 7, -23, 7, '#fffde7');
      this.word(c, '?', 0, -28, 18, '#fef08a');
      c.restore();
    } else if (item.kind === 'heart') {
      this.word(c, '♥', x, y, 23, '#fd7884');
    } else {
      const w = 4 + 6 * Math.abs(Math.cos(this.timer * 6 + item.age));
      this.ellipse(c, x, y, w + 2, 13, '#924b25');
      this.ellipse(c, x, y, w, 11, '#ffd052');
      this.star(c, x, y, 5, '#fff4b2');
    }
  }

  hazard(c, h) {
    const f = h.age / h.life, x = h.x;
    if (f < 1) {
      c.fillStyle = 'rgba(255,65,52,.36)'; c.fillRect(x - h.r, 540, h.r * 2, 35);
      c.fillStyle = '#ffad65'; c.fillRect(x - h.r, 562, h.r * 2 * f, 9);
      this.word(c, '!', x, 532, 33, '#ffd857');
    } else {
      c.save(); c.translate(x, 572);
      const high = h.type === 'root' ? 143 : 71;
      c.fillStyle = '#8d4538'; c.strokeStyle = '#ffa33c'; c.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(h.r * i * 0.4 - h.r * 0.22, 0);
        c.lineTo(h.r * i * 0.42 + 14, -high * (1 - Math.abs(i) * 0.085));
        c.lineTo(h.r * i * 0.4 + h.r * 0.18, 0);
        c.stroke(); c.fill();
      }
      c.restore();
    }
  }

  fx(c, a) {
    const k = a.t / a.life;
    c.save(); c.globalAlpha = Math.min(1, 2 - 2 * k); c.translate(a.x, a.y);
    if (a.type === 'sheet') {
      const strip = this.images[a.label];
      if (strip) {
        const cell = strip.naturalHeight || strip.height || 96;
        const frames = Math.max(1, Math.round((strip.naturalWidth || strip.width || cell) / cell));
        const fi = Math.min(frames - 1, Math.floor(k * frames));
        const drawSz = cell * a.size;
        c.imageSmoothingEnabled = false;
        c.drawImage(strip, fi * cell, 0, cell, cell, -drawSz / 2, -drawSz / 2, drawSz, drawSz);
      }
    }
    if (a.type === 'word') this.word(c, a.label, 0, 0, a.size * (1 + 0.22 * Math.sin(Math.min(1, k * 4) * Math.PI)), a.color);
    if (a.type === 'spark') this.star(c, 0, 0, a.size * (1 - k), a.color);
    if (a.type === 'ring') {
      c.strokeStyle = a.color; c.lineWidth = 9 * (1 - k);
      c.beginPath(); c.arc(0, 0, a.size * Math.sqrt(k), 0, Math.PI * 2); c.stroke();
    }
    if (a.type === 'slash') {
      c.scale(a.label[0], a.label[1] ? -1 : 1);
      c.rotate(-0.54 + k * 0.96); c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) {
        const r = (0.74 + 0.3 * k) * a.size + j * 4;
        c.lineWidth = [26, 12, 3][j] * (1 - 0.52 * k);
        c.strokeStyle = [a.color + '44', a.color, 'white'][j];
        c.beginPath(); c.ellipse(0, 0, r, r * 0.72, 0, -1.18 + k * 0.7, 1.13 + k * 0.33); c.stroke();
      }
    }
    c.restore();
  }

  draw(c, run, W, H) {
    const p = run.hero, t = this.timer, z = run.zone, cam = Math.round(this.cam || 0);
    const offset = Math.max(-8, Math.round(H * (W / H < 0.84 ? 0.67 : 0.79) - 572));
    c.save(); c.imageSmoothingEnabled = true;
    this.backdrop(c, run, W, H);
    const impulse = this.motion ? this.shake : 0;
    c.translate(-cam + Math.sin(t * 129) * impulse, offset + Math.cos(t * 86) * impulse);
    const visible = x => x > cam - 360 && x < cam + W + 360;
    c.fillStyle = z ? '#112839' : '#1c3951'; c.fillRect(cam - 32, 608, W + 64, H);
    for (let i = Math.floor(cam / 680) - 1; i < (cam + W) / 680 + 1; i++) this.platform(c, i * 680, 572, 680, true);
    for (const [x, y, w] of run.platforms) if (visible(x)) this.platform(c, x, y, w);
    if (!z) {
      this.sprite(c, 3, 354, 574, 114, 130, p.x > 354 ? 1 : -1);
      this.word(c, 'ลูมิน', 354, 427, 19);
      this.sign(c, 620, 572);
      if (Math.abs(p.x - 354) < 205) {
        c.fillStyle = '#fffbe7'; c.beginPath(); c.roundRect(175, 326, 358, 72, 19); c.fill();
        c.fillStyle = '#194352'; c.font = 'bold 16px "Leelawadee UI",Tahoma,sans-serif'; c.textAlign = 'center';
        c.fillText('ช่วยปลดผนึกความรู้ตามหาระฆังทั้ง 3 ใบให้ที!', 354, 354);
        c.fillText('เปิดหีบสมบัติและตีระฆังเพื่อรับพลังความรู้ x2', 354, 381);
      }
    }
    if (z === 1) {
      run.cfg.bells.forEach(([x, y], i) => this.bell(c, x, y, run.chimes[i]));
      const next = run.trial ? -1 : run.chimes.findIndex(k => !k);
      if (run.trial) {
        for (const dx of [-360, 360]) {
          const x = run.trial.x + dx;
          const line = c.createLinearGradient(0, 193, 0, 572);
          line.addColorStop(0, 'rgba(44,214,249,0)'); line.addColorStop(1, '#83fbff');
          c.fillStyle = line; c.fillRect(x - 3, 171, 6, 402);
          for (let j = 0; j < 6; j++) this.star(c, x, 562 - (t * 130 + j * 61) % 364, 6, '#f5ffff');
        }
      }
      if (next >= 0) {
        const target = run.cfg.bells[next][0], dir = target > p.x ? 1 : -1;
        if (target < cam + 40 || target > cam + W - 40) this.word(c, dir === 1 ? '◆  ➜' : '⬅  ◆', cam + (dir === 1 ? W - 66 : 66), 379, 24, '#ffe277');
      }
    }
    if (z < 2) this.portal(c, run.width - 95, z === 0 || run.gates === 3);
    for (const m of run.mobs) if (visible(m.x)) this.mob(c, m);
    // Fixed null-guard: only draw Boss Shield tether when both boss and ward exist
    if (z === 2 && run.shield) {
      const ward = run.mobs.find(m => m.ward && m.hp > 0);
      const boss = run.mobs.find(m => m.kind === 3 && m.hp > 0);
      if (boss && ward) {
        c.save(); c.strokeStyle = '#90fbff'; c.fillStyle = 'rgba(68,169,230,.23)'; c.lineWidth = 4;
        c.beginPath(); c.ellipse(boss.x, 411, 168, 167, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.setLineDash([12, 8]); c.lineDashOffset = -t * 65;
        c.beginPath(); c.moveTo(boss.x, 411); c.lineTo(ward.x, ward.y - 57); c.stroke();
        c.restore();
      }
    }
    const target = run.mobs.find(m => (m.ward || m.guard) && m.hp > 0 && (m.x < cam + 20 || m.x > cam + W - 20));
    if (target) this.word(c, target.x < cam + 20 ? '◀ ★' : '★ ▶', cam + (target.x < cam + 20 ? 48 : W - 48), 397, 22, '#ffd04e');
    for (const h of run.hazards) this.hazard(c, h);
    for (const item of run.loot) if (visible(item.x)) this.loot(c, item);
    for (const a of run.shots) {
      this.glow(c, a.x, a.y, 46, a.ally ? '#34ecff' : '#ff9a39', 0.9);
      if (a.ally) {
        c.strokeStyle = '#99ffff'; c.lineWidth = 10;
        c.beginPath(); c.arc(a.x - 36 * Math.sign(a.vx), a.y, 59, a.vx > 0 ? -1 : 2.14, a.vx > 0 ? 1 : 4.14); c.stroke();
      } else {
        this.ellipse(c, a.x, a.y, 13, 13, '#ff6957');
        this.star(c, a.x, a.y, 9, '#ffe185');
      }
    }
    if (p.ground) this.ellipse(c, p.x, p.y - 2, 36, 8, 'rgba(22,34,63,.35)');
    let frame = p.dash ? 10 : p.land > 0 ? 1 : !p.ground ? (p.vy < 0 ? 2 : 3) : Math.abs(p.vx) > 45 ? 4 + Math.floor(t * 15) % 4 : 0;
    if (p.attack > 0) {
      const f = 1 - p.attack / p.span;
      frame = p.move === 'rise' ? 11 : p.move === 'slam' || p.chain === 2 ? 10 : f < 0.16 ? 8 : f > 0.85 ? 1 : p.chain === 3 ? 11 : 9;
    }
    if (p.dash && this.motion) for (let i = 3; i > 0; i--) this.hero(c, p, frame, 0.34 - i * 0.07, i * 29, 0);
    this.hero(c, p, frame, p.ifram && p.hp < run.maxHP && Math.sin(t * 37) > 0 ? 0.52 : 1, 0, run.wisdomBuff || 0);
    for (const e of this.effects) this.fx(c, e);
    c.restore();
    const shadow = c.createLinearGradient(0, 0, 0, H);
    shadow.addColorStop(0, 'rgba(8,33,62,.33)'); shadow.addColorStop(0.2, 'rgba(5,20,39,0)');
    shadow.addColorStop(0.81, 'rgba(5,20,39,0)'); shadow.addColorStop(1, 'rgba(3,19,35,.6)');
    c.fillStyle = shadow; c.fillRect(0, 0, W, H);
  }
};
