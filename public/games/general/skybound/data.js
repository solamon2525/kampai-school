// Standalone fixed-step simulation. Coordinates describe feet, positive Y down.
window.SkyRun=class SkyRun {
  constructor(emit,duel=false,saved=null){
    this.cfg=GAME_CONFIG;
    this.emit=emit;
    this.duel=duel;
    this.hero={x:160,y:572,vx:0,vy:0,face:1,hp:150,ground:true,grace:0,jumps:1,
      airDash:true,dash:0,delay:0,attack:0,move:'',chain:0,link:0,ifram:0,land:0,cd:[0,0,0,0]};
    this.level=1;this.xp=this.coins=this.kills=this.sword=this.armor=this.clock=this.score=0;
    this.chimes=[false,false,false];this.done=false;this.won=false;
    this.hits=this.combo=this.hitPause=this.buffer=this.serial=this.best=this.time=0;
    this.pending='';this.queue=0;this.pressDown=0;
    this.taken=[];this.slain=[];this.potions=3;this.dialog=0;this.wisdomBuff=0;this.sealsSolved=0;
    if(saved)this.restore(saved);
    this.enter(this.zone||0,saved?.x);
  }
  get maxHP(){return 150+this.armor*30+(this.level-1)*15;}
  get next(){return 50+this.level*30;}
  get width(){return this.cfg.widths[this.zone];}
  get gates(){return this.chimes.filter(Boolean).length;}
  get points(){return Math.max(1,this.score+this.kills*75+this.gates*450+this.sealsSolved*120+(this.won?3000+Math.max(0,Math.round(480-this.clock))*8:0));}
  snapshot(){
    const {zone,level,xp,coins,kills,sword,armor,score,chimes,slain,taken,potions,clock,sealsSolved}=this;
    return {version:2,zone,level,xp,coins,kills,sword,armor,score,chimes,slain,taken,potions,clock,sealsSolved,x:this.hero.x};
  }
  restore(save){
    if(![1,2].includes(save.version)||![0,1,2].includes(save.zone))return;
    for(const k of ['zone','level','xp','coins','kills','sword','armor','score','potions','clock','sealsSolved'])
      if(Number.isFinite(save[k]))this[k]=Math.max(0,save[k]);
    for(const k of ['chimes','slain','taken'])if(Array.isArray(save[k]))this[k]=save[k].slice();
  }
  enter(zone,x){
    this.zone=zone;this.time=0;
    const p=this.hero;
    Object.assign(p,{x:Number.isFinite(x)?Math.max(60,Math.min(x,this.width-55)):150,y:572,vy:0,vx:0,
      ground:true,jumps:1,dash:0,delay:0,attack:0,airDash:true,hp:this.maxHP,ifram:1.25,cd:[0,0,0,0]});
    this.platforms=this.cfg.platforms[zone];
    this.trial=null;this.mobs=[];this.loot=[];this.shots=[];this.hazards=[];
    this.cfg.enemies[zone].forEach(([kind,cx,cy],i)=>{
      if(!this.slain.includes(zone+'-'+i))this.spawn(kind,cx,cy,zone+'-'+i);
    });
    this.platforms.forEach(([left,top,w],i)=>{
      const id=zone+'-'+i;
      if(zone!==2&&!this.taken.includes(id))this.loot.push({id,x:left+w*.25,y:top-33,kind:'chest',age:0});
    });
    this.emit('zone',zone);
  }
  spawn(kind,x,y=572,id='add'){
    const hp=[71,138,82,4200][kind]+(this.zone===1?63:0);
    this.mobs.push({id,kind,x,y,home:x,floor:y,vx:0,vy:0,face:-1,hp,max:hp,
      age:x*.01,timer:kind===3?2:1+x%3*.27,wind:0,act:0,flash:0,phase:1,step:0,stun:0});
  }
  // Each bell has two patrols. Defeated guards stay defeated after a checkpoint reload.
  guardBell(i){
    const [x,y]=this.cfg.bells[i];
    for(let wave=1;wave<=2;wave++){
      const pack=wave===1?[[0,-142,572],[1,140,572],[2,0,y-20]]:
        [[1,-200,572],[0,150,572],[i===0?0:2,40,i===0?y:385]];
      const pending=pack.map(([k,dx,floor],j)=>[k,x+dx,floor,'bell-'+i+'-'+wave+'-'+j])
        .filter(([, , ,id])=>!this.slain.includes(id));
      if(!pending.length)continue;
      this.trial={i,x,wave};
      for(const [k,cx,cy,id] of pending){
        this.spawn(k,cx,cy,id);
        const m=this.mobs.at(-1);
        m.guard=true;m.max=m.hp=165+65*i+55*wave+(k===1?105:0);
        m.timer=1.1;
      }
      this.emit('trial',wave);
      return;
    }
    this.trial=null;
    if(!this.duel){this.emit('seal_prompt','bell',{i,x,y});return;}
    this.chimes[i]=true;this.xpUp(45);this.hero.hp=this.maxHP;
    this.emit('bell',x,y-115);
  }
  resolveSeal(kind,payload,ok){
    const p=this.hero;
    if(kind==='chest'){
      const item=payload;
      if(!item||item.used)return;
      this.taken.push(item.id);item.used=true;
      if(ok){
        this.sealsSolved++;this.coins+=16;this.potions+=2;this.score+=120;this.xpUp(28);
        this.emit('seal_ok',item.x,item.y);
      }else{
        this.coins+=6;this.potions+=1;this.score+=30;
        this.emit('treasure',item.x,item.y);
      }
      return;
    }
    if(kind==='bell'){
      const {i,x,y}=payload;
      if(ok){
        this.sealsSolved++;this.chimes[i]=true;this.xpUp(65);this.hero.hp=this.maxHP;
        this.wisdomBuff=20;this.score+=300;
        this.emit('bell',x,y-115);
      }
      return;
    }
    if(kind==='boss'){
      const boss=this.mobs.find(m=>m.kind===3&&m.hp>0);
      if(ok&&boss){
        this.sealsSolved++;boss.stun=3.5;boss.wind=0;boss.flash=0.35;
        this.damage(boss,350,'storm',0);
        this.emit('seal_ok',boss.x,boss.y-160);
      }
    }
  }
  get shield(){return this.mobs.some(m=>m.ward&&m.hp>0);}
  xpUp(gain){
    this.xp+=gain;
    while(this.xp>=this.next){
      this.xp-=this.next;++this.level;this.hero.hp=this.maxHP;
      this.emit('level',this.hero.x,this.hero.y,this.level);
    }
  }
  upgrade(type){
    if(this.duel||!['sword','armor'].includes(type)||this[type]>=5)return;
    const cost=8+8*this[type];if(this.coins<cost)return;
    this.coins-=cost;this[type]++;
    if(type==='armor')this.hero.hp+=30;
    this.emit('upgrade',type);
  }
  hurt(n,from){
    const p=this.hero;
    if(p.ifram>0||p.dash>0||this.done)return;
    p.hp=Math.max(0,p.hp-n);p.ifram=1.06;
    p.vx=(p.x<from?-1:1)*270;p.vy=-235;p.ground=false;
    this.hits=this.combo=0;
    this.emit('hurt',p.x,p.y-68,n);
    if(!p.hp)this.done=true;
  }
  damage(m,amount,kind,force=1){
    if(m.hp<=0||(m.kind===3&&this.shield))return;
    const p=this.hero, boss=m.kind===3;
    const crit=(++this.serial%6===0);
    const buffMult=this.wisdomBuff>0?1.25:1;
    const n=Math.round(amount*(1+this.sword*.16+(this.level-1)*.095)*buffMult*(crit?1.7:1));
    m.hp=Math.max(0,m.hp-n);m.flash=.13;
    this.hits++;this.best=Math.max(this.best,this.hits);this.combo=2.15;
    if(!boss){
      const direction=m.x<p.x?-1:1;
      m.vx=direction*force*165;
      if(kind==='rise'&&m.kind!==2)m.vy=-530;
      if(m.act<=0)m.stun=.19;
    }
    if(!p.ground&&kind!=='wave'&&!p.airDash){
      p.airDash=true;p.delay=0;p.vy=Math.min(p.vy,-215);
      this.emit('chain',p.x,p.y-105);
    }
    this.emit('hit',m.x,m.y-(boss?185:60),n,crit,kind);
    this.hitPause=Math.max(this.hitPause,crit?.06:.033);
    this.score+=Math.floor(n*.29);
    if(!m.hp){
      if(m.id!=='add')this.slain.push(m.id);
      if(m.ward){this.emit('expose');if(!this.duel)this.emit('seal_prompt','boss',{boss:this.mobs.find(b=>b.kind===3&&b.hp>0)});}
      this.kills++;
      this.xpUp(boss?220:m.kind===1?48:32);
      for(let j=0;j<(boss?13:3);j++)this.loot.push({x:m.x,y:m.y-30,age:0,kind:'coin',vx:(j-1)*88,vy:-235-j*36,floor:m.floor});
      if(this.kills%4===0&&!boss)this.loot.push({x:m.x,y:m.y-20,age:0,kind:'heart',vx:60,vy:-330,floor:m.floor});
      this.emit('kill',m.x,m.y-34,boss);
      if(boss){this.won=true;this.done=true;}
    }
  }
  cast(action){
    const p=this.hero;
    if(p.dash>0||p.attack>.056)return false;
    const i=Number(action);
    const skill=this.cfg.skills[i];
    if(skill&&p.cd[i]>0)return false;
    if(skill)p.cd[i]=skill.cd;
    const move=skill?['rise','wave','slam','storm'][i]:'cut';
    if(!skill){p.chain=p.link>0?p.chain%3+1:1;p.link=.68;}
    p.move=move;p.span=p.attack=skill?.39:p.chain===3?.335:.255;
    let power=skill?skill.power:[0,20,23,37][p.chain];
    const range=({rise:161,wave:0,slam:224,storm:363,cut:p.chain===3?151:123})[move];
    if(move==='rise'){p.vy=-575;p.ground=false;p.grace=0;}
    if(move==='slam'){p.vy=800;p.ifram=Math.max(p.ifram,.45);}
    if(move==='storm')p.ifram=Math.max(p.ifram,.72);
    if(move==='wave')this.shots.push({x:p.x,y:p.y-45,vx:p.face*785,vy:0,life:.82,ally:true,hit:[],power});
    this.emit('cast',p.x,p.y-44,move,p.face,p.chain);
    if(!range)return true;
    for(const m of this.mobs){
      const dx=(m.x-p.x)*p.face, boss=m.kind===3, pad=boss?100:21;
      const dy=m.y-p.y;
      const height=move==='storm'?270:move==='rise'||move==='slam'?175:80;
      if(dx>range+pad||dx<-(move==='slam'||move==='storm'?range:26)-pad)continue;
      if(dy< -height||dy>height+(boss?210:17))continue;
      this.damage(m,power,move,p.chain===3?1.6:1);
    }
    return true;
  }
  swingBoss(m,dt){
    const p=this.hero;
    const stage=m.hp<=m.max*.35?3:m.hp<=m.max*.7?2:1;
    if(stage!==m.phase){
      m.phase=stage;
      this.emit('phase',stage);
      const side=m.x<775?1:-1;
      this.spawn(stage===2?1:0,m.x+side*310,572);
      const ward=this.mobs.at(-1);ward.ward=true;ward.max=ward.hp=435;
      if(stage===3)this.spawn(2,690,415);
    }
    if(m.stun>0)return;
    const dx=p.x-m.x;
    if(m.wind<=0){
      m.face=dx>0?1:-1;
      if(Math.abs(dx)>166)m.x+=m.face*(40+stage*18)*dt;
      m.x=Math.max(187,Math.min(this.width-187,m.x));
      if(m.timer<=0){
        m.step++;
        const pattern=m.step%(stage===1?2:3);
        m.wind=1.05-stage*.1;
        const warn=(x,r,type)=>this.hazards.push({x:Math.max(28,Math.min(this.width-28,x)),r,type,life:m.wind,age:0});
        if(pattern===0 && stage>=2) {
          m.volley=true;
          warn(p.x,76,'seed');
        }else if(pattern===1) {
          warn(p.x,86,'root');
          if(stage>=2){warn(p.x-244,65,'root');warn(p.x+244,65,'root');}
        }else warn(m.x+m.face*124,225,'quake');
        this.emit('warn');
      }
    }else{
      m.wind-=dt;
      if(m.wind<=0){
        m.act=.35;m.timer=2.38-stage*.36;
        this.emit('boom',m.x,548);
        if(m.volley){
          for(let n=-2;n<=2;n++)this.shots.push({x:m.x,y:m.y-188,vx:m.face*(248+n*52),vy:-185+n*70,gravity:380,life:3});
          m.volley=false;
        }
      }
    }
  }
  enemy(m,dt){
    const p=this.hero;
    m.age+=dt;m.timer-=dt;
    for(const k of ['flash','stun','act'])m[k]=Math.max(0,m[k]-dt);
    if(m.kind===3){this.swingBoss(m,dt);return;}
    const dx=p.x-m.x, near=Math.abs(dx)<(m.kind===2?420:300)&&Math.abs(p.y-m.y)<200;
    if(m.wind>0){
      m.wind-=dt;
      if(m.wind<=0){
        m.act=m.kind===1?.58:.44;m.timer=2.05;
        if(m.kind===2){
          const y=p.y-45-m.y+30,l=Math.hypot(dx,y)||1;
          this.shots.push({x:m.x,y:m.y-30,vx:dx/l*265,vy:y/l*265,life:2.4});
        }else{
          m.vx=m.face*(m.kind===0?260:438);m.vy=m.kind===0?-337:0;
        }
      }
    }else if(!m.act&&!m.stun){
      m.face=dx<0?-1:1;
      if(near&&m.timer<=0){
        m.wind=m.kind===1?.65:.48;m.vx=0;
        this.emit('alert',m.x,m.y-90);
      }else{
        const target=near?p.x:m.home+Math.sin(m.age)*86;
        m.vx=Math.max(-86,Math.min(86,(target-m.x)*1.45));
      }
    }
    m.x=Math.max(36,Math.min(this.width-36,m.x+m.vx*dt));
    if(m.stun>0)m.vx*=Math.exp(-8*dt);
    if(m.kind===2)m.y=m.floor+Math.sin(m.age*3)*32;
    else{
      if(m.floor!==572){
        const tile=this.platforms.find(([x,y,w])=>m.floor===y&&m.x>x&&m.x<x+w);
        if(!tile)m.floor=572;
      }
      m.vy+=1480*dt;m.y+=m.vy*dt;
      if(m.y>=m.floor){m.y=m.floor;m.vy=0;}
      if(m.act>0&&Math.abs(p.x-m.x)<50&&Math.abs(p.y-m.y)<60)this.hurt(m.kind===1?20:14,m.x);
    }
  }
  items(dt){
    const p=this.hero;
    for(const item of this.loot){
      item.age+=dt;
      if(item.kind==='chest'){
        if(Math.abs(p.x-item.x)<58&&Math.abs(p.y-33-item.y)<54){
          if(!this.duel&&!item.prompted){
            item.prompted=true;this.emit('seal_prompt','chest',item);
          }else if(this.duel){
            this.taken.push(item.id);this.coins+=8;this.potions++;this.score+=50;
            item.used=true;this.emit('treasure',item.x,item.y);
          }
        }
        continue;
      }
      const dx=p.x-item.x,dy=p.y-30-item.y;
      if(item.age>.27 && (Math.hypot(dx,dy)<210||item.age>2.3)){
        const f=1-Math.exp(-11*dt);
        item.x+=dx*f;item.y+=dy*f;
        if(Math.hypot(dx,dy)<24){
          if(item.kind==='heart')p.hp=Math.min(this.maxHP,p.hp+40);
          else ++this.coins;
          item.used=true;this.emit('coin');
        }
      }else{
        item.vy+=930*dt;item.x+=item.vx*dt;item.y+=item.vy*dt;
        if(item.y>item.floor-20){item.y=item.floor-20;item.vx=0;item.vy=0;}
      }
    }
    this.loot=this.loot.filter(item=>!item.used);
    if(this.zone===1){
      if(this.trial){
        if(!this.mobs.some(m=>m.guard&&m.hp>0))this.guardBell(this.trial.i);
      }else this.cfg.bells.forEach(([x,y],i)=>{
        if(!this.chimes[i]&&Math.abs(x-p.x)<69&&Math.abs(y-p.y)<72)this.guardBell(i);
      });
    }
  }
  step(dt,input){
    if(this.done)return;
    const p=this.hero;
    this.clock+=dt;
    if(this.duel&&this.clock>=this.cfg.duration){this.done=true;return;}
    if(input.jump)this.buffer=.133;
    if(input.action){this.pending=input.action;this.queue=.2;}
    if(this.hitPause>0){this.hitPause-=dt;return;}
    this.time+=dt;
    for(const k of ['grace','dash','delay','land','ifram','attack','link'])p[k]=Math.max(0,p[k]-dt);
    this.combo=Math.max(0,this.combo-dt);if(!this.combo)this.hits=0;
    this.pressDown-=dt;
    this.dialog=Math.max(0,this.dialog-dt);
    this.wisdomBuff=Math.max(0,this.wisdomBuff-dt);
    p.cd=p.cd.map(n=>Math.max(0,n-dt));
    // Mobile-friendly direct drop-through when tapping down on an elevated platform
    if(input.dropTap&&p.ground&&p.y<572&&!p.dash){this.pressDown=.22;p.vy=140;p.ground=false;p.grace=0;}
    if(input.heal&&this.potions>0&&p.hp<this.maxHP){
      this.potions--;p.hp=Math.min(this.maxHP,p.hp+70);this.emit('heal',p.x,p.y-91);
    }
    if(input.turn&&!p.dash)p.face=input.turn;
    if(input.dash&&!p.delay&&(p.ground||p.airDash)){
      p.dash=.148;p.delay=.46;p.attack=0;p.vy=0;
      if(!p.ground)p.airDash=false;
      this.emit('dash',p.x,p.y-50,p.face);
    }
    if(this.buffer>0&&!p.dash&&(p.ground||p.grace>0||p.jumps>0)){
      if(input.down&&p.ground&&p.y<572){
        this.pressDown=.2;p.vy=120;
      }else{
        const second=!p.ground&&!p.grace;
        if(second)p.jumps--;
        p.vy=second?-703:-764;
        this.emit('jump',p.x,p.y,second);
      }
      this.buffer=0;p.ground=false;p.grace=0;
    }
    this.buffer-=dt;
    if(this.queue>0){
      if(this.cast(this.pending))this.queue=0;
      else this.queue-=dt;
    }else if(input.attack&&p.attack<=.01)this.cast('cut');
    if(!p.dash){
      const acceleration=p.ground?22:13;
      p.vx+=(input.turn*343-p.vx)*(1-Math.exp(-acceleration*dt));
      if(input.release&&p.vy< -260)p.vy=-260;
      p.vy=Math.min(1080,p.vy+dt*(p.vy<0?1720:2060));
    }
    p.x=Math.max(34,Math.min(this.width-34,p.x+(p.dash?p.face*1120:p.vx)*dt));
    const was=p.ground, old=p.y;
    p.y+=p.vy*dt;p.ground=false;
    if(p.vy>=0){
      let floor=572;
      if(this.pressDown<=0)for(const [x,y,w] of this.platforms)
        if(p.x>=x-10&&p.x<=x+w+10&&old<=y+.2)floor=Math.min(floor,y);
      if(p.y>=floor){
        if(!was&&p.vy>350){p.land=.1;this.emit('land',p.x,floor);}
        p.y=floor;p.ground=true;p.vy=0;p.jumps=1;p.airDash=true;p.grace=.105;
      }
    }
    if(this.trial){
      const x=this.trial.x;
      p.x=Math.max(x-360,Math.min(x+360,p.x));
      for(const m of this.mobs)if(m.guard)m.x=Math.max(x-330,Math.min(x+330,m.x));
    }
    this.mobs=this.mobs.filter(m=>m.hp>0);
    for(const m of this.mobs)if(m.kind===3||Math.abs(m.x-p.x)<730)this.enemy(m,dt);
    for(const a of this.shots){
      a.life-=dt;a.vy+=(a.gravity||0)*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;
      if(a.ally){
        for(const m of this.mobs){
          if(a.hit.includes(m)||Math.abs(a.x-m.x)>(m.kind===3?106:46)||Math.abs(a.y-m.y+(m.kind===3?120:32))>(m.kind===3?170:83))continue;
          this.damage(m,a.power,'wave');a.hit.push(m);
        }
      }else if(Math.hypot(a.x-p.x,a.y-p.y+40)<40){a.life=0;this.hurt(16,a.x);}
    }
    this.shots=this.shots.filter(a=>a.life>0&&a.y<630);
    for(const h of this.hazards){
      h.age+=dt;
      if(h.age>=h.life&&h.age<h.life+.19&&Math.abs(h.x-p.x)<h.r+10&&p.y>(h.type==='root'?439:503))this.hurt(29,h.x);
    }
    this.hazards=this.hazards.filter(h=>h.age<h.life+.4);
    this.items(dt);
    if(this.zone<2&&p.x>this.width-110&&!this.done){
      if(this.zone===1&&this.gates<3){p.x=this.width-114;this.emit('locked');}
      else this.enter(this.zone+1);
    }
  }
};
