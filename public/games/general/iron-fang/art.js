window.IronArt = class IronArt {
  constructor(img,ctx){
    this.c=ctx;this.fx=[];this.flash=0;this.shake=0;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.last=0;
    // Rasterize each source rectangle once at its logical resolution.
    const sprite=(key,x,y,w,h,W,H)=>{
      const frame=document.createElement('canvas');frame.width=W;frame.height=H;
      const c=frame.getContext('2d');c.imageSmoothingQuality='high';
      c.drawImage(img[key],x,y,w,h,0,0,W,H);
      return frame;
    };
    this.mech=[[22,160,574,338,85,49],[616,137,627,349,123,68],[5,650,630,537,151,127],[629,746,622,438,62,45]]
      .map(r=>sprite('machines',...r));
    this.soldiers=[[4,300],[322,612],[632,908],[932,1227]].map(([t,b],i)=>
      Array.from({length:4},(_,k)=>sprite('troops',k*316,t,312,b-t,i<2?39:35,i<2?36:32)));
    this.bg=['falls','fort'].map(n=>sprite(n,0,0,img[n].width,img[n].height,540,270));
    this.tile=[77,405,719].map((y,i)=>sprite('terrain',0,y,1672,i?178:198,384,i?39:45));
    this.ledge=sprite('terrain',45,408,620,164,123,23);
    this.colors=['#ff7042','#56dbff'];
    this.particles=[];
    this.huts=[];
    for(let i=0;i<4;i++)this.huts.push(this.scenery(i));
  }
  scenery(k){
    const canvas=document.createElement('canvas');canvas.width=170;canvas.height=164;
    const c=canvas.getContext('2d');
    function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
    if(k===0){
      for(let i=0;i<23;i++){
        const x=55+Math.round(Math.cos(i*.084)*19),y=38+i*6;
        rect(x,y,10,7,'#163b34');rect(x,y,3,6,'#41603e');rect(x,y,11,2,'#122d2c');
      }
      for(let i=0;i<9;i++)for(let j=0;j<20;j++){
        const x=75+Math.round(Math.cos(i*.74)*j*3.7),y=40+Math.round(Math.sin(i*.74)*j*1.6-j*2+j*j*.15);
        const w=2+Math.floor(4*Math.sin(j*.16));
        rect(x,y,w*2,w*3,'#113e36');rect(x,y,w,w*2,j%4?'#226043':'#2c704c');
        if(j%3)rect(x,y,4,2,'#689840');
      }
    }else if(k===1){
      rect(19,86,133,78,'#563034');
      for(let x=22;x<150;x+=9){rect(x,90,7,72,'#905339');rect(x,90,2,72,'#c78144');}
      for(let y=0;y<28;y++){rect(47-y,53+y*1.45,74+y*2,4,y%7?'#a35731':'#ef9d46');}
      rect(11,93,145,6,'#432b27');rect(28,101,36,60,'#352833');rect(85,105,46,24,'#362931');
      rect(87,107,42,17,'#fcb24e');rect(105,106,5,20,'#542724');rect(82,113,53,3,'#542724');
    }else if(k===2){
      rect(32,44,110,120,'#252c3a');rect(37,50,100,113,'#464859');
      for(let y=50;y<162;y+=15){rect(36,y,102,4,'#232332');rect(36,y+4,102,1,'#898173');}
      rect(19,38,135,12,'#302f3c');rect(20,38,134,2,'#dca369');
      for(let x=30;x<151;x+=26){rect(x,5,3,35,'#2e2934');rect(x,12,26,2,'#3c3339');}
      rect(41,66,90,28,'#303042');rect(47,70,78,16,'#372838');
      for(let x=48;x<126;x+=12)rect(x,72,8,10,'#ee7531');
    }else{
      for(let j=0;j<44;j++){
        const x=(j*73)%162,y=148-Math.round(12*Math.sin(j*1.9));
        rect(x,y,8,164-y,'#0b2827');rect(x,y-4,5,14,'#1c4533');rect(x+3,y-6,3,6,'#578040');
      }
    }
    return canvas;
  }
  reset(){this.particles.length=this.fx.length=0;this.shake=this.flash=0;}
  event(name,x,y,size=1){
    if(name==='arc')this.fx.push({name,x:x.x,y:x.y-20,X:y.x,Y:y.y-20,t:.13});
    if(name==='beam'||name==='strike'){this.fx.push({name,t:.28});this.shake=3;}
    if(name==='hurt')this.shake=3;
    if(name==='missile'){this.fx.push({name,x,t:.21});this.event('boom',x,215,1.15);}
    if(name==='boom'||name==='box'||name==='hit'){
      const explosion=name==='boom';
      if(explosion){
        this.fx.push({name,x,y,t:.38,size});
        this.shake=Math.max(this.shake,Math.min(4,size*1.5));
        if(size>=2)this.flash=.055;
      }
      const count=explosion?Math.ceil(18*size):name==='box'?12:4;
      for(let i=0;i<count&&this.particles.length<500;i++)this.particles.push({
        x,y,vx:(Math.random()-.5)*164,vy:-Math.random()*133,
        t:.1+Math.random()*(explosion?.65:.17),color:name==='box'?'#e7ad5e':['#ffe39b','#ff9d35','#eb5326','#fffde0'][i%4]});
    }
  }
  rect(x,y,w,h,color){this.c.fillStyle=color;this.c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  text(s,x,y,col='#fff',size=8,align='left'){
    const c=this.c;c.font='bold '+size+'px monospace';c.textAlign=align;c.fillStyle='#0b1320';
    c.fillText(s,Math.round(x+1),Math.round(y+1));c.fillStyle=col;c.fillText(s,Math.round(x),Math.round(y));
  }
  drawSprite(frame,x,y,flip=false,rotation=0){
    const c=this.c;x=Math.round(x);y=Math.round(y);
    if(flip||rotation){
      c.save();c.translate(x,y-Math.floor(frame.height/2));if(flip)c.scale(-1,1);if(rotation)c.rotate(rotation);
      c.drawImage(frame,-(frame.width>>1),-(frame.height>>1));c.restore();
    }else c.drawImage(frame,x-(frame.width>>1),y-frame.height);
  }
  backdrop(m){
    const c=this.c,cam=m.camera,t=m.time;
    const sunset=Math.max(0,Math.min(1,(cam-6900)/1450));
    const layer=(sprite,speed,y,w,offset=0)=>{
      for(let x=-(cam*speed+offset)%w;x<480;x+=w)c.drawImage(sprite,Math.round(x),y);
    };
    const bg=this.bg[sunset===1?1:0];
    const bx=-Math.round(29+29*Math.sin(cam*.0017));
    c.drawImage(bg,bx,0);
    if(sunset>0&&sunset<1){c.globalAlpha=sunset;c.drawImage(this.bg[1],bx,0);c.globalAlpha=1;}
    if(sunset<1){
      for(let k=0;k<37;k++)this.rect((k*117+22*t)%490,228+k%12*4,5+k%9,1,'#a1fff866');
      for(let k=0;k<8;k++)this.rect(70+(k*39-cam*.17)%350,60+Math.sin(t*1.7+k)*24,k%3+1,1,'#fbffb7');
    }
    c.globalAlpha=.9;
    if(cam<8500)layer(this.huts[0],.48,61,274,143);
    if(cam>4860&&cam<8110)layer(this.huts[1],.8,65,223);
    if(cam>10700)layer(this.huts[2],.74,62,265);
    c.globalAlpha=1;
    const tile=cam<2800?0:cam<5230?1:cam<8390?0:2;
    if(tile!==1){
      if(!tile)layer(this.huts[3],.94,64,166);
      else for(let x=-cam%52;x<480;x+=52){
        this.rect(x,202,4,24,'#302e38');this.rect(x,203,52,3,'#433e48');this.rect(x,202,52,1,'#d59057');
      }
      this.rect(0,225,480,45,'#121313');
    }
    layer(this.tile[tile],1,223,384);
    if(tile===1)for(let x=-cam%142;x<480;x+=142){this.rect(x,251,12,20,'#382628');this.rect(x+3,254,6,16,'#875138');}
    for(const s of m.platforms){
      const x=s.x-cam;if(x<-150||x>480)continue;
      c.drawImage(this.ledge,Math.round(x),s.y-1,s.w,20);
    }
    for(const b of m.crates){
      const x=b.x-cam,y=b.y-22;if(x>495)continue;
      this.rect(x-11,y,22,22,'#32242a');this.rect(x-10,y+1,20,19,'#e1a754');this.rect(x-8,y+3,16,15,'#824127');
      for(let i=-7;i<8;i++){this.rect(x+i,y+10+i,2,2,'#ce8541');this.rect(x-i,y+10+i,2,2,'#ce8541');}
      this.rect(x-3,y+8,7,6,'#433b34');this.rect(x-1,y+9,3,4,'#fcea9b');
    }
    for(const o of m.items){
      const x=o.x-cam,y=o.y+Math.sin(t*4+o.x)*2-3;
      const label=o.type===7?'+':o.type===8?'G':this.cfg.guns[o.type][0],w=Math.max(14,label.length*5+5);
      const color=o.type===7?'#6afaac':'#ffdb58';
      this.rect(x-w/2,y-7,w,14,'#151426');this.rect(x-w/2+1,y-6,w-2,12,color);this.rect(x-w/2+2,y-5,w-4,10,'#152937');
      this.text(label,x,y+3,color,8,'center');
    }
  }
  rotor(x,y){
    this.rect(x-42,y,84,1,'#1d2231');this.rect(x-36+Math.sin(this.time*50)*12,y-1,57,1,'#fbd98e');
  }
  enemy(e,x){
    const y=e.y,f=e.face;
    if(e.chute){
      for(let j=-3;j<=3;j++){
        const Y=y-64+Math.abs(j)*3;
        this.rect(x+6*j-3,Y,6,15-Math.abs(j),'#173b36');
        this.rect(x+6*j-3,Y,5,12-Math.abs(j),j%2?'#d6b565':'#628251');
      }
      for(let i=0;i<18;i++){
        this.rect(x-18+i*.65,y-45+i,1,2,'#312834');this.rect(x+18-i*.65,y-45+i,1,2,'#312834');
      }
    }
    if(e.kind==='gate'){
      this.rect(x-44,y-121,89,121,'#151527');this.rect(x-39,y-119,78,117,'#616170');
      for(let i=0;i<10;i++){
        this.rect(x-34,y-101+10*i,68,9,'#2d3041');this.rect(x-34,y-100+i*10,68,2,'#464c61');
        this.rect(x-39,y-109+i*11,5,6,'#ffc353');
      }
      this.text('LOCKED',x,y-106,'#ff883c',10,'center');this.drawSprite(this.mech[3],x,y-17);
    }else if(e.kind==='boss'){
      this.drawSprite(this.mech[2],x,y);this.rect(x-2,y-34,16,5,e.cool<.41?'#ffed7d':'#e7351d');
    }else if(e.kind==='heli'){
      this.drawSprite(this.mech[1],x,y,f>0,Math.sin(this.time*4)*.04);this.rotor(x-4,y-61);
    }else if(e.kind==='turret')this.drawSprite(this.mech[3],x,y,f>0);
    else this.drawSprite(this.soldiers[e.kind==='soldier'?2:3][e.chute?3:1+(Math.floor(e.step/6)%2)],x,y,f<0);
    if(e.cool<.32){
      const X=x+f*e.w*.8,Y=y-e.h*.56;
      this.rect(X-4,Y-1,9,3,'#ff4118');this.rect(X-1,Y-4,3,9,'#fff478');
    }
    if(e.flash>0){
      this.rect(x-4,y-e.h/2-1,10,3,'#fffdcb');this.rect(x-1,y-e.h/2-4,3,10,'#fff');
      if(!e.large){this.rect(x-12,y-e.h-10,24,3,'#231c29');this.rect(x-11,y-e.h-9,22*e.hp/e.max,1,'#ff6944');}
    }
  }
  player(m,p){
    const x=p.x-m.camera,y=p.y,tank=m.tank?.owner===p,c=this.c;
    let h=tank?51:38;
    if(!p.hp){
      this.text('SOS '+Math.ceil(p.down),x,y-17,'#ff6644',9,'center');
      this.rect(x-14,y-10,28,3,'#291d25');this.rect(x-14,y-10,28*p.revive/1.15,3,'#86ff78');return;
    }
    if(p.inv>0&&Math.floor(this.time*15)%2)c.globalAlpha=.6;
    if(tank)this.drawSprite(this.mech[0],x,y,p.face<0);
    else{
      const frame=!p.ground||p.roll>0?3:p.walk?1+Math.floor(p.step/7)%2:0;
      if(p.duck){c.save();c.beginPath();c.rect(x-24,y-25,48,25);c.clip();h=26;}
      this.drawSprite(this.soldiers[p.i][frame],x,y+(p.duck?11:0),p.face<0,p.roll>0?-p.roll*22:0);
      if(p.duck)c.restore();
    }
    c.globalAlpha=1;
    if(p.muzzle>0){
      c.save();c.translate(Math.round(x),Math.round(y-(tank?27:p.duck?8:15)));c.rotate(p.aim);
      const d=tank?43:18;
      if(Math.abs(Math.sin(p.aim))>.1){this.rect(4,-2,d-3,5,'#172033');this.rect(6,-1,d-6,1,'#a1bac5');}
      this.rect(d,-3,9,6,'#ff8028');this.rect(d-1,-1,14,2,'#fff5ac');this.rect(d+1,-5,3,10,'#ffe663');c.restore();
    }
    this.rect(x-8,y-h-11,16,9,'#111c2b');this.text('P'+(p.i+1),x,y-h-4,this.colors[p.i],8,'center');
    this.rect(x-1,y-h-2,3,2,this.colors[p.i]);
  }
  shots(m){
    for(const b of m.rounds){
      const x=b.x-m.camera,y=b.y;
      if(!b.p){
        const r=b.big?5:4;
        this.rect(x-r,y-r,2*r,2*r,'#560f35');this.rect(x-r+1,y-r+1,2*r-2,2*r-2,'#ff2a48');this.rect(x-1,y-1,3,3,'#fff1a7');
      }else if(b.id===7){
        this.rect(x-3,y-3,7,7,'#132b29');this.rect(x-2,y-2,4,4,'#a9d127');
      }else{
        const color=this.cfg.guns[b.id][5];
        const n=b.id===5?9:b.id===4?5:3;
        for(let j=n;j>=0;j--)this.rect(x-b.dx*j*.006,y-b.dy*j*.006,b.id===3?6:4,b.id===4||b.id===3?4:2,j?color:'#fff');
      }
    }
  }
  effects(m,dt){
    const cam=m.camera;
    for(const a of m.alerts){
      if(a.kind==='beam'){
        this.rect(0,208,480,2,'#ff4352');this.text('JUMP!',236,190,'#fff09d',11,'center');
      }else{
        const X=a.x-cam;
        this.rect(X-a.width,45,2*a.width,180,'#ff343333');this.rect(X-a.width,223,a.width*2,2,'#f35b35');
        this.text('!',X,212,'#fff59c',16,'center');this.rect(X-1,50,2,165*(1-a.delay/a.max),'#ffb542');
      }
    }
    let n=0;
    for(const f of this.fx){
      if((f.t-=dt)<=0)continue;
      this.fx[n++]=f;
      const x=f.x-cam,y=f.y;
      if(f.name==='boom'){
        for(let i=0;i<9;i++){
          const r=f.size*(1-f.t/.38)*21,sz=(i%3+5)*f.size*f.t*3;
          const X=x+r*Math.cos(i*2.4),Y=y+r*Math.sin(i*2.4)-r*.3;
          this.rect(X-sz,Y-sz,sz*2,sz*2,f.t<.14?'#473447':'#bd3521');
          this.rect(X-sz*.72,Y-sz*.72,sz*1.44,sz*1.44,f.t<.12?'#704242':'#ff8a26');
          this.rect(X-sz*.5,Y-sz*.5,sz,sz,'#fff1a1');
        }
      }else if(f.name==='arc'){
        for(let i=0;i<=24;i++)this.rect(x+(f.X-f.x)*i/24,y+(f.Y-y)*i/24+Math.sin(i*2)*3,5,2,'#b7ffff');
      }else if(f.name==='missile'){this.rect(x-4,30,9,185,'#ff6712');this.rect(x-1,30,3,185,'#fff9b7');}
      else if(f.name==='beam'){this.rect(0,198,480,21,'#ff4226');this.rect(0,204,480,8,'#fffdd1');}
      else for(let j=0;j<10;j++){this.rect(27+48*j,0,12,225,'#5cf4ffc9');this.rect(30+j*48,0,5,225,'#fff');}
    }
    this.fx.length=n;n=0;
    for(const f of this.particles){
      if((f.t-=dt)<=0)continue;
      this.particles[n++]=f;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=260*dt;
      this.rect(f.x-cam,f.y,2,2,f.color);
    }
    this.particles.length=n;
    if(this.flash>0&&!this.reduced)this.rect(0,0,480,270,'#ffe2b345');
    this.flash-=dt;this.shake=Math.max(0,this.shake-24*dt);
  }
  hud(m){
    for(const p of m.actors){
      const x=p.i?306:7,col=this.colors[p.i],tank=m.tank?.owner===p;
      this.rect(x,6,130,32,'#071422eb');this.rect(x,6,3,32,col);
      this.text(p.i?'2P BISHOP':'1P RAVEN',x+7,16,col,9);
      this.text(String(p.score).padStart(7,'0'),x+124,16,'#ffedc3',9,'right');
      this.rect(x+7,19,116,5,'#493240');this.rect(x+7,19,116*(tank?m.tank.hp/240:p.hp/p.max),5,tank?'#c6f246':col);
      this.text(tank?'TANK  '+m.tank.hp:p.use&&p.gun?this.cfg.guns[p.gun][0]+'  '+p.ammo:'AR  INF',x+7,34);
      this.text('G x'+p.grenades,x+123,34,'#ffc461',8,'right');
    }
    this.rect(148,6,146,23,'#071422db');
    this.text('SECTOR '+this.cfg.sectors[m.sector<0?0:m.sector][1]+' / 07',221,16,'#ffebbc',9,'center');
    this.rect(155,20,131,4,'#465563');this.rect(155,20,Math.max(2,m.camera/14020*131),4,'#ffb536');
    this.rect(7,245,135,18,'#101524ed');this.text(m.energy===100?'READY':'SYNC',12,257,'#83fcff');
    this.rect(41,251,95,5,'#273b4c');this.rect(41,251,m.energy*.95,5,'#41eafa');
    if(m.boss){
      const e=m.boss;
      this.rect(154,240,316,24,'#150f20f2');
      this.text(({boss:'IRON SCORPION',gate:'BUNKER',heli:'GUNSHIP'})[e.kind]+'  /  PHASE 0'+e.phase,160,251,'#ffbc76');
      this.rect(160,254,303,5,'#4f283f');this.rect(160,254,303*e.hp/e.max,5,'#ff5733');
    }else if(m.chain>1)this.text(m.chain+' HIT',157,258,'#ffde4a',12);
    if(m.duel)this.text(Math.ceil(this.cfg.ONLINE_DURATION-m.time)+'s',405,28,'#fff',13,'center');
    if(m.lock===undefined&&!m.ending&&m.intro<=0)this.text('GO >>',462,143+Math.sin(this.time*5)*2,'#ffde4a',11,'right');
  }
  draw(m,dt){
    const c=this.c;this.cfg=m.cfg;this.time=m.time+2.3-m.intro;c.imageSmoothingEnabled=false;
    c.save();
    if(this.shake&&!this.reduced)c.translate(Math.round((Math.random()-.5)*this.shake),Math.round((Math.random()-.5)*this.shake));
    this.backdrop(m);
    if(m.intro>0){
      const x=92+Math.max(0,m.intro-1.65)*270-Math.max(0,.8-m.intro)*280;
      this.drawSprite(this.mech[1],x,95);this.rotor(x,33);
      for(const p of m.actors){
        const y=Math.min(225,88+Math.max(0,1.7-m.intro)*135);
        if(y<225){this.rect(p.x,75,2,y-76,'#293534');this.drawSprite(this.soldiers[p.i][3],p.x,y);}
        else this.player(m,p);
      }
      this.text('JUNGLE ASSAULT',250,113,'#fff2c6',18);this.text('BLACK ISLAND  /  MISSION 01',250,129,'#ffdf63',9);
    }else{
      if(m.tank&&!m.tank.owner)this.drawSprite(this.mech[0],m.tank.x-m.camera,225);
      for(const e of m.enemies)this.enemy(e,e.x-m.camera);
      for(const p of m.actors)this.player(m,p);
      this.shots(m);this.effects(m,dt);
    }
    c.restore();this.hud(m);
    if(m.ending>0)this.text('MISSION CLEAR',240,132,'#ffe279',26,'center');
  }
};
