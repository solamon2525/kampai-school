// Krait GT. Body sections run from nose (-Z) to tail (+Z). Units are metres.
function makeGT(T, color, environment, glow, hero) {
  const root = new T.Group(), chassis = new T.Group();
  root.add(chassis);
  const finish = (c, shine=32, reflect=.16) => new T.MeshPhongMaterial({
    color:c, shininess:shine, specular:0xb9bac6, side:T.DoubleSide,
    envMap:environment, combine:T.MixOperation, reflectivity:reflect
  });
  const solid = c => new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
  const paint = finish(color, 64, .22), black = finish(0x10111b, 25, .08);
  const glass = finish(0x060c1a, 80, .4), chrome = finish(0xc1bdb4, 70, .52);
  const stripe = finish(0xfaf0d8, 54, .1), tire = solid(0x090a10), intake = solid(0x040610);
  const led = solid(0xff3142), head = solid(0xfff9dc);
  function mesh(geom, mat, x=0, y=0, z=0, parent=chassis) {
    const m = new T.Mesh(geom,mat);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const box = (mat,x,y,z,w,h,d) => mesh(new T.BoxGeometry(w,h,d),mat,x,y,z);
  function rod(mat, p1, p2, r) {
    const a = new T.Vector3(...p1), b = new T.Vector3(...p2), c = a.clone().lerp(b,.5);
    const m = mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),8),mat,c.x,c.y,c.z);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), b.sub(a).normalize());
    return m;
  }
  function strip(mat, pairs) {
    const pos=[], index=[];
    pairs.forEach(([a,b],i) => {
      pos.push(...a,...b);
      const j = i*2;
      if(i) index.push(j-2,j-1,j,j,j-1,j+1);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return mesh(geo, mat);
  }
  // Each band has separate normals at the creases. The wheel arch follows the tyre.
  const sections = [
    [-2.31,.79,.55],[-2.17,.953,.64],[-1.91,1,.76],[-1.72,1.04,.80],[-1.47,1.055,.82],
    [-1.21,1.04,.825],[-.99,1,.83],[-.72,.97,.84],[-.2,.96,.855],[.52,.99,.874],
    [.99,1.046,.90],[1.2,1.07,.922],[1.46,1.084,.94],[1.72,1.078,.94],[1.93,1.058,.921],
    [2.13,1.01,.884],[2.23,.926,.837]
  ];
  const rings=sections.map(([z,w,h]) => {
    const dist=Math.abs(Math.abs(z)-1.46);
    const arch=dist<.47 ? .36+Math.sqrt(.475**2-dist**2) : .18;
    return [[0,h,z],[w*.72,h-.022,z],[w*.89,h+.011,z],[w*.972,h-.028,z],
      [w,h-.102,z],[w*.991,Math.max(arch,h-.19),z],[w*.96,arch,z]];
  });
  for (const side of [-1,1]) {
    const flip=([x,y,z])=>[x*side,y,z];
    for(let j=0;j<6;j++) strip(paint,rings.map(r=>[flip(r[j]),flip(r[j+1])]));
    strip(black,rings.map(r=>[flip(r[6]),flip([r[6][0]-.13,r[6][1]-.055,r[6][2]])]));
  }
  box(black,0,.365,0,1.77,.45,4.32);
  box(black,0,.168,0,1.96,.082,4.51);
  box(paint,0,.409,-2.222,1.76,.27,.17);
  box(intake,0,.335,-2.32,1.13,.225,.038);
  // Pillars, tinted backlight and roof.
  const roof=[[-1.08,.8,.82],[-.88,.79,.923],[-.37,.716,1.244],[-.23,.7,1.29],
    [.05,.69,1.312],[.52,.694,1.3],[.7,.7,1.27],[1.38,.794,.998],[1.63,.82,.918]];
  for (const side of [-1,1]) {
    for (let j=1;j<roof.length;j++) {
      const spans = roof.slice(j-1,j+1);
      strip(j>=4 && j<=6?paint:glass,spans.map(([z,w,h])=>[[0,h,z],[w*side,h-.028,z]]));
      strip(j>6?paint:glass,spans.map(([z,w,h])=>[[w*side,h-.028,z],[.888*side,.81+.033*(z+1),z]]));
      const edge=spans.map(([z,w,h])=>[w*side,h-.025,z]);
      rod(paint,edge[0],edge[1],.031);
    }
    rod(black,[.69*side,1.29,.32],[.88*side,.862,.4],.043);
    rod(black,[.83*side,.89,-.7],[1.07*side,.996,-.67],.027);
    const mirror=mesh(new T.SphereGeometry(1,12,8),paint,1.085*side,1,-.69);
    mirror.scale.set(.136,.065,.095);
    box(black,1.086*side,.995,-.626,.195,.072,.039);
    box(paint,.97*side,.217,0,.09,.094,1.98);
    box(black,.984*side,.537,.78,.037,.27,.28).rotation.x=.24;
    box(black,.982*side,.743,.299,.018,.031,.188);
    box(head,.681*side,.577,-2.272,.371,.062,.085).rotation.y=-side*.29;
  }
  for (const [x1,x2] of [[-.54,-.397],[-.36,-.318]]) {
    const ribbon=([z,w,h])=>[[x1,h+.008+.03*x1,z],[x2,h+.008+.03*x2,z]];
    strip(stripe,sections.slice(0,7).map(ribbon));
    strip(stripe,roof.slice(2,7).map(ribbon));
    strip(stripe,sections.slice(13).map(ribbon));
    box(stripe,(x1+x2)/2,.46,2.245,x2-x1,.147,.011);
  }
  // Rounded tail, recessed fascia, light signatures.
  const back=[[-1.01,2.11],[-.945,2.218],[-.74,2.25],[-.34,2.26],[0,2.265],[.34,2.26],[.74,2.25],[.945,2.218],[1.01,2.11]];
  for(const [mat,y,y2,d,d2] of [[paint,.839,.795,-.018,0],[black,.795,.556,0,.012],[paint,.556,.38,.012,-.006],[black,.38,.18,-.006,-.065]]) {
    strip(mat,back.map(([x,z])=>[[x,y-.038*x*x,z+d],[x,y2-.038*x*x,z+d2]]));
  }
  strip(paint,back.map(([x,z])=>[[x,.839-.038*x*x,z-.018],[x,.868-.029*x*x,2.105]]));
  for(const side of [-1,1]){
    strip(paint,[[[1.012*side,.807,2.13],[1.012*side,.174,2.13]],
      [[.939*side,.77,2.215],[.936*side,.157,2.191]]]);
    box(black,.53*side,.445,2.257,.302,.035,.017);
  }
  box(black,0,.303,2.24,1.14,.172,.099);
  box(black,0,.18,2.219,1.9,.056,.14);
  const lamps=[], flames=[], jets=[];
  if(hero) {
    // Louvered rear glass and a high-mounted stop lamp.
    for(let j=0;j<7;j++) {
      const t=.75+j*.086;
      box(black,0,1.274-(t-.7)*.4,t,1.38,.006,.007);
    }
    box(led,0,1.255,.758,.42,.022,.028);
    for(let j=0;j<9;j++){
      box(black,0,.216+j*.012,2.295,.976,.006,.017);
    }
  }
  for (const side of [-1,1]) {
    const profile=[[.294,.69,2.285],[.712,.699,2.277],[.938,.706,2.244],[.876,.591,2.255],[.614,.593,2.284]];
    for (let j=1;j<profile.length;j++){
      const [a,b]=profile.slice(j-1,j+1).map(([x,y,z])=>[x*side,y,z]);
      rod(led,a,b,.019);
      if(hero) rod(solid(0xffd0b5),[a[0],a[1]+.003,a[2]+.016],[b[0],b[1]+.003,b[2]+.016],.006);
    }
    lamps.push(glow(chassis,.694*side,.66,2.315,1.33,.39,0xff1723,.79));
    const exhaust=mesh(new T.TorusGeometry(.084,.016,9,24),chrome,.756*side,.275,2.28);
    exhaust.scale.x=1.36;
    mesh(new T.CylinderGeometry(.087,.087,.18,20),intake,.756*side,.275,2.18).rotation.x=Math.PI/2;
    flames.push(glow(chassis,.756*side,.27,2.57,.79,.53,0x28cfff,1));
    const jet=mesh(new T.ConeGeometry(.083,.74,12),solid(0x89f4ff),.756*side,.278,2.614);
    jet.rotation.x=Math.PI/2;jets.push(jet);
    for(let j=1;j<4;j++) box(black,.157*j*side,.175,2.25,.028,.13,.29);
    box(black,side*.62,.951,1.98,.052,.267,.152).rotation.x=.27;
    box(black,side*1.035,1.067,2.05,.027,.137,.38).rotation.x=-.13;
  }
  box(black,0,1.074,2.046,2.096,.046,.262).rotation.x=-.085;
  box(paint,0,1.092,2.179,2.043,.021,.022);
  box(chrome,0,.674,2.282,.118,.032,.012).rotation.z=-.25;
  box(black,0,.442,2.267,.472,.157,.042);
  if(hero) {
    const c=document.createElement('canvas'); c.width=384;c.height=112;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#131625';ctx.fillRect(0,0,384,112);
    ctx.strokeStyle='#e2dcca';ctx.lineWidth=6;ctx.strokeRect(6,6,372,100);
    ctx.fillStyle='#fff4d4';ctx.textAlign='center';ctx.font='900 82px Arial';ctx.fillText('RS-01',192,85);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    mesh(new T.PlaneGeometry(.437,.132),new T.MeshBasicMaterial({map:tex}),0,.442,2.29);
  }
  const wheels=[];
  for (const side of [-1,1]) for (const end of [-1,1]) {
    const group = new T.Group(); root.add(group); group.position.set(.917*side,.365,1.46*end);
    wheels.push(group);
    mesh(new T.CylinderGeometry(.369,.369,.313,32),tire,0,0,0,group).rotation.z=Math.PI/2;
    if(hero){
      mesh(new T.TorusGeometry(.261,.024,8,36),chrome,.16*side,0,0,group).rotation.y=Math.PI/2;
      mesh(new T.CylinderGeometry(.215,.215,.012,28),black,.161*side,0,0,group).rotation.z=Math.PI/2;
      for(let j=0;j<10;j++) {
        const a=Math.PI*j/5;
        mesh(new T.BoxGeometry(.022,.259,.031),chrome,.174*side,.125*Math.cos(a),.125*Math.sin(a),group).rotation.x=a+.16;
      }
      mesh(new T.CylinderGeometry(.068,.068,.026,14),black,.18*side,0,0,group).rotation.z=Math.PI/2;
    }
  }
  return {root,paint,update(car,boost,steer) {
    wheels.forEach((m,i)=>{m.rotation.order='YXZ';m.rotation.x=-car.s/.369;m.rotation.y=i%2===0?-steer*.21:0;});
    chassis.rotation.z=steer*.038;
    chassis.rotation.x=car.brake?-.026:boost?.021:0;
    led.color.set(car.brake?0xff9581:0xff2039);
    lamps.forEach(m=>m.material.opacity=car.brake?1:.68);
    flames.forEach(m=>m.visible=boost);
    jets.forEach(m=>{m.visible=boost;m.scale.y=.91+.23*Math.sin(car.s*7);});
  }};
}
