// Each biome uses the same four collision planes. Decorative motion never consumes game RNG.
const RunnerArt = (() => {
  const themes = [
    ['ทุ่งกังหัน', 203, 164, 98],
    ['ป่าเห็ด', 257, 181, 155],
    ['ทะเลทราย', 16, 43, 22],
    ['แดนหิมะ', 227, 191, 203],
    ['ภูเขาไฟ', 332, 19, 349],
    ['ดวงดาว', 245, 286, 258],
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ink = 'hsl(224 54% 17%)', paper = 'hsl(45 100% 98%)', gold = 'hsl(44 100% 63%)';
  const tint = (h, l, s = 72) => 'hsl(' + h + ' ' + s + '% ' + l + '%)';
  function fill(c, paint, line = 0) {
    c.fillStyle = paint;
    c.fill();
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function oval(c, x, y, w, h, paint, line) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    fill(c, paint, line);
  }
  function box(c, x, y, w, h, radius, paint, line) {
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    fill(c, paint, line);
  }
  function poly(c, paint, ...points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
    c.closePath();
    fill(c, paint);
  }
  function gradient(c, y, end, top, bottom) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }
  function landmark(c, world, hue, t) {
    const light = tint(hue, 81), dark = tint(hue, 43);
    switch (world) {
      case 1:
        poly(c, paper, -15,0, -7,-73, 7,-73, 15,0);
        poly(c, tint(9,62), -17,-67, 0,-87, 17,-67);
        box(c,-3,-49,6,11,3,dark);
        c.translate(0,-69);
        c.rotate(t/230);
        for (let i=0;i<4;i++) {
          c.rotate(Math.PI/2);
          poly(c,paper, 0,0, 0,-42, 11,-39, 5,-12);
        }
        oval(c,0,0,5,5,dark);
        break;
      case 2:
        box(c,-9,-64,18,70,8,light);
        oval(c,0,-60,40,22,tint(334,69));
        oval(c,-14,-69,8,6,paper);
        oval(c,13,-61,6,5,paper);
        break;
      case 3:
        poly(c,dark,-76,0, 0,-91, 76,0);
        poly(c,light,-76,0, 0,-91, -12,0);
        break;
      case 4:
        for (let i=0;i<3;i++) {
          const y = -i*22, w = 37-i*6;
          poly(c,dark,-w,y, 0,y-56, w,y);
          poly(c,paper,-w*.7,y-18, 0,y-56, w*.7,y-18, 0,y-25);
        }
        break;
      case 5:
        poly(c,dark,-76,0, -16,-85, 16,-85, 76,0);
        poly(c,gold,-16,-85, 16,-85, 24,-73, 10,-76, 6,-43, -3,-77, -22,-69);
        for(let i=0;i<6;i++) oval(c,12*Math.sin(i*5),-87-(t*.2+i*11)%64,2,3,gold);
        break;
      case 6:
        c.rotate(-.3);
        oval(c,0,-65,35,35,gradient(c,-100,-30,gold,tint(338,64)));
        oval(c,0,-65,58,4,light);
    }
  }
  function scene(c,w,h,offset,world) {
    const [, sky, horizon, land] = themes[world-1];
    const t = reduced.matches ? 0 : offset;
    const unit = h/720;
    c.save();
    c.scale(unit,unit);
    const width = w/unit;
    c.fillStyle = gradient(c,0,600,tint(sky,world>=5?19:52),tint(horizon,world===6?52:88));
    c.fillRect(0,0,width,720);
    const sun = width*.78;
    c.globalAlpha=.18;
    oval(c,sun,147,85,85,paper);
    c.globalAlpha=.9;
    oval(c,sun,147,56,56,world>=5?gold:paper);
    for(let i=0;i<50;i++) {
      const x = ((i*397-t*.06)%width+width)%width;
      const y = (i*173+(world===4?t*.12:0))%650;
      oval(c,x,y,i%3+1,i%3+1,paper);
    }
    for(let x=-(t*.08%480);x<width+200;x+=480) {
      c.globalAlpha=.35;
      oval(c,x,176,110,11,paper);
      oval(c,x+36,164,40,22,paper);
      oval(c,x-14,157,33,29,paper);
    }
    for(let layer=0;layer<3;layer++) {
      const y = 432+layer*111;
      const span = 410-layer*53;
      c.globalAlpha=.42+layer*.22;
      for(let x=-(t*(.12+layer*.08)%span);x<width+span;x+=span) {
        if (layer===1 && Math.round((x + t*.2%span)/span)%2===0) {
          c.save();
          c.translate(x,y-140);
          c.scale(1.7,1.7);
          landmark(c,world,land,t);
          c.restore();
        }
        c.beginPath();
        c.moveTo(x-span,y);
        c.quadraticCurveTo(x,y-320,x+span,y);
        c.lineTo(x+span,720);
        c.lineTo(x-span,720);
        fill(c,gradient(c,y-160,y+80,tint(land,70-layer*12),tint(land,42-layer*10)));
      }
    }
    c.globalAlpha=1;
    // Small foreground details live below the lowest track, outside the reading area.
    for(let k=0;k<width/56+2;k++) {
      const x=k*56-(t*.65%56);
      const y=702+Math.sin(k*2)*10;
      if(world===1 || world===2) {
        poly(c,tint(land,47),x-16,y-18,x+6,y+6,x+14,y-23,x+9,720,x-18,720);
        oval(c,x,y-15,7,7,k%2?gold:paper);
        oval(c,x,y-15,3,3,tint(23,58));
      } else {
        poly(c,tint(land,60),x-10,y,x,y-16,x+10,y,x,y+8);
        poly(c,tint(land,85),x-10,y,x,y-16,x,y+8);
      }
    }
    for(let i=0;i<4;i++) {
      const y = 288+i*720/6.5;
      c.fillStyle=gradient(c,y-95,y,'transparent','rgb(16 35 73 / 22%)');
      c.fillRect(0,y-95,width,95);
      box(c,-4,y,width+8,22,4,tint(land,24,45),3);
      box(c,-4,y,width+8,11,4,tint(land,58),0);
      c.fillStyle=tint(land,86);
      c.fillRect(0,y,width,4);
      for(let x=-(t%104);x<width;x+=104) {
        box(c,x,y+5,36,3,2,paper);
        poly(c,ink,x+58,y+11,x+65,y+11,x+61,y+22);
      }
    }
    c.restore();
  }
  const reactions = [0,0];
  function react(slot, good) {
    reactions[slot-1] = (performance.now()+450)*(good?1:-1);
  }
  function hero(c,x,y,frame,slot,giant,invincible,slow,confused,shield,ghost,streak,jumping,squash,sheet,animTime) {
    const accent = slot===1?tint(8,58,95):tint(163,48,92);
    const beat = reduced.matches ? 0 : Math.sin(frame * (slow ? .09 : .17));
    const reaction = reactions[slot-1];
    const mood = ghost || Math.abs(reaction)<performance.now()?0:Math.sign(reaction);
    const size = Math.max(.5,Math.min(1.9,c.canvas.height/700))*(giant?1.28:1);
    const sx = (squash && squash.sx) ? squash.sx : 1;
    const sy = (squash && squash.sy) ? squash.sy : 1;
    c.save();
    c.translate(x,y);
    c.scale(size,size);
    oval(c,0,-1,29,4,'rgb(20 32 58 / 28%)');
    if (sheet && window.KAMPAI && typeof window.KAMPAI.pickCharacterFrame === 'function' && typeof window.KAMPAI.characterFrameRect === 'function') {
      const stateName = mood < 0 ? 'hurt' : (mood > 0 ? 'happy' : (jumping ? 'jump' : 'run'));
      const fIdx = window.KAMPAI.pickCharacterFrame({ state: stateName, onGround: !jumping, animTime: animTime || frame * 0.16 });
      const rect = window.KAMPAI.characterFrameRect(fIdx);
      const drawW = 86, drawH = 86;
      c.save();
      c.scale(sx, sy);
      if (ghost) c.globalAlpha = 0.55;
      if (shield || invincible) {
        oval(c,0,-drawH*0.5,46,48,'rgb(188 250 255 / 32%)');
        c.lineWidth=4; c.strokeStyle=shield?paper:gold; c.stroke();
      }
      c.drawImage(sheet, rect.sx, rect.sy, rect.fw, rect.fh, -drawW*0.5, -drawH + 6, drawW, drawH);
      c.restore();
      c.restore();
      return;
    }
    c.scale(sx, sy);
    c.translate(0,-39-Math.abs(beat)*4);
    if (!reduced.matches && mood) {
      const pulse = Math.sin(Math.PI * (Math.abs(reaction) - performance.now()) / 450);
      c.translate(0, mood>0 ? -10*pulse : 3*pulse);
      c.scale(1-pulse*mood*.08, 1+pulse*mood*.08);
      c.rotate((mood>0 ? -.11 : .16)*pulse);
    }
    if (shield || invincible) {
      oval(c,0,0,46,48,'rgb(188 250 255 / 35%)');
      c.lineWidth=4;
      c.strokeStyle=shield?paper:gold;
      c.stroke();
    }
    if (streak>=3 && !ghost) {
      for(let i=0;i<Math.min(12,streak);i++) {
        oval(c,-24-i*6,8+Math.sin(i+beat)*11,streak>=5?6:3,2,i%2?paper:gold);
      }
    }
    for(const side of [-1,1]) {
      const step = side*(jumping?1:beat);
      box(c,step*15-11,26-Math.max(0,step)*8,22,11,5,ink);
      box(c,step*15-9,29-Math.max(0,step)*8,18,5,2,paper);
    }
    box(c,-16,-3,34,32,13,accent,3);
    oval(c,6,15,9,10,gold);
    oval(c,-14-beat*7,13-(jumping?12:0),8,9,ink);
    poly(c,accent,-7,2,-46,beat*6,-36,8,-48,15+beat*5,-9,11);
    for(const side of [-1,1]) {
      if(slot===1) oval(c,side*19,-32,10,10,ink);
      else poly(c,ink,side*24,-44,side*26,-17,side*3,-27);
    }
    box(c,-26,-35,55,42,19,paper,3);
    box(c,-26,-31,54,10,5,accent);
    box(c,-5,-34,14,14,5,gold,2);
    for(const eye of [-5,18]) {
      oval(c,eye,-9,8,10,ink);
      if(mood>0 || frame%430<6) box(c,eye-4,-10,8,2,1,paper);
      else oval(c,eye+2,-12,2.6,3,paper);
    }
    oval(c,7,-5,3,mood<0?5:2,ink);
    if(slow || confused || streak>=10) {
      c.font='bold 15px Sarabun, sans-serif';
      c.textAlign='center';
      c.fillStyle=paper;
      c.strokeStyle=ink;
      c.lineWidth=4;
      const label=confused?'↔':slow?'ช้า':streak>=20?'PERFECT':streak>=15?'SUPER':'FEVER';
      c.strokeText(label,0,-49);
      c.fillText(label,0,-49);
    }
    c.restore();
  }
  function block(c,x,y,value,correct,chosen,resolved) {
    const size=Math.min(1.85,Math.max(.48,c.canvas.height/720));
    c.save();
    c.translate(x,y-48*size);
    c.scale(size,size);
    const hue=resolved && chosen?(correct?155:5):42;
    box(c,-39,-32,78,72,16,tint(hue,38),4);
    box(c,-39,-36,78,68,16,gradient(c,-36,32,tint(hue,91),tint(hue,60,98)),4);
    box(c,-27,-30,54,4,2,paper);
    c.fillStyle=ink;
    c.font='900 36px "Fredoka One", Sarabun, sans-serif';
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(resolved && chosen?(correct?'✓':'×'):value,0,1,65);
    c.restore();
  }
  return { scene, hero, block, react, themes };
})();
window.RunnerArt = RunnerArt;
