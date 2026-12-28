// Mission coordinates are in screen pixels. The simulation always advances in 1/60 s steps.
window.IronMission = class IronMission {
  constructor(count, emit, duel=false, checkpoint=0) {
    this.cfg=GAME_CONFIG;
    this.emit=emit;
    this.duel=duel;
    this.time=0;
    this.intro=checkpoint?0:2.3;
    this.camera=checkpoint;
    this.floor=checkpoint;
    this.checkpoint=checkpoint;
    this.sector=-1;
    this.actors=[];
    this.enemies=[];
    this.rounds=[];
    this.items=[];
    this.platforms=[];
    this.crates=[];
    this.alerts=[];
    this.energy=0;
    this.chain=0;
    this.chainT=0;
    this.kills=0;
    this.tank=null;
    this.ending=0;
    this.won=false;
    this.done=false;
    this.addPlayer();if(count===2)this.addPlayer();
    this.stops=[660,1450,2360,3090,4020,4760,5600,6460,7240,8250,9130,10120,10960,11810,12600,13390,14020];
    this.reinforcements=[2360,4760,6460,9130,11810];
    this.index=this.stops.findIndex(x=>x>=checkpoint);
    this.next=checkpoint+300;
    // Short elevated routes contain extra supplies. All gates can be cleared from the road.
    for(let x=375,i=0;x<13900;x+=425,i++){
      if(this.stops.some(a=>x>a-60&&x<a+455&&[10120,13390,14020].includes(a)))continue;
      const y=i%2?166:172;
      this.platforms.push({x,y,w:101+i%3*14});
      this.crates.push({x:x+48,y,hp:16,item:i%3===1?8:(i+2)%6+1});
      this.crates.push({x:x+187,y:225,hp:20,item:i%4===1?7:i%6+1});
    }
    if(!checkpoint)this.items.push({x:188,y:214,type:1});
    else for(const p of this.actors){p.gun=checkpoint===14020?5:1;p.ammo=this.cfg.guns[p.gun][4];}
    this.crates=this.crates.filter(c=>c.x>checkpoint);
  }
  addPlayer(){
    const i=this.actors.length;
    if(i===2||this.ending||this.done)return;
    const max=i?90:110;
    this.actors.push({i,x:this.camera+(i?48:94),y:225,face:1,speed:i?114:104,hp:max,max,
      score:0,kills:0,gun:0,ammo:0,use:true,grenades:4,vy:0,ground:true,inv:2,
      cool:0,roll:0,wait:0,step:0,muzzle:0,aim:0,revive:0,down:0,coyote:.1,buffer:0});
    if(i&&this.time>0){
      this.actors[1].x=Math.max(this.camera+18,this.actors[0].x-40);
      for(const e of this.enemies){e.hp*=1.55;e.max*=1.55;}
      this.emit('notice','P2  •  BISHOP เข้าร่วมแล้ว');
    }
  }
  get score(){return this.actors.reduce((s,p)=>s+p.score,0)}
  spawn(kind,x,y=225){
    const data={soldier:[38,11,27],heavy:[85,13,30],turret:[215,24,38],
      heli:[2250,52,39],gate:[1890,36,109],boss:[4200,59,73]}[kind];
    const max=Math.round(data[0]*(this.actors.length===2?1.55:1));
    const e={kind,x,y,max,hp:max,w:data[1],h:data[2],face:-1,age:0,step:0,flash:0,phase:1,
      cool:1+(this.enemies.length%4)*.22,large:data[0]>500,sequence:0};
    this.enemies.push(e);
    if(e.large){this.boss=e;this.emit('boss',kind);}
    return e;
  }
  encounter(){
    const x=this.stops[this.index];
    if(this.lock===undefined&&this.camera>=x){
      this.lock=x;this.floor=x;this.camera=x;this.wave=0;this.timer=0;
      this.checkpoint=x;
      this.enemies=this.enemies.filter(e=>e.x>=x-5);
      if(x===10120||x===13390||x===14020){
        this.wave=9;this.spawn(x===10120?'heli':x===13390?'gate':'boss',x+380,x===10120?108:225);
      }else this.emit('notice','ระวัง!  •  กองหนุนกำลังมา');
    }
    if(this.lock!==undefined){
      this.timer-=1/60;
      const siege=this.reinforcements.includes(x);
      const total=x<1000?2:siege?5:3;
      if(this.wave<total&&this.timer<=0&&this.enemies.length<4){
        const n=3+(this.actors.length-1)+(x>3000?1:0);
        for(let i=0;i<n;i++){
          const flank=i===1&&this.wave>0;
          if(siege&&this.wave%2===0&&i>0){
            const e=this.spawn(i%3?'soldier':'heavy',x+52+(i-1)*102,-i*25);
            e.chute=true;
            continue;
          }
          this.spawn(i===0&&x>2000&&this.wave===1?'turret':(i+this.wave)%3===2?'heavy':'soldier',
            x+(flank?13:415+(i%2)*40-i*17));
        }
        if(siege&&this.wave%2===1){
          for(const p of this.actors)if(p.hp>0)this.target(p.x,1.5,32,'missile');
        }
        this.timer=siege?5.8:5.15;this.wave++;
        if(this.wave===4)this.items.push({x:x+286,y:212,type:4});
        if(this.wave===2)this.items.push({x:x+157,y:212,type:7});
      }
      if(this.enemies.length===0&&this.wave>=total&&!this.ending){
        this.lock=undefined;this.index++;this.next=x+604;
        this.actors.forEach(p=>{p.score+=300;p.grenades=Math.min(6,p.grenades+1);});
        this.items.push({x:x+407,y:212,type:7});
        this.emit('clear');
      }
    }else if(this.next<this.camera+482&&this.next<x+250){
      const i=Math.floor(this.next/105);
      this.spawn(i%7===4?'turret':i%3===0?'heavy':'soldier',this.next);
      this.next+=129+(i%4)*20;
    }
  }
  hurt(p,damage){
    if(p.inv>0||p.roll>0||p.hp<=0||this.ending)return;
    if(this.tank?.owner===p){
      this.tank.hp-=damage;p.inv=.42;
      if(this.tank.hp<=0){this.emit('boom',p.x,p.y-16,2);this.tank=null;p.inv=1.8;}
    }else{
      p.hp=Math.max(0,p.hp-damage);p.inv=1.1;
      if(!p.hp){p.down=12;p.revive=0;p.y=225;if(this.actors.length>1)this.emit('notice','อยู่ใกล้เพื่อนเพื่อช่วยชีวิต');}
    }
    this.chain=0;this.emit('hurt',p);
  }
  hit(e,p,amount){
    if(e.hp<=0)return;
    e.hp-=amount;e.flash=.07;
    this.emit('hit',e.x,e.y-e.h*.5);
    if(e.hp>0)return;
    this.kills++;p.kills++;this.chainT=2.4;this.chain++;
    p.score+=(e.large?2000:e.kind==='turret'?250:100)*Math.min(4,1+Math.floor(this.chain/6));
    this.energy=Math.min(100,this.energy+(e.large?45:6));
    this.emit('boom',e.x,e.y-e.h*.44,e.large?3:e.kind==='turret'?1.7:.7);
    if(e.large){
      this.boss=null;this.alerts=[];this.rounds=this.rounds.filter(b=>b.p);
      this.emit('music','arcade');
      if(e.kind==='boss'){this.ending=3.4;this.won=true;this.finalX=e.x;}
    }else if(this.kills%6===0)this.items.push({x:e.x,y:212,type:this.kills%12===0?7:1+(this.kills/6)%6});
  }
  splash(p,x,y,damage,radius){
    this.emit('boom',x,y,1.4);
    for(const e of this.enemies)if(Math.hypot(e.x-x,e.y-e.h*.43-y)<radius+e.w)this.hit(e,p,damage);
    for(const c of this.crates)if(Math.abs(c.x-x)<radius&&Math.abs(c.y-y)<radius+16)this.break(c);
  }
  break(c){
    if(c.open)return;
    c.open=true;this.items.push({x:c.x,y:c.y-12,type:c.item});
    this.emit('box',c.x,c.y-12);
  }
  shoot(p,id,angle){
    const [name,delay,damage,speed]=this.cfg.guns[id];
    const tank=this.tank?.owner===p;
    p.cool+=tank?.38:delay;p.muzzle=.066;
    const x=p.x+Math.cos(angle)*(tank?40:14),y=p.y-(tank?27:p.duck?8:15)+Math.sin(angle)*10;
    this.emit('gun',x,y,id,p.i);
    for(let k=id===2?-2:0;k<=(id===2?2:0);k++){
      let a=angle+k*.116+(id===3?(Math.random()-.5)*.34:0);
      this.rounds.push({p,id,x,y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),damage:tank?149:damage,
        life:id===3?.49:id===2?.82:1.65,passed:id===5?new Set():null});
    }
    if(!tank&&id&&--p.ammo===0){p.gun=0;p.use=true;}
  }
  move(p,a){
    if(p.hp<=0){
      const mate=this.actors[1-p.i];
      if(mate?.hp>0){
        p.down-=1/60;
        if(Math.hypot(mate.x-p.x,mate.y-p.y)<45)p.revive+=1/60;else p.revive=0;
        if(p.revive>=1.15||p.down<=0){
          p.hp=Math.ceil(p.max*(p.down>0?.65:.33));p.x=mate.x;p.inv=2.5;
          this.emit('notice',p.down>0?'ช่วยชีวิตสำเร็จ':'กองหนุนกลับเข้าทีม');
        }
      }
      return;
    }
    const tank=this.tank?.owner===p;
    const dx=Number(!!a.right)-Number(!!a.left),dy=Number(!!a.down)-Number(!!a.up);
    if(dx&&p.roll<=0)p.face=dx;
    p.cool=Math.max(-.006,p.cool-1/60);p.muzzle-=1/60;p.wait-=1/60;p.inv-=1/60;p.roll-=1/60;
    if(a.swap)p.use=!p.use;
    if(a.power&&this.energy===100){
      this.energy=0;
      this.rounds=this.rounds.filter(b=>b.p);this.alerts=[];
      for(const q of this.actors)q.inv=2;
      for(const e of this.enemies)this.hit(e,p,Math.min(610,e.max));
      this.emit('strike');
    }
    if(!tank&&a.roll&&p.wait<=0&&p.ground){p.roll=.285;p.wait=p.i?.55:.76;this.emit('roll');}
    if(a.jump)p.buffer=.12;
    if(p.ground)p.coyote=.09;
    if(!tank&&p.buffer>0&&p.coyote>0&&p.roll<=0){
      p.vy=dy===1&&p.y<225?50:-296;p.y+=p.vy>0?2:0;p.buffer=p.coyote=0;
      this.emit('jump');
    }
    p.buffer-=1/60;p.coyote-=1/60;
    p.duck=!tank&&dy===1&&!dx&&p.ground;
    p.walk=p.roll>0?p.face*241:(a.lock||p.duck?0:dx*(tank?106:p.speed));
    p.x+=p.walk/60;p.step+=Math.abs(p.walk)/60;
    p.x=Math.max(this.camera+15,Math.min(this.camera+460,p.x));
    if(p.x<=this.camera+15&&this.lock===undefined&&this.actors.length>1&&this.actors[1-p.i].x>this.camera+180)p.x=this.camera+43;
    if(this.boss&&this.boss.kind!=='heli')p.x=Math.min(this.boss.x-this.boss.w-12,p.x);
    const old=p.y;
    p.vy+=610/60;p.y+=p.vy/60;p.ground=false;
    if(p.vy>0){
      if(!tank)for(const s of this.platforms)if(p.x>s.x&&p.x<s.x+s.w&&old<=s.y&&p.y>=s.y)p.y=s.y;
      if(p.y>=225)p.y=225;
      if(p.y===225||p.y===old||this.platforms.some(s=>s.y===p.y)){p.ground=true;p.vy=0;}
    }
    if(this.tank&&!this.tank.owner&&Math.abs(this.tank.x-p.x)<37&&p.y>195){
      this.tank.owner=p;this.emit('notice','รถถังพร้อมรบ • กดค้างเพื่อยิงปืนใหญ่');
    }
    for(const item of this.items){
      if(item.used||Math.abs(item.x-p.x)>22||Math.abs(item.y-p.y+12)>25)continue;
      if(item.type===7){
        if(p.hp===p.max&&!tank)continue;
        if(tank)this.tank.hp=Math.min(240,this.tank.hp+45);
        p.hp=Math.min(p.max,p.hp+38);
      }else if(item.type===8)p.grenades=Math.min(8,p.grenades+3);
      else{p.gun=item.type;p.use=true;p.ammo=this.cfg.guns[p.gun][4];}
      item.used=true;this.emit('pickup');
    }
    let angle=dy&&!p.duck?Math.atan2(dy,dx):p.face===1?0:Math.PI;
    // A narrow aim assist catches a high target from the road. RB allows manual angles.
    if(!dy){
      const e=this.boss;
      if(e?.kind==='heli'&&(e.x-p.x)*p.face>0)angle=Math.atan2(e.y-19-p.y+15,e.x-p.x);
    }
    p.aim=angle;
    if(a.shoot&&p.cool<=0&&p.roll<=0)this.shoot(p,tank?4:p.use?p.gun:0,angle);
    if(a.bomb&&p.grenades>0){
      p.grenades--;
      this.rounds.push({p,id:7,x:p.x,y:p.y-21,dx:p.face*184,dy:-165,life:.9});
      this.emit('roll');
    }
    if(tank){this.tank.x=p.x;for(const e of this.enemies)if(!e.large&&Math.abs(e.x-p.x)<31)this.hit(e,p,80);}
  }
  enemyFire(e,angle,speed,damage=10,big=false){
    this.rounds.push({x:e.x+e.face*e.w*.68,y:e.y-e.h*.56,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,damage,big,life:5});
  }
  target(x,delay,width,kind){
    this.alerts.push({x,delay,max:delay,width,kind});this.emit('warning');
  }
  enemy(e){
    if(e.hp<=0)return;
    const p=this.actors.filter(p=>p.hp>0).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
    if(!p)return;
    e.flash-=1/60;e.age+=1/60;
    if(e.chute){
      e.y=Math.min(225,e.y+1.55);
      if(e.y===225)e.chute=false;
      return;
    }
    e.cool-=1/60;
    const d=p.x-e.x;
    e.face=d<0?-1:1;
    if(e.large){
      const phase=e.hp<e.max*.34?3:e.hp<e.max*.67?2:1;
      if(phase!==e.phase){e.phase=phase;this.emit('phase',phase);this.items.push({x:this.camera+65,y:214,type:7});}
      if(e.kind==='heli'){e.x=this.camera+311+Math.cos(e.age*.88)*101;e.y=110+Math.sin(e.age*1.6)*34;}
      if(e.kind==='boss')e.x=this.camera+369+Math.sin(e.age*1.8)*30;
      if(e.cool>0)return;
      e.sequence++;
      const aim=Math.atan2(p.y-15-e.y+e.h*.56,d-e.face*e.w*.68);
      if(e.sequence%3===0){
        for(let i=0;i<phase;i++)this.target(p.x+(i===2?-78:i*78),1.2+i*.17,30,'missile');
      }else if(phase>=2&&e.sequence%3===2&&!this.tank?.owner){
        this.target(e.x,1.18,0,'beam');
      }else{
        for(let i=-phase;i<=phase;i++)this.enemyFire(e,aim+i*.18,102+phase*12,13,true);
      }
      if(e.kind==='gate'&&e.sequence%3===1)this.spawn('heavy',e.x-68);
      e.cool=(this.actors.length===1?2.36:2.04)-phase*.24;
      return;
    }
    if(e.kind!=='turret'&&Math.abs(d)>105+(e.max%4)*23){
      const step=(e.kind==='heavy'?24:37)/60;e.x+=e.face*step;e.step+=step;
    }
    if(e.cool>0||e.x>this.camera+470||e.x<this.camera+6)return;
    const angle=Math.atan2(p.y-16-e.y+e.h*.56,d-e.face*e.w*.68);
    this.enemyFire(e,angle,e.kind==='heavy'?124:103,e.kind==='turret'?16:9,e.kind==='turret');
    if(e.kind==='heavy')this.enemyFire(e,angle+.11,119);
    e.cool=(e.kind==='soldier'?2.35:1.88)+Math.random()*.54;
  }
  bullet(b){
    const dt=1/60;
    b.life-=dt;b.x+=b.dx*dt;b.y+=b.dy*dt;
    if(b.id===7)b.dy+=420*dt;
    if(b.x<this.camera-40||b.x>this.camera+536||b.y<0)return false;
    if(b.y>225||b.life<=0){
      if(b.id===7||b.id===4)this.splash(b.p,b.x,Math.min(220,b.y),b.damage||188,76);
      return false;
    }
    if(!b.p){
      for(const p of this.actors){
        const tank=this.tank?.owner===p;
        if(p.hp>0&&p.roll<=0&&Math.abs(p.x-b.x)<(tank?31:b.big?13:9)&&b.y>p.y-(tank?35:p.duck?12:27)&&b.y<p.y+2){
          this.hurt(p,b.damage);return false;
        }
      }
      return true;
    }
    for(const c of this.crates)if(!c.open&&Math.abs(b.x-c.x)<13&&b.y<c.y&&b.y>c.y-24){
      c.hp-=b.damage||99;if(c.hp<=0)this.break(c);
      if(b.id===7||b.id===4)this.splash(b.p,b.x,b.y,b.damage||188,76);
      return b.id===5;
    }
    for(const e of this.enemies){
      if(e.hp<=0||Math.abs(e.x-b.x)>e.w+3||b.y>e.y+2||b.y<e.y-e.h-3||b.passed?.has(e))continue;
      if(b.id===7||b.id===4){this.splash(b.p,b.x,b.y,b.damage||188,76);return false;}
      this.hit(e,b.p,b.damage);
      if(b.id===6){
        let source=e;const seen=[e];
        for(let n=0;n<3;n++){
          const other=this.enemies.find(t=>t.hp>0&&!seen.includes(t)&&Math.abs(t.x-source.x)<120);
          if(!other)break;
          this.emit('arc',source,other);this.hit(other,b.p,30);source=other;seen.push(other);
        }
      }
      if(!b.passed)return false;
      b.passed.add(e);
    }
    return true;
  }
  tick(input){
    if(this.done)return;
    const dt=1/60;
    if(this.intro>0){this.intro-=dt;if(input.some(a=>a.shoot||a.jump))this.intro=0;return;}
    this.time+=dt;
    if(this.ending>0){
      const last=this.ending;this.ending-=dt;
      if(Math.floor(last*7)!==Math.floor(this.ending*7))this.emit('boom',this.finalX+Math.random()*109-54,140+Math.random()*78,1.5);
      if(this.ending<=0){this.done=true;for(const p of this.actors)p.score+=5000;}
      return;
    }
    this.chainT-=dt;if(this.chainT<=0)this.chain=0;
    this.actors.forEach((p,i)=>this.move(p,input[i]||{}));
    const live=this.actors.filter(p=>p.hp>0);
    if(!live.length||(this.duel&&this.time>=this.cfg.ONLINE_DURATION)){this.done=true;return;}
    const front=Math.max(...live.map(p=>p.x));
    if(live.length===2&&Math.abs(live[0].x-live[1].x)<19&&Math.abs(live[0].y-live[1].y)<20){
      // Leave a small gap when both runners come to rest on the same spot.
      const rear=live[0].x<live[1].x?live[0]:live[1];
      if(!rear.walk)rear.x=Math.max(this.camera+15,rear.x-1.5);
    }
    if(this.lock===undefined){
      const goal=Math.min(this.stops[this.index]??14100,Math.max(this.floor,front-181));
      this.camera+=Math.sign(goal-this.camera)*Math.min(3.2,Math.abs(goal-this.camera));
      this.floor=Math.max(this.floor,this.camera-28);
    }
    const zone=this.cfg.sectors.findLastIndex(z=>this.camera>=z[0]);
    if(zone!==this.sector){
      this.sector=zone;this.emit('zone',zone);
      if(zone===3||zone===4&&!this.tank&&this.checkpoint===10120)this.tank={x:this.camera+230,hp:240};
      if(zone>=5)this.tank=null;
    }
    this.encounter();
    for(const e of this.enemies)this.enemy(e);
    this.alerts=this.alerts.filter(a=>{
      if((a.delay-=dt)>0)return true;
      for(const p of live)if(a.kind==='beam'?p.y>199:Math.abs(a.x-p.x)<a.width)this.hurt(p,22);
      this.emit(a.kind,a.x);return false;
    });
    this.rounds=this.rounds.filter(b=>this.bullet(b));
    this.enemies=this.enemies.filter(e=>e.hp>0&&e.x>this.camera-55);
    this.crates=this.crates.filter(c=>!c.open&&c.x>this.camera-30);
    this.items=this.items.filter(c=>!c.used&&c.x>this.camera-45);
    if(!live.some(p=>p.hp>0))this.done=true;
  }
};
