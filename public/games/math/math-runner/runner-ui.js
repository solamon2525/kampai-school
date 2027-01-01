/* runner-ui.js — UI/UX Pro Max Module: Inline SVG Icons, 3-Screen Arcade Stack, Heroes, Workshop/Codex, 3-Tab Pause & 2-Col Results */
window.MathRunnerUI = (function () {
  'use strict';

  var SVG_PATHS = {
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>',
    hero: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-4 5-6 8-6s6.4 2 8 6"/>',
    map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    shield: '<path d="M12 2l7 4v6c0 5-3.5 9.5-7 10-3.5-.5-7-5-7-10V6l7-4z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    heart: '<path d="M12 21s-7-4.5-9-9.5C1.5 7 4.5 3.5 8 4c1.8.2 3.2 1.2 4 2.8.8-1.6 2.2-2.6 4-2.8 3.5-.5 6.5 3 5 7.5-2 5-9 9.5-9 9.5z" fill="currentColor"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor"/>',
    flame: '<path d="M12 2c2 4 6 6 6 11a6 6 0 1 1-12 0c0-3 1.5-5 3-6.5.3 2 1.5 3 2.5 3 0-2.5-.5-5 .5-7.5z" fill="currentColor"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor"/>',
    trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4z"/><path d="M12 16v4M8 20h8"/>',
    gamepad: '<rect x="2" y="7" width="20" height="10" rx="5"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="11" r="1" fill="currentColor"/><circle cx="17" cy="13" r="1" fill="currentColor"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    crown: '<path d="M2 18L4 6l5 5 3-6 3 6 5-5 2 12H2z" fill="currentColor"/>',
    infinity: '<path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    arrowUp: '<polyline points="6 15 12 9 18 15"/>',
    arrowDown: '<polyline points="6 9 12 15 18 9"/>',
    arrowLeft: '<polyline points="15 18 9 12 15 6"/>',
    arrowRight: '<polyline points="9 18 15 12 9 6"/>',
    sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" fill="currentColor"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" fill="currentColor"/>',
  };

  function icon(name, cls) {
    var body = SVG_PATHS[name] || SVG_PATHS.star;
    return '<svg class="mr-ico ' + (cls || '') + '" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function esc(val) {
    return String(val == null ? '' : val).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function $(id) { return document.getElementById(id); }

  /* ── Screen Stack (title -> heroes -> stage) + Focus Memory ── */
  var SCREEN_IDS = {
    title: 'screen-title',
    heroes: 'screen-heroes',
    stage: 'screen-stage',
  };
  var currentScreen = 'title';
  var focusReturnMap = {};
  var activeModalId = null;
  var modalReturnEl = null;
  var lastRivalStripKey = '';

  function showMenuScreen(name, skipFocus) {
    var target = SCREEN_IDS[name] ? name : 'title';
    if (currentScreen !== target && document.activeElement) {
      focusReturnMap[currentScreen] = document.activeElement;
    }
    currentScreen = target;
    Object.keys(SCREEN_IDS).forEach(function (k) {
      var el = $(SCREEN_IDS[k]);
      if (el) el.classList.toggle('hidden', k !== target);
    });
    if (!skipFocus) {
      var wrap = $(SCREEN_IDS[target]);
      if (wrap) {
        var ret = focusReturnMap[target];
        if (ret && wrap.contains(ret) && !ret.disabled) {
          try { ret.focus(); } catch (_) {}
        } else {
          var first = wrap.querySelector('button:not([disabled]):not(.hidden)');
          if (first) { try { first.focus(); } catch (_) {} }
        }
      }
    }
    return currentScreen;
  }

  function goMenuBack() {
    if (currentScreen === 'stage') { showMenuScreen('heroes'); return true; }
    if (currentScreen === 'heroes') { showMenuScreen('title'); return true; }
    return false;
  }

  function openModalFocus(modalId) {
    modalReturnEl = document.activeElement;
    activeModalId = modalId;
    var modal = $(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    var first = modal.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled])');
    if (first) { try { first.focus(); } catch (_) {} }
  }

  function closeModalFocus(modalId) {
    var modal = $(modalId);
    if (modal) modal.classList.add('hidden');
    if (activeModalId === modalId) activeModalId = null;
    if (modalReturnEl && document.body.contains(modalReturnEl)) {
      try { modalReturnEl.focus(); } catch (_) {}
    }
    modalReturnEl = null;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !activeModalId) return;
    var modal = $(activeModalId);
    if (!modal || modal.classList.contains('hidden')) return;
    var focusables = Array.prototype.slice.call(
      modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')
    ).filter(function (el) { return el.offsetParent !== null; });
    if (!focusables.length) return;
    var first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ── Inline Hero SVG Emblem Fallback (vector silhouette per hero palette) ── */
  function heroBadgeSvg(hero, size) {
    var sz = Math.max(16, Number(size) || 38);
    var c = esc((hero && hero.color) || '#38bdf8');
    var a = esc((hero && hero.accent) || '#fef9c3');
    return '<svg class="hero-emblem" viewBox="0 0 40 40" width="' + sz + '" height="' + sz + '" aria-hidden="true">' +
      '<circle cx="20" cy="20" r="18" fill="' + c + '" fill-opacity="0.22" stroke="' + c + '" stroke-width="2.5"/>' +
      '<circle cx="20" cy="14" r="6" fill="' + a + '"/>' +
      '<path d="M10 31c1.8-6 5.5-9 10-9s8.2 3 10 9" fill="' + c + '"/>' +
    '</svg>';
  }

  /* ── Agent Sprite Forge Pixelated Portrait Helpers (zero CLS + CSP-safe SVG fallback) ── */
  function findHeroById(heroId) {
    var CFG = window.GAME_CONFIG;
    if (!CFG || !Array.isArray(CFG.HEROES)) return null;
    for (var i = 0; i < CFG.HEROES.length; i++) {
      if (CFG.HEROES[i].id === heroId) return CFG.HEROES[i];
    }
    return null;
  }

  function heroPortraitHtml(hero, size, extraCls) {
    var sz = Math.max(16, Number(size) || 48);
    var c = esc((hero && hero.color) || '#38bdf8');
    var src = hero && hero.portrait ? String(hero.portrait) : '';
    var wrapCls = 'hero-portrait-wrap' + (extraCls ? (' ' + extraCls) : '');
    if (!src) {
      return '<span class="' + wrapCls + '" style="--hero-col:' + c + ';width:' + sz + 'px;height:' + sz + 'px">' + heroBadgeSvg(hero, sz - 4) + '</span>';
    }
    var imgCls = 'hero-portrait-img' + (sz >= 60 ? ' hero-portrait-lg' : (sz <= 28 ? ' hero-portrait-mini' : ''));
    return '<span class="' + wrapCls + '" style="--hero-col:' + c + ';width:' + sz + 'px;height:' + sz + 'px">' +
      '<img class="' + imgCls + '" src="' + esc(src) + '" alt="' + esc((hero && hero.name_th) || 'ฮีโร่') + '" width="' + sz + '" height="' + sz + '" loading="lazy" decoding="async" data-portrait-hero="' + esc((hero && hero.id) || '') + '" data-portrait-size="' + sz + '">' +
    '</span>';
  }

  function createHeroPortraitEl(hero, size, extraCls) {
    var sz = Math.max(16, Number(size) || 24);
    var wrap = document.createElement('span');
    wrap.className = 'hero-portrait-wrap' + (extraCls ? (' ' + extraCls) : '');
    wrap.style.setProperty('--hero-col', (hero && hero.color) || '#38bdf8');
    wrap.style.width = sz + 'px';
    wrap.style.height = sz + 'px';
    var applyFallback = function () {
      var tpl = document.createElement('template');
      tpl.innerHTML = heroBadgeSvg(hero, Math.max(16, sz - 2));
      wrap.replaceChildren(tpl.content);
    };
    if (!hero || !hero.portrait) {
      applyFallback();
      return wrap;
    }
    var img = document.createElement('img');
    img.className = 'hero-portrait-img' + (sz >= 60 ? ' hero-portrait-lg' : (sz <= 28 ? ' hero-portrait-mini' : ''));
    img.src = String(hero.portrait);
    img.alt = String(hero.name_th || 'ฮีโร่');
    img.width = sz;
    img.height = sz;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', applyFallback, { once: true });
    wrap.appendChild(img);
    return wrap;
  }

  function bindPortraitFallbacks(root) {
    if (!root) return;
    root.querySelectorAll('img[data-portrait-hero]').forEach(function (img) {
      if (img.dataset.fallbackBound === '1') return;
      img.dataset.fallbackBound = '1';
      img.addEventListener('error', function () {
        var wrap = img.parentElement;
        if (!wrap) return;
        var hero = findHeroById(img.getAttribute('data-portrait-hero'));
        var sz = Math.max(16, (Number(img.getAttribute('data-portrait-size')) || 48) - 4);
        var tpl = document.createElement('template');
        tpl.innerHTML = heroBadgeSvg(hero, sz);
        wrap.replaceChildren(tpl.content);
      }, { once: true });
    });
  }

  /* ── 6-Hero Bevel Grid + Inspector + Character Studio Toggle ── */
  function renderHeroScreen(state, profile, handlers) {
    var CFG = window.GAME_CONFIG;
    var grid = $('hero-grid');
    var insp = $('hero-inspector');
    var slotWrap = $('slot-switcher');
    var is2P = state.selectedMode === 'local_2p';
    if (slotWrap) slotWrap.classList.toggle('hidden', !is2P);
    if ($('slot-p1-name')) $('slot-p1-name').textContent = handlers.getHero(state.p1Hero).name_th;
    if ($('slot-p2-name')) $('slot-p2-name').textContent = handlers.getHero(state.p2Hero).name_th;
    if ($('btn-slot-p1')) $('btn-slot-p1').classList.toggle('active', state.activeSlot === 0);
    if ($('btn-slot-p2')) $('btn-slot-p2').classList.toggle('active', state.activeSlot === 1);

    if (grid) {
      grid.innerHTML = CFG.HEROES.map(function (h) {
        var unlocked = handlers.isHeroUnlocked(h.id);
        var isP1 = state.p1Hero === h.id;
        var isP2 = is2P && state.p2Hero === h.id;
        var cls = ['hero-card'];
        if (!unlocked) cls.push('locked');
        if (isP1 && isP2) cls.push('sel-both');
        else if (isP1) cls.push('sel-p1');
        else if (isP2) cls.push('sel-p2');
        var tags = '';
        if (isP1) tags += '<span class="hc-tag hc-p1">P1</span>';
        if (isP2) tags += '<span class="hc-tag hc-p2">P2</span>';
        if (!unlocked) tags += '<span class="hc-tag hc-lock">' + icon('lock', 'ico-xs') + ' ' + h.unlock_cost + '</span>';
        return '<button type="button" class="' + cls.join(' ') + '" data-hero-id="' + esc(h.id) + '" style="--hero-col:' + esc(h.color) + '">' +
          heroPortraitHtml(h, 48) +
          '<span class="hc-name">' + esc(h.name_th) + '</span>' +
          '<span class="hc-tags">' + tags + '</span>' +
        '</button>';
      }).join('');
      bindPortraitFallbacks(grid);
      grid.querySelectorAll('[data-hero-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          handlers.onSelectHero(btn.getAttribute('data-hero-id'));
        });
      });
    }

    var focusHero = handlers.getHero(is2P && state.activeSlot === 1 ? state.p2Hero : state.p1Hero);
    var unlockedFocus = handlers.isHeroUnlocked(focusHero.id);
    if (insp) {
      var st = focusHero.stats || {};
      var axes = [
        { k: 'ความคล่องตัว', v: st.speed || 5, c: '#38bdf8' },
        { k: 'พุ่งแดช', v: st.dash || 5, c: '#facc15' },
        { k: 'พลังกระโดด', v: st.jump || 5, c: '#4ade80' },
        { k: 'ป้องกัน', v: st.shield || 5, c: '#818cf8' },
        { k: 'ดูดเหรียญ', v: st.magnet || 5, c: '#e879f9' },
      ];
      var actionHtml = unlockedFocus
        ? '<div class="hi-status ok">' + icon('check', 'ico-xs') + ' พร้อมใช้งาน</div>'
        : '<button type="button" class="btn btn-gold hi-unlock-btn" id="btn-unlock-hero"' +
          ((profile.runnerStars || 0) < focusHero.unlock_cost ? ' disabled' : '') + '>' +
          icon('star', 'ico-xs') + ' ปลดล็อก (' + focusHero.unlock_cost + ' ดาว · มี ' + (profile.runnerStars || 0) + ')</button>';

      var csReady = Boolean(state.customSprites && ((state.activeSlot === 1 && is2P) ? state.customSprites.p2B64 : state.customSprites.p1B64));
      var csChecked = (state.activeSlot === 1 && is2P) ? Boolean(state.useCustomP2) : Boolean(state.useCustomP1);
      var csHtml = csReady
        ? '<label class="hi-cs-toggle" for="chk-use-custom-sprite">' +
            '<input type="checkbox" id="chk-use-custom-sprite"' + (csChecked ? ' checked' : '') + '>' +
            '<span>' + icon('sparkles', 'ico-xs') + ' ใช้ตัวละคร Character Studio ของฉัน (' + ((state.activeSlot === 1 && is2P) ? 'P2' : 'P1') + ')</span>' +
          '</label>'
        : '';

      insp.innerHTML =
        '<div class="hi-head">' + heroPortraitHtml(focusHero, 64, 'hero-portrait-wrap-lg') +
          '<div><h3 class="hi-name">' + esc(focusHero.name_th) + '</h3><div class="hi-role">' + esc(focusHero.role_th) + '</div></div>' +
        '</div>' +
        '<div class="hi-bars">' + axes.map(function (ax) {
          return '<div class="hi-bar-row"><span>' + ax.k + '</span><div class="hi-track"><div class="hi-fill" style="width:' + Math.min(100, ax.v * 10) + '%;background:' + ax.c + '"></div></div><b>' + ax.v + '</b></div>';
        }).join('') + '</div>' +
        actionHtml + csHtml;
      bindPortraitFallbacks(insp);

      var unlockBtn = $('btn-unlock-hero');
      if (unlockBtn) unlockBtn.addEventListener('click', function () { handlers.onUnlockHero(focusHero.id); });
      var csChk = $('chk-use-custom-sprite');
      if (csChk) csChk.addEventListener('change', function () { handlers.onToggleCustomSprite(state.activeSlot, csChk.checked); });
    }
  }

  /* ── 6-Biome Grid + 5 Modes + Curriculum Filters ── */
  function renderStageScreen(state, handlers) {
    var CFG = window.GAME_CONFIG;
    var modeWrap = $('mode-grid');
    if (modeWrap) {
      modeWrap.innerHTML = CFG.MODES.map(function (m) {
        return '<button type="button" class="mode-card' + (state.selectedMode === m.id ? ' active' : '') + '" data-mode-id="' + esc(m.id) + '">' +
          '<span class="mc-ico">' + icon(m.icon) + '</span>' +
          '<span class="mc-title">' + esc(m.name) + '</span>' +
          '<span class="mc-desc">' + esc(m.desc) + '</span>' +
        '</button>';
      }).join('');
      modeWrap.querySelectorAll('[data-mode-id]').forEach(function (btn) {
        btn.addEventListener('click', function () { handlers.onSelectMode(btn.getAttribute('data-mode-id')); });
      });
    }

    var rivalWrap = $('local-rival-row');
    if (rivalWrap) rivalWrap.classList.toggle('hidden', state.selectedMode !== 'local_2p');
    if ($('chk-local-rival')) $('chk-local-rival').checked = Boolean(state.localRival);

    var biomeWrap = $('biome-grid');
    if (biomeWrap) {
      biomeWrap.innerHTML = CFG.BIOMES.map(function (b) {
        return '<button type="button" class="biome-card' + (state.selectedBiome === b.index ? ' active' : '') + '" data-biome-idx="' + b.index + '" style="--biome-col:' + esc(b.color) + ';--biome-sky:' + esc(b.sky) + '">' +
          '<span class="bc-swatch" aria-hidden="true"></span>' +
          '<span class="bc-info"><b>' + (b.index + 1) + '. ' + esc(b.name_th) + '</b><small>' + esc(b.mechanic_th) + '</small></span>' +
        '</button>';
      }).join('');
      biomeWrap.querySelectorAll('[data-biome-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () { handlers.onSelectBiome(Number(btn.getAttribute('data-biome-idx'))); });
      });
    }

    var mathWrap = $('math-mode-group');
    if (mathWrap) {
      mathWrap.innerHTML = CFG.MATH_MODES.map(function (m) {
        return '<button type="button" class="pill-btn' + (state.mathMode === m.id ? ' active' : '') + '" data-math-mode="' + esc(m.id) + '">' + esc(m.symbol) + '</button>';
      }).join('');
      mathWrap.querySelectorAll('[data-math-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () { handlers.onSelectMathMode(btn.getAttribute('data-math-mode')); });
      });
    }

    var diffWrap = $('diff-group');
    if (diffWrap) {
      diffWrap.innerHTML = Object.keys(CFG.DIFF).map(function (dk) {
        var d = CFG.DIFF[dk];
        return '<button type="button" class="pill-btn' + (state.difficulty === dk ? ' active' : '') + '" data-diff="' + esc(dk) + '">' + esc(d.label) + '</button>';
      }).join('');
      diffWrap.querySelectorAll('[data-diff]').forEach(function (btn) {
        btn.addEventListener('click', function () { handlers.onSelectDiff(btn.getAttribute('data-diff')); });
      });
    }

    if ($('sel-grade')) $('sel-grade').value = state.gradeFilter;
    if ($('chk-equation')) $('chk-equation').checked = Boolean(state.equationMode);
  }

  /* ── 3-Tab Tactical Pause Modal ── */
  var activePauseTab = 'audio';
  function setPauseTab(tab) {
    activePauseTab = (tab === 'controls' || tab === 'guide') ? tab : 'audio';
    document.querySelectorAll('[data-ptab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ptab') === activePauseTab);
    });
    document.querySelectorAll('[data-ppane]').forEach(function (p) {
      p.classList.toggle('hidden', p.getAttribute('data-ppane') !== activePauseTab);
    });
  }

  function renderPauseHeroChip(hero) {
    var chip = $('pause-hero-chip');
    if (!chip || !hero) return;
    var lbl = document.createElement('span');
    lbl.textContent = String(hero.name_th || '');
    chip.replaceChildren(createHeroPortraitEl(hero, 24, 'hero-portrait-wrap-mini'), lbl);
    chip.classList.remove('hidden');
  }

  function renderPauseGuide(hero, hudSnap) {
    renderPauseHeroChip(hero);
    var CFG = window.GAME_CONFIG;
    var el = $('pause-guide-body');
    if (!el) return;
    var buffs = (hudSnap && hudSnap.activeBuffs) || {};
    var buffLabels = { star: 'ดาวเทอร์โบอมตะ', magnet: 'แม่เหล็กดูดเหรียญ', double: 'คะแนนคูณ 2', slow: 'ชะลอเวลา' };
    var activeChips = Object.keys(buffLabels).filter(function (k) { return Number(buffs[k]) > 0.1; }).map(function (k) {
      return '<span class="buff-pill">' + esc(buffLabels[k]) + ' ' + Math.ceil(Number(buffs[k])) + 'วิ</span>';
    }).join('');
    el.innerHTML =
      '<div class="pg-hero-card">' + heroPortraitHtml(hero, 48) +
        '<div><b>' + esc(hero.name_th) + '</b><div class="pg-sub">' + esc(hero.role_th) + '</div></div>' +
      '</div>' +
      '<div class="pg-section-label">บัฟที่ทำงานอยู่</div>' +
      '<div class="pg-buffs">' + (activeChips || '<span class="muted">ยังไม่มีบัฟที่ทำงานในขณะนี้</span>') + '</div>' +
      '<div class="pg-section-label">4 พลัง Operator Synergy (ตอบเครื่องหมายเดิมติดกัน 2 ข้อ)</div>' +
      '<div class="syn-grid">' + CFG.SYNERGIES.map(function (s) {
        return '<div class="syn-card" style="--syn-col:' + esc(s.color) + '">' +
          '<span class="syn-op">' + esc(s.op) + '</span>' +
          '<div><b>' + esc(s.name_th) + '</b><small>' + esc(s.effect_th) + '</small></div>' +
        '</div>';
      }).join('') + '</div>';
    bindPortraitFallbacks(el);
  }

  /* ── Runner Workshop & Codex Modal ── */
  var activeWorkshopTab = 'upgrades';
  function setWorkshopTab(tab) {
    activeWorkshopTab = tab === 'codex' ? 'codex' : 'upgrades';
    document.querySelectorAll('[data-wtab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-wtab') === activeWorkshopTab);
    });
    document.querySelectorAll('[data-wpane]').forEach(function (p) {
      p.classList.toggle('hidden', p.getAttribute('data-wpane') !== activeWorkshopTab);
    });
  }

  function computeRefundStars(profile) {
    var CFG = window.GAME_CONFIG;
    var levels = (profile && profile.upgrades) || {};
    var sum = 0;
    CFG.UPGRADES.forEach(function (u) {
      var lv = Math.min(u.max_level, Math.max(0, Number(levels[u.id]) || 0));
      for (var i = 0; i < lv; i++) sum += u.costs[i] || 0;
    });
    return sum;
  }

  function renderWorkshop(profile, handlers) {
    var CFG = window.GAME_CONFIG;
    var stars = Math.max(0, Number(profile.runnerStars) || 0);
    var levels = profile.upgrades || {};
    var refund = computeRefundStars(profile);
    if ($('ws-stars-val')) $('ws-stars-val').textContent = stars.toLocaleString();
    var refBtn = $('btn-refund-upgrades');
    if (refBtn) {
      refBtn.disabled = refund <= 0;
      refBtn.innerHTML = icon('refresh', 'ico-xs') + ' คืนแต้มฟรี 100% (+' + refund + ' ดาว)';
    }
    var grid = $('workshop-upgrades-grid');
    if (grid) {
      grid.innerHTML = CFG.UPGRADES.map(function (u) {
        var lv = Math.min(u.max_level, Math.max(0, Number(levels[u.id]) || 0));
        var maxed = lv >= u.max_level;
        var cost = maxed ? 0 : u.costs[lv];
        var canBuy = !maxed && stars >= cost;
        var pips = '';
        for (var i = 0; i < u.max_level; i++) pips += '<span class="ws-pip' + (i < lv ? ' on' : '') + '"></span>';
        return '<div class="ws-card">' +
          '<div class="ws-top"><b>' + esc(u.name_th) + '</b><span class="ws-pips">' + pips + '</span></div>' +
          '<p class="ws-desc">' + esc(u.desc_th) + '</p>' +
          '<button type="button" class="btn btn-gold ws-buy-btn" data-upg-id="' + esc(u.id) + '"' + (canBuy ? '' : ' disabled') + '>' +
            (maxed ? 'เต็มระดับแล้ว' : ('อัปเกรด Lv.' + (lv + 1) + ' (' + cost + ' ดาว)')) +
          '</button>' +
        '</div>';
      }).join('');
      grid.querySelectorAll('[data-upg-id]').forEach(function (btn) {
        btn.addEventListener('click', function () { handlers.onBuyUpgrade(btn.getAttribute('data-upg-id')); });
      });
    }

    var codex = $('workshop-codex-body');
    if (codex) {
      codex.innerHTML =
        '<h4 class="cx-title">6 ชีวนิเวศ &amp; 6 บอสประจำด่าน</h4>' +
        '<div class="cx-grid">' + CFG.BIOMES.map(function (b) {
          var boss = CFG.BOSSES.find(function (x) { return x.id === b.boss_id; }) || {};
          return '<div class="cx-card" style="--biome-col:' + esc(b.color) + '">' +
            '<b>' + (b.index + 1) + '. ' + esc(b.name_th) + '</b>' +
            '<small>กลไก: ' + esc(b.mechanic_th) + '</small>' +
            '<small class="cx-boss">บอส: ' + esc(boss.name_th || '-') + ' (' + (boss.shield_layers || 3) + ' เกราะ)</small>' +
          '</div>';
        }).join('') + '</div>' +
        '<h4 class="cx-title" style="margin-top:14px;">12 สิ่งกีดขวาง &amp; วิธีรับมือ</h4>' +
        '<div class="cx-haz-grid">' + CFG.HAZARDS.map(function (hz) {
          var mapAct = { jump: 'กระโดดข้าม', slide: 'สไลด์ลอด', dash: 'แดชทุบ', bounce: 'เหยียบเด้งสูง' };
          return '<div class="cx-hz-chip' + (hz.beneficial ? ' good' : '') + '">' +
            '<span class="cx-dot" style="background:' + esc(hz.color) + '"></span>' +
            '<b>' + esc(hz.name_th) + '</b><small>' + esc(mapAct[hz.counter_action] || hz.counter_action) + '</small>' +
          '</div>';
        }).join('') + '</div>';
    }
  }

  /* ── Cached Rival Strip (zero 60fps DOM thrash) ── */
  function updateRivalStrip(list, active) {
    var strip = $('rival-strip');
    if (!strip) return;
    var safe = (active && Array.isArray(list)) ? list.slice(0, 5) : [];
    var key = safe.map(function (r) { return String(r.id || r.name || '') + ':' + Math.round(Number(r.score) || 0); }).join('|');
    if (key === lastRivalStripKey) return;
    lastRivalStripKey = key;
    strip.textContent = '';
    if (!key) { strip.classList.add('hidden'); return; }
    safe.forEach(function (rv) {
      var chip = document.createElement('span');
      chip.className = 'rival-chip' + (rv && rv.me ? ' is-me' : '');
      chip.textContent = (rv && rv.name ? String(rv.name) : 'คู่แข่ง') + ': ' + Math.round(Number(rv && rv.score) || 0).toLocaleString();
      strip.appendChild(chip);
    });
    strip.classList.remove('hidden');
  }

  function resetRivalStripCache() {
    lastRivalStripKey = '';
    var strip = $('rival-strip');
    if (strip) { strip.textContent = ''; strip.classList.add('hidden'); }
  }

  /* ── 2-Column Results & Math Review ── */
  function renderResultsReview(payload) {
    var box = $('results-review');
    if (!box) return;
    var tStats = (payload && payload.topicStats) || {};
    var mistakes = Array.isArray(payload && payload.mistakeLog) ? payload.mistakeLog : [];
    var ops = [
      { key: '+', label: 'บวก (+)', col: '#f43f5e' },
      { key: '-', label: 'ลบ (−)', col: '#38bdf8' },
      { key: '×', label: 'คูณ (×)', col: '#facc15' },
      { key: '÷', label: 'หาร (÷)', col: '#2dd4bf' },
    ];
    var barsHtml = ops.map(function (o) {
      var st = tStats[o.key] || { correct: 0, wrong: 0, total: 0 };
      var tot = Number(st.total) || ((Number(st.correct) || 0) + (Number(st.wrong) || 0));
      var cor = Number(st.correct) || 0;
      var pct = tot > 0 ? Math.round((cor / tot) * 100) : 0;
      return '<div class="op-bar-row">' +
        '<span class="op-lbl">' + o.label + '</span>' +
        '<div class="op-track"><div class="op-fill" style="width:' + pct + '%;background:' + o.col + '"></div></div>' +
        '<span class="op-num">' + (tot > 0 ? (cor + '/' + tot + ' (' + pct + '%)') : '—') + '</span>' +
      '</div>';
    }).join('');

    var totalAnswered = ops.reduce(function (acc, o) {
      var st = tStats[o.key] || {};
      return acc + (Number(st.total) || ((Number(st.correct) || 0) + (Number(st.wrong) || 0)));
    }, 0);
    var mistakesHtml = mistakes.length
      ? '<div class="mistake-wrap"><table class="mistake-table"><thead><tr><th>โจทย์</th><th>เฉลย</th><th>วิธีคิดทีละขั้น</th></tr></thead><tbody>' +
          mistakes.slice(0, 12).map(function (m) {
            return '<tr><td class="mt-q">' + esc(m.prompt) + '</td><td class="mt-a">' + esc(m.answer) + '</td><td class="mt-e">' + esc(m.explain) + '</td></tr>';
          }).join('') +
        '</tbody></table></div>'
      : (totalAnswered > 0
          ? '<div class="perfect-note">' + icon('sparkles', 'ico-xs') + ' ยอดเยี่ยมมาก! ตอบถูกครบทุกข้อในรอบนี้ ไม่มีข้อที่พลาดเลย</div>'
          : '<div class="muted">ยังไม่มีข้อมูลข้อคำถามในรอบนี้ — ลองตอบโจทย์ในสนามเพื่อวิเคราะห์จุดแข็งจุดอ่อน</div>');

    box.innerHTML =
      '<div class="rr-block"><h3>ความแม่นยำแยกตามเครื่องหมาย</h3>' + barsHtml + '</div>' +
      '<div class="rr-block"><h3>ทบทวนข้อที่พลาด (' + mistakes.length + ' ข้อ)</h3>' + mistakesHtml + '</div>';
  }

  /* ── Safe Classmate / Guest P2 Selector Renderer ── */
  function renderClassmateList(rows, myStudentId, onPick) {
    var listEl = $('p2-classmate-list');
    if (!listEl) return;
    listEl.textContent = '';
    var filtered = (Array.isArray(rows) ? rows : []).filter(function (r) {
      var rid = r && (r.id || r.studentId);
      return !myStudentId || rid !== myStudentId;
    });
    if (!filtered.length) {
      var empty = document.createElement('li');
      empty.className = 'lb-loading';
      empty.textContent = 'ไม่พบรายชื่อเพื่อนร่วมชั้น — ป้อนชื่อผู้เยือนด้านล่างได้เลย';
      listEl.appendChild(empty);
      return;
    }
    filtered.forEach(function (c) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'classmate-item';
      var avWrap = document.createElement(c.photoUrl ? 'img' : 'span');
      if (c.photoUrl) {
        avWrap.src = String(c.photoUrl);
        avWrap.alt = '';
        avWrap.className = 'cm-av';
      } else {
        avWrap.className = 'cm-init';
        avWrap.textContent = String(c.displayName || '?').charAt(0);
      }
      var info = document.createElement('span');
      info.className = 'cm-info';
      var nm = document.createElement('b');
      nm.textContent = String(c.displayName || 'เพื่อน');
      var sub = document.createElement('small');
      sub.textContent = String(c.studentCode || c.classLabel || (c.classNumber ? ('เลขที่ ' + c.classNumber) : 'เพื่อนร่วมชั้น'));
      info.append(nm, sub);
      btn.append(avWrap, info);
      btn.addEventListener('click', function () {
        onPick({
          displayName: String(c.displayName || 'ผู้เล่น 2'),
          photoUrl: c.photoUrl || null,
          studentCode: c.studentCode || null,
          id: c.id || c.studentId || null,
          isGuest: !c.studentCode,
        });
      });
      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  return {
    icon: icon,
    esc: esc,
    heroBadgeSvg: heroBadgeSvg,
    heroPortraitHtml: heroPortraitHtml,
    createHeroPortraitEl: createHeroPortraitEl,
    bindPortraitFallbacks: bindPortraitFallbacks,
    renderPauseHeroChip: renderPauseHeroChip,
    showMenuScreen: showMenuScreen,
    getMenuScreen: function () { return currentScreen; },
    goMenuBack: goMenuBack,
    openModalFocus: openModalFocus,
    closeModalFocus: closeModalFocus,
    renderHeroScreen: renderHeroScreen,
    renderStageScreen: renderStageScreen,
    setPauseTab: setPauseTab,
    renderPauseGuide: renderPauseGuide,
    setWorkshopTab: setWorkshopTab,
    computeRefundStars: computeRefundStars,
    renderWorkshop: renderWorkshop,
    updateRivalStrip: updateRivalStrip,
    resetRivalStripCache: resetRivalStripCache,
    renderResultsReview: renderResultsReview,
    renderClassmateList: renderClassmateList,
  };
})();
