(() => {
  'use strict';
  const $=id=>document.getElementById(id),cfg=GAME_CONFIG,audio=new IronAudio();
  const test=new URLSearchParams(location.search).get('kampai_test')==='1';
  const input=new IronInput(command);
  let game=null,art=null,phase='menu',duel=false,carry=0,noticeTime=0,lastReport=0,chosenByPad=false;
  let frames=0,meterTime=0;
  KAMPAI.setSlug(cfg.SLUG);
  KAMPAI.sound.defaultBgm('arcade');KAMPAI.sound.mountToggles();
  KAMPAI.onReady(()=>{$('exit').hidden=window.parent===window;});
  const vs=KampaiVersus.create({
    title:'IRON FANG',rankBy:'score',duration:cfg.ONLINE_DURATION,
    onPlay(){start(1,true);},onEnd(){home();}
  });
  function matchLabels(root){
    if(!root)return;
    const info=root.querySelector('.km-menu .km-p');
    if(info)info.textContent='แข่งยิงเก็บคะแนนภายใน 3 นาที';
    new MutationObserver(()=>{
      for(const line of root.querySelectorAll('.kv-psub,.km-sub')){
        const m=line.textContent.match(/^ตอบถูก (\d+)(?: ข้อ)?(.*)$/);
        if(m)line.textContent='กำจัด '+m[1]+' ตัว'+m[2];
      }
    }).observe(root,{childList:true,subtree:true});
  }
  matchLabels(document.querySelector('.kv-root'));
  document.querySelector('.kv-go-online')?.addEventListener('click',()=>matchLabels(document.querySelector('.km-root')),{once:true});
  function setPhase(next){
    phase=next;document.body.dataset.phase=next;input.clear();carry=0;
    $('menu').hidden=next!=='menu';
    $('sheet').hidden=next==='menu'||next==='play';
    $('manual').hidden=next!=='help';$('hud').hidden=next!=='play';$('touch').hidden=next!=='play'||!input.coarse;
    $('result').hidden=$('retry').hidden=next!=='result';
    $('resume').hidden=next!=='pause';
    $('home').hidden=next==='pause'&&duel;
    $('full').hidden=next!=='pause'||!document.fullscreenEnabled;
    $('full').textContent=document.fullscreenElement?'ย่อจอ':'เต็มจอ';
    if(next!=='play')audio.stop();
    if(next!=='menu')$('detail').textContent='';
  }
  function status(){
    $('devices').textContent=input.devices.length?'เชื่อมต่อจอยแล้ว  '+input.devices.length+'  เครื่อง':input.coarse?'สัมผัสเพื่อเล่น  •  รองรับจอย':'คีย์บอร์ด  /  จอย 1–2 ตัว';
  }
  function notice(s,t=1.9){$('notice').textContent=s;noticeTime=t;}
  function event(name,x,y,k,i){
    if(name==='notice')notice(x);
    if(name==='zone')notice(cfg.sectors[x][2]);
    if(name==='boss'){
      notice(({heli:'GUNSHIP • หันหน้าเข้าหาเพื่อเล็ง',gate:'ทำลายประตูเหล็ก',boss:'IRON SCORPION • ระวังลำแสง'})[x],2.4);
      audio.music('boss');
    }
    if(name==='music')audio.music(x);
    if(name==='phase')notice('PHASE 0'+x+' • กระโดดข้ามลำแสง');
    if(name==='clear')notice('เคลียร์พื้นที่  ▶  ไปต่อ',1.3);
    if(name==='hurt'){input.rumble(x.i,116,.7);KampaiJuice.feedback('small',{targetEl:$('notice')});}
    if(name==='strike')game.actors.forEach(p=>input.rumble(p.i,230,.86));
    if(name==='gun'&&k===4)input.rumble(i,85,.34);
    art?.event(name,x,y,k);
    audio.play(name,x,y,k,typeof x==='number'&&['gun','boom','hit'].includes(name)?Math.max(-.75,Math.min(.75,(x-game.camera-240)/280)):0);
  }
  function start(count,isDuel=false,checkpoint=0){
    duel=isDuel;KampaiJuice.reset();lastReport=0;art?.reset();
    game=new IronMission(count,event,isDuel,checkpoint);
    input.padFirst=chosenByPad||count===1&&input.devices.length>0;
    setPhase('play');$('join').hidden=count===2||duel;$('pause').hidden=duel;
    KAMPAI.beginRound();audio.start(false);notice(art?'':'กำลังเตรียมฉาก…');
    if(art)art.draw(game,0);
  }
  function join(){
    if(duel||game.actors.length!==1)return;
    game.addPlayer();$('join').hidden=true;
  }
  function home(){game=null;duel=false;KampaiJuice.reset();setPhase('menu');}
  function pause(lost=false){
    if(phase!=='play'||duel)return;
    setPhase('pause');$('title').textContent=lost?'จอยหลุด • พักเกม':'พักเกม';
    $('detail').textContent=lost?'เชื่อมต่อจอยแล้วกดเล่นต่อ หรือใช้คีย์บอร์ดแทนได้':'เดินหน้าเข้าฐาน • ช่วยเพื่อนด้วยการยืนใกล้เมื่อเพื่อนล้ม';
  }
  function resume(){if(!game)return;setPhase('play');audio.start(!!game.boss);}
  function finish(){
    if(phase!=='play'||!game)return;
    const score=Math.max(test?1:0,game.score);
    if(duel){
      setPhase('menu');vs.finish(score,{correct:game.kills});return;
    }
    setPhase('result');$('title').textContent=game.won?'MISSION CLEAR':'ภารกิจล้มเหลว';
    $('stats').replaceChildren();
    for(const p of game.actors){
      const line=document.createElement('div');
      line.textContent=(p.i?'P2 BISHOP':'P1 RAVEN')+'  •  '+p.score.toLocaleString('en-US')+'  /  กำจัด '+p.kills;
      $('stats').append(line);
    }
    const sum=document.createElement('strong');sum.textContent='คะแนนรวม  '+game.score.toLocaleString('en-US');$('stats').append(sum);
    $('detail').textContent='ช่วง '+cfg.sectors[Math.max(0,game.sector)][1]+' / 07  •  '+Math.floor(game.time/60)+' นาที '+Math.floor(game.time%60)+' วินาที';
    $('retry').textContent=game.won||!game.checkpoint?'เล่นอีกครั้ง':'เริ่มจากจุดเซฟ';
    KAMPAI.submitScore(score,{mode:'normal',stars:game.won?3:game.sector>=3?2:game.kills?1:0});
    if(game.won)KAMPAI.sound.correct();else KAMPAI.sound.gameOver();
  }
  function command(action){
    if(action==='devices'){status();return;}
    if(action==='lost'){pause(true);return;}
    if(phase==='play'){
      if(action==='meter')$('meter').hidden=!$('meter').hidden;
      if(action==='join'||action==='joinOrPause'&&game.actors.length===1)join();
      else if(action==='pause'||action==='joinOrPause')pause();
      return;
    }
    if(action==='pause'||action==='back'){
      if(phase==='pause')resume();else if(phase==='help'||phase==='result')home();return;
    }
    const root=phase==='menu'?$('menu'):$('sheet');
    const choices=Array.from(root.querySelectorAll('button')).filter(b=>b.offsetWidth&&b.offsetHeight&&!b.disabled);
    if(!choices.length)return;
    const i=choices.indexOf(document.activeElement);
    if(action==='next'||action==='prev')choices[(i+(action==='next'?1:-1)+choices.length)%choices.length].focus();
    if(action==='choose'){
      chosenByPad=true;choices[Math.max(0,i)].click();chosenByPad=false;
    }
  }
  $('start').onclick=()=>start(1);$('coop').onclick=()=>start(2);$('join').onclick=join;
  $('duel').onclick=()=>vs.openMenu();
  $('help').onclick=()=>{setPhase('help');$('title').textContent='วิธีเล่น';};
  $('pause').onclick=()=>pause();$('resume').onclick=resume;$('home').onclick=home;
  $('exit').onclick=()=>KAMPAI.goHome();
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{$('detail').textContent='ไม่สามารถเปิดเต็มจอได้ในหน้าต่างนี้';}
  };
  document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'ย่อจอ':'เต็มจอ';});
  $('retry').onclick=()=>{const pad=input.padFirst;start(game.actors.length,false,game.won?0:game.checkpoint);input.padFirst=pad;};
  window.addEventListener('blur',()=>{input.clear();pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  if(test){
    $('finish').onclick=finish;
    window.ironTest={get game(){return game;},get art(){return art;},input};
  }
  status();
  function tick(delta){
    input.poll();
    if(!game||phase!=='play'||!art)return;
    const dt=Math.min(.1,delta/1000);carry+=dt;
    while(carry>=1/60&&!game.done){
      game.tick(input.read(game.actors.length));carry-=1/60;
    }
    art.draw(game,dt);
    if(noticeTime>0&&(noticeTime-=dt)<=0)$('notice').textContent='';
    if(!$('meter').hidden){
      frames++;meterTime+=delta;
      if(meterTime>=500){$('meter').textContent=Math.round(1000*frames/meterTime)+' FPS';frames=meterTime=0;}
    }
    if(duel&&game.time-lastReport>.25){lastReport=game.time;vs.report(game.score,{correct:game.kills});}
    if(game.done)finish();
  }
  if(!KampaiPhaser.isHeadlessStub()){
    const names=['falls','fort','troops','machines','terrain'];
    // Use the display refresh directly. A second 60 Hz timer skips near-boundary frames.
    // The mission itself still advances in fixed 1/60 s steps.
    const config=KampaiPhaser.createConfig({parent:'stage',width:480,height:270,pixelArt:true,
      fps:{target:60,limit:0,smoothStep:false},scene:{
      preload(){
        this.load.on('loaderror',file=>{notice('โหลดฉากไม่สำเร็จ • ลองเปิดใหม่',900);console.error(file.key);});
        names.forEach(n=>this.load.image(n,n+'.webp'));
      },
      create(){
        const images=Object.fromEntries(names.map(n=>[n,this.textures.get(n).getSourceImage()]));
        const frame=this.textures.createCanvas('iron-frame',480,270);
        this.add.image(0,0,'iron-frame').setOrigin(0);
        art=new IronArt(images,frame.context);
        if(game)notice('');
      },
      update(time,delta){tick(delta);}
    }});
    config.type=Phaser.CANVAS;config.scale.mode=Phaser.Scale.NONE;config.scale.autoCenter=Phaser.Scale.NO_CENTER;
    config.audio={noAudio:true};config.input={keyboard:false,mouse:false,touch:false};
    const phaser=new Phaser.Game(config);
    addEventListener('pagehide',e=>{if(!e.persisted)phaser.destroy(true);});
  }
})();
