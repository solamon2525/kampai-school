class_name MonsterSprites
extends RefCounted
## Modular pixel-art sprite blueprints for all 18 Math Survivors v5 monsters,
## 4 unique multi-phase bosses, new weapons, shrines, and Biome 4 props.
## Built once and cached in PixelArt._cache for near-zero .pck overhead.

static func _grid(rows: Array[String], pal: Dictionary, px_scale: int = 2) -> ImageTexture:
	var h: int = rows.size()
	var w: int = rows[0].length()
	var pad: int = px_scale
	var img := Image.create_empty(w * px_scale + pad * 2, h * px_scale + pad * 2, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y: int in range(h):
		var row: String = rows[y]
		for x: int in range(mini(w, row.length())):
			var ch: String = row[x]
			if not pal.has(ch):
				continue
			var col: Color = pal[ch] as Color
			for dy: int in range(px_scale):
				for dx: int in range(px_scale):
					img.set_pixel(pad + x * px_scale + dx, pad + y * px_scale + dy, col)
	return ImageTexture.create_from_image(img)

static func build_texture(key: String) -> ImageTexture:
	match key:
		# ── 1. Mitosis Slime (÷2 dual-core teal jelly) ──
		"mitosis_0":
			var p := {"K": Color("#0f172a"), "T": Color("#14b8a6"), "L": Color("#99f6e4"), "D": Color("#0f766e"), "W": Color("#ffffff")}
			return _grid(["..KKKK..KKKK..",".KTTTTKKTTTTK.","KTLWWTTTTWWLTK","KTTWKTTTTWKTTK","KTTTTTDDTTTTTK","KTTDDDDDDDDTTK",".KKKKKKKKKKKK."], p, 2)
		"mitosis_1":
			var p2 := {"K": Color("#0f172a"), "T": Color("#14b8a6"), "L": Color("#99f6e4"), "D": Color("#0f766e"), "W": Color("#ffffff")}
			return _grid(["..............",".KKKKK..KKKKK.","KTLWWK..KWWLTK","KTTWKTKKTKWTTK","KTTTTTDDTTTTTK",".KDDDDDDDDDDK.","..KKKKKKKKKK.."], p2, 2)

		# ── 2. Swarm Wasp (×2 fast striped wasp) ──
		"wasp_0":
			var wp := {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#e0f2fe"), "R": Color("#ef4444")}
			return _grid(["..WW......WW..",".WKKW....WKKW.","..KKYYYYYYKK..",".KYRYYKKYYRYK.","..KYYKKKKYYK..","...KKYYYYKK...",".....KKKK....."], wp, 2)
		"wasp_1":
			var wp2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#e0f2fe"), "R": Color("#ef4444")}
			return _grid(["..............","..KKYYYYYYKK..",".KYRYYKKYYRYK.",".WKKYYKKYYKKW.","..WWKYYYYKWW..",".....KKKK.....",".............."], wp2, 2)

		# ── 3. Bull Charger (× horned fiery ram) ──
		"bull_0":
			var bp := {"K": Color("#0f172a"), "O": Color("#f97316"), "D": Color("#9a3412"), "W": Color("#fef3c7"), "R": Color("#ef4444"), "Y": Color("#facc15")}
			return _grid(["WW..........WW","KWWK.KKKK.KWWK",".KKOOOOOOOOOKK","..KOOYOOOYOOK.","..KOOROOOROOK.",".KDOOOOOOOODK.","KDDODDDDDDODDK",".KK.KDDDDK.KK.","...KDDK.KDDK..","...KKK...KKK.."], bp, 2)
		"bull_1":
			var bp2 := {"K": Color("#0f172a"), "O": Color("#f97316"), "D": Color("#9a3412"), "W": Color("#fef3c7"), "R": Color("#ef4444"), "Y": Color("#facc15")}
			return _grid(["..............","WW..........WW","KWWK.KKKK.KWWK",".KKOOOOOOOOOKK","..KOOYOOOYOOK.","..KOOROOOROOK.",".KDOOOOOOOODK.",".KKDDDDDDDDKK.","..KDDK...KDDK.","..KKK.....KKK."], bp2, 2)

		# ── 4. Hex Mage (−x hooded caster) ──
		"hex_mage_0":
			var mp := {"K": Color("#0f172a"), "P": Color("#9333ea"), "L": Color("#d8b4fe"), "D": Color("#581c87"), "Y": Color("#fde047"), "C": Color("#e879f9")}
			return _grid([".....KKKK.....","....KPPPPK....","...KPPPLPPK...","..KPPPPPPPPK..",".KDDKKKKKKDDK.","..KKYYKKYYKK..","..KDPPPPPPDK..",".KDDPCCCCPDDK.","..KDDDDDDDDK..","...KK....KK..."], mp, 2)
		"hex_mage_1":
			var mp2 := {"K": Color("#0f172a"), "P": Color("#9333ea"), "L": Color("#d8b4fe"), "D": Color("#581c87"), "Y": Color("#fde047"), "C": Color("#e879f9")}
			return _grid(["....KKKK......","...KPPPPK.....","..KPPPLPPK.CC.",".KPPPPPPPPKCY.","KDDKKKKKKDDK..",".KKYYKKYYKK...",".KDPPPPPPDK...",".KDDDDDDDDK...","..KDDK..KDDK..","..KKK....KKK.."], mp2, 2)

		# ── 5. Mortar Beetle (½ armored artillery bug) ──
		"mortar_0":
			var mb := {"K": Color("#0f172a"), "R": Color("#e11d48"), "L": Color("#fda4af"), "D": Color("#881337"), "G": Color("#475569"), "Y": Color("#facc15")}
			return _grid(["....KGGGGK....","...KGYYYYGK...",".KKKRRRRRRKKK.","KRRLLRRRRLLRRK","KRRRRRRRRRRRRK","KDDDDDDDDDDDDK",".KK.KDDDDK.KK.","KDDK......KDDK",".KK........KK."], mb, 2)
		"mortar_1":
			var mb2 := {"K": Color("#0f172a"), "R": Color("#e11d48"), "L": Color("#fda4af"), "D": Color("#881337"), "G": Color("#475569"), "Y": Color("#facc15")}
			return _grid(["....KYYYYK....","...KGGGGGGK...",".KKKRRRRRRKKK.","KRRLLRRRRLLRRK","KRRRRRRRRRRRRK","KDDDDDDDDDDDDK","..KDDK..KDDK..","..KKK....KKK..",".............."], mb2, 2)

		# ── 6. Prism Sniper (90° floating cyan crystal eye) ──
		"sniper_0":
			var sp := {"K": Color("#0f172a"), "C": Color("#06b6d4"), "L": Color("#a5f3fc"), "D": Color("#155e75"), "R": Color("#f43f5e"), "W": Color("#ffffff")}
			return _grid([".....KK.....","....KLLK....","...KLCCLK...","..KCCWWCCK..",".KCCWRRWCCK.","KCCWWCCWWCCK",".KDDCCCCDDK.","..KDDDDDDK..","...KDDDDK...","....KKKK...."], sp, 2)
		"sniper_1":
			var sp2 := {"K": Color("#0f172a"), "C": Color("#06b6d4"), "L": Color("#a5f3fc"), "D": Color("#155e75"), "R": Color("#f43f5e"), "W": Color("#ffffff")}
			return _grid(["............",".....KK.....","....KLLK....","...KLCCLK...","..KCCRRCCK..",".KCCWRRWCCK.","..KCCRRCCK..","...KDDDDK...","....KKKK....","............"], sp2, 2)

		# ── 7. Rune Priest (+HP emerald healer) ──
		"priest_0":
			var pr := {"K": Color("#0f172a"), "G": Color("#22c55e"), "L": Color("#bbf7d0"), "D": Color("#166534"), "W": Color("#ffffff"), "Y": Color("#fde047")}
			return _grid(["....KYYYYK....","...KYWWWWYK...","..KKGGGGGGKK..","..KGGWGGWGGK..","..KGGGGGGGGK..",".KGGWWGGWWGGK.",".KGGWWWWWWGGK.","..KDDDDDDDDK..","...KDDKKDDK...","...KKK..KKK..."], pr, 2)
		"priest_1":
			var pr2 := {"K": Color("#0f172a"), "G": Color("#22c55e"), "L": Color("#bbf7d0"), "D": Color("#166534"), "W": Color("#ffffff"), "Y": Color("#fde047")}
			return _grid(["....WYYYYW....","...KYWWWWYK...","..KKGGGGGGKK..","..KGGWGGWGGK..",".KGGWWWWWWGGK.",".KGGGGGGGGGGK.","..KDDDDDDDDK..","..KDDK..KDDK..","..KKK....KKK..",".............."], pr2, 2)

		# ── 8. Summoner Lich (∑ crowned skull necromancer) ──
		"lich_0":
			var lc := {"K": Color("#0f172a"), "I": Color("#6366f1"), "L": Color("#c7d2fe"), "D": Color("#312e81"), "W": Color("#f8fafc"), "C": Color("#38bdf8")}
			return _grid(["..K..KKKK..K..",".KIKKIIIIKKIK.","..KKWWWWWWKK..","..KWCKWWKCWK..","..KWWKKKKWWK..",".KDIIIIIIIIIDK","KDDIIILLIIIDDK",".KDDDDDDDDDDK.","..KDDK..KDDK..","..KKK....KKK.."], lc, 2)
		"lich_1":
			var lc2 := {"K": Color("#0f172a"), "I": Color("#6366f1"), "L": Color("#c7d2fe"), "D": Color("#312e81"), "W": Color("#f8fafc"), "C": Color("#38bdf8")}
			return _grid([".CC..KKKK..CC.",".KIKKIIIIKKIK.","..KKWWWWWWKK..","..KWCKWWKCWK..","..KWWKKKKWWK..",".KDIIIIIIIIIDK",".KDDIILLIIIDK.","..KDDDDDDDDK..","...KDDKKDDK...","...KKK..KKK..."], lc2, 2)

		# ── 9. Boom Imp (×0 volatile bomb goblin) ──
		"imp_0":
			var im := {"K": Color("#0f172a"), "O": Color("#fb923c"), "R": Color("#dc2626"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid([".....WY.....","....K..K....","..KKKKKKKK..",".KRRRRRRRRK.","KRROORROORRK","KRRWYRRWYRRK","KRRRRRRRRRRK",".KOOOOOOOOK.","..KRRKKRRK..","..KKK..KKK.."], im, 2)
		"imp_1":
			var im2 := {"K": Color("#0f172a"), "O": Color("#fb923c"), "R": Color("#dc2626"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid(["....YWY.....","....K..K....",".KKKKKKKKKK.","KRRRRRRRRRRK","KRYYYYYYYYRK","KRRYWRRYWRRK","KRRRRRRRRRRK",".KOOOOOOOOK.",".KRRK..KRRK.",".KKK....KKK."], im2, 2)

		# ── 10. Phase Wraith (? floating phantom) ──
		"wraith_0":
			var wr := {"K": Color("#0f172a"), "M": Color("#d946ef"), "L": Color("#f5d0fe"), "D": Color("#701a75"), "W": Color("#ffffff")}
			return _grid(["...KKKKKK...","..KMMMMMMK..",".KMLMMMMMLK.","KMMWWMMWWMMK","KMMMMMMMMMMK","KDDMMMMMMDDK",".KDDMMMMDDK.",".KDMKMMKMDK.","..KK.KK.KK..","............"], wr, 2)
		"wraith_1":
			var wr2 := {"K": Color("#0f172a"), "M": Color("#d946ef"), "L": Color("#f5d0fe"), "D": Color("#701a75"), "W": Color("#ffffff")}
			return _grid(["............","...KKKKKK...","..KMMMMMMK..",".KMLMMMMMLK.","KMMWWMMWWMMK","KMMMMMMMMMMK",".KDDMMMMDDK.","..KDMKKMDK..","...KK..KK...","............"], wr2, 2)

		# ── 11. Frost Wisp (❄️ icy spirit) ──
		"wisp_0":
			var fw := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "L": Color("#e0f2fe"), "B": Color("#0284c7"), "W": Color("#ffffff")}
			return _grid(["....KKKK....","..KKLLLLKK..",".KLLCCCCLLK.","KLCWWCCWWCLK","KCCCCCCCCCCK",".KBBCCCCBBK.","..KBBBBBBK..","...KBKKBK...","....K..K...."], fw, 2)
		"wisp_1":
			var fw2 := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "L": Color("#e0f2fe"), "B": Color("#0284c7"), "W": Color("#ffffff")}
			return _grid(["....L..L....","..KKLLLLKK..",".KLLCCCCLLK.","KLCWWCCWWCLK","KCCCCCCCCCCK",".KBBCCCCBBK.","..KBBKKBBK..","...KK..KK...","............"], fw2, 2)

		# ── 12. Prime Sentinel (P golden rune monolith) ──
		"prime_0":
			var ps := {"K": Color("#0f172a"), "Y": Color("#facc15"), "L": Color("#fef08a"), "D": Color("#a16207"), "C": Color("#38bdf8"), "W": Color("#ffffff")}
			return _grid(["...KKKKKKKK...","..KYYYYYYYYK..",".KYYLLCCLLYYK.","KYYCCWWWWCCYYK","KYYCCWCCWCCYYK","KYYCCCCCCCCYYK","KDDYYYYYYYYDDK",".KDDDDDDDDDDK.","..KDDKKKKDDK..","..KKK....KKK.."], ps, 2)
		"prime_1":
			var ps2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "L": Color("#fef08a"), "D": Color("#a16207"), "C": Color("#38bdf8"), "W": Color("#ffffff")}
			return _grid(["....WWWWWW....","..KYYYYYYYYK..",".KYYLLCCLLYYK.","KYYCCWWWWCCYYK","KYYCCWCCWCCYYK","KYYCCCCCCCCYYK","KDDYYYYYYYYDDK",".KDDDDDDDDDDK.","...KDDKKDDK...","...KKK..KKK..."], ps2, 2)

		# ── 13. Polarity Twin (2n dual-tone diamond) ──
		"twin_0":
			var tw := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "Y": Color("#f59e0b"), "W": Color("#ffffff"), "D": Color("#1e293b")}
			return _grid(["....KKKK....","...KCCYYK...","..KCCWWYYK..",".KCCWKKWYYK.","KCCCCKKYYYYK",".KCCCYYCYYK.","..KDDDDDDK..","...KDK.KDK..","...KK...KK.."], tw, 2)
		"twin_1":
			var tw2 := {"K": Color("#0f172a"), "C": Color("#38bdf8"), "Y": Color("#f59e0b"), "W": Color("#ffffff"), "D": Color("#1e293b")}
			return _grid(["............","....KKKK....","...KCCYYK...","..KCCWWYYK..",".KCCWKKWYYK.","KCCCCKKYYYYK","..KDDDDDDK..","..KDK...KDK.","..KK.....KK."], tw2, 2)

		# ── 14. Golden Abacus (★ Treasure Spirit Goblin) ──
		"abacus_0":
			var ab := {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#ffffff"), "G": Color("#d97706"), "R": Color("#f43f5e"), "C": Color("#38bdf8")}
			return _grid(["..KKKKKKKK..",".KYYYYYYYYK.","KYWWRRWWCCYK","KYGGYYYYGGYK","KYWWCCWWRRYK","KYGGGGGGGGYK",".KYYYYYYYYK.","..KGGKKGGK..","..KKK..KKK.."], ab, 2)
		"abacus_1":
			var ab2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#ffffff"), "G": Color("#d97706"), "R": Color("#f43f5e"), "C": Color("#38bdf8")}
			return _grid(["...W....W...",".KKKKKKKKKK.","KYYYYYYYYYYK","KYWWRRWWCCYK","KYGGYYYYGGYK","KYWWCCWWRRYK",".KYYYYYYYYK.",".KGGK..KGGK.",".KKK....KKK."], ab2, 2)

		# ── BOSS 1: Slime King (👑 giant crowned cerulean king) ──
		"boss_slime_0":
			var bs := {"K": Color("#0f172a"), "Y": Color("#facc15"), "C": Color("#0ea5e9"), "L": Color("#bae6fd"), "D": Color("#0369a1"), "W": Color("#ffffff"), "R": Color("#ef4444")}
			return _grid(["..KY..KY..YK..","..KYYYYYYYYK..","..KYRYYYYRYK..",".KKCCCCCCCCKK.","KCLLCCCCCCCCCK","KCLWWCCCCWWCCK","KCCWKCCCCKWCCK","KCCCCCCCCCCCCK","KCCWWWWWWWWCCK","KCCDDDDDDDDCCK","KDDDDDDDDDDDDK",".KKKKKKKKKKKK."], bs, 3)
		"boss_slime_1":
			var bs2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "C": Color("#0ea5e9"), "L": Color("#bae6fd"), "D": Color("#0369a1"), "W": Color("#ffffff"), "R": Color("#ef4444")}
			return _grid(["..............","..KY..KY..YK..","..KYYYYYYYYK..",".KKCCCCCCCCKK.","KCCLCCCCCCCCCK","KCCWWCCCCWWCCK","KCCWKCCCCKWCCK","KCCCCCCCCCCCCK","KCCDDDDDDDDCCK","KDDDDDDDDDDDDK","KDDDDDDDDDDDDK",".KKKKKKKKKKKK."], bs2, 3)

		# ── BOSS 2: Divisor Warlord (🛡️ crimson horned general) ──
		"boss_warlord_0":
			var bw := {"K": Color("#0f172a"), "R": Color("#e11d48"), "D": Color("#881337"), "Y": Color("#facc15"), "I": Color("#cbd5e1"), "W": Color("#ffffff")}
			return _grid(["KY..........YK","KYYK.KKKK.KYYK",".KKRRRRRRRRKK.","..KRRIIIIRRK..","..KRIWKKWIRK..","..KRRRRRRRRK..","KKDRRYYYYRRDKK","KDDDRRRRRRDDDK","KDDKDDDDDDKDDK",".KK.KDDDDK.KK.","...KDDKKDDK...","...KKK..KKK..."], bw, 3)
		"boss_warlord_1":
			var bw2 := {"K": Color("#0f172a"), "R": Color("#e11d48"), "D": Color("#881337"), "Y": Color("#facc15"), "I": Color("#cbd5e1"), "W": Color("#ffffff")}
			return _grid(["..............","KY..........YK","KYYK.KKKK.KYYK",".KKRRRRRRRRKK.","..KRRIIIIRRK..","..KRIWKKWIRK..","KKDRRYYYYRRDKK","KDDDRRRRRRDDDK",".KKDDDDDDDDKK.","...KDDKKDDK...","..KDDK..KDDK..","..KKK....KKK.."], bw2, 3)

		# ── BOSS 3: Equation Dragon (🐉 winged golden-crimson dragon) ──
		"boss_dragon_0":
			var bd := {"K": Color("#0f172a"), "Y": Color("#facc15"), "O": Color("#f97316"), "R": Color("#dc2626"), "D": Color("#7f1d1d"), "W": Color("#ffffff")}
			return _grid(["K..KY....YK..K","KPKKYYKKYYKKPK".replace("P","R"),"KRRKOOOOOOKRRK","KRROOYOOYOORRK","KRRROWRRWORRRK",".KKOOOOOOOOOKK","..KOOYYYYYOOK.","..KDDDDDDDDDK.","..KDDK..KDDK..","..KKK....KKK.."], bd, 3)
		"boss_dragon_1":
			var bd2 := {"K": Color("#0f172a"), "Y": Color("#facc15"), "O": Color("#f97316"), "R": Color("#dc2626"), "D": Color("#7f1d1d"), "W": Color("#ffffff")}
			return _grid(["...KY....YK...","..KKYYKKYYKK..",".KKKOOOOOOKKK.","KRRROOYOOYORRK","KRRROWRRWORRRK","KRROOOOOOOORRK",".KKOOYYYYYOKK.","..KDDDDDDDDDK.","...KDDKKDDK...","...KKK..KKK..."], bd2, 3)

		# ── BOSS 4: Infinity Warden (∞ cosmic violet overlord) ──
		"boss_infinity_0":
			var bi := {"K": Color("#0f172a"), "P": Color("#a855f7"), "C": Color("#22d3ee"), "Y": Color("#fde047"), "D": Color("#3b0764"), "W": Color("#ffffff")}
			return _grid(["..KCCK..KCCK..",".KCPPCKKCPPCK.","KCPWWPPPPWWPCK","KCPCCPPPPCCPCK",".KPPPPYYPPPPK.",".KDDPYYYYPDDK.","KDDPPCCCCPPDDK",".KDDDDDDDDDDK.","..KDDK..KDDK..","..KKK....KKK.."], bi, 3)
		"boss_infinity_1":
			var bi2 := {"K": Color("#0f172a"), "P": Color("#a855f7"), "C": Color("#22d3ee"), "Y": Color("#fde047"), "D": Color("#3b0764"), "W": Color("#ffffff")}
			return _grid(["..KYYK..KYYK..",".KCPPCKKCPPCK.","KCPWWPPPPWWPCK","KCPCCPPPPCCPCK",".KPPPPCCPPPPK.",".KDDPYYYYPDDK.",".KDDPCCCCPDDK.","..KDDDDDDDDK..","...KDDKKDDK...","...KKK..KKK..."], bi2, 3)

		# ── New Weapons, Props, Biome 4 Pillar & Arena Shrines ──
		"ice_pillar":
			return _grid(["...KK...","..KWWK..",".KWCCWK.","KWCLLCWK","KCCLLCCK",".KCBBCK.",".KBBBBK.","..KKKK.."], {"K": Color("#0f172a"), "W": Color("#f0f9ff"), "L": Color("#bae6fd"), "C": Color("#38bdf8"), "B": Color("#0369a1")}, 2)
		"matrix_mine":
			return _grid(["..KKKK..",".KDDDDK.","KDRRRRKK".substr(0,8),"KDRWWDRK","KDRRRRKK".substr(0,8),".KDDDDK.","..KKKK.."], {"K": Color("#0f172a"), "D": Color("#334155"), "R": Color("#f43f5e"), "W": Color("#fef08a")}, 2)
		"prism_drone":
			return _grid(["...KK...","..KCCK..",".KCWWCK.","KCWYYWCK",".KCCCCK.","..KKKK.."], {"K": Color("#0f172a"), "C": Color("#22d3ee"), "W": Color("#ffffff"), "Y": Color("#facc15")}, 2)
		"relic_chest":
			return _grid([".KKKKKKKK.","KCCCCCCCCK","KCYYYYYYCK","KCYWWWWYCK","KCYYYYYYCK","KCCCCCCCCK",".KKKKKKKK."], {"K": Color("#0f172a"), "C": Color("#a855f7"), "Y": Color("#facc15"), "W": Color("#ffffff")}, 2)
		"shrine_obelisk":
			return _grid(["...KK...","..KYYK..",".KYCCYK.","KYWCCWYK",".KCCCCK.",".KDDDDK.","KDDDDDDK","KKKKKKKK"], {"K": Color("#0f172a"), "Y": Color("#facc15"), "C": Color("#38bdf8"), "W": Color("#ffffff"), "D": Color("#334155")}, 2)
		"shrine_altar":
			return _grid(["..KRRK..",".KROORK.","KROYYORK",".KRRRRK.",".KDDDDK.","KDDDDDDK","KKKKKKKK"], {"K": Color("#0f172a"), "R": Color("#dc2626"), "O": Color("#f97316"), "Y": Color("#fde047"), "D": Color("#450a0a")}, 2)

		# ── 15-20. v6.0 Six New Monsters (Total 24 across 6 families) ──
		"spinner_0":
			var sn := {"K": Color("#0f172a"), "G": Color("#10b981"), "L": Color("#6ee7b7"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid(["....KKKK....","..KKGLLGKK..",".KGGWKKWGGK.","KGLWKKKKWLGK","KGKYYYYYYKGK","KGLWKKKKWLGK",".KGGWKKWGGK.","..KKGLLGKK..","....KKKK...."], sn, 2)
		"spinner_1":
			var sn2 := {"K": Color("#0f172a"), "G": Color("#10b981"), "L": Color("#6ee7b7"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid(["..KK....KK..",".KLLKKKKLLK.","KGGKGGGGKGGK",".KGWKYYKWGK.",".KKYYYYYYKK.",".KGWKYYKWGK.","KGGKGGGGKGGK",".KLLKKKKLLK.","..KK....KK.."], sn2, 2)
		"phantom_0":
			var ph := {"K": Color("#0f172a"), "P": Color("#ec4899"), "L": Color("#fbcfe8"), "D": Color("#831843"), "W": Color("#ffffff"), "C": Color("#38bdf8")}
			return _grid(["...KKKKKK...","..KPPPPPPK..",".KPLPPPPPLK.","KPPWWPPWWPPK","KPPCCPPCCPPK",".KPPPPPPPPK.",".KDDPDDPDDK.","KDDK.KK.KDDK",".KK......KK."], ph, 2)
		"phantom_1":
			var ph2 := {"K": Color("#0f172a"), "P": Color("#ec4899"), "L": Color("#fbcfe8"), "D": Color("#831843"), "W": Color("#ffffff"), "C": Color("#38bdf8")}
			return _grid(["..KKKKKK....",".KPPPPPPK...","KPLPPPPPLK..","KPPWWPPWWPK.","KPPCCPPCCPK.",".KPPPPPPPPK.","..KDDPPDDK..",".KDDK..KDDK.",".KK......KK."], ph2, 2)
		"laser_prism_0":
			var lp := {"K": Color("#0f172a"), "C": Color("#0ea5e9"), "L": Color("#bae6fd"), "D": Color("#0369a1"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid([".....KK.....","....KLLK....","...KLCCLK...","..KCCWWCCK..",".KCCWYYWCCK.","KCCWWYYWWCCK","KDDCCCCCCDDK","KDDDDDDDDDDK",".KKKKKKKKKK."], lp, 2)
		"laser_prism_1":
			var lp2 := {"K": Color("#0f172a"), "C": Color("#0ea5e9"), "L": Color("#bae6fd"), "D": Color("#0369a1"), "Y": Color("#fde047"), "W": Color("#ffffff")}
			return _grid(["....KYYK....","....KLLK....","...KLCCLK...","..KCCYYCCK..",".KCCWYYWCCK.","KCCYYYYYYCCK","KDDCCCCCCDDK",".KDDDDDDDDK.","..KKKKKKKK.."], lp2, 2)
		"beacon_0":
			var bc := {"K": Color("#0f172a"), "B": Color("#3b82f6"), "L": Color("#bfdbfe"), "D": Color("#1e3a8a"), "Y": Color("#facc15"), "W": Color("#ffffff")}
			return _grid(["...KKKKKK...","..KBBBBBBK..",".KBBWWWWBBK.",".KBBWYYWBBK.","..KBBBBBBK..","...KDDDDK...","..KDDLLDDK..",".KDDDDDDDDK.","KKKKKKKKKKKK"], bc, 2)
		"beacon_1":
			var bc2 := {"K": Color("#0f172a"), "B": Color("#3b82f6"), "L": Color("#bfdbfe"), "D": Color("#1e3a8a"), "Y": Color("#facc15"), "W": Color("#ffffff")}
			return _grid(["..WKKKKKKW..",".KBBBBBBBBK.","KBBWYYYYWBBK",".KBBWWWWBBK.","..KBBBBBBK..","...KDDDDK...","..KDDLLDDK..",".KDDDDDDDDK.","KKKKKKKKKKKK"], bc2, 2)
		"gravity_cube_0":
			var gc := {"K": Color("#0f172a"), "V": Color("#7c3aed"), "L": Color("#c4b5fd"), "D": Color("#4c1d95"), "C": Color("#22d3ee"), "W": Color("#ffffff")}
			return _grid([".KKKKKKKKKK.","KVVVVVVVVVVK","KVLLCCCCLLVK","KVCWWKKWWCVK","KVCKWWWWKCVK","KVCWWKKWWCVK","KVDDCCCCDDVK","KDDDDDDDDDDK",".KKKKKKKKKK."], gc, 2)
		"gravity_cube_1":
			var gc2 := {"K": Color("#0f172a"), "V": Color("#7c3aed"), "L": Color("#c4b5fd"), "D": Color("#4c1d95"), "C": Color("#22d3ee"), "W": Color("#ffffff")}
			return _grid(["..KKKKKKKK..",".KVVVVVVVVK.","KVVLLCCLLVVK","KVCCWWWWCCVK","KVCCWKKWCCVK","KVCCWWWWCCVK","KVVDDCCDDVVK",".KDDDDDDDDK.","..KKKKKKKK.."], gc2, 2)
		"hydra_0":
			var hy := {"K": Color("#0f172a"), "G": Color("#059669"), "L": Color("#6ee7b7"), "D": Color("#064e3b"), "Y": Color("#facc15"), "R": Color("#ef4444"), "W": Color("#ffffff")}
			return _grid(["KKKK....KKKK","KGGK....KGGK","KGRGK..KGRGK","KGGGK..KGGGK",".KGGGKKGGGK.",".KGGLLLLGGK.","KDDGGGGGGDDK","KDDDDDDDDDDK",".KDDK..KDDK.",".KKK....KKK."], hy, 2)
		"hydra_1":
			var hy2 := {"K": Color("#0f172a"), "G": Color("#059669"), "L": Color("#6ee7b7"), "D": Color("#064e3b"), "Y": Color("#facc15"), "R": Color("#ef4444"), "W": Color("#ffffff")}
			return _grid([".KKKK..KKKK.",".KGGK..KGGK.","KGRGKKKKGRGK","KGGGGGGGGGGK",".KGGYYYYGGK.",".KGGLLLLGGK.","KDDGGGGGGDDK",".KDDDDDDDDK.","..KDDKKDDK..","..KKK..KKK.."], hy2, 2)

		# ── Skill Pedestal Passive / Icon Sprites ──
		"skill_haste":
			return _grid(["..KKKKKK..",".KCCCCCCK.","KCWWWWWWCK","KCWWKWWCCK","KCWWKKWCCK","KCWWWWWWCK",".KCCCCCCK.","..KKKKKK.."], {"K": Color("#0f172a"), "C": Color("#38bdf8"), "W": Color("#f0f9ff")}, 2)
		"skill_boots":
			return _grid(["...KKKK...","..KGGGGK..","..KGLLGK..",".KGGGGGGK.","KGGGGGGGGK","KDDDDDDDDK",".KKKKKKKK."], {"K": Color("#0f172a"), "G": Color("#22c55e"), "L": Color("#bbf7d0"), "D": Color("#15803d")}, 2)
		"skill_vitality":
			return _grid([".KKK..KKK.","KRRRKRRRRK","KRWWRRRRRK","KRRRRRRRRK",".KRRRRRRK.","..KRRRRK..","...KRRK...","....KK...."], {"K": Color("#0f172a"), "R": Color("#f43f5e"), "W": Color("#fecdd3")}, 2)
		"skill_nova":
			return _grid(["...Y..Y...",".Y.KKKK.Y.","..KOOOOOK.","YKOOYYOOKY","YKOYYYYOKY","..KOOOOOK.",".Y.KKKK.Y.","...Y..Y..."], {"K": Color("#0f172a"), "O": Color("#f97316"), "Y": Color("#fde047")}, 2)
		"skill_beam":
			return _grid(["..KKKKKK..",".KCCCCCCK.","KCCWWWWCCK","KCWWWWWWCK","KCCWWWWCCK",".KCCCCCCK.","..KKKKKK.."], {"K": Color("#0f172a"), "C": Color("#22d3ee"), "W": Color("#ffffff")}, 2)
		"skill_lightning":
			return _grid(["....KKKK..","...KYYYK..","..KYYWK...",".KYYYYYYK.","..KKKYYK..","....KYYK..","...KYYK...","...KKK...."], {"K": Color("#0f172a"), "Y": Color("#facc15"), "W": Color("#ffffff")}, 2)
		_:
			return null
