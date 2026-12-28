(() => {
  'use strict';
  const $=id=>document.getElementById(id), cfg=GAME_CONFIG;
  const keys=new Set(), touches=new Map(), map=$('map').getContext('2d');
  const paint=[...document.querySelectorAll('.paint button')];
  const clock=t=>[Math.floor(t/60),Math.floor(t%60),Math.floor(t*100)%100]
    .map((v,i)=>(i===0?'':i===1?':':'.')+String(v).padStart(2,'0')).join('');
  let phase='menu',game=new Sprint(),motor,world,near=false,versus=false;
  let previous=0, carry=0, countdown=3, lastReport=0, frames=0, slow=0, best=0;
  const test=new URLSearchParams(location.search).get('kampai_test')==='1';
  KAMPAI.setSlug(cfg.SLUG);
  KAMPAI.sound.defaultBgm('boss');
  KAMPAI.sound.mountToggles();
  KAMPAI.onReady(()=>{$('leave').hidden=window.parent===window;});
  const vs=KampaiVersus.create({
    title:'RAINSHIFT',duration:cfg.limit,rankBy:'score',
    onPlay(){start(true);},
    onEnd(){menu();}
  });
  // The shared scoreboard's secondary counter represents distance for this race.
  const distance=()=>Math.floor(Math.min(game.p.s,cfg.length));
  function raceLabels(root){
    if(!root)return;
    const lobby=root.querySelector('.km-menu .km-p');
    if(lobby)lobby.textContent='แข่งสปรินต์ 4.8 กม. ภายใน 3 นาที ผู้ที่ทำคะแนนได้สูงสุดชนะ';
    new MutationObserver(()=>{
      for(const label of root.querySelectorAll('.kv-psub,.km-sub')){
        const match=label.textContent.match(/^ตอบถูก (\d+)(?: ข้อ)?(.*)$/);
        if(match)label.textContent=Number(match[1]).toLocaleString('th-TH')+' ม.'+match[2];
      }
    }).observe(root,{childList:true,subtree:true});
  }
  raceLabels(document.querySelector('.kv-root'));
  document.querySelector('.kv-go-online')?.addEventListener('click',()=>{
    raceLabels(document.querySelector('.km-root'));
  },{once:true});
  try {best=Number(localStorage.getItem('rs-coast-v1'))||0;}catch{}
  function record(){
    $('best').querySelector('b').textContent=best?clock(best):'––:––.––';
  }
  record();
  function phaseTo(next){
    phase=next;
    document.body.dataset.phase=phase;
    $('menu').hidden=phase!=='menu';
    $('hud').hidden=!['count','race'].includes(phase);
    $('modal').hidden=!['pause','result','help'].includes(phase);
    $('instructions').hidden=phase!=='help';
    $('summary').hidden=phase!=='result';
    $('resume').hidden=phase!=='pause';
    $('retry').hidden=phase==='help';
    $('retry').classList.toggle('primary',phase==='result');
    $('pause').hidden=versus;
    $('hud').classList.toggle('duel',versus);
    document.body.className='';
  }
  function clearKeys(){
    keys.clear();touches.clear();
    document.querySelectorAll('[data-key]').forEach(el=>el.classList.remove('pressed'));
  }
  function silence(){
    clearKeys();KAMPAI.sound.bgmStop();motor?.quiet();KampaiJuice.reset();
  }
  function audio(){
    KAMPAI.sound.unlock();
    if (!motor) motor=createMotor();
    motor?.resume();KAMPAI.sound.bgmStart();
  }
  function menu(){
    silence();versus=false;
    game=new Sprint();
    phaseTo('menu');world.draw(game,true,1,false);
    record();
  }
  function start(duel=false) {
    if(phase==='race'||phase==='count'||!world)return;
    silence();versus=duel;
    game=new Sprint();previous=carry=lastReport=0;countdown=3;
    $('kampai-result').replaceChildren();
    // Local and online matches already perform a shared countdown before onPlay.
    phaseTo(duel?'race':'count');KAMPAI.beginRound();audio();
    if(!duel)KAMPAI.sound.countdown(3);
    hud();world.draw(game,false,1,near);
  }
  let suspended='race';
  function pause(){
    if(versus)return;
    if(phase==='pause'){
      phaseTo(suspended);previous=0;audio();
    }else if(phase==='race'||phase==='count'){
      suspended=phase;silence();$('heading').textContent='พักการแข่งขัน';
      phaseTo('pause');
    }
  }
  function finish(){
    if(!['race','count'].includes(phase)) return;
    const success=game.p.s>=cfg.length;
    const points=game.points();
    silence();
    if(versus){vs.finish(points,{correct:distance()});return;}
    const pb=success && !test && (!best||game.time<best);
    if(pb){
      best=game.time;
      try{localStorage.setItem('rs-coast-v1',String(best));}catch{}
    }
    phaseTo('result');
    $('heading').textContent=success?(game.place===1?'ชนะการแข่งขัน':'เข้าเส้นชัยอันดับ '+game.place):'หมดเวลา';
    $('stats').textContent=(pb?'สถิติใหม่  ·  ':'')+clock(game.time)+'  ·  '+(Math.min(game.p.s,cfg.length)/1000).toFixed(2)
      +' กม.  ·  สูงสุด '+Math.round(game.peak*3.6)+' กม./ชม.  ·  '+points.toLocaleString('th-TH')+' คะแนน';
    KAMPAI.submitScore(points,{mode:'normal',stars:success?Math.max(1,4-game.place):0});
    if(success)KAMPAI.sound.correct();
  }
  function input() {
    const pad=navigator.getGamepads?.()?.[0], btn=i=>pad?.buttons[i]?.value||0;
    const press=(a,b)=>+(keys.has(a)||keys.has(b)||[...touches.values()].includes(a));
    const stick=pad?.axes[0]||0;
    return {gas:Math.max(press('ArrowUp','KeyW'),btn(7)),
      brake:Math.max(press('ArrowDown','KeyS'),btn(6)),
      turn:Math.abs(stick)>.12?stick:press('ArrowRight','KeyD')-press('ArrowLeft','KeyA'),
      hand:press('Space')||btn(0)>.1,nos:!!(press('ShiftLeft','ShiftRight')||btn(2)>.1)};
  }
  function minimap(){
    map.clearRect(0,0,360,340);
    const p=game.p, here=Route.at(p.s), a=here.a;
    function location(s,x) {
      const pt=Route.at(s,x),dx=pt.x-here.x,dz=pt.z-here.z;
      return [180+(dx*Math.cos(a)+dz*Math.sin(a))*1.13,284+(dz*Math.cos(a)-dx*Math.sin(a))*1.13];
    }
    map.lineJoin='round';map.lineCap='round';map.beginPath();
    for(let s=p.s-46;s<=Math.min(p.s+265,cfg.length);s+=3)map.lineTo(...location(s,0));
    map.strokeStyle='rgba(15,20,36,.73)';map.lineWidth=26;map.stroke();
    map.strokeStyle='#fff3de';map.lineWidth=8;map.stroke();
    game.cars.forEach((c,i)=>{
      if(i===0||c.s<p.s-47||c.s>p.s+265)return;
      map.fillStyle='#53edff';map.beginPath();map.arc(...location(c.s,c.x),9,0,7);map.fill();
    });
    map.fillStyle='#ff5c23';map.beginPath();
    const [x,y]=location(p.s,p.x);
    map.moveTo(x,y-20);map.lineTo(x+15,y+15);map.lineTo(x,y+9);map.lineTo(x-15,y+15);
    map.closePath();map.fill();map.lineWidth=3;map.stroke();
  }
  function hud(){
    const p=game.p,percent=Math.min(100,p.s/cfg.length*100);
    $('place').textContent=game.place;
    $('speed').textContent=String(Math.round(p.v*3.6)).padStart(3,'0');
    $('clock').textContent=game.time>cfg.limit-15?'เหลือ '+Math.max(0,Math.ceil(cfg.limit-game.time))+' วิ':clock(game.time);
    $('percent').textContent=Math.floor(percent)+'%';
    $('sector').textContent=cfg.sectors[Math.min(5,Math.floor(p.s/800))];
    $('bar').style.width=percent+'%';$('gear').textContent=game.gear;
    $('rpm').style.strokeDasharray=game.rpm/86+' 100';
    $('charge').style.width=game.nitro*100+'%';
    $('count').textContent=phase==='count'?Math.ceil(countdown):game.time<.67?'GO':'';
    $('message').textContent=game.time<game.until?game.message:game.boost?'NITRO':game.drift>.25?'DRIFT':game.draft>.33?'SLIPSTREAM':
      game.time>1.8&&p.v<1.2?'กด W หรือ ↑ ค้างเพื่อเร่ง':Route.wet(p.s)?'พื้นเปียก':'';
    document.body.classList.toggle('boost',game.boost);
    document.body.classList.toggle('crash',game.hit>.29);
    minimap();
  }
  function tick(now){
    requestAnimationFrame(tick);
    if (phase!=='race'&&phase!=='count') return;
    const raw=previous?(now-previous)/1000:1/60,dt=Math.min(.20,raw);
    previous=now;
    if(++frames<190&&raw>.034&&++slow===21){world.lower();slow=0;}
    const controls=input(),hit=game.hit;
    if(phase==='count'){
      const old=Math.ceil(countdown);countdown=Math.max(0,countdown-dt);
      if(Math.ceil(countdown)!==old)KAMPAI.sound.countdown(Math.ceil(countdown));
      game.rpm=950+controls.gas*(3350+Math.sin(now*.028)*470);
      if(countdown<=0)phaseTo('race');
    }else{
      carry+=dt;
      while(carry>=1/120&&!game.done){
        game.step(1/120,controls);carry-=1/120;
      }
      if(game.hit>hit)KampaiJuice.feedback('small',{x:innerWidth*.5,y:innerHeight*.71,color:'#ff7736'});
      if(versus && game.time-lastReport>.25){lastReport=game.time;vs.report(game.points(),{correct:distance()});}
    }
    hud();motor?.drive(game,controls.gas);world.draw(game,false,dt,near);
    if(game.done)finish();
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape' && !e.repeat){
      if(phase==='help')menu();else pause();
      return;
    }
    if(phase==='menu'&&e.code==='Enter'&&e.target===document.body){start();return;}
    if(!['count','race'].includes(phase))return;
    if(e.code==='KeyC'&&!e.repeat)near=!near;
    if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code))e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      touches.set(e.pointerId,b.dataset.key);b.classList.add('pressed');
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{
      touches.delete(e.pointerId);b.classList.remove('pressed');
    };
    b.oncontextmenu=e=>e.preventDefault();
  });
  window.addEventListener('blur',()=>{clearKeys();if(phase==='race'||phase==='count')pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();motor?.quiet();}});
  $('start').onclick=()=>start();$('retry').onclick=()=>start();
  $('duel').onclick=()=>vs.openMenu();
  $('guide').onclick=()=>{$('heading').textContent='วิธีขับ';phaseTo('help');};
  $('home').onclick=menu;$('pause').onclick=$('resume').onclick=pause;
  $('camera').onclick=()=>{near=!near;};
  $('leave').onclick=()=>KAMPAI.goHome();
  if(test)$('finish').onclick=finish;
  paint.forEach((b,i)=>{
    b.style.setProperty('--swatch','#'+cfg.colors[i].toString(16).padStart(6,'0'));
    b.onclick=()=>{
      paint.forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));
      world.color(i);world.draw(game,true,1,near);
    };
  });
  try{
    world=createWorld($('world'));
    menu();
    window.addEventListener('resize',()=>{world.resize();world.draw(game,phase==='menu'||phase==='help',1,near);});
    requestAnimationFrame(tick);
  } catch(err){
    $('failure').hidden=false;
    console.error(err);
  }
})();
