// Short, layered weapon transients. Reuse one filtered noise buffer per audio context.
window.IronAudio=class IronAudio {
  start(boss){
    KAMPAI.sound.unlock();
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!this.ctx&&AC){
      const c=this.ctx=new AC();
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const a=this.noise.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      this.bus=c.createDynamicsCompressor();this.bus.threshold.value=-15;this.bus.connect(c.destination);
    }
    this.ctx?.resume().catch(()=>{});this.music(boss?'boss':'arcade');
  }
  music(id){KAMPAI.sound.bgmStop();KAMPAI.sound.defaultBgm(id);KAMPAI.sound.bgmStart();}
  stop(){this.ctx?.suspend().catch(()=>{});KAMPAI.sound.bgmStop();}
  play(name,x,y,k,pan=0){
    const c=this.ctx;if(!c||document.getElementById('kbtn-sfx')?.classList.contains('off'))return;
    const vol=KAMPAI.sound.getSfxVolume();if(!vol)return;
    const tone=(wave,f1,f2,d,v,delay=0)=>{
      const t=c.currentTime+delay,g=c.createGain(),noise=wave==='noise',s=noise?c.createBufferSource():c.createOscillator();
      let pitch;
      if(noise){
        const filter=c.createBiquadFilter();filter.type='lowpass';s.buffer=this.noise;s.connect(filter).connect(g);pitch=filter.frequency;
      }else{s.type=wave;s.connect(g);pitch=s.frequency;}
      pitch.setValueAtTime(f1,t);pitch.exponentialRampToValueAtTime(f2,t+d);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p).connect(this.bus);}
      else g.connect(this.bus);
      s.start(t);s.stop(t+d+.012);
    };
    if(name==='gun'){
      if(k>4){tone('sawtooth',k===5?1440:760,87,.146,.085);if(k===6)tone('square',250,1090,.13,.05);}
      else{
        tone('noise',[5200,3200,7200,1700,950][k],175,[.1,.075,.31,.16,.4][k],k===3?.13:.36);
        tone('triangle',[217,195,135,96,112][k],40,k===4?.41:.12,k===3?.06:.24);
      }
    }else if(name==='boom'||name==='missile'||name==='strike'){
      const s=Math.min(2,k||1);tone('noise',2900,55,.44*s,.52);tone('sine',129,29,.36*s,.47);
      if(s>1)tone('noise',790,70,.51,.29,.094);
    }else if(name==='hit'){tone('square',415,136,.056,.035);}
    else if(name==='jump')tone('triangle',185,485,.128,.085);
    else if(name==='box'||name==='roll')tone('noise',1100,256,.17,.26);
    else if(name==='hurt')tone('sawtooth',179,43,.23,.145);
    else if(name==='warning'||name==='phase'){tone('square',670,664,.105,.07);tone('square',670,664,.105,.07,.15);}
    else if(name==='pickup'||name==='clear'){tone('triangle',600,810,.108,.17);tone('triangle',1195,1220,.14,.14,.08);}
  }
};
