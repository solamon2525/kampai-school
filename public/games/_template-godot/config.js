/* config.js — พารามิเตอร์เกม Godot 4.4.1 Flagship (แก้ค่าตรงนี้ที่เดียว) */
window.GAME_CONFIG = {
  SLUG: '_template-godot',      // ⚠️ TODO: เปลี่ยนเป็น slug จริง (หรือสร้างผ่าน pnpm create:game --type godot-flagship)
  TITLE: 'Godot Flagship Template',
  SUBTITLE: 'เกม Godot 4.4.1 (Shared WASM Runtime) เชื่อม KAMPAI SDK, Audio v2 และ KampaiJuice ครบชุด',
  PCK_PATH: 'godot/_template-godot.pck', // ⚠️ TODO: export จาก Godot แล้ววางไฟล์ .pck ในโฟลเดอร์ godot/
  DURATION_SEC: 180,
  BGM: 'adventure',             // none (หาก Godot เล่นเพลงเอง) | cheerful|calm|warm|playful|bright|mellow|arcade|adventure|boss
  STAR_THRESHOLDS: [100, 250, 500],
  ENABLE_ONLINE: true,
  ONLINE_DURATION: 120,
};
