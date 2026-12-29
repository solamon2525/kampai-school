/* codex-ui.js — Bestiary Codex, 10-Node Meta-Talent Tree & Post-Run Analytics UI for Math Survivors v6.0 */
window.MathSurvivorsCodex = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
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
          '<div class="cx-head"><span class="cx-ico">' + m.icon + '</span><div><div class="cx-name">' + esc(m.name) + '</div><div class="cx-sub">' + esc(m.family) + ' · สัญลักษณ์ ' + esc(m.tag) + '</div></div><span class="cx-kills">' + (kills > 0 ? ('กำจัด ' + kills) : 'ยังไม่พบ') + '</span></div>' +
          '<div class="cx-tip">💡 ' + esc(m.tip) + '</div>' +
        '</div>';
      }).join('') + '</div>';
    } else if (activeTab === 'bosses') {
      body.innerHTML =
        '<h4 class="cx-sec-title">👑 4 บอสหลายเฟส (Phase 2 กางเกราะสมการ)</h4>' +
        '<div class="codex-grid">' + DATA.BOSSES.map(function (b) {
          const kills = Number(bestiary[b.id]) || 0;
          return '<div class="codex-card boss-card' + (kills > 0 ? ' discovered' : '') + '">' +
            '<div class="cx-head"><span class="cx-ico">' + b.icon + '</span><div><div class="cx-name">' + esc(b.name) + '</div><div class="cx-sub">องก์ ' + b.act + '</div></div><span class="cx-kills">' + (kills > 0 ? ('โค่น ' + kills + ' ครั้ง') : 'ยังไม่โค่น') + '</span></div>' +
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
      body.innerHTML = '<div class="codex-grid">' + keys.map(function (k) {
        const w = DATA.WEAPONS[k];
        return '<div class="codex-card discovered">' +
          '<div class="cx-head"><span class="cx-ico">' + w.icon + '</span><div><div class="cx-name">' + esc(w.name) + '</div><div class="cx-sub">คู่ผสม: ' + esc(w.pair || '-') + '</div></div></div>' +
          '<div class="cx-tip">🌟 วิวัฒนาการ: <b>' + esc(w.evoName || '') + '</b><br>' + esc((w.desc && w.desc[0]) || '') + '</div>' +
        '</div>';
      }).join('') + '</div>';
    }
  }

  function openCodex(profile, tab) {
    if (tab) activeTab = tab;
    renderCodexBody(profile);
    const modal = document.getElementById('codex-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeCodex() {
    const modal = document.getElementById('codex-modal');
    if (modal) modal.classList.add('hidden');
  }

  function switchCodexTab(tab, profile) {
    activeTab = tab;
    renderCodexBody(profile);
  }

  function getTalentCost(t, curLv) {
    return t.baseCost + curLv * t.stepCost;
  }

  function renderTalents(profile) {
    const DATA = window.GAME_DATA;
    const grid = document.getElementById('talents-grid');
    const shardLbl = document.getElementById('talents-shards');
    if (!grid || !DATA) return;
    const shards = Math.max(0, Number(profile && profile.shards) || 0);
    const talents = (profile && profile.talents) || {};
    if (shardLbl) shardLbl.textContent = shards.toLocaleString() + ' 💎';

    grid.innerHTML = DATA.TALENTS.map(function (t) {
      const lv = Math.min(t.max, Math.max(0, Number(talents[t.id]) || 0));
      const maxed = lv >= t.max;
      const cost = getTalentCost(t, lv);
      const canBuy = !maxed && shards >= cost;
      return '<div class="talent-card' + (maxed ? ' maxed' : '') + '">' +
        '<div class="tl-head"><span class="tl-ico">' + t.icon + '</span><div><div class="tl-name">' + esc(t.name) + '</div><div class="tl-lv">Lv.' + lv + ' / ' + t.max + '</div></div></div>' +
        '<div class="tl-desc">' + esc(t.desc) + '</div>' +
        '<div class="tl-pips">' + Array.from({ length: t.max }).map(function (_, i) {
          return '<span class="tl-pip' + (i < lv ? ' on' : '') + '"></span>';
        }).join('') + '</div>' +
        '<button type="button" class="tl-buy-btn" ' + (canBuy ? '' : 'disabled ') + 'onclick="window.__buyTalent(\'' + esc(t.id) + '\')">' +
          (maxed ? '✅ เต็มขั้น' : ('💎 อัปเกรด (' + cost + ')')) +
        '</button>' +
      '</div>';
    }).join('');
  }

  function openTalents(profile) {
    renderTalents(profile);
    const modal = document.getElementById('talents-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeTalents() {
    const modal = document.getElementById('talents-modal');
    if (modal) modal.classList.add('hidden');
  }

  function renderPostRunAnalytics(el, snap) {
    if (!el || !snap) return;
    const DATA = window.GAME_DATA || {};
    const topicLabels = DATA.TOPIC_LABELS || {};
    const dpsList = Array.isArray(snap.dpsByWeapon) ? snap.dpsByWeapon.slice(0, 5) : [];
    const topicStats = snap.topicStats && typeof snap.topicStats === 'object' ? snap.topicStats : {};
    const missedLog = Array.isArray(snap.missedLog) ? snap.missedLog.slice(0, 6) : [];
    const shards = Number(snap.shardsEarned) || 0;

    let html = '';
    if (shards > 0) {
      html += '<div class="an-shard-banner">💎 ได้รับผลึกปัญญา <b>+' + shards.toLocaleString() + ' Shards</b> (ใช้อัปเกรด Talent ถาวร!)</div>';
    }

    if (dpsList.length) {
      const maxTot = Math.max(1, Number(dpsList[0].total) || 1);
      html += '<div class="an-section"><div class="an-title">⚔️ สถิติพลังทำลายแยกตามอาวุธ (DPS)</div>' +
        dpsList.map(function (row) {
          const pct = Math.max(6, Math.round(((Number(row.total) || 0) / maxTot) * 100));
          return '<div class="dps-row">' +
            '<span class="dps-lbl">' + esc(row.icon) + ' ' + esc(row.name) + '</span>' +
            '<div class="dps-track"><div class="dps-fill" style="width:' + pct + '%"></div></div>' +
            '<span class="dps-val">' + Number(row.total || 0).toLocaleString() + ' (' + Number(row.dps || 0) + '/s)</span>' +
          '</div>';
        }).join('') + '</div>';
    }

    const tKeys = Object.keys(topicStats);
    if (tKeys.length) {
      html += '<div class="an-section"><div class="an-title">📊 ความแม่นยำคณิตศาสตร์รายหัวข้อ</div><div class="topic-chips">' +
        tKeys.map(function (k) {
          const st = topicStats[k] || {};
          const c = Number(st.correct) || 0, w = Number(st.wrong) || 0;
          const acc = Math.round((c / Math.max(1, c + w)) * 100);
          const cls = acc >= 80 ? 'good' : (acc >= 50 ? 'mid' : 'low');
          return '<span class="topic-chip ' + cls + '">' + esc(topicLabels[k] || k) + ': ' + c + '/' + (c + w) + ' (' + acc + '%)</span>';
        }).join('') + '</div></div>';
    }

    if (missedLog.length) {
      html += '<div class="an-section"><div class="an-title">🔁 ทบทวนข้อที่ตอบผิด (' + missedLog.length + ' ข้อ)</div><div class="missed-list">' +
        missedLog.map(function (m) {
          return '<div class="missed-item"><b>' + esc(m.prompt) + '</b> → เฉลย <span class="m-ans">' + esc(m.answer) + '</span> <span class="m-exp">(' + esc(m.explain) + ')</span></div>';
        }).join('') + '</div></div>';
    }

    el.innerHTML = html;
    el.classList.toggle('hidden', !html);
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
