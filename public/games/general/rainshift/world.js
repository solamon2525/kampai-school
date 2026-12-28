// Coastal highway. Static scenery is batched in 160 m chunks.
function createWorld(canvas) {
  const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(55,1,.08,1050);
  const gpu = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  const fog = new T.FogExp2(0xf3b59f,.00465);
  scene.fog = fog;
  scene.add(new T.HemisphereLight(0xfff1e2,0x8899cb,1.73));
  const sun = new T.DirectionalLight(0xffd3ac,2.65);
  sun.position.set(-30,19,-25);scene.add(sun);
  const rim = new T.DirectionalLight(0xb7cbff,1.24);
  rim.position.set(10,9,8);scene.add(rim);
  let seed=230;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,cos,PI}=Math;
  function texture(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  const halo=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,'white');g.addColorStop(.17,'rgba(255,255,255,.58)');
    g.addColorStop(.5,'rgba(255,255,255,.11)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function glow(parent,x,y,z,w,h,color,opacity) {
    const o=new T.Sprite(new T.SpriteMaterial({color,map:halo,blending:T.AdditiveBlending,
      opacity,transparent:true,depthWrite:false}));
    o.position.set(x,y,z);o.scale.set(w,h,1);parent.add(o);return o;
  }
  const noise=texture(512,512,(c,w,h)=>{
    const d=c.createImageData(w,h);
    for(let i=0;i<d.data.length;i+=4) {
      d.data[i]=rand()*255;d.data[i+1]=rand()*255;d.data[i+2]=rand()*255;d.data[i+3]=255;
    }
    c.putImageData(d,0,0);
  });
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.colorSpace=T.NoColorSpace;
  const reflection=texture(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    ['#152850','#8f91ca','#ffceb6','#ff9162','#423848','#252534','#080f1a'].forEach((s,i)=>g.addColorStop([0,.29,.42,.486,.51,.6,1][i],s));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<180;i++) {
      const x=rand()*w,y=246-rand()**3*90;
      c.fillStyle='#1c2332';c.fillRect(x,y,5+rand()*27,274-y);
      c.fillStyle=rand()>.52?'#ffdfae':'#acb7dc';
      c.fillRect(x,y+3,rand()*19,rand()*4);
    }
    for(let i=0;i<10;i++) {
      c.fillStyle='#fff6eb';c.fillRect(rand()*w,60+rand()*129,64,5);
    }
  });
  reflection.mapping=T.EquirectangularReflectionMapping;
  const sky = new T.Mesh(new T.SphereGeometry(900,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false, uniforms:{grain:{value:noise}},
    vertexShader:`
    varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 ray;
    uniform sampler2D grain;
    float n(vec2 p) {return texture2D(grain,p/512.,-8.).r;}
    void main(){
      vec3 r=normalize(ray);
      float y=max(r.y,0.);
      vec2 uv=r.xz/(y+.042);
      float a=atan(r.x,-r.z);
      float d=length(vec2(a+.44,r.y-.114));
      vec3 top=vec3(.092,.176,.376),warm=vec3(1.,.571,.444);
      vec3 sky=mix(warm,vec3(.56,.48,.686),smoothstep(.05,.32,y));
      sky=mix(sky,top,smoothstep(.24,.83,y));
      float f=.48*n(uv*2.)+.27*n(uv*4.1)+.15*n(uv*9.)+.07*n(uv*21.)+.03*n(uv*42.);
      sky+=vec3(.32,.16,.059)*smoothstep(.43,.53,f);
      sky=mix(sky,vec3(.22,.218,.409)+vec3(.41,.19,.1)*exp(-y*6.),smoothstep(.50,.65,f)*smoothstep(.023,.22,y));
      sky+=vec3(1.,.48,.172)*exp(-d*5.);
      sky+=vec3(1.,.91,.64)*(1.-smoothstep(.040,.043,d));
      vec3 haze=vec3(1.,.725,.594);
      sky=mix(haze,sky,smoothstep(-.04,.066,r.y));
      for(int i=0;i<3;i++) {
        float k=float(i),xx=a*6.+k*36.;
        float ridge=pow(max(.001,n(vec2(xx,2.))*.72+.22*n(vec2(xx*2.,5.))+.06*n(vec2(xx*8.,6.))),1.45);
        float level=(.19-k*.017)*ridge-.012+.002*sin(xx*5.);
        vec3 rock=mix(vec3(.24,.25,.39),vec3(.78,.482,.46),.6-.21*k);
        rock+=vec3(.18,.117,.135)*exp(-y*27.);
        sky=mix(sky,rock,(1.-smoothstep(level,level+.0016,r.y)));
      }
      if(r.y<-.012){
        float wave=n(vec2(r.x*120.,1./(-r.y)*66.));
        sky=mix(vec3(.78,.49,.5),vec3(.104,.24,.37),smoothstep(.012,.065,-r.y));
        sky+=vec3(1.,.53,.19)*exp(-abs(a+.44)*10.)*wave+wave*.07;
      }
      gl_FragColor=vec4(sky,1.);
    }`
  }));
  sky.renderOrder=-10;scene.add(sky);
  const uniforms={grain:{value:noise},car:{value:new T.Vector3()},lights:{value:[new T.Vector2(),new T.Vector2(),new T.Vector2()]},brake:{value:0}};
  const asphalt=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`varying vec2 lane;varying vec3 pos;
      void main(){lane=uv;pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 lane;varying vec3 pos;
    uniform sampler2D grain;uniform vec3 car;uniform vec2 lights[3];uniform float brake;
    float line(float d,float w){float a=max(fwidth(d),.004);return 1.-smoothstep(w-a*.5,w+a*.5,abs(d));}
    void main(){
      float x=lane.x,s=lane.y,dist=length(cameraPosition-pos);
      bool tunnel=s>=3200.&&s<3840.;
      vec2 screen=normalize(pos-cameraPosition).xz;
      float wet=tunnel?0.:smoothstep(.06,.36,sin(s*.017+1.1)+.38*sin(s*.031));
      vec3 a=texture2D(grain,lane*vec2(.32,.09)).rgb;
      vec3 b=texture2D(grain,lane*vec2(.061,.018)).rgb;
      float grit=a.r*.6+a.b*.4-.5;
      float water=smoothstep(.28,.67,b.r*.4+b.b*.34+a.g*.12+.22*wet);
      vec3 base=mix(vec3(.117,.125,.175),vec3(.28,.29,.37),water);
      float high=pow(max(0.,1.-abs(screen.x+.424)),7.);
      base+=vec3(.79,.36,.155)*high*(.26+water)*smoothstep(3.,26.,dist);
      if(tunnel) base*=vec3(.39,.47,.64);
      base*=.76+.24*smoothstep(0.,.41,abs(mod(x+1.36,2.72)-1.36)-.31);
      float mark=line(abs(x)-7.52,.095)+line(abs(x)-2.7,.067)*step(6.,mod(s,10.));
      if(abs(x)>7.82) base=mix(vec3(.82,.82,.78),vec3(.85,.253,.09),step(2.,mod(s,4.)));
      base=mix(base,vec3(.92,.855,.801),min(1.,mark)*.91);
      if(s>4797. && s<4800.) base=mix(vec3(.05),vec3(1.),mod(floor(x*2.)+floor(s*2.),2.));
      float j=grit*(.5+water)+b.g*.14;
      float cycle=tunnel?12.:32.;
      float shine=exp(-abs(mod(s+cycle*.5,cycle)-cycle*.5)*(tunnel?.31:.13));
      float pool=shine*exp(-abs(abs(x)+j-6.)*.64);
      base+=(tunnel?vec3(.19,.65,.94):vec3(1.,.62,.27))*pool*(.55+water*1.76);
      for(int i=0;i<4;i++){
        vec2 d=lane-(i==0?car.xy:lights[i-1]);
        float shadow=length(vec2(d.x*.91,d.y*.43));
        base*=.21+.79*smoothstep(.66,1.55,shadow);
        float tail=exp(-abs(abs(d.x+j*.6)-.70)*4.8-abs(d.y+2.42)*.52)*step(d.y,-1.95);
        base+=vec3(.92,.031,.013)*tail*(.52+water+(i==0?brake:0.));
      }
      base+=grit*.115+(a.b-.5)*.052;
      float fog=1.-exp(-.0000216*dist*dist);
      gl_FragColor=vec4(mix(base,vec3(.953,.713,.626),fog),1.);
    }`
  });
  const toWorld=(s,x,h)=>{const p=Route.at(s,x);return [p.x,p.y+h,p.z];};
  const vertex = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const facade=texture(256,512,(c,w,h)=>{
    c.fillStyle='#282b47';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=16){
      c.fillStyle='#4f4b61';c.fillRect(0,y,w,2);
      for(let x=1;x<w;x+=12){
        c.fillStyle=rand()<.31?['#ffbf73','#ffe3bc','#dc916e','#99c6d9'][Math.floor(rand()*4)]:'#393c5b';
        c.fillRect(x,y+3,9,9);
      }
    }
  });
  const glass=new T.MeshBasicMaterial({map:facade});
  const blocks=[], cube=new T.BoxGeometry();
  // Fixed-size tyre spray / gravel pool, with ballistic arcs in world space.
  const sprayData=new Float32Array(300*3),sprayG=new T.BufferGeometry();
  const particles=Array.from({length:300},()=>({age:1}));
  sprayG.setAttribute('position',new T.BufferAttribute(sprayData,3).setUsage(T.DynamicDrawUsage));
  const spray=new T.Points(sprayG,new T.PointsMaterial({
    map:halo,color:0xd7e7ff,size:.24,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending
  }));
  spray.frustumCulled=false;scene.add(spray);
  let cursor=0;
  function mist(game,dt,menu) {
    const p=game.p, wet=Route.wet(p.s);
    const active=wet||game.drift>.03||game.hit>.1;
    spray.visible=!menu && !reduced.matches;
    if(!spray.visible){particles.forEach(q=>q.age=1);return;}
    const count=active?Math.min(52,Math.round(p.v*dt*(game.drift?46:24))):0;
    for(let j=0;j<count;j++){
      const sign=j%2?1:-1, c=game.cars[j%6===0?1:0];
      const q=particles[cursor++%particles.length], at=Route.at(c.s-1.78,c.x+sign*.89+1.5*c.slip);
      q.age=0;q.x=at.x;q.y=at.y+.072;q.z=at.z;
      const v=c.v*(.59+rand()*.15), side=sign*(rand()*5+.7);
      q.vx=sin(at.a)*v+cos(at.a)*side;
      q.vz=-cos(at.a)*v+sin(at.a)*side;
      q.vy=rand()*3.4+at.grade*v;
    }
    particles.forEach((q,i)=>{
      q.age+=dt;
      if(q.age>.32){sprayData[i*3+1]=-500;return;}
      q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.vy-=dt*20;
      sprayData[i*3]=q.x;sprayData[i*3+1]=q.y;sprayData[i*3+2]=q.z;
    });
    sprayG.attributes.position.needsUpdate=true;
  }
  const board=texture(1024,128,(c,w,h)=>{
    c.fillStyle='#121326';c.fillRect(0,0,w,h);c.fillStyle='#ff5823';
    for(let x=0;x<w;x+=36)c.fillRect(x,112,26,11);
    c.fillStyle='white';c.textAlign='center';c.font='italic 900 92px Arial';c.fillText('F I N I S H',512,90);
  });
  function batch(start){
    const group=new T.Group(), pos=[],col=[],road=[],uv=[],indices=[];
    const colorCache={};
    function tri(A,B,C,c){
      pos.push(...A,...B,...C);
      const rgb=colorCache[c]||(colorCache[c]=new T.Color(c).toArray());
      col.push(...rgb,...rgb,...rgb);
    }
    function quad(A,B,C,D,c){tri(A,B,C,c);tri(A,C,D,c);}
    // Narrow prism along a segment with two perpendicular faces.
    function beam(a,b,w,c){
      const [x,y,z]=a,[X,Y,Z]=b;
      quad([x-w,y,z],[x+w,y,z],[X+w,Y,Z],[X-w,Y,Z],c);
      quad([x,y-w,z-w],[x,y+w,z+w],[X,Y+w,Z+w],[X,Y-w,Z-w],c);
    }
    function palm(s,x,size){
      const h=size,z=rand()*1.4;
      const top=toWorld(s+z,x+.55,h);
      beam(toWorld(s,x,-1),toWorld(s+z*.3,x+.4,h*.55),.18,0x281b29);
      beam(toWorld(s+z*.3,x+.4,h*.55),top,.13,0x302330);
      for(let j=0;j<14;j++){
        const a=j*2.4, r=(2.1+rand()*2.5)*h/9, lift=rand()*3.35;
        const leaf=(d,side,y)=>[top[0]+cos(a)*d-sin(a)*side,top[1]+y,top[2]+sin(a)*d+cos(a)*side];
        const mid=leaf(r*.55,0,lift*.82), tip=leaf(r,0,lift-1.65), c=j%3?0x152632:0x293043;
        for(const f of [-1,1]){
          const edge=leaf(r*.54,.39*f,lift*.8-.18);
          tri(top,mid,edge,c);tri(edge,mid,tip,c);
          for(let n=1;n<6;n++){
            const t=n/6;
            const p=mid.map((v,i)=>v+(tip[i]-v)*t);
            tri(mid,p,[p[0]-.44*f*sin(a),p[1]-.4,p[2]+.44*f*cos(a)],c);
          }
        }
      }
    }
    const city=[];
    const rockHeight=s=>7+3*sin(s*.065)+7*Math.pow(sin(s*.024),2)+9*Math.pow(cos(s*.079),4);
    for(let s=start===0?-36:start;s<=start+160;s+=2){
      const j=road.length/3;
      road.push(...toWorld(s,-8.5,0),...toWorld(s,8.5,0));
      uv.push(-8.5,s,8.5,s);
      if(j)indices.push(j-2,j-1,j,j,j-1,j+1);
      if(s===start+160) break;
      const tunnel=Route.tunnel(s), bridge=s>=1600&&s<2400;
      const arc=Route.at(s).curve;
      const P=(x,y,t=0)=>toWorld(s+t,x,y);
      for(const k of [-1,1]) {
        const panel=(x,y,X,Y,c,length=2)=>quad(P(k*x,y),P(k*X,Y),P(k*X,Y,length),P(k*x,y,length),c);
        panel(8.24,-.22,8.45,.77,s%4?0x646074:0x6d697d);
        panel(8.45,.77,8.84,.77,0xb4a2a0);
        panel(8.39,.51,8.42,.6,s%8===0?0xff692e:0xe3caa5);
        if(tunnel){
          panel(8.5,.76,8.5,5.1,s%6?0x252844:0x3e4461);
          panel(8.5,5.1,6.5,7.15,0x1b1e38);panel(6.5,7.15,0,7.15,0x101329);
          panel(8.45,1.52,8.45,1.7,0xff5516);
          panel(8.45,3.1,8.45,3.28,0x39deff);
          if(s%12===0)panel(5.6,7,4.9,7,0xeaffff,6);
          continue;
        }
        if(s%4===0)beam(P(8.63*k,.7),P(8.63*k,1.15),.055,0x313144);
        beam(P(8.63*k,1.14),P(8.63*k,1.14,2),.06,0x413749);
        if(s%32===0) {
          beam(P(k*8.91,0),P(k*8.91,7.46),.097,0x222237);
          beam(P(k*8.91,7.46),P(k*7.35,8.07),.073,0x28233a);
          beam(P(k*7.35,8.07),P(k*5.93,8.07),.084,0xffefc9);
          glow(group,...P(k*6.54,8.02),5.1,3.5,0xffad56,.92);
        }
        if(s%12===0&&arc*k<-.004) {
          const sign=(u,v)=>P(k*(9.21+u),2.02+v,u*.41);
          quad(sign(-.95,-.75),sign(.95,-.75),sign(.95,.75),sign(-.95,.75),0x201c2d);
          for(const f of [-1,1])quad(sign(-.69,0),sign(-.08,0),sign(.61,f*.69),sign(-.04,f*.69),0xffba29);
        }
        if(bridge) {
          const t=((s-1600)%200);
          if(t===0){
            quad(P(9*k,0),P(11*k,0),P(11*k,37),P(9*k,37),0xe2afa4);
            panel(9,0,9,37,0x82576a,3);
            beam(P(k*10,33),P(0,33),.8,0xbf8c86);
          }
          const cable=t=>3+31*((t-100)/100)**2;
          beam(P(9.51*k,cable(t)),P(9.51*k,cable(t+2),2),.14,0x513851);
          if(s%8===0)beam(P(9.51*k,0),P(9.51*k,cable(t)),.045,0xffdfab);
        } else if(k===1 || s>800&&s<1450) {
          panel(8.8,0,100,-1,0x322e42);
          if(s%16===0)palm(s,k*(10.6+rand()*2.9),6+rand()*6);
          if(s>=2400&&s<3200) {
            const u=rockHeight(s),v=rockHeight(s+2);
            const a=P(12,0),b=P(15+u*.17,u),c=P(15+v*.17,v,2),d=P(12,0,2);
            const e=P(12+sin(s*.45),u*.42), f=P(12+sin((s+2)*.45),v*.42,2);
            quad(a,e,f,d,0x373042);tri(e,b,f,0x544152);tri(b,c,f,0x65495a);
            quad(b,P(35,u+6),P(35,v+6,2),c,0x382c3d);
          } else if(s%24===0){
            const height=s>800&&s<1600?10+rand()*17:8+rand()**2*62;
            const offset=k*(23+rand()*(s>800&&s<1600?7:24));
            const p=Route.at(s,offset);
            city.push(new T.Matrix4().compose(new T.Vector3(p.x,p.y+height/2-3,p.z),
              new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-p.a),new T.Vector3(15+rand()*11,height,19)));
            if(s%48===0)beam(P(offset,height-3),P(offset,height+4),.13,0x522e43);
            if(s>800&&s<1600){
              const neon=s%48?0xff496e:0x32e6fc;
              panel(11.8,3.8,11.8,4.13,neon,19);
              panel(11.8,7,11.8,7.1,neon,19);
              beam(P(k*11.81,3.8),P(k*11.81,7),.13,neon);
              glow(group,...P(k*11.72,4),7,5,neon,.71);
            }
          }
        } else if(s%40===0 && s>120) palm(s,-11,7+rand()*4);
      }
      if(s===4800){
        const sign=new T.Mesh(new T.PlaneGeometry(18,2.25),new T.MeshBasicMaterial({map:board,side:T.DoubleSide}));
        sign.position.set(...P(0,6.4)); sign.rotation.y=-Route.at(s).a; group.add(sign);
        for(const k of [-1,1])beam(P(k*8.53,0),P(k*8.53,7.6),.15,0xff5628);
      }
    }
    if(city.length){
      const inst=new T.InstancedMesh(cube,glass,city.length);
      city.forEach((m,i)=>inst.setMatrixAt(i,m));group.add(inst);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    group.add(new T.Mesh(geo,vertex));
    const paving=new T.BufferGeometry();
    paving.setAttribute('position',new T.Float32BufferAttribute(road,3));
    paving.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paving.setIndex(indices);
    group.add(new T.Mesh(paving,asphalt));
    scene.add(group);blocks.push({start,group});
  }
  for(let s=0;s<5280;s+=160)batch(s);
  // Place cars after the road so shadows line up with the lane coordinates.
  const cars=GAME_CONFIG.colors.map((color,i)=>makeGT(T,color,reflection,glow,!i));
  cars.forEach(c=>scene.add(c.root));
  let quality=1;
  function resize() {
    cam.aspect=innerWidth/innerHeight;
    gpu.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2150000/(innerWidth*innerHeight)))*quality);
    gpu.setSize(innerWidth,innerHeight,false);
  }
  resize();
  let fov=52, follow=0, tilt=0, shake=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  return {resize, color(n){
      cars.forEach((m,i)=>m.paint.color.set(GAME_CONFIG.colors[i===0?n:i===n?0:i]));
    },
    lower(){if(quality>.68){quality-=.17;resize();}},
    draw(game,menu,dt,near){
      const p=game.p,s=p.s, speed=p.v/93;
      mist(game,dt,menu);
      const portrait=cam.aspect<1;
      const compact=cam.aspect>2.08;
      blocks.forEach(b=>b.group.visible=b.start<=s+490 && b.start+160>=s-19);
      for(let i=0;i<4;i++){
        const c=game.cars[i],m=cars[i],pt=Route.at(c.s,c.x);
        m.root.visible=!i||(!menu&&c.s-s<310&&c.s-s>-12);
        m.root.position.set(pt.x,pt.y+.018,pt.z);
        m.root.rotation.order='YXZ';
        m.root.rotation.set(pt.grade,-pt.a-c.slip,0);
        m.update(c,!i&&game.boost,i?0:game.steer);
        if(i)uniforms.lights.value[i-1].set(c.x,menu?-80:c.s);
      }
      uniforms.car.value.set(p.x,s,0);
      uniforms.brake.value=p.brake?1:0;
      const damp=1-Math.exp(-dt*7);
      const motion=+!reduced.matches;
      follow+=((game.steer*.38+game.p.side*.06)*motion-follow)*damp;
      tilt+=((game.steer*.016+p.slip*.042)*motion-tilt)*damp;
      shake=motion*(game.hit*.112+(game.boost?.018:0));
      const dist=menu?(portrait?7.87:Math.max(6.36,8.16-cam.aspect*1.18)):((near?5.47:6.58)+Math.max(0,1.22-cam.aspect)*2.94+speed*.28);
      const from=Route.at(s-dist,p.x+(menu?(portrait?-3.31:-3.84):-follow));
      const to=Route.at(s+(menu?0:15+speed*8),p.x+(menu?(portrait?0:compact?-2:-1.18):follow*.69));
      const target=(menu?(portrait?50:38):52+motion*(speed*9+(game.boost?8:0))) + Math.max(0,1-cam.aspect)*26;
      fov=menu?target:fov+(target-fov)*damp;
      cam.fov=fov;cam.updateProjectionMatrix();
      cam.position.set(from.x+(rand()-.5)*shake,from.y+(menu?1.30:near?1.54:2.16)+shake*rand(),from.z);
      if(!menu){
        // Aim along a blend of the car's travel and the bend so it stays on a narrow screen.
        const blend=portrait?.81:.39, k=(15+speed*8)/dist, pivot=cars[0].root.position;
        to.x+=(pivot.x+(pivot.x-from.x)*k-to.x)*blend;
        to.z+=(pivot.z+(pivot.z-from.z)*k-to.z)*blend;
      }
      cam.lookAt(to.x,to.y+(menu?(portrait?.84:.69):-.52),to.z);
      cam.rotateZ(tilt);
      sky.position.copy(cam.position);
      const dark=Route.tunnel(s);
      sun.intensity=dark?.53:2.65;
      fog.color.set(dark?0x343758:0xf3b59f);
      gpu.render(scene,cam);
    }
  };
}
