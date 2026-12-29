/* vs-ui.js — Production Vampire Survivors UX/UI Module (Royal-Gothic Arcade) for Math Survivors v7.0 */
window.MathSurvivorsVsUI = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function $(id) { return document.getElementById(id); }

  /* ── 1. Arcade Screen Stack (Title -> Character Select -> Stage Select + Focus Memory) ── */
  const SCREEN_IDS = {
    title: 'screen-title',
    chars: 'screen-chars',
    stage: 'screen-stage'
  };

  let currentScreen = 'title';
  const focusReturnMap = {};
  let activeModalId = null;
  let modalReturnEl = null;

  function showMenuScreen(name, skipFocus) {
    const targetName = SCREEN_IDS[name] ? name : 'title';
    const prevName = currentScreen;
    if (prevName !== targetName && document.activeElement && document.activeElement.tagName) {
      focusReturnMap[prevName] = document.activeElement;
    }
    currentScreen = targetName;
    Object.keys(SCREEN_IDS).forEach(function (k) {
      const el = $(SCREEN_IDS[k]);
      if (el) el.classList.toggle('hidden', k !== targetName);
    });
    if (!skipFocus) {
      const activeEl = $(SCREEN_IDS[targetName]);
      if (activeEl) {
        const ret = focusReturnMap[targetName];
        if (ret && activeEl.contains(ret) && !ret.disabled) {
          try { ret.focus(); } catch (_) {}
        } else {
          const firstBtn = activeEl.querySelector('button:not([disabled]):not(.hidden), [tabindex="0"]');
          if (firstBtn) {
            try { firstBtn.focus(); } catch (_) {}
          }
        }
      }
    }
    return currentScreen;
  }

  function getMenuScreen() {
    return currentScreen;
  }

  function goMenuBack() {
    if (currentScreen === 'stage') {
      showMenuScreen('chars');
      return true;
    }
    if (currentScreen === 'chars') {
      showMenuScreen('title');
      return true;
    }
    return false;
  }

  function openModalFocus(modalId) {
    modalReturnEl = document.activeElement;
    activeModalId = modalId;
    const modal = $(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    const first = modal.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled])');
    if (first) {
      try { first.focus(); } catch (_) {}
    }
  }

  function closeModalFocus(modalId) {
    const modal = $(modalId);
    if (modal) modal.classList.add('hidden');
    if (activeModalId === modalId) activeModalId = null;
    if (modalReturnEl && document.body.contains(modalReturnEl)) {
      try { modalReturnEl.focus(); } catch (_) {}
    }
    modalReturnEl = null;
  }

  function handleFocusTrap(e) {
    if (e.key !== 'Tab' || !activeModalId) return;
    const modal = $(activeModalId);
    if (!modal || modal.classList.contains('hidden')) return;
    const list = Array.prototype.slice.call(
      modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null; });
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', handleFocusTrap);

  /* ── 2. 100vw Edge-to-Edge Top XP Bar ── */
  let lastXpVal = -1;
  let lastLvVal = -1;
  let xpPulseTimer = null;

  function renderEdgeXpBar(xp, xpNeed, level) {
    const fill = $('xp-fill');
    const txt = $('xp-text');
    const wrap = $('vs-xp-edge');
    const need = Math.max(1, Number(xpNeed) || 110);
    const cur = Math.max(0, Number(xp) || 0);
    const lv = Math.max(1, Number(level) || 1);
    const pct = Math.min(100, Math.round((cur / need) * 100));

    if (fill) fill.style.width = pct + '%';
    if (txt) txt.textContent = 'LV. ' + lv;
    if (wrap && ((lastXpVal >= 0 && cur > lastXpVal) || (lastLvVal >= 0 && lv > lastLvVal))) {
      wrap.classList.remove('xp-pulse');
      void wrap.offsetWidth;
      wrap.classList.add('xp-pulse');
      clearTimeout(xpPulseTimer);
      xpPulseTimer = setTimeout(function () {
        if (wrap) wrap.classList.remove('xp-pulse');
      }, 360);
    }
    lastXpVal = cur;
    lastLvVal = lv;
  }

  /* ── 3. Top-Left 6+6 Dual-Row Bevel Slot Matrix (Dirty-Checked) ── */
  let lastSlotHash = '';

  function normalizeWeaponSlots(snap) {
    if (Array.isArray(snap.weaponSlots) && snap.weaponSlots.length) {
      return snap.weaponSlots.slice(0, 6);
    }
    // Fallback from legacy weapons array (e.g., initial pre-boot frame)
    const out = [];
    (snap.weapons || []).forEach(function (w) {
      if (out.length >= 6) return;
      if (w.mastery || typeof w.lv === 'number' || w.lv === 'MAX') {
        const isSig = !!w.mastery;
        const lvNum = w.lv === 'MAX' ? 6 : (typeof w.lv === 'string' && w.lv.charAt(0) === 'M' ? (parseInt(w.lv.slice(1), 10) || 1) : (Number(w.lv) || 1));
        out.push({
          id: w.id || w.name,
          name: w.name || '',
          icon: w.icon || '⚔️',
          lv: lvNum,
          maxLv: isSig ? 6 : 5,
          evolved: !!w.evo || lvNum >= 6,
          isSignature: isSig
        });
      }
    });
    return out;
  }

  function normalizePassiveSlots(snap) {
    if (Array.isArray(snap.passiveSlots)) {
      return snap.passiveSlots.slice(0, 6);
    }
    const out = [];
    (snap.relics || []).forEach(function (r) {
      if (out.length >= 6) return;
      out.push({
        id: r.id || r.name,
        name: r.name || '',
        icon: r.icon || '💎',
        lv: Number(r.count) || 1,
        maxLv: 3,
        kind: 'relic'
      });
    });
    return out;
  }

  function buildPipsHtml(lv, maxLv, evolved) {
    if (evolved) {
      return '<div class="vs-slot-pips vs-pips-evo"><span class="vs-evo-star">★</span></div>';
    }
    const total = Math.max(1, Math.min(6, Number(maxLv) || 5));
    const lit = Math.max(0, Math.min(total, Number(lv) || 0));
    let html = '<div class="vs-slot-pips">';
    for (let i = 0; i < total; i++) {
      html += '<span class="vs-pip' + (i < lit ? ' on' : '') + '"></span>';
    }
    html += '</div>';
    return html;
  }

  function renderSlotRow(items, rowKind) {
    let html = '';
    for (let i = 0; i < 6; i++) {
      const slot = items[i];
      if (!slot) {
        html += '<div class="vs-slot vs-slot-empty" aria-hidden="true"></div>';
        continue;
      }
      const cls = ['vs-slot', 'vs-slot-filled'];
      if (rowKind === 'weapon') {
        if (slot.evolved) cls.push('vs-slot-evo');
        else if (slot.isSignature) cls.push('vs-slot-sig');
      } else {
        cls.push(slot.kind === 'relic' ? 'vs-slot-relic' : 'vs-slot-passive');
      }
      const titleTxt = (slot.name || '') + ' (' + (slot.evolved ? 'EVO MAX' : ('Lv.' + (slot.lv || 1))) + ')';
      html += '<div class="' + cls.join(' ') + '" title="' + esc(titleTxt) + '">' +
        '<span class="vs-slot-ico">' + esc(slot.icon || '✨') + '</span>' +
        buildPipsHtml(slot.lv, slot.maxLv, !!slot.evolved) +
      '</div>';
    }
    return html;
  }

  function renderSlotMatrix(snap) {
    const wRow = $('vs-weapon-row');
    const pRow = $('vs-passive-row');
    if (!wRow || !pRow || !snap) return;
    const wSlots = normalizeWeaponSlots(snap);
    const pSlots = normalizePassiveSlots(snap);
    const hash = JSON.stringify([wSlots, pSlots]);
    if (hash === lastSlotHash) return;
    lastSlotHash = hash;
    wRow.innerHTML = renderSlotRow(wSlots, 'weapon');
    pRow.innerHTML = renderSlotRow(pSlots, 'passive');
  }

  function resetSlotMatrixCache() {
    lastSlotHash = '';
    lastXpVal = -1;
    lastLvVal = -1;
  }

  /* ── 4. Non-Blocking Sunburst Celebration Banner (100% Zero-Pause!) ── */
  let celTimer = null;

  function triggerCelebrationBanner(cel, reduceFlash) {
    const banner = $('vs-celebration-banner');
    if (!banner || !cel || !cel.title) return;
    const iconEl = $('vs-cel-icon');
    const tagEl = $('vs-cel-tag');
    const titleEl = $('vs-cel-title');
    const subEl = $('vs-cel-sub');

    const kind = String(cel.kind || 'evo');
    const tagMap = {
      evo: '★ อาวุธวิวัฒนาการขั้นสุดยอด! ★',
      chest: '★ สมบัติบอส & วัตถุโบราณ! ★',
      boss: '★ โค่นบอสประจำองก์สำเร็จ! ★'
    };

    if (iconEl) iconEl.textContent = cel.icon || '🌟';
    if (tagEl) tagEl.textContent = tagMap[kind] || '★ รางวัลพิเศษ! ★';
    if (titleEl) titleEl.textContent = cel.title;
    if (subEl) subEl.textContent = cel.subtitle || '';

    banner.className = 'vs-cel-banner vs-cel-' + kind + (reduceFlash ? ' vs-cel-static' : '');
    void banner.offsetWidth;
    banner.classList.add('vs-cel-show');

    clearTimeout(celTimer);
    celTimer = setTimeout(function () {
      banner.classList.remove('vs-cel-show');
      banner.classList.add('hidden');
    }, 2800);
  }

  function hideCelebrationBanner() {
    clearTimeout(celTimer);
    const banner = $('vs-celebration-banner');
    if (banner) {
      banner.classList.remove('vs-cel-show');
      banner.classList.add('hidden');
    }
  }

  /* ── 5. 3-Column Tactical Pause (9 Live Stats + Grimoire Cookbook + Stage Map + Options) ── */
  let pauseTab = 'stats';

  function setPauseTab(tab) {
    pauseTab = (tab === 'grimoire' || tab === 'options') ? tab : 'stats';
    document.querySelectorAll('.vs-pause-tab').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ptab') === pauseTab);
    });
    const grid = $('vs-pause-grid');
    if (grid) grid.setAttribute('data-active-tab', pauseTab);
  }

  function renderTacticalPause(snap, heroDef, liveMinimapCanvas) {
    const DATA = window.GAME_DATA || {};
    const statsEl = $('pause-live-stats');
    const grimEl = $('pause-grimoire');
    const buildEl = $('pause-build');
    const heroChip = $('pause-hero-chip');

    if (heroChip && heroDef) {
      heroChip.textContent = heroDef.icon + ' ' + heroDef.name + ' · LV.' + (snap.level || 1);
    }

    // Left Column: 9 Live Combat Stats
    if (statsEl) {
      const ls = snap.liveStats || {};
      const hpNow = ls.hp != null ? ls.hp : (snap.hp || 0);
      const hpMax = ls.maxHp != null ? ls.maxHp : (snap.maxHp || 100);
      const barrier = ls.barrier != null ? ls.barrier : (snap.barrier || 0);
      const cdMult = typeof ls.cooldownMult === 'number' ? ls.cooldownMult : 1.0;
      const cdSign = (Number(ls.cooldownPct) || 0) >= 0 ? ('-' + Math.abs(Number(ls.cooldownPct) || 0) + '%') : ('+' + Math.abs(Number(ls.cooldownPct) || 0) + '%');
      const curseTier = Number(ls.curseTier != null ? ls.curseTier : (snap.wrongPenaltyTier || 0));

      const rows = [
        { ico: '❤️', label: 'พลังชีวิต', val: hpNow + '/' + hpMax + (barrier > 0 ? (' (+🛡️' + barrier + ')') : ''), accent: 'stat-hp' },
        { ico: '🛡️', label: 'เกราะป้องกัน', val: String(ls.armor != null ? ls.armor : 18), accent: '' },
        { ico: '👟', label: 'ความเร็ววิ่ง', val: String(ls.moveSpeed != null ? ls.moveSpeed : 167) + ' px/s', accent: '' },
        { ico: '⚔️', label: 'พลังโจมตีรวม', val: (ls.powerPct != null ? ls.powerPct : 100) + '%', accent: 'stat-gold' },
        { ico: '⭕', label: 'รัศมีสกิล', val: (ls.areaPct != null ? ls.areaPct : 100) + '%', accent: '' },
        { ico: '⏱️', label: 'คูลดาวน์', val: '×' + cdMult.toFixed(2) + ' (' + cdSign + ')', accent: 'stat-cyan' },
        { ico: '🎯', label: 'คริติคอล', val: (ls.critPct != null ? ls.critPct : 0) + '%', accent: 'stat-gold' },
        { ico: '🧲', label: 'ระยะดูดเพชร', val: (ls.pickupRadius != null ? ls.pickupRadius : 82) + ' px', accent: '' },
        { ico: '💢', label: 'คำสาปมอนอึด', val: curseTier > 0 ? ('Lv.' + curseTier + ' (+' + (curseTier * 20) + '% HP)') : 'ปกติ (Lv.0)', accent: curseTier > 0 ? 'stat-danger' : 'stat-ok' }
      ];
      statsEl.innerHTML = rows.map(function (r) {
        return '<div class="vs-stat-row">' +
          '<span class="vs-stat-lbl">' + r.ico + ' ' + esc(r.label) + '</span>' +
          '<span class="vs-stat-val ' + r.accent + '">' + esc(r.val) + '</span>' +
        '</div>';
      }).join('');
    }

    // Active Build / Relics Chips
    if (buildEl) {
      const rels = Array.isArray(snap.relics) ? snap.relics : [];
      if (rels.length) {
        buildEl.innerHTML = rels.map(function (r) {
          return '<span class="vs-mini-relic">' + esc(r.icon) + ' ' + esc(r.name) + (r.count > 1 ? ' ×' + r.count : '') + '</span>';
        }).join('');
      } else {
        buildEl.innerHTML = '<span class="vs-empty-note">ยังไม่มี Relic ในรอบนี้ (หาได้จากหีบบอส &amp; เสาปัญญา)</span>';
      }
    }

    // Center Column: Interactive Grimoire Evolution Cookbook
    if (grimEl && DATA.WEAPONS) {
      const wOwned = {};
      const pOwned = {};
      normalizeWeaponSlots(snap).forEach(function (ws) {
        if (ws && ws.id && !ws.isSignature) wOwned[ws.id] = ws;
      });
      normalizePassiveSlots(snap).forEach(function (ps) {
        if (ps && ps.id && ps.kind === 'passive') pOwned[ps.id] = ps;
      });

      const PAIR_ID_BY_ICON = { '⏱️': 'haste', '❤️': 'vitality', '🧲': 'magnet', '👟': 'boots' };
      const keys = Object.keys(DATA.WEAPONS);
      grimEl.innerHTML = keys.map(function (wid) {
        const w = DATA.WEAPONS[wid];
        const ownedW = wOwned[wid];
        const pairStr = String(w.pair || '');
        const pairIcon = pairStr.split(' ')[0] || '⏱️';
        const pairId = PAIR_ID_BY_ICON[pairIcon] || '';
        const ownedP = pairId ? pOwned[pairId] : null;
        const isEvo = !!(ownedW && ownedW.evolved);
        const isReady = !isEvo && !!(ownedW && Number(ownedW.lv) >= 5 && ownedP);
        const isActive = !!(ownedW || ownedP);

        let statusTag = '';
        let rowCls = 'vs-grim-row';
        if (isEvo) {
          rowCls += ' grim-evo';
          statusTag = '<span class="vs-grim-tag tag-evo">★ EVO!</span>';
        } else if (isReady) {
          rowCls += ' grim-ready';
          statusTag = '<span class="vs-grim-tag tag-ready">⚡ พร้อม!</span>';
        } else if (isActive) {
          rowCls += ' grim-active';
          statusTag = '<span class="vs-grim-tag tag-own">' + (ownedW ? ('Lv.' + ownedW.lv) : 'มีคู่ผสม') + '</span>';
        }

        return '<div class="' + rowCls + '">' +
          '<span class="vs-grim-cell' + (ownedW ? ' owned' : '') + '" title="' + esc(w.name) + '">' + w.icon + '</span>' +
          '<span class="vs-grim-op">+</span>' +
          '<span class="vs-grim-cell' + (ownedP ? ' owned' : '') + '" title="' + esc(pairStr) + '">' + esc(pairIcon) + '</span>' +
          '<span class="vs-grim-op">→</span>' +
          '<span class="vs-grim-res">' + esc(w.evoName || w.name) + '</span>' +
          statusTag +
        '</div>';
      }).join('');
    }

    // Center Column Bottom: Copy Live Stage Radar Canvas
    const pMap = $('pause-map-canvas');
    if (pMap && liveMinimapCanvas) {
      const pCtx = pMap.getContext('2d');
      if (pCtx) {
        pCtx.imageSmoothingEnabled = false;
        pCtx.clearRect(0, 0, pMap.width, pMap.height);
        pCtx.drawImage(liveMinimapCanvas, 0, 0, pMap.width, pMap.height);
      }
    }

    // Sync Volume % labels
    const bvEl = $('vol-bgm'), svEl = $('vol-sfx');
    if ($('vol-bgm-pct') && bvEl) $('vol-bgm-pct').textContent = bvEl.value + '%';
    if ($('vol-sfx-pct') && svEl) $('vol-sfx-pct').textContent = svEl.value + '%';

    setPauseTab(pauseTab);
  }

  /* ── 6. PowerUp Bevel Grid + Detail Inspector + 100% Free Refund ── */
  let selectedTalentId = 'max_hp';

  function getTalentCost(t, curLv) {
    return t.baseCost + curLv * t.stepCost;
  }

  function computeTotalTalentRefund(profile) {
    const DATA = window.GAME_DATA;
    if (!DATA || !Array.isArray(DATA.TALENTS)) return 0;
    const talents = (profile && profile.talents) || {};
    let total = 0;
    DATA.TALENTS.forEach(function (t) {
      const lv = Math.min(t.max, Math.max(0, Number(talents[t.id]) || 0));
      for (let i = 0; i < lv; i++) {
        total += getTalentCost(t, i);
      }
    });
    return total;
  }

  function selectTalent(talentId, profile) {
    selectedTalentId = talentId;
    renderRefundablePowerUps(profile);
  }

  function renderRefundablePowerUps(profile) {
    const DATA = window.GAME_DATA;
    const grid = $('talents-grid');
    const shardLbl = $('talents-shards');
    const inspector = $('talent-inspector');
    const refundBtn = $('btn-refund-talents');
    if (!grid || !DATA || !Array.isArray(DATA.TALENTS)) return;

    const shards = Math.max(0, Number(profile && profile.shards) || 0);
    const talents = (profile && profile.talents) || {};
    const totalRefund = computeTotalTalentRefund(profile);

    if (shardLbl) shardLbl.textContent = shards.toLocaleString() + ' 💎';
    if (refundBtn) {
      refundBtn.disabled = totalRefund <= 0;
      refundBtn.textContent = totalRefund > 0
        ? ('🔄 คืนแต้มฟรี 100% (+' + totalRefund.toLocaleString() + ' 💎)')
        : '🔄 คืนแต้มฟรี 100% (0 💎)';
    }

    if (!DATA.TALENTS.some(function (t) { return t.id === selectedTalentId; })) {
      selectedTalentId = DATA.TALENTS[0].id;
    }

    grid.innerHTML = DATA.TALENTS.map(function (t) {
      const lv = Math.min(t.max, Math.max(0, Number(talents[t.id]) || 0));
      const maxed = lv >= t.max;
      const cost = getTalentCost(t, lv);
      const canBuy = !maxed && shards >= cost;
      const isSel = t.id === selectedTalentId;
      const cls = ['vs-pu-tile'];
      if (isSel) cls.push('selected');
      if (maxed) cls.push('maxed');
      else if (canBuy) cls.push('affordable');

      let pips = '';
      for (let i = 0; i < t.max; i++) {
        pips += '<span class="vs-pu-pip' + (i < lv ? ' on' : '') + '"></span>';
      }

      return '<button type="button" class="' + cls.join(' ') + '" data-talent="' + esc(t.id) + '" onclick="window.__selectTalent(\'' + esc(t.id) + '\')">' +
        '<div class="vs-pu-top"><span class="vs-pu-ico">' + t.icon + '</span><span class="vs-pu-cost">' + (maxed ? 'MAX' : (cost + '💎')) + '</span></div>' +
        '<div class="vs-pu-name">' + esc(t.name) + '</div>' +
        '<div class="vs-pu-pips">' + pips + '</div>' +
      '</button>';
    }).join('');

    if (inspector) {
      const sel = DATA.TALENTS.find(function (t) { return t.id === selectedTalentId; }) || DATA.TALENTS[0];
      const lv = Math.min(sel.max, Math.max(0, Number(talents[sel.id]) || 0));
      const maxed = lv >= sel.max;
      const cost = getTalentCost(sel, lv);
      const canBuy = !maxed && shards >= cost;
      inspector.innerHTML =
        '<div class="vs-insp-info">' +
          '<div class="vs-insp-title">' + sel.icon + ' ' + esc(sel.name) + ' <span class="vs-insp-lv">Lv.' + lv + ' / ' + sel.max + '</span></div>' +
          '<div class="vs-insp-desc">' + esc(sel.desc) + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-gold vs-insp-buy" id="btn-buy-selected-talent" ' + (canBuy ? '' : 'disabled ') + 'onclick="window.__buyTalent(\'' + esc(sel.id) + '\')">' +
          (maxed ? '✅ อัปเต็มขั้นแล้ว' : ('💎 อัปเกรด Lv.' + (lv + 1) + ' (' + cost + ' 💎)')) +
        '</button>';
    }
  }

  /* ── 7. 2-Column Production Results DPS Ledger ── */
  function renderResultsLedger(el, snap) {
    if (!el || !snap) return;
    const DATA = window.GAME_DATA || {};
    const topicLabels = DATA.TOPIC_LABELS || {};
    const dpsList = Array.isArray(snap.dpsByWeapon) ? snap.dpsByWeapon : [];
    const topicStats = snap.topicStats && typeof snap.topicStats === 'object' ? snap.topicStats : {};
    const missedLog = Array.isArray(snap.missedLog) ? snap.missedLog.slice(0, 6) : [];
    const shards = Number(snap.shardsEarned) || 0;

    let html = '';
    if (shards > 0) {
      html += '<div class="an-shard-banner">💎 ได้รับผลึกปัญญา <b>+' + shards.toLocaleString() + ' Shards</b> (ใช้อัป PowerUp ถาวร / คืนแต้มฟรีได้ตลอด!)</div>';
    }

    html += '<div class="an-section"><div class="an-title">⚔️ ตารางพลังทำลายแยกตามอาวุธ (WEAPON DPS LEDGER)</div>';
    if (dpsList.length) {
      const maxTot = Math.max(1, Number(dpsList[0].total) || 1);
      html += '<div class="vs-dps-table">' +
        '<div class="vs-dps-head"><span>อาวุธ</span><span>สัดส่วนดาเมจ</span><span class="t-right">ดาเมจรวม</span><span class="t-right">DPS</span></div>' +
        dpsList.map(function (row, idx) {
          const tot = Number(row.total) || 0;
          const dps = Number(row.dps) || 0;
          const pct = Math.max(6, Math.round((tot / maxTot) * 100));
          return '<div class="vs-dps-tr' + (idx === 0 ? ' top-weapon' : '') + '">' +
            '<span class="dps-lbl">' + esc(row.icon) + ' ' + esc(row.name) + '</span>' +
            '<div class="dps-track"><div class="dps-fill" style="width:' + pct + '%"></div></div>' +
            '<span class="dps-num">' + tot.toLocaleString() + '</span>' +
            '<span class="dps-rate">' + dps.toLocaleString() + '/s</span>' +
          '</div>';
        }).join('') +
      '</div>';
    } else {
      html += '<div class="vs-empty-note">ยังไม่มีสถิติดาเมจในรอบนี้</div>';
    }
    html += '</div>';

    const tKeys = Object.keys(topicStats);
    if (tKeys.length) {
      html += '<div class="an-section"><div class="an-title">📊 ความแม่นยำคณิตศาสตร์รายหัวข้อ</div><div class="topic-chips">' +
        tKeys.map(function (k) {
          const st = topicStats[k] || {};
          const c = Number(st.correct) || 0;
          const w = Number(st.wrong) || 0;
          const acc = Math.round((c / Math.max(1, c + w)) * 100);
          const cls = acc >= 80 ? 'good' : (acc >= 50 ? 'mid' : 'low');
          return '<span class="topic-chip ' + cls + '">' + esc(topicLabels[k] || k) + ': ' + c + '/' + (c + w) + ' (' + acc + '%)</span>';
        }).join('') + '</div></div>';
    }

    if (missedLog.length) {
      html += '<div class="an-section"><div class="an-title">🔁 ทบทวนข้อที่พลาด (' + missedLog.length + ' ข้อ)</div><div class="missed-list">' +
        missedLog.map(function (m) {
          return '<div class="missed-item"><b>' + esc(m.prompt) + '</b> → เฉลย <span class="m-ans">' + esc(m.answer) + '</span> <span class="m-exp">(' + esc(m.explain) + ')</span></div>';
        }).join('') + '</div></div>';
    }

    el.innerHTML = html;
    el.classList.toggle('hidden', !html);
  }

  return {
    showMenuScreen: showMenuScreen,
    getMenuScreen: getMenuScreen,
    goMenuBack: goMenuBack,
    openModalFocus: openModalFocus,
    closeModalFocus: closeModalFocus,
    renderEdgeXpBar: renderEdgeXpBar,
    renderSlotMatrix: renderSlotMatrix,
    resetSlotMatrixCache: resetSlotMatrixCache,
    triggerCelebrationBanner: triggerCelebrationBanner,
    hideCelebrationBanner: hideCelebrationBanner,
    setPauseTab: setPauseTab,
    renderTacticalPause: renderTacticalPause,
    getTalentCost: getTalentCost,
    computeTotalTalentRefund: computeTotalTalentRefund,
    selectTalent: selectTalent,
    renderRefundablePowerUps: renderRefundablePowerUps,
    renderResultsLedger: renderResultsLedger
  };
})();
