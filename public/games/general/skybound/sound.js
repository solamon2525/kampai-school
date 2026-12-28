// Short, event-driven sword and movement sounds, routed through the shared SFX setting.
window.SkySound=class SkySound {
  start(zone){
    const Type=window.AudioContext||window.webkitAudioContext;
    KAMPAI.sound.unlock();
    if(Type&&!this.ctx){
      const c=this.ctx=new Type();
      this.noise=c.createBuffer(1,Math.round(c.sampleRate*.6),c.sampleRate);
      const a=this.noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1;
    }
    this.ctx?.resume().catch(()=>{});
    this.change(zone);
  }
  change(zone){
    KAMPAI.sound.bgmStop();
    KAMPAI.sound.defaultBgm(['warm','adventure','boss'][zone]);
    KAMPAI.sound.bgmStart();
  }
  play(event,x,y,n,crit){
    const c=this.ctx;
    if(!c||document.getElementById('kbtn-sfx')?.classList.contains('off'))return;
    const vol=KAMPAI.sound.getSfxVolume();
    function pulse(type,from,to,duration,strength,noise){
      const node=noise?c.createBufferSource():c.createOscillator(),g=c.createGain(),t=c.currentTime;
      let pitch;
      if(noise){
        node.buffer=noise;
        const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=1.7;node.connect(f).connect(g);pitch=f.frequency;
      }else{node.type=type;node.connect(g);pitch=node.frequency;}
      pitch.setValueAtTime(from,t);pitch.exponentialRampToValueAtTime(to,t+duration);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(strength*vol,t+.008);
      g.gain.exponentialRampToValueAtTime(.0001,t+duration);
      g.connect(c.destination);node.start(t);node.stop(t+duration);
    }
    const air=(a,b,t,g)=>pulse('',a,b,t,g,this.noise);
    switch(event){
      case 'jump':pulse('sine',n?480:225,n?1160:640,.19,.09);break;
      case 'land':air(510,100,.12,.18);break;
      case 'dash':air(120,2400,.27,.42);break;
      case 'cast':air(n==='cut'?4700:2600,245,n==='cut'?.19:.42,.54);break;
      case 'hit':air(1200,78,.17,.56);pulse('triangle',crit?243:164,44,.17,.19);break;
      case 'hurt':pulse('sawtooth',175,46,.21,.08);break;
      case 'coin':pulse('sine',1170,1800,.091,.058);break;
      case 'boom':air(480,51,.54,.67);pulse('sine',130,32,.43,.28);break;
      case 'warn':pulse('triangle',248,125,.54,.12);break;
      case 'kill':air(1650,230,.31,.36);break;
      case 'bell':case 'treasure':case 'heal':case 'upgrade':case 'level':KAMPAI.sound.correct();break;
    }
  }
};
