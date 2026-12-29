(function () {
  'use strict';

  const DATA = window.GAME_DATA;
  const ORE_DIV = { bone: 1, scale: 2, mithril: 10, dark_matter: 20, orihalcon: 25 };

  let profile = null;
  let selection = {
    mode: 'solo',
    dungeonId: 'goblin_fort',
    colosseumRank: 0,
    advanceMode: false,
    classP1: 'warrior',
    classP2: 'archer',
    paletteP1: 'royal_blue',
    paletteP2: 'crimson_flame',
    soulId: 'flame_dragon',
    gradeFilter: 'auto',
    topicFilter: 'all',
  };
  let anvil = []; // up to 3 { id, value }
  let onLaunchCb = null;
  let onSaveCb = null;

  function defaultProfile() {
    return {
      schema_version: 1,
      bestScore: 0,
      runs: 0,
      wins: 0,
      totalSolved: 0,
      totalBossKills: 0,
      shards: 0,
      colosseumRank: 0,
      advanceUnlocked: false,
      clearedDungeons: [],
      unlockedClasses: ['warrior', 'archer', 'sorceress', 'priestess'],
      unlockedPalettes: ['royal_blue', 'crimson_flame'],
      unlockedSouls: ['flame_dragon', 'frost_golem'],
      ores: { bone: 3, scale: 2, mithril: 1, dark_matter: 0, orihalcon: 0 },
      monsterCards: {},
      equipmentBag: [],
      equippedGear: { weapon: null, armor: null, accessory: null },
      claimedCardCompletion: false,
    };
  }

  function mergeProfile(raw) {
    const base = defaultProfile();
    if (!raw || typeof raw !== 'object') return base;
    const merged = Object.assign(base, raw);
    merged.ores = Object.assign(base.ores, raw.ores || {});
    merged.monsterCards = Object.assign({}, raw.monsterCards || {});
    merged.equippedGear = Object.assign(base.equippedGear, raw.equippedGear || {});
    merged.unlockedClasses = Array.from(new Set(base.unlockedClasses.concat(raw.unlockedClasses || [])));
    merged.unlockedPalettes = Array.from(new Set(base.unlockedPalettes.concat(raw.unlockedPalettes || [])));
    merged.unlockedSouls = Array.from(new Set(base.unlockedSouls.concat(raw.unlockedSouls || [])));
    merged.clearedDungeons = Array.from(new Set(raw.clearedDungeons || []));
    merged.equipmentBag = Array.isArray(raw.equipmentBag) ? raw.equipmentBag.slice(0, 30) : [];
    return merged;
  }

  function saveNow() {
    if (typeof onSaveCb === 'function') onSaveCb(profile);
  }

  function duplicateCardCount() {
    let dup = 0;
    Object.values(profile.monsterCards || {}).forEach(function (cnt) {
      if (cnt > 1) dup += (cnt - 1);
    });
    return dup;
  }

  function spendDuplicateCards(n) {
    if (duplicateCardCount() < n) return false;
    let rem = n;
    const keys = Object.keys(profile.monsterCards || {});
    for (let i = 0; i < keys.length && rem > 0; i++) {
      const k = keys[i];
      while (profile.monsterCards[k] > 1 && rem > 0) {
        profile.monsterCards[k] -= 1;
        rem -= 1;
      }
    }
    return true;
  }

  function renderAll() {
    if (!profile) return;
    const elBest = document.getElementById('ms-best');
    const elPlays = document.getElementById('ms-plays');
    const elShards = document.getElementById('ms-shards');
    const elRank = document.getElementById('ms-rank');
    const elCards = document.getElementById('hub-card-count');
    if (elBest) elBest.textContent = String(profile.bestScore || 0);
    if (elPlays) elPlays.textContent = String(profile.runs || 0);
    if (elShards) elShards.textContent = String(profile.shards || 0);
    if (elRank) elRank.textContent = 'R' + String(profile.colosseumRank || 0);
    const uniqueCards = Object.keys(profile.monsterCards || {}).filter(function (k) { return profile.monsterCards[k] > 0; }).length;
    if (elCards) elCards.textContent = String(uniqueCards);

    // Advance NG+ toggle visibility
    const ngWrap = document.getElementById('ng-wrap');
    const chkAdv = document.getElementById('chk-advance');
    if (ngWrap) ngWrap.classList.toggle('hidden', !profile.advanceUnlocked || selection.mode === 'online' || selection.mode === 'rival');
    if (chkAdv && (!profile.advanceUnlocked || selection.mode === 'online' || selection.mode === 'rival')) {
      chkAdv.checked = false;
      selection.advanceMode = false;
    }

    renderDungeons();
    renderLoadoutSummary();
    renderClassHall();
    renderForge();
    renderCards();
    renderColosseum();
  }

  function isDungeonUnlocked(d) {
    if (d.req === 'none') return true;
    if (d.req === 'colosseum_8') return (profile.colosseumRank || 0) >= 8;
    if (d.req === 'colosseum_10') return (profile.colosseumRank || 0) >= 10;
    return true;
  }

  function renderDungeons() {
    const grid = document.getElementById('dungeon-grid');
    if (!grid) return;
    grid.innerHTML = '';
    DATA.DUNGEONS.forEach(function (d) {
      const unlocked = isDungeonUnlocked(d);
      const cleared = (profile.clearedDungeons || []).includes(d.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-card' + (selection.dungeonId === d.id ? ' selected' : '') + (unlocked ? '' : ' locked');
      btn.innerHTML =
        '<div class="pc-top"><span>' + d.icon + ' ' + d.name + (cleared ? ' ✅' : '') + '</span><span class="pc-tag">' + d.grade + ' · ' + d.mult + '</span></div>' +
        '<div class="pc-desc">' + (unlocked ? d.desc + '<br>👑 บอส: ' + d.boss : '🔒 ' + d.desc) + '</div>';
      btn.onclick = function () {
        if (!unlocked) return;
        selection.dungeonId = d.id;
        selection.colosseumRank = 0;
        renderDungeons();
        renderLoadoutSummary();
      };
      grid.appendChild(btn);
    });
  }

  function renderLoadoutSummary() {
    const el = document.getElementById('active-loadout-summary');
    if (!el) return;
    const c = DATA.CLASSES.find(function (x) { return x.id === selection.classP1; }) || DATA.CLASSES[0];
    const pal = DATA.PALETTES.find(function (x) { return x.id === selection.paletteP1; }) || DATA.PALETTES[0];
    const s = DATA.SOULS.find(function (x) { return x.id === selection.soulId; }) || DATA.SOULS[0];
    const eqCount = ['weapon', 'armor', 'accessory'].filter(function (k) { return Boolean(profile.equippedGear[k]); }).length;
    const pvpNote = (selection.mode === 'online' || selection.mode === 'rival') ? ' · ⚖️ โหมดแข่งปิดอุปกรณ์เพื่อความยุติธรรม 100%' : '';
    el.textContent = 'กำลังใช้: ' + c.icon + ' ' + c.name + ' (สี: ' + pal.name + ') · ' + s.icon + ' ' + s.name + ' · อุปกรณ์ ' + eqCount + '/3' + pvpNote;
  }

  function renderClassHall() {
    const cg = document.getElementById('class-grid');
    if (cg) {
      cg.innerHTML = '';
      DATA.CLASSES.forEach(function (c) {
        const unlocked = (profile.unlockedClasses || []).includes(c.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pick-card' + (selection.classP1 === c.id ? ' selected' : '') + (unlocked ? '' : ' locked');
        btn.innerHTML =
          '<div class="pc-top"><span>' + c.icon + ' ' + c.name + '</span><span class="pc-tag">' + (unlocked ? c.en : '🔒 ' + (c.cost || 150) + '💎') + '</span></div>' +
          '<div class="pc-desc">' + (unlocked ? c.trait + '<br><b>ชาร์จ:</b> ' + c.chargeName : c.unlockHint) + '</div>';
        btn.onclick = function () {
          if (unlocked) {
            selection.classP1 = c.id;
            renderAll();
          } else if ((profile.shards || 0) >= (c.cost || 150)) {
            profile.shards -= (c.cost || 150);
            profile.unlockedClasses.push(c.id);
            selection.classP1 = c.id;
            saveNow();
            renderAll();
          }
        };
        cg.appendChild(btn);
      });
    }

    const pg = document.getElementById('palette-grid');
    if (pg) {
      pg.innerHTML = '';
      DATA.PALETTES.forEach(function (p) {
        const unlocked = (profile.unlockedPalettes || []).includes(p.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pal-btn' + (selection.paletteP1 === p.id ? ' selected' : '') + (unlocked ? '' : ' locked');
        btn.innerHTML = '<span class="pal-swatch" style="background:' + p.primary + ';border-color:' + p.accent + '"></span><span>' + p.name + (unlocked ? '' : ' 🔒') + '</span>';
        btn.onclick = function () {
          if (!unlocked) return;
          selection.paletteP1 = p.id;
          renderAll();
        };
        pg.appendChild(btn);
      });
    }

    const sg = document.getElementById('soul-grid');
    if (sg) {
      sg.innerHTML = '';
      DATA.SOULS.forEach(function (s) {
        const unlocked = (profile.unlockedSouls || []).includes(s.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pick-card' + (selection.soulId === s.id ? ' selected' : '') + (unlocked ? '' : ' locked');
        btn.innerHTML =
          '<div class="pc-top"><span>' + s.icon + ' ' + s.name + '</span><span class="pc-tag">Lv.' + s.tier + '</span></div>' +
          '<div class="pc-desc">' + (unlocked ? s.desc : '🔒 ' + s.unlockHint) + '</div>';
        btn.onclick = function () {
          if (!unlocked) return;
          selection.soulId = s.id;
          renderAll();
        };
        sg.appendChild(btn);
      });
    }
  }

  function renderForge() {
    const invEl = document.getElementById('ore-inventory');
    if (invEl) {
      invEl.innerHTML = '';
      DATA.ORES.forEach(function (o) {
        const used = anvil.filter(function (a) { return a.id === o.id; }).length;
        const avail = Math.max(0, (profile.ores[o.id] || 0) - used);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ore-btn';
        btn.style.borderColor = o.color;
        btn.disabled = avail <= 0 || anvil.length >= 3;
        btn.textContent = o.icon + ' ' + o.en + ' (÷' + o.divisor + ') ×' + avail;
        btn.onclick = function () {
          if (avail <= 0 || anvil.length >= 3) return;
          const val = o.samples[Math.floor(Math.random() * o.samples.length)];
          anvil.push({ id: o.id, en: o.en, icon: o.icon, divisor: o.divisor, value: val });
          renderForge();
        };
        invEl.appendChild(btn);
      });
    }

    const anvilEl = document.getElementById('anvil-slots');
    if (anvilEl) {
      anvilEl.innerHTML = '';
      for (let i = 0; i < 3; i++) {
        const slot = document.createElement('div');
        slot.className = 'anvil-slot';
        if (anvil[i]) {
          const a = anvil[i];
          slot.innerHTML = '<b>' + a.icon + ' ' + a.en + '</b><br>ค่า ' + a.value + ' ÷ ' + a.divisor + ' = ?<br><small>(แตะเพื่อนำออก)</small>';
          slot.onclick = (function (idx) {
            return function () { anvil.splice(idx, 1); renderForge(); };
          })(i);
        } else {
          slot.textContent = 'ช่องแร่ที่ ' + (i + 1) + ' (ว่าง)';
        }
        anvilEl.appendChild(slot);
      }
    }

    const eqEl = document.getElementById('equipped-slots');
    if (eqEl) {
      eqEl.innerHTML = '';
      [{ k: 'weapon', n: '⚔️ อาวุธเสริม' }, { k: 'armor', n: '🛡️ เกราะธาตุ' }, { k: 'accessory', n: '💍 แหวนวิญญาณ' }].forEach(function (sl) {
        const cur = profile.equippedGear[sl.k];
        const row = document.createElement('div');
        row.className = 'gear-row';
        row.innerHTML = '<span><b>' + sl.n + ':</b> ' + (cur ? cur.name : '— ว่าง —') + '</span>' + (cur ? '<button type="button" class="btn-ghost-sm">ถอด</button>' : '');
        const b = row.querySelector('button');
        if (b) b.onclick = function () { profile.equippedGear[sl.k] = null; saveNow(); renderAll(); };
        eqEl.appendChild(row);
      });
    }

    const bagEl = document.getElementById('bag-list');
    if (bagEl) {
      bagEl.innerHTML = '';
      if (!profile.equipmentBag.length) {
        bagEl.innerHTML = '<div class="pc-desc">ยังไม่มีอุปกรณ์ในคลัง — ล่าไอเทม ? ในดันเจี้ยนหรือตีแร่ 3 ก้อนด้านซ้าย!</div>';
      } else {
        profile.equipmentBag.forEach(function (item) {
          const row = document.createElement('div');
          row.className = 'gear-row';
          row.innerHTML = '<span><b>' + item.name + '</b> <small>[' + item.slot + ' · ' + item.rarity + ']</small></span><button type="button" class="btn-trade">สวมใส่</button>';
          row.querySelector('button').onclick = function () {
            profile.equippedGear[item.slot] = item;
            saveNow();
            renderAll();
          };
          bagEl.appendChild(row);
        });
      }
    }
  }

  function executeForge() {
    const resEl = document.getElementById('forge-result');
    if (anvil.length < 3) {
      if (resEl) { resEl.textContent = '⚠️ กรุณาวางแร่ให้ครบ 3 ก้อนก่อนตีเหล็ก!'; resEl.classList.remove('hidden'); }
      return;
    }
    let grade = 0;
    const ids = [];
    const breakdown = [];
    anvil.forEach(function (a) {
      const part = Math.floor(a.value / (ORE_DIV[a.id] || 1));
      grade += part;
      ids.push(a.id);
      breakdown.push(a.value + '÷' + a.divisor + '=' + part);
      profile.ores[a.id] = Math.max(0, (profile.ores[a.id] || 0) - 1);
    });
    const userAns = parseInt((document.getElementById('forge-math-input') || {}).value, 10);
    const mathOk = userAns === grade;
    const plus = mathOk ? (1 + (grade >= 300 ? 2 : 1)) : 0;

    const sorted = ids.slice().sort().join(',');
    let slot = (document.getElementById('forge-slot-sel') || {}).value || 'weapon';
    let rarity = grade >= 500 ? 'soul_set' : (grade >= 300 ? 'rare' : (grade >= 100 ? 'magic' : 'common'));
    let name = '';
    let chaosBonus = false;
    const stats = {};
    if (sorted === 'dark_matter,mithril,orihalcon') {
      slot = 'weapon'; rarity = 'chaos'; chaosBonus = true;
      name = 'ดาบเคออสแห่งสมการ (Chaos Weapon)';
      stats.dmg_pct = 0.24; stats.crit = 0.12;
    } else if (sorted === 'orihalcon,orihalcon,orihalcon' && grade >= 500) {
      slot = 'armor'; rarity = 'soul_set';
      name = 'เกราะเซ็ตวิญญาณนิรันดร์ (Soul Set)';
      stats.hp = 42; stats.armor = 16; stats.leech = 2;
    } else {
      const baseNames = {
        weapon: ['มีดคลานทอล', 'ดาบเหล็กกล้า', 'ดาบมิธริลเรืองแสง', 'ศาสตราออร์ริฮัลคอน'],
        armor: ['เสื้อคลุมนักผจญภัย', 'เกราะเกล็ดมังกร', 'เกราะมิธริล', 'เกราะเซ็ตวิญญาณ'],
        accessory: ['แหวนทองแดง', 'จี้คริสตัลคณิต', 'แหวนรูนมิธริล', 'สร้อยวิญญาณเทวะ'],
      };
      const tier = grade >= 500 ? 3 : (grade >= 300 ? 2 : (grade >= 100 ? 1 : 0));
      const elems = ['fire', 'ice', 'thunder', 'light', 'dark'];
      const elem = elems[grade % elems.length];
      name = baseNames[slot][tier] + ' (' + elem.toUpperCase() + ')';
      stats.dmg_pct = 0.06 + tier * 0.05;
      stats.hp = 12 + tier * 10;
      stats.armor = 4 + tier * 3;
    }
    if (plus > 0) name += ' +' + plus;

    const crafted = {
      id: 'forge_' + Date.now(),
      name: name,
      slot: slot,
      rarity: rarity,
      element: chaosBonus ? 'dark' : 'light',
      plus: plus,
      stats: stats,
      power_rating: Math.round((grade + 100) * (1 + plus * 0.15)),
      chaos_bonus: chaosBonus,
    };
    profile.equipmentBag.unshift(crafted);
    profile.equipmentBag = profile.equipmentBag.slice(0, 30);
    profile.equippedGear[slot] = crafted;
    anvil = [];
    const inp = document.getElementById('forge-math-input');
    if (inp) inp.value = '';

    if (resEl) {
      resEl.innerHTML =
        '🔨 ตีเหล็กสำเร็จ! (' + breakdown.join(' + ') + ' = <b>Grade ' + grade + '</b>) → ได้รับ <b>' + crafted.name + '</b>' +
        (mathOk ? ' 🎉 คำนวณถูก รับโบนัสตีบวก +' + plus + '!' : ' (คำตอบที่ถูกคือ ' + grade + ' — ลองคำนวณรอบหน้าเพื่อรับโบนัส +1 ถึง +3!)');
      resEl.classList.remove('hidden');
    }
    if (window.KAMPAI && KAMPAI.sound && KAMPAI.sound.correct) KAMPAI.sound.correct();
    saveNow();
    renderAll();
  }

  function renderCards() {
    const grid = document.getElementById('codex-grid');
    if (!grid) return;
    grid.innerHTML = '';
    let unique = 0;
    DATA.MONSTERS.forEach(function (m) {
      const cnt = (profile.monsterCards && profile.monsterCards[m.id]) || 0;
      if (cnt > 0) unique++;
      const card = document.createElement('div');
      card.className = 'pick-card' + (cnt > 0 ? ' selected' : ' locked');
      card.innerHTML =
        '<div class="pc-top"><span>🃏 ' + m.name + '</span><span class="pc-tag">×' + cnt + '</span></div>' +
        '<div class="pc-desc">' + m.family + ' · แพ้ธาตุ: <b>' + m.weak + '</b><br>' + m.hint + '</div>';
      grid.appendChild(card);
    });
    if (unique >= 24 && !profile.claimedCardCompletion) {
      profile.claimedCardCompletion = true;
      const prize = {
        id: 'angels_abacus_necklace',
        name: 'สร้อยลูกคิดเทวทูต (ครบ 24 การ์ด) +5',
        slot: 'accessory',
        rarity: 'soul_set',
        element: 'light',
        plus: 5,
        stats: { hp: 45, dmg_pct: 0.18, soul_gain: 0.30, armor: 12 },
        power_rating: 999,
      };
      profile.equipmentBag.unshift(prize);
      profile.equippedGear.accessory = prize;
      saveNow();
    }
  }

  function handleTrade(kind) {
    const msg = document.getElementById('zavi-msg');
    let text = '';
    if (kind === 'mithril') {
      if (spendDuplicateCards(3)) { profile.ores.mithril = (profile.ores.mithril || 0) + 1; text = '✅ แลก 3 การ์ดซ้ำ → ได้รับ 💠 Mithril ×1!'; }
      else text = '⚠️ ต้องมี "การ์ดซ้ำ" อย่างน้อย 3 ใบ (เก็บซ้ำชนิดเดียวกันมากกว่า 1 ใบ)';
    } else if (kind === 'orihalcon') {
      if (spendDuplicateCards(6)) { profile.ores.orihalcon = (profile.ores.orihalcon || 0) + 1; text = '✅ แลก 6 การ์ดซ้ำ → ได้รับ 🌟 Orihalcon ×1!'; }
      else text = '⚠️ ต้องมีการ์ดซ้ำอย่างน้อย 6 ใบ';
    } else if (kind === 'palette') {
      const nextPal = DATA.PALETTES.find(function (p) { return !profile.unlockedPalettes.includes(p.id); });
      if (!nextPal) text = '🎉 ปลดล็อกครบทุก 8 พาเลตต์สีแล้ว!';
      else if (spendDuplicateCards(4)) { profile.unlockedPalettes.push(nextPal.id); text = '🎨 ปลดล็อกชุดสีใหม่: ' + nextPal.name + '!'; }
      else text = '⚠️ ต้องมีการ์ดซ้ำอย่างน้อย 4 ใบ';
    } else if (kind === 'soul') {
      const nextSoul = DATA.SOULS.find(function (s) { return s.costCards && !profile.unlockedSouls.includes(s.id); });
      if (!nextSoul) text = '🔮 ปลดล็อกแก่นวิญญาณจาก Zavi ครบแล้ว (วิญญาณ Lv.IV–V ปลดในโคลอสเซียม)';
      else if (spendDuplicateCards(6)) { profile.unlockedSouls.push(nextSoul.id); text = '🔮 ปลดล็อกวิญญาณใหม่: ' + nextSoul.name + '!'; }
      else text = '⚠️ ต้องมีการ์ดซ้ำอย่างน้อย 6 ใบ';
    }
    if (msg) { msg.textContent = text; msg.classList.remove('hidden'); }
    saveNow();
    renderAll();
  }

  function renderColosseum() {
    const grid = document.getElementById('colosseum-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const maxUnlocked = Math.min(10, (profile.colosseumRank || 0) + 1);
    DATA.COLOSSEUM.forEach(function (r) {
      const unlocked = r.rank <= maxUnlocked;
      const cleared = r.rank <= (profile.colosseumRank || 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-card' + (cleared ? ' selected' : '') + (unlocked ? '' : ' locked');
      btn.innerHTML =
        '<div class="pc-top"><span>🏟️ ' + r.name + (cleared ? ' 🏆' : '') + '</span><span class="pc-tag">' + (unlocked ? 'เข้าสู้ 90s' : '🔒 ล็อก') + '</span></div>' +
        '<div class="pc-desc">🎁 รางวัล: ' + r.reward + (r.boss ? ' · 👑 บอส: <b>' + r.boss + '</b>' : '') + '</div>';
      btn.onclick = function () {
        if (!unlocked) return;
        selection.mode = 'colosseum';
        selection.colosseumRank = r.rank;
        if (typeof onLaunchCb === 'function') onLaunchCb(getLaunchConfig());
      };
      grid.appendChild(btn);
    });
  }

  function getLaunchConfig() {
    return Object.assign({}, selection, {
      equippedGear: profile ? profile.equippedGear : {},
    });
  }

  function applyRunRewards(res) {
    if (!profile || !res) return;
    profile.runs = (profile.runs || 0) + 1;
    if (res.won) profile.wins = (profile.wins || 0) + 1;
    profile.bestScore = Math.max(profile.bestScore || 0, res.score || 0);
    profile.totalSolved = (profile.totalSolved || 0) + (res.solved || 0);
    profile.totalBossKills = (profile.totalBossKills || 0) + (res.bossKills || 0);
    profile.shards = (profile.shards || 0) + (res.shardsEarned || 0);

    // Add ores & cards
    const oe = res.oresEarned || {};
    Object.keys(oe).forEach(function (k) { profile.ores[k] = (profile.ores[k] || 0) + (oe[k] || 0); });
    const ce = res.cardsEarned || {};
    Object.keys(ce).forEach(function (k) { profile.monsterCards[k] = (profile.monsterCards[k] || 0) + (ce[k] || 0); });
    (res.appraisedEarned || []).forEach(function (it) {
      profile.equipmentBag.unshift(it);
    });
    profile.equipmentBag = profile.equipmentBag.slice(0, 30);

    // Progression unlocks!
    if (res.won) {
      if (res.colosseumRank > 0) {
        profile.colosseumRank = Math.max(profile.colosseumRank || 0, res.colosseumRank);
        if (res.colosseumRank >= 3 && !profile.unlockedClasses.includes('brawler')) profile.unlockedClasses.push('brawler');
        if (res.colosseumRank >= 6 && !profile.unlockedSouls.includes('venom_hydra')) profile.unlockedSouls.push('venom_hydra');
        if (res.colosseumRank >= 10 && !profile.unlockedSouls.includes('chaos_equation')) profile.unlockedSouls.push('chaos_equation');
      } else if (res.dungeonId) {
        if (!profile.clearedDungeons.includes(res.dungeonId)) profile.clearedDungeons.push(res.dungeonId);
        if (res.dungeonId === 'goblin_fort' && !profile.unlockedClasses.includes('dragonute')) profile.unlockedClasses.push('dragonute');
        if (res.dungeonId === 'giants_graveyard') {
          if (!profile.unlockedClasses.includes('ninja')) profile.unlockedClasses.push('ninja');
          if (!profile.unlockedSouls.includes('light_arbiter')) profile.unlockedSouls.push('light_arbiter');
        }
        if (res.dungeonId === 'pirate_ship' && !profile.unlockedSouls.includes('thunder_raijin')) profile.unlockedSouls.push('thunder_raijin');
        if (res.dungeonId === 'chaos_citadel') {
          profile.advanceUnlocked = true;
          if (!profile.unlockedClasses.includes('dark_wizard')) profile.unlockedClasses.push('dark_wizard');
          if (!profile.unlockedSouls.includes('chaos_equation')) profile.unlockedSouls.push('chaos_equation');
        }
      }
    }
    saveNow();
    renderAll();
  }

  function wireDom() {
    document.querySelectorAll('.hub-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-hub');
        document.querySelectorAll('.hub-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
        document.querySelectorAll('.hub-section').forEach(function (sec) {
          sec.classList.toggle('hidden', sec.id !== 'tab-' + target);
        });
      });
    });

    document.querySelectorAll('.mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selection.mode = btn.getAttribute('data-mode') || 'solo';
        selection.colosseumRank = 0;
        document.querySelectorAll('.mode-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderAll();
      });
    });

    const selG = document.getElementById('sel-grade');
    if (selG) selG.onchange = function () { selection.gradeFilter = selG.value; };
    const selT = document.getElementById('sel-topic');
    if (selT) selT.onchange = function () { selection.topicFilter = selT.value; };
    const chkA = document.getElementById('chk-advance');
    if (chkA) chkA.onchange = function () { selection.advanceMode = chkA.checked; };

    const forgeBtn = document.getElementById('forge-btn');
    if (forgeBtn) forgeBtn.onclick = executeForge;

    document.querySelectorAll('.btn-trade').forEach(function (b) {
      b.addEventListener('click', function () { handleTrade(b.getAttribute('data-trade')); });
    });
  }

  window.KlantolHub = {
    init: function (initialProfile, onLaunch, onSave) {
      profile = mergeProfile(initialProfile);
      onLaunchCb = onLaunch;
      onSaveCb = onSave;
      wireDom();
      renderAll();
    },
    setProfile: function (raw) {
      profile = mergeProfile(raw);
      renderAll();
    },
    getProfile: function () { return profile; },
    getLaunchConfig: getLaunchConfig,
    applyRunRewards: applyRunRewards,
    renderAll: renderAll,
  };
})();
