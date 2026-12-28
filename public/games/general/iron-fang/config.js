window.GAME_CONFIG = {
  SLUG: 'iron-fang', TITLE: 'IRON FANG', WIDTH: 480, HEIGHT: 270, BGM: 'arcade',
  ENABLE_ONLINE: true, ONLINE_DURATION: 180,
  keys: [
    {left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',shoot:'KeyJ',jump:'KeyK',roll:'KeyL',bomb:'KeyU',swap:'KeyI',lock:'KeyO',power:'KeyH'},
    {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',shoot:'Comma',jump:'Period',roll:'Slash',bomb:'Semicolon',swap:'Quote',lock:'ShiftRight',power:'KeyM'}
  ],
  guns: [
    // time between shots, damage, speed, rounds, tracer
    ['AR',.117,12,350,Infinity,'#fff0a0'],
    ['MG',.065,14,395,170,'#ffd24a'],
    ['SG',.36,17,325,44,'#ff985a'],
    ['FIRE',.052,9,205,180,'#ff762a'],
    ['RPG',.51,115,250,22,'#ff5220'],
    ['LASER',.14,31,540,88,'#62fff1'],
    ['VOLT',.21,48,445,64,'#a4afff']
  ],
  sectors:[
    [0,'01','ป่าดิบ • แนวลาดตระเวน'],[2880,'02','สะพานส่งเสบียง'],
    [5300,'03','หมู่บ้านริมน้ำ'],[7840,'04','ยึดรถถัง • บุกค่าย'],
    [10120,'05','ลานบิน • กำจัดเฮลิคอปเตอร์'],[10800,'06','ฐานทัพ • ทำลายประตู'],
    [13920,'07','ป้อมชั้นใน • แมงป่องเหล็ก']
  ],
  ground:225, end:14580
};
