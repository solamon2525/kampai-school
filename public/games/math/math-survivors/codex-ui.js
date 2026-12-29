/* codex-ui.js — Bestiary, Grimoire & PowerUp Wrapper for Math Survivors v7.0 */
window.MathSurvivorsCodex = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  const CODEX_PORTRAITS = {
    slime: 'assets/portraits/slime.png',
    mitosis_slime: 'assets/portraits/mitosis_slime.png',
    swarm_wasp: 'assets/portraits/swarm_wasp.png',
    orbit_spinner: 'assets/portraits/orbit_spinner.png',
    boss_slime_king: 'assets/portraits/boss_slime_king.png'
  };

  function iconOrPortrait(id, fallbackIcon, name) {
    if (CODEX_PORTRAITS[id]) {
      return '<img class="cx-portrait" src="' + CODEX_PORTRAITS[id] + '" alt="' + esc(name) + '">';
    }
    return '<span class="cx-ico">' + fallbackIcon + '</span>';
  }

  let activeTab = 'monsters';

  function renderCodexBody(profile) {
    const DATA = window.GAME_DATA;
    const body = document.getElementById('codex-body');
    const prog = document.getElementById('codex-progress');
    if (!body || !DATA) return;

    const bestiary = (profile && profile.bestiary) || {};
    const discoveredMonsters = DATA.MONSTERS.filter(function (m) { return (bestiary[m.id] || 0) > 0; }).length;
    const discoveredBosses = DATA.BOSSES.filter(function (b) { return (bestiary[b.id] || 0) > 0; }).length;
    if (prog) {
      prog.textContent = 'ค้นพบมอนสเตอร์ ' + discoveredMonsters + '/' + DATA.MONSTERS.length +
        ' · บอส ' + discoveredBosses + '/' + DATA.BOSSES.length;
    }

    document.querySelectorAll('.codex-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTab);
    });

    if (activeTab === 'monsters') {
      body.innerHTML = '<div class="codex-grid">' + DATA.MONSTERS.map(function (m) {
        const kills = Number(bestiary[m.id]) || 0;
        return '<div class="codex-card' + (kills > 0 ? ' discovered' : '') + '">' +
          '<div class="cx-head">' + iconOrPortrait(m.id, m.icon, m.name) + '<div><div class="cx-name">' + esc(m.name) + '</div><div class="cx-sub">' + esc(m.family) + ' · สัญลักษณ์ ' + esc(m.tag) + '</div></div><span class="cx-kills">' + (kills > 0 ? ('กำจัด ' + kills) : 'ยังไม่พบ') + '</span></div>' +
          '<div class="cx-tip">💡 ' + esc(m.tip) + '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else if (activeTab === 'bosses') {
      body.innerHTML =
        '<h4 class="cx-sec-title">👑 4 บอสหลายเฟส (Phase 2 กางเกราะสมการ)</h4>' +
        '<div class="codex-grid">' + DATA.BOSSES.map(function (b) {
          const kills = Number(bestiary[b.id]) || 0;
          return '<div class="codex-card boss-card' + (kills > 0 ? ' discovered' : '') + '">' +
            '<div class="cx-head">' + iconOrPortrait(b.id, b.icon, b.name) + '<div><div class="cx-name">' + esc(b.name) + '</div><div class="cx-sub">องก์ ' + b.act + '</div></div><span class="cx-kills">' + (kills > 0 ? ('โค่น ' + kills + ' ครั้ง') : 'ยังไม่โค่น') + '</span></div>' +
            '<div class="cx-tip">⚔️ ' + esc(b.tip) + '</div>' +
          '</div>';
        }).join('') + '</div>' +
        '<h4 class="cx-sec-title">✨ 6 Elite Affix (มอนสเตอร์มีออร่าพิเศษ)</h4>' +
        '<div class="codex-grid">' + DATA.AFFIXES.map(function (a) {
          return '<div class="codex-card discovered" style="border-color:' + esc(a.color) + '">' +
            '<div class="cx-head"><span class="cx-ico">' + a.icon + '</span><div><div class="cx-name">' + esc(a.name) + '</div><div class="cx-sub">Elite Affix</div></div></div>' +
            '<div class="cx-tip">' + esc(a.desc) + '</div>' +
          '</div>';
        }).join('') + '</div>';
    } else if (activeTab === 'relics') {
      const seen = Array.isArray(profile && profile.relicsSeen) ? profile.relicsSeen : [];
      body.innerHTML = '<div class="codex-grid">' + DATA.RELICS.map(function (r) {
        const isSeen = seen.indexOf(r.id) !== -1;
        return '<div class="codex-card rarity-' + esc(r.rarity) + (isSeen ? ' discovered' : '') + '">' +
          '<div class="cx-head"><span class="cx-ico">' + r.icon + '</span><div><div class="cx-name">' + esc(r.name) + '</div><div class="cx-sub">' + esc(r.rarity.toUpperCase()) + '</div></div><span class="cx-kills">' + (isSeen ? '✅ เคยได้รับ' : 'หีบ/เสาศิลา') + '</span></div>' +
          '<div class="cx-tip">' + esc(r.desc) + '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else {
      const keys = Object.keys(DATA.WEAPONS || {});
      body.innerHTML =
        '<div class="vs-codex-evo-note">📖 อัปอาวุธถึง <b>Lv.5</b> + ถือไอเทมคู่ผสมอย่างน้อย <b>Lv.1</b> เพื่อปลดล็อกอาวุธวิวัฒนาการระดับทอง!</div>' +
        '<div class="codex-grid">' + keys.map(function (k) {
          const w = DATA.WEAPONS[k];
          return '<div class="codex-card discovered evo-recipe-card">' +
            '<div class="cx-head"><span class="cx-ico">' + w.icon + '</span><div><div class="cx-name">' + esc(w.name) + '</div><div class="cx-sub">คู่ผสม: ' + esc(w.pair || '-') + '</div></div></div>' +
            '<div class="cx-tip">🌟 วิวัฒนาการ: <b class="cx-evo-name">' + esc(w.evoName || '') + '</b><br>' + esc((w.desc && w.desc[0]) || '') + '</div>' +
          '</div>';
        }).join('') + '</div>';
    }
  }

  function openCodex(profile, tab) {
    if (tab) activeTab = tab;
    renderCodexBody(profile);
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.openModalFocus) {
      window.MathSurvivorsVsUI.openModalFocus('codex-modal');
    } else {
      const modal = document.getElementById('codex-modal');
      if (modal) modal.classList.remove('hidden');
    }
  }

  function closeCodex() {
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.closeModalFocus) {
      window.MathSurvivorsVsUI.closeModalFocus('codex-modal');
    } else {
      const modal = document.getElementById('codex-modal');
      if (modal) modal.classList.add('hidden');
    }
  }

  function switchCodexTab(tab, profile) {
    activeTab = tab;
    renderCodexBody(profile);
  }

  function getTalentCost(t, curLv) {
    return t.baseCost + curLv * t.stepCost;
  }

  function renderTalents(profile) {
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.renderRefundablePowerUps) {
      window.MathSurvivorsVsUI.renderRefundablePowerUps(profile);
    }
  }

  function openTalents(profile) {
    renderTalents(profile);
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.openModalFocus) {
      window.MathSurvivorsVsUI.openModalFocus('talents-modal');
    } else {
      const modal = document.getElementById('talents-modal');
      if (modal) modal.classList.remove('hidden');
    }
  }

  function closeTalents() {
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.closeModalFocus) {
      window.MathSurvivorsVsUI.closeModalFocus('talents-modal');
    } else {
      const modal = document.getElementById('talents-modal');
      if (modal) modal.classList.add('hidden');
    }
  }

  function renderPostRunAnalytics(el, snap) {
    if (window.MathSurvivorsVsUI && window.MathSurvivorsVsUI.renderResultsLedger) {
      window.MathSurvivorsVsUI.renderResultsLedger(el, snap);
    }
  }

  return {
    openCodex: openCodex,
    closeCodex: closeCodex,
    switchCodexTab: switchCodexTab,
    openTalents: openTalents,
    closeTalents: closeTalents,
    renderTalents: renderTalents,
    getTalentCost: getTalentCost,
    renderPostRunAnalytics: renderPostRunAnalytics
  };
})();
