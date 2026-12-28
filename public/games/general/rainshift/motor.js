// Continuous engine, wind, rubber and impact buses. Audio starts inside a user gesture.
function createMotor() {
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx=new Ctx(), master=ctx.createGain(), compressor=ctx.createDynamicsCompressor();
  master.gain.value=0;
  master.connect(compressor).connect(ctx.destination);
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const raw=buffer.getChannelData(0);
  for(let i=0;i<raw.length;i++)raw[i]=Math.random()*2-1;
  function source(type,band,q) {
    const tone=type!=='noise', node=tone?ctx.createOscillator():ctx.createBufferSource();
    if(tone)node.type=type;
    else{node.buffer=buffer;node.loop=true;}
    const filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    filter.type=band;filter.Q.value=q;
    gain.gain.value=0;
    node.connect(filter).connect(gain).connect(master);node.start();
    return (hz,level,harmonic=1)=>{
      const now=ctx.currentTime;
      if(tone)node.frequency.setTargetAtTime(hz,now,.037);
      filter.frequency.setTargetAtTime(hz*harmonic,now,.045);
      gain.gain.setTargetAtTime(level,now,.025);
    };
  }
  const low=source('triangle','lowpass',.6), combustion=source('sawtooth','lowpass',2.7);
  const over=source('sawtooth','bandpass',1.6),wind=source('noise','bandpass',.77);
  const turbo=source('noise','bandpass',1.1),rubber=source('noise','bandpass',10);
  const impact=source('noise','lowpass',1.3);
  const echo=ctx.createDelay(.2), feedback=ctx.createGain();
  echo.delayTime.value=.127;
  master.connect(echo).connect(feedback);feedback.connect(echo);feedback.connect(compressor);
  let prev=0;
  return {
    resume(){ctx.resume().catch(()=>{});},
    quiet(){master.gain.setTargetAtTime(0,ctx.currentTime,.015);},
    drive(game,gas) {
      const rpm=game.rpm, v=game.p.v/93, cut=game.shift>0;
      const active=!document.getElementById('kbtn-sfx').classList.contains('off');
      master.gain.setTargetAtTime(active ? .66*KAMPAI.sound.getSfxVolume():0,ctx.currentTime,.016);
      feedback.gain.setTargetAtTime(Route.tunnel(game.p.s)?.39:.025,ctx.currentTime,.14);
      const hz=rpm/60*(cut?.84:1), torque=cut?.25:.5+.5*gas;
      low(hz,torque*.215,2.3);
      combustion(hz*1.5,torque*.129,2.2+gas*.92);
      over(hz*3.02,torque*.103,2.7);
      wind(340+v*480,.011+v*.23+(Route.wet(game.p.s)?.073*v:0));
      turbo(1640+v*1110,game.boost?.41:cut?.144:.024*v);
      rubber(1350+v*380+52*Math.sin(game.time*31),.79*game.drift+(game.p.brake?.31*v:0));
      impact(170+game.hit*470,game.hit>prev?2.4:game.hit*.99+(cut?.118:0));
      prev=game.hit;
    }
  };
}
