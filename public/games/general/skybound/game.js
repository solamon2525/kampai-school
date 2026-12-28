(() => {
  'use strict';
  const $=id=>document.getElementById(id),cfg=GAME_CONFIG,audio=new SkySound();
  const test=new URLSearchParams(location.search).get('kampai_test')==='1';
  const saveKey='skybound.cloudbell.1';
  const keys=new Map(),edges=new Set(),buttons=[...document.querySelectorAll('[data-input]')];
  const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyS:'down',ArrowDown:'down',
    Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyJ:'attack',KeyZ:'attack',ShiftLeft:'dash',ShiftRight:'dash',
    KeyK:'dash',KeyQ:'0',KeyE:'1',KeyR:'2',KeyF:'3',KeyH:'heal'};
  let game=null,art=null,layer=null,phaser=null,phase='menu',duel=false,save=null;
  let carry=0,noticeTime=0,lastReport=0,lastSave=0,pendingStart=null;
  KAMPAI.setSlug(cfg.SLUG);KAMPAI.sound.defaultBgm('warm');KAMPAI.sound.mountToggles();
  KAMPAI.onReady(()=>{$('exit').hidden=window.parent===window;});
  const vs=KampaiVersus.create({
    title:'SKYBOUND',rankBy:'score',duration:cfg.duration,
    onPlay(){start(true,false);},onEnd(){home();}
  });
  function matchLabels(root){
    if(!root)return;
    const info=root.querySelector('.km-menu .km-p');
    if(info)info.textContent='ภายใน 4 นาที ใครทำคะแนนผจญภัยได้สูงกว่าชนะ';
    new MutationObserver(()=>{
      for(const line of root.querySelectorAll('.kv-psub,.km-sub')){
        const m=line.textContent.match(/^ตอบถูก (\d+)(?: ข้อ)?(.*)$/);
        if(m)line.textContent='กำจัด '+m[1]+' ตัว'+m[2];
      }
    }).observe(root,{childList:true,subtree:true});
  }
  matchLabels(document.querySelector('.kv-root'));
  document.querySelector('.kv-go-online')?.addEventListener('click',()=>matchLabels(document.querySelector('.km-root')),{once:true});

  function load(){
    if(test)return;
    try{
      const value=JSON.parse(localStorage.getItem(saveKey));
      if(value?.version===1&&cfg.zones[value.zone]&&Array.isArray(value.chimes))save=value;
    }catch{}
  }
  function store(clear=false){
    if(duel||test||!game)return;
    save=clear?null:game.snapshot();
    // Never restore directly inside a hazard or under the boss.
    if(save?.zone===2)save.x=155;
    try{
      if(clear)localStorage.removeItem(saveKey);
      else localStorage.setItem(saveKey,JSON.stringify(save));
    }catch{notify('บันทึกได้จนกว่าจะปิดหน้านี้');}
    lastSave=game.clock;
  }
  function updateMenu(){
    $('start').textContent=save?'ผจญภัยต่อ · Lv.'+save.level:'เริ่มผจญภัย';
    $('new').hidden=!save;
  }
  function release(){
    keys.clear();edges.clear();buttons.forEach(b=>b.classList.remove('held'));
  }
  function setPhase(next){
    release();phase=next;document.body.dataset.phase=next;
    $('menu').hidden=phase!=='menu';$('hud').hidden=phase!=='play';
    $('veil').hidden=['menu','play'].includes(phase);
    $('guide').hidden=phase!=='help';$('inventory').hidden=phase!=='bag';
    $('result').hidden=phase!=='result';$('retry').hidden=phase!=='result';
    $('resume').hidden=!['pause','bag','new'].includes(phase);
    $('resume').textContent=phase==='new'?'เริ่มเกมใหม่':'เล่นต่อ';
    $('home').textContent=phase==='new'?'ยกเลิก':'เมนูหลัก';
    $('title').textContent=({help:'วิธีเล่น',bag:'อุปกรณ์',pause:'พักการผจญภัย',new:'เริ่มเกมใหม่?'})[phase]||'';
    $('detail').textContent=phase==='new'?'เซฟเดิมจะถูกแทนที่เมื่อเริ่มการผจญภัยใหม่':'';
    if(phase!=='play'){audio.ctx?.suspend().catch(()=>{});KAMPAI.sound.bgmStop();}
    if(phase==='menu')updateMenu();
  }
  function home(){
    if(!duel&&game&&['bag','pause'].includes(phase))store();
    game=null;duel=false;KampaiJuice.reset();setPhase('menu');
  }
  function notify(text,time=1.8){
    $('notice').textContent=text;noticeTime=time;
  }
  function emit(event,...args){
    art?.effect(event,...args);
    if(event==='zone'){
      if(phase==='play'&&game){
        audio.change(args[0]);store();
        notify(cfg.zones[args[0]],1.45);
      }
      return;
    }
    audio.play(event,...args);
    if(event==='level'){notify('เลเวล '+args[2]+'  ✦  พลังชีวิตเต็ม');KampaiJuice.feedback('medium',{targetEl:$('level')});}
    if(event==='hit'&&args[3])KampaiJuice.feedback('small',{targetEl:$('combo')});
    if(event==='chain')notify('SKY CHAIN  ✦  พุ่งได้อีกครั้ง',.95);
    if(event==='treasure')notify('เปิดหีบ   +8 เหรียญ   +1 ยา',1.3);
    if(event==='locked')notify('เก็บระฆังให้ครบ 3 ใบก่อนเข้าวิหาร',1.5);
    if(event==='bell'){notify('ระฆังลม '+game.gates+' / 3   ✦   ฟื้นพลังเต็ม');store();}
    if(event==='phase')notify('กำจัดตัวที่มีดาวเพื่อทำลายเกราะบอส!',2.4);
    if(event==='expose')notify('เกราะแตกแล้ว! โจมตีบอสได้',1.6);
    if(event==='trial')notify('ผู้เฝ้าระฆัง  '+args[0]+' / 2  ✦  กำจัดตัวที่มีดาว',1.65);
    if(event==='heal')notify('ฟื้นพลังแล้ว',.77);
  }
  function start(isDuel=false,resume=false){
    if(phase==='play')return;
    if(!art){pendingStart=[isDuel,resume];$('start').textContent='กำลังเตรียมฉาก…';KAMPAI.sound.unlock();return;}
    pendingStart=null;duel=isDuel;KampaiJuice.reset();
    game=new SkyRun(emit,duel,resume?save:null);
    carry=lastReport=0;lastSave=game.clock;
    $('tools').hidden=duel;$('hud').classList.toggle('duel',duel);
    $('kampai-result').replaceChildren();
    $('notice').textContent='';noticeTime=0;
    setPhase('play');KAMPAI.beginRound();audio.start(game.zone);
    if(!duel)store();
    render(0,true);
  }
  function end(){
    if(phase!=='play'||!game)return;
    const score=game.points;
    if(duel){
      setPhase('menu');
      vs.finish(score,{correct:game.kills});
      return;
    }
    store(game.won);
    setPhase('result');
    $('title').textContent=game.won?'เสียงระฆังกลับมาแล้ว':'พลังหมดแล้ว';
    $('summary').textContent='Lv.'+game.level+'  ·  ชนะ '+game.kills+' ตัว  ·  คอมโบสูงสุด '+game.best+'  ·  '+score.toLocaleString('th-TH')+' คะแนน';
    $('retry').textContent=game.won?'เล่นอีกครั้ง':'เริ่มจากจุดบันทึก';
    $('detail').textContent=game.won?'แสงแห่งวิหารกลับคืนสู่หมู่บ้านระฆังเมฆ ขอบคุณนักดาบแห่งฟากฟ้า!':'ระฆัง ไอเทม และเลเวลยังอยู่ครบ ลองพุ่งหลบเมื่อเห็นเครื่องหมายเตือน';
    KAMPAI.submitScore(score,{mode:'normal',stars:game.won?3:game.gates===3?2:game.kills?1:0});
    if(game.won)KAMPAI.sound.correct();else KAMPAI.sound.gameOver();
  }
  function inventory(){
    $('wallet').textContent='เหรียญ '+game.coins+'   ·   ยา '+game.potions+'   ·   EXP '+game.xp+' / '+game.next;
    for(const [id,key,name] of [['blade','sword','ดาบ  •  พลังโจมตี +16%'],['mail','armor','เกราะ  •  พลังชีวิต +30']]){
      const rank=game[key],cost=8+8*rank;
      $(id).textContent=name+'   Lv.'+rank+'   '+(rank===5?'สูงสุด':cost+' เหรียญ');
      $(id).disabled=rank===5||game.coins<cost;
    }
  }
  function pause(mode){
    if(duel||!game)return;
    if(phase==='play'){
      store();setPhase(mode);if(mode==='bag')inventory();
    }else if(phase==='pause'||phase==='bag'){
      setPhase('play');audio.start(game.zone);
    }
  }
  function input(){
    const held=new Set(keys.values()),pressed=key=>edges.has(key);
    const state={turn:+held.has('right')- +held.has('left'),down:held.has('down'),jump:pressed('jump'),
      dash:pressed('dash'),release:pressed('release'),heal:pressed('heal'),attack:held.has('attack'),
      action:['0','1','2','3'].find(pressed)||(pressed('attack')?'cut':'')};
    edges.clear();return state;
  }
  function handleDown(id,action){
    if(!action||keys.has(id)||phase!=='play')return;
    keys.set(id,action);edges.add(action);
  }
  function handleUp(id){
    if(keys.get(id)==='jump')edges.add('release');
    keys.delete(id);
  }
  addEventListener('keydown',e=>{
    if(e.repeat)return;
    if(e.code==='Escape'||e.code==='KeyB'){
      if(phase==='help'||phase==='new')home();
      else pause(e.code==='KeyB'?'bag':'pause');
      return;
    }
    if(phase==='menu'&&e.code==='Enter'&&e.target===document.body){start(false,!!save);return;}
    if(phase==='play'&&bindings[e.code]){e.preventDefault();handleDown(e.code,bindings[e.code]);}
  });
  addEventListener('keyup',e=>handleUp(e.code));
  buttons.forEach(b=>{
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');
      handleDown(e.pointerId,b.dataset.input);
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{handleUp(e.pointerId);b.classList.remove('held');};
    b.oncontextmenu=e=>e.preventDefault();
  });
  addEventListener('blur',()=>{release();if(phase==='play'&&!duel)pause('pause');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play'&&!duel)pause('pause');});
  $('start').onclick=()=>start(false,!!save);
  $('new').onclick=()=>setPhase('new');$('help').onclick=()=>setPhase('help');
  $('duel').onclick=()=>vs.openMenu();$('pause').onclick=()=>pause('pause');$('bag').onclick=()=>pause('bag');
  $('resume').onclick=()=>phase==='new'?start(false,false):pause('pause');
  $('retry').onclick=()=>start(false,!game.won);$('home').onclick=home;$('exit').onclick=()=>KAMPAI.goHome();
  for(const [id,key] of [['blade','sword'],['mail','armor']])$(id).onclick=()=>{game.upgrade(key);store();inventory();};
  if(test)$('finish').onclick=end;
  const ability=[...document.querySelectorAll('#skills button')];
  const icons=['M9 41L26 8L40 4L36 20L14 42ZM5 27L25 45M22 25L32 13',
    'M33 6Q42 26 8 41Q34 42 42 18L33 6ZM6 25L25 12M5 33L18 25',
    'M22 4L26 29L16 21L24 38L34 19L28 27L30 4ZM3 35L18 40L12 45M45 35L30 40L36 45',
    'M24 3L30 18L45 24L30 29L24 45L18 30L3 24L18 18ZM8 7L15 14M41 7L34 14M7 42L14 34M42 42L34 34',
    'M17 4H31V9H29V16Q42 25 37 37Q32 44 17 42Q5 38 11 24L19 16V9H17ZM14 28H35M24 22V35'];
  ability.forEach((b,i)=>{
    const color=cfg.skills[i]?.color||'#ff857e';
    b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 48 48" fill="'+color+'55" stroke="'+color+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><path d="'+icons[i]+'"/></svg>');
    b.title=b.getAttribute('aria-label');
  });
  function hud(){
    const p=game.hero,zone=game.zone;
    $('level').textContent='Lv.'+game.level;$('cash').textContent='◆ '+game.coins;
    $('health').textContent=p.hp+' / '+game.maxHP;
    $('hp').style.width=p.hp/game.maxHP*100+'%';$('xp').style.width=game.xp/game.next*100+'%';
    $('area').textContent=cfg.zones[zone];
    $('quest').textContent=zone===0?'เข้าประตูทางขวา  ➜':game.gates===3?'เข้าวิหารทางขวา  ➜':'ตามหาระฆังลม  '+game.gates+' / 3';
    $('combo').textContent=game.hits>1?game.hits+' HIT':'';
    if(game.trial)$('quest').textContent='กำจัดผู้เฝ้าระฆัง ★ '+game.mobs.filter(m=>m.guard&&m.hp>0).length+' ตัว';
    $('task').hidden=zone===2;$('boss').hidden=zone!==2;
    if(zone===2){
      const m=game.mobs.find(m=>m.kind===3);
      $('bossName').textContent=game.shield?'ทำลายเกราะ • กำจัดตัวที่มีดาว':'ผู้พิทักษ์ต้นไม้โบราณ　✦　'+(m?.phase||3)+'/3';
      $('bossHP').style.width=(m?m.hp/m.max*100:0)+'%';
    }
    ability.forEach((b,i)=>{
      const remain=Math.ceil(p.cd[i]||0);
      b.classList.toggle('cool',remain>0);
      b.querySelector('span').textContent=i===4?game.potions:remain||'';
    });
  }
  function render(dt,snap=false){
    art.update(game,dt,layer.width,snap);
    art.draw(layer.context,game,layer.width,layer.height);hud();
  }
  function tick(delta){
    if(phase!=='play'||!game)return;
    const dt=Math.min(delta/1000,.09);
    if(noticeTime>0&&(noticeTime-=dt)<=0)$('notice').textContent='';
    carry+=dt;
    while(carry>=1/120&&!game.done){game.step(1/120,input());carry-=1/120;}
    render(dt);
    if(game.done){end();return;}
    if(duel&&game.clock-lastReport>.25){lastReport=game.clock;vs.report(game.points,{correct:game.kills});}
    if(!duel&&game.clock-lastSave>3)store();
  }
  function size(){
    const ratio=innerWidth/innerHeight,H=Math.max(720,Math.round(530/ratio));
    return {width:Math.round(H*ratio),height:H};
  }
  load();updateMenu();
  if(!KampaiPhaser.isHeadlessStub()){
    const names=['sky','woods','guardian','hero','cast','grass'];
    const config=KampaiPhaser.createConfig({...size(),parent:'stage',scene:{
      preload(){
        this.load.on('loaderror',file=>{$('start').textContent='โหลดภาพไม่สำเร็จ';console.error(file.key);});
        names.forEach(n=>this.load.image(n,n+'.webp'));
      },
      create(){
        const images=Object.fromEntries(names.map(n=>[n,this.textures.get(n).getSourceImage()]));
        art=new SkyArt(images);
        const dim=size();
        layer=this.textures.createCanvas('skyFrame',dim.width,dim.height);
        const surface=this.add.image(0,0,'skyFrame').setOrigin(0);
        const resize=()=>{
          const {width,height}=size();
          this.scale.resize(width,height);layer.setSize(width,height);surface.setSizeToFrame();
          if(game)render(0,true);
        };
        addEventListener('resize',resize);resize();
        if(pendingStart)start(...pendingStart);
      },
      update(time,delta){tick(delta);}
    }});
    config.type=Phaser.CANVAS;config.scale.mode=Phaser.Scale.NONE;config.scale.autoCenter=Phaser.Scale.NO_CENTER;
    config.audio={noAudio:true};config.input={keyboard:false,mouse:false,touch:false};
    phaser=new Phaser.Game(config);
    addEventListener('pagehide',e=>{if(!e.persisted)phaser.destroy(true);});
  }
})();
