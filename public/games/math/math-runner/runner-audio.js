// The SDK owns user preferences, audio unlock, custom school music and the music clock.
const RunnerAudio = (() => {
  const motifs = [
    [4,7,9,7,12,9,7,2], [9,12,11,7,4,2,4,7], [0,4,7,11,7,4,2,4],
    [12,7,4,9,7,2,4,7], [0,0,7,4,9,7,4,2], [7,14,11,9,12,16,14,11],
  ];
  function tick(note, beat, time) {
    if (!started || isGameOver || gamePaused || document.hidden) return;
    const volume = window.speechSynthesis?.speaking ? .22 : 1;
    const step = beat % 8;
    const root = [0,-5,-3,-7][Math.floor(beat/8)%4];
    const pitch = n => 329.63 * 2**(n/12);
    const chain = mode === 'local_2p' ? Math.max(p1Combo,p2Combo) : combo;
    const urgent = (mode === 'time' || mode === 'local_2p') && gameTimeLeft <= 10;
    if (step%4===0) note(pitch(root-12),time,.51,.64*volume,'sine');
    if (step!==3 && step!==7 || chain>=3) {
      note(pitch(root+motifs[level-1][step]),time,.32,.36*volume,level===4?'sine':'triangle');
    }
    if (chain>=5 && step%2) note(pitch(root+19),time+.125,.16,.18*volume,'sine');
    if (chain>=10 || urgent) note(step%2?900:94,time,.105,.38*volume,'triangle');
  }
  const cues = {
    jump:[330,494], land:[196], warning:[392,294,392], shield_collect:[440,659,880],
    shield_break:[587,392,220], mushroom:[262,330,392], star:[784,988,1175,1568],
    poison:[294,247], lightning:[466,330,247], egg:[523,659], heart:[523,784,1047],
    double:[659,659,988], magnet:[392,523,659,784], bomb:[147,98], oneup:[523,659,784,1047],
    wrong:[330,247], stage:[523,659,784,988,1047], hit:[220,165], countdown:[880],
    start:[392,494,587], wind:[523,392], fever:[659,784,988,1319,1568],
  };
  let context, bus;
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      bus = context.createGain();
      bus.connect(context.destination);
    }
    if (context.state==='suspended') context.resume().catch(()=>{});
  }
  function play(key, chain=0) {
    if (!context || document.hidden || gamePaused || localStorage.getItem('mr_sfx')==='0') return;
    const notes = key==='correct' ? (chain && chain%5===0 ? cues.fever : [523,659,784]) : cues[key];
    if (!notes) return;
    const rate = 2**(Math.min(chain,12)/12);
    const soft = key==='land' || key==='jump' || key==='countdown';
    notes.forEach((hz,i)=>{
      const o=context.createOscillator(), g=context.createGain();
      const t=context.currentTime+i*.066;
      o.type=soft || key==='wrong'?'sine':'triangle';
      o.frequency.value=hz*rate;
      g.gain.setValueAtTime(.0001,t);
      g.gain.exponentialRampToValueAtTime(soft ? .035 : .085,t+.013);
      g.gain.exponentialRampToValueAtTime(.0001,t+.2);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t+.22);
    });
  }
  function silence() {
    if (!context) return;
    bus.disconnect();
    bus=context.createGain();
    bus.connect(context.destination);
  }
  return { music:{bpm:112,tick}, play, unlock, silence };
})();
window.RunnerAudio = RunnerAudio;
