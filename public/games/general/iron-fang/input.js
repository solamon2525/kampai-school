window.IronInput=class IronInput {
  constructor(command){
    this.command=command;
    this.pressed=new Set();this.edges=new Set();this.touch={};this.tap={};
    this.devices=[];this.last=new Map();this.states=[];this.padFirst=false;
    this.coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
    const bindings=new Set(GAME_CONFIG.keys.flatMap(k=>Object.values(k)).concat(['Space','ShiftLeft']));
    addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(document.body.dataset.phase==='play'&&(bindings.has(e.code)||e.code==='Enter'))e.preventDefault();
      if(e.repeat)return;
      if(e.code==='Escape')command('pause');
      if(e.code==='Enter'&&document.body.dataset.phase==='play')command('join');
      if(e.code==='F3'){e.preventDefault();command('meter');}
      this.pressed.add(e.code);this.edges.add(e.code);
    });
    addEventListener('keyup',e=>this.pressed.delete(e.code));
    addEventListener('gamepaddisconnected',e=>{this.last.delete(e.gamepad.index);command('lost');});
    for(const b of document.querySelectorAll('[data-act]')){
      const key=b.dataset.act;
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.touch[key]=this.tap[key]=true;};
      b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{this.touch[key]=false;};
    }
    const stick=document.getElementById('stick'),knob=document.getElementById('knob');
    let fid=null;
    const steer=e=>{
      if(e.pointerId!==fid)return;
      const r=stick.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
      const length=Math.max(1,Math.hypot(x,y));
      this.touch.left=x/length<-.36;this.touch.right=x/length>.36;this.touch.up=y/length<-.39;this.touch.down=y/length>.39;
      knob.style.transform='translate('+65*x/length+'%,'+65*y/length+'%)';
    };
    stick.onpointerdown=e=>{e.preventDefault();fid=e.pointerId;stick.setPointerCapture(fid);steer(e);};
    stick.onpointermove=steer;
    stick.onlostpointercapture=()=>{fid=null;knob.style.transform='';for(const k of ['left','right','up','down'])this.touch[k]=false;};
  }
  clear(){this.pressed.clear();this.edges.clear();this.touch={};this.tap={};this.states=[];}
  poll(){
    const old=this.devices.length;
    try{this.devices=Array.from(navigator.getGamepads?.()||[]).filter(g=>g?.connected!==false&&g).slice(0,2);}
    catch{this.devices=[];}
    if(old!==this.devices.length)this.command('devices');
    this.devices.forEach((g,i)=>{
      const b=g.buttons.map(v=>v.pressed||v.value>.45),last=this.last.get(g.index)||[];
      b[12]||=g.axes[1]<-.48;b[13]||=g.axes[1]>.48;b[14]||=g.axes[0]<-.42;b[15]||=g.axes[0]>.42;
      const press=k=>b[k]&&!last[k];
      this.last.set(g.index,b);
      const hot=this.states[i]||{};
      this.states[i]={left:b[14],right:b[15],up:b[12],down:b[13],lock:b[5],shoot:b[2]||b[7],
        jump:hot.jump||press(0),roll:hot.roll||press(1),swap:hot.swap||press(4),bomb:hot.bomb||press(3),power:hot.power||press(6)};
      if(document.body.dataset.phase!=='play'){
        if(press(12)||press(14))this.command('prev');
        if(press(13)||press(15))this.command('next');
        if(press(0)||press(9))this.command('choose');
        if(press(1))this.command('back');
      }else if(press(9))this.command(i===1?'joinOrPause':'pause');
    });
  }
  read(count){
    const both=count===2&&this.devices.length===1&&!this.padFirst;
    const result=GAME_CONFIG.keys.map((map,i)=>{
      const out={},gamepad=both?(i?this.states[0]:null):(this.devices[i]?this.states[i]:null);
      for(const [key,code] of Object.entries(map)){
        const held=['left','right','up','down','lock','shoot'].includes(key);
        out[key]=!!(gamepad?.[key]||this.edges.has(code)||held&&this.pressed.has(code)||
          !i&&(this.tap[key]||held&&this.touch[key]));
      }
      if(i===0){out.jump||=this.edges.has('Space');out.roll||=this.edges.has('ShiftLeft');}
      return out;
    });
    for(const p of this.states)if(p)for(const k of ['jump','roll','swap','bomb','power'])p[k]=false;
    this.edges.clear();this.tap={};return result;
  }
  rumble(i,ms,force){
    const actuator=(this.devices[i]||this.devices[0])?.vibrationActuator;
    if(!actuator?.playEffect)return;
    try{actuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:force,weakMagnitude:force*.6})?.catch(()=>{});}catch{}
  }
};
