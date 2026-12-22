// Routes use stable content keys. Manual jumps never remove a page from the deck.
(() => {
  const root = document.documentElement;
  const short = 'committee cover profile duties-teach divider-1 d1-1 d1-5 divider-2 d2-1 coaching inno-hero game-grid inno-hub lesson-math-demo bank-virtue bank-waste bank-savings impact-all portfolio-summary thanks';
  const standard = short + ' education d1-2 d1-3 d1-4 d1-6 d2-2 d2-3 ai-certs d2-4 d2-5 inno-dash math-library lesson-math impact-virtue impact-waste';
  const research = ['study-method','study-results'].filter(key=>window.SLIDES_DATA.some(s=>s.key===key));
  const routes = {10:short.split(' ').concat(research),15:standard.split(' ').concat(research)};
  let route = -2;
  // A pointer stop is a complete page, a shelf pack, or a cover/demo pair.
  const demos = new Set(['math-library','lesson-social','lesson-arts','lesson-career','lesson-tech','lesson-health','lesson-general']);
  function sequence(s){
    const key=s.dataset.key;
    if(key==='committee')return ['พร้อมเริ่ม','เปิดการนำเสนอ','ต้อนรับกรรมการ'];
    if(key==='thanks')return ['ภาพความทรงจำ','ขอบคุณ'];
    if(key==='inno-dash')return ['ผลงานทั้งหมด','สื่อและเกม'];
    const photos=s.querySelectorAll('.evidence-gallery .photo-card');
    if(photos.length>1)return [...photos].map((_,i)=>'ภาพ '+(i+1)+'/'+photos.length).concat('ภาพรวม');
    const awards=s.querySelectorAll('.award-item.diploma');
    if(awards.length)return [...awards].map((_,i)=>'ใบที่ '+(i+1)+'/'+awards.length).concat('รวมเกียรติบัตร');
    if(s.querySelector('.bank-story'))return ['ขั้นที่ 1','ขั้นที่ 2','ขั้นที่ 3','ขั้นที่ 4','คำถามชวนคิด'];
    if(s.querySelector('.impact'))return key==='impact-all'?['ยอดรวม','ผลแต่ละด้าน','ข้อสรุป']:['ยอดสะสม','สถิติ','กราฟแรก','กราฟถัดไป','ข้อสรุป'];
    if(key.endsWith('-demo'))return ['สาธิตคู่กัน','ครูสาธิต','นักเรียนทดลอง'];
    return null;
  }
  function cue(s,i,detailed){
    const labels=detailed && sequence(s);
    if(labels)return labels[i];
    if(demos.has(s.dataset.key))return i?'ภาพใช้งานจริง':'หน้าปก';
    const count=s.querySelectorAll('[data-pack]').length;
    return count?'ชุด '+(i+1)+'/'+count:'';
  }
  function stageScene(s,part){
    const layer=document.createElement('div');
    layer.className='story-scene';
    const key=s.dataset.key;
    const title=document.createElement('div');
    title.className='show-title';
    title.innerHTML='<img src="media/brand/school-logo.png" alt=""><small>โรงเรียนบ้านคำไผ่</small><i></i>';
    if(key==='thanks'){
      const mosaic=document.createElement('div');
      mosaic.className='show-mosaic';
      const photos=document.querySelectorAll('#deck-root [data-key^=d1-] .evidence-gallery .img-frame>img,#deck-root [data-key$=photos] .evidence-gallery .img-frame>img');
      for(let i=0;i<15;i++)mosaic.append(photos[Math.floor(i*photos.length/15)].cloneNode());
      layer.append(mosaic);
      title.innerHTML+='<strong>ทุกนวัตกรรมที่สร้างขึ้น มีจุดหมายเดียวกัน</strong><span>เพื่อให้เด็กทุกคนเติบโตได้อย่างมีความสุข</span>';
    }else if(key==='inno-dash'){
      const counts=window.SLIDES_DATA.filter(x=>x.layout==='game-grid').map(x=>x.covers.length);
      title.innerHTML+='<strong>ผลงานดิจิทัล</strong><b>'+counts.reduce((a,b)=>a+b,0)+' รายการ</b><span>สื่อการสอน '+counts[0]+' รายการ · เกมการศึกษา '+counts[1]+' เกม</span>';
    }else{
      if(part){
        const portrait=document.querySelector('#deck-root .cover-portrait-wrap img').cloneNode();
        portrait.className='story-portrait';
        layer.append(portrait);
        title.innerHTML+='<strong>การประเมินครูผู้ช่วย</strong><span>ครั้งที่ 4</span>';
        const name=document.createElement('em');
        name.textContent=portrait.alt;
        title.append(name);
      }else{
        title.innerHTML+='<strong>การประเมินครูผู้ช่วย · ครั้งที่ 4</strong><span>รายงานผลการปฏิบัติงาน</span>';
        layer.classList.add('standby');
      }
    }
    layer.append(title);
    s.append(layer);
  }
  function renderStory(s,part,detailed){
    const labels=detailed && sequence(s);
    const key=s.dataset.key;
    const state=labels?String(part):'';
    if(s.dataset.story===state && (!labels || s.querySelector('.story-scene')))return;
    const previous=s.dataset.story;
    const moving=root.dataset.show==='cinema' && !root.classList.contains('quiet') && !root.dataset.preview && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const photos=[...s.querySelectorAll('.evidence-gallery .photo-card')];
    const before=moving && s.dataset.story!==state && photos.length ? photos.map(el=>el.getBoundingClientRect()):null;
    s.querySelector('.story-award')?.remove();
    s.dataset.story=state;
    s.querySelector('.story-scene')?.remove();
    s.querySelectorAll('.story-focus,.story-muted').forEach(el=>el.classList.remove('story-focus','story-muted'));
    if(!labels){s.querySelector('.award-trail')?.remove();return;}
    const final=part===labels.length-1;
    if(['committee','thanks','inno-dash'].includes(key)){
      if(!final)stageScene(s,part);
      return;
    }
    if(key.endsWith('-demo')){
      if(part)s.querySelectorAll('.pf article')[part-1].classList.add('story-focus');
      return;
    }
    const cards=s.querySelectorAll('.evidence-gallery .photo-card');
    if(cards.length){
      if(!final)cards[part].classList.add('story-focus');
      if(before){
        const scale=s.getBoundingClientRect().width/s.offsetWidth;
        photos.forEach((card,i)=>{
          const a=before[i], b=card.getBoundingClientRect();
          if(!scale || !a.width || !b.width)return;
          const x=(a.x-b.x+(a.width-b.width)/2)/scale;
          const y=(a.y-b.y+(a.height-b.height)/2)/scale;
          const ratio=Math.min(a.width/b.width,a.height/b.height);
          card.getAnimations().filter(anim=>anim.id==='move-photo').forEach(anim=>anim.cancel());
          card.animate([{translate:x+'px '+y+'px',scale:ratio},{translate:'0 0',scale:1}],
            {id:'move-photo',duration:460,easing:'cubic-bezier(.22,.8,.2,1)'});
        });
      }
      return;
    }
    const awards=!!s.querySelector('.award-wall');
    const bank=!!s.querySelector('.bank-story');
    s.querySelectorAll('[data-step]').forEach(el=>{
      const n=Number(el.dataset.step);
      const hidden=n>part+(awards?0:1);
      el.classList.toggle('is-step-hidden',hidden);
      el.classList.toggle('is-step-revealed',!hidden);
      if(awards||final||hidden)return;
      const item=el.closest('li,.im-part');
      if(item)item.classList.add(n===part+1?'story-focus':'story-muted');
    });
    s.querySelector('.award-trail')?.remove();
    if(awards && !final){
      const trail=document.createElement('div');
      trail.className='award-trail';
      s.querySelectorAll('.diploma img').forEach((img,i)=>{
        if(i<part)trail.append(img.cloneNode());
      });
      const progress=document.createElement('span');
      progress.textContent=labels[part];
      trail.append(progress);
      s.append(trail);
    }
    if(awards && moving && previous && part===Number(previous)+1){
      const target=s.querySelectorAll('.diploma')[part-1];
      const img=target?.querySelector('img');
      if(img){
        const copy=img.cloneNode();
        copy.className='story-award';
        s.append(copy);
        const landing=final?target:s.querySelector('.award-trail img:last-of-type');
        const box=landing.getBoundingClientRect(), rect=s.getBoundingClientRect();
        const scale=rect.width/s.offsetWidth;
        const x=(box.x-rect.x+box.width/2)/scale-640;
        const y=(box.y-rect.y+box.height/2)/scale-590;
        const flight=copy.animate([{opacity:1},{translate:x+'px '+y+'px',scale:final ? .32 : .08,opacity:0}],{duration:460,easing:'ease-in-out'});
        flight.onfinish=flight.oncancel=()=>copy.remove();
      }
    }
    if(bank&&!final)s.querySelector('.bank-close').classList.add('story-muted');
  }
  function stops(slide){
    if(route===-2 && sequence(slide))return sequence(slide).length;
    return slide.querySelectorAll('.game-shelf [data-pack]').length || (demos.has(slide.dataset.key)?2:1);
  }
  function renderStop(slide,part,pointer,detailed=route===-2){
    renderStory(slide,part,pointer && detailed);
    root.classList.toggle('pointer-show',pointer);
    const pack=slide.querySelector('[data-pack="'+part+'"]');
    if(pack && pack.getAttribute('aria-pressed')!=='true')pack.click();
    if(pack){
      const span=slide.querySelector('.game-shelf nav span');
      if(!span.dataset.range)span.dataset.range=span.textContent;
      span.textContent=(pointer?'ชุด '+(part+1)+' / '+stops(slide)+'   ·   ':'')+span.dataset.range;
    }
    if(demos.has(slide.dataset.key)){
      const footer=slide.querySelector('.deck-footer');
      if(pointer)footer.dataset.view=part?'ภาพใช้งานจริง · 2/2':'หน้าปก · 1/2';
      else delete footer.dataset.view;
      slide.querySelectorAll('.pf article>button img').forEach(img=>{
        if(!img.dataset.cover)img.dataset.cover=img.getAttribute('src');
        const src=part?img.parentElement.dataset.lbSrc:img.dataset.cover;
        if(src && img.getAttribute('src')!==src)img.src=src;
      });
    }
    if(slide.dataset.key==='inno-hub'){
      for(const [selector,copy] of [['.h2','ผลงานดิจิทัลตามกลุ่มสาระ'],['.evidence-desc','จากสื่อการสอนและเกมในห้องเรียน สู่ระบบบริหารจัดการของโรงเรียน']]){
        const el=slide.querySelector(selector);
        if(!el.dataset.original)el.dataset.original=el.textContent;
        el.textContent=pointer?copy:el.dataset.original;
      }
    }
  }
  function pages() {
    return routes[route]?.map(key => window.SLIDE_KEY_MAP[key]-1).filter(Number.isInteger).sort((a,b)=>a-b) || [];
  }
  window.Show = {
    pages, stops, renderStop, cue,
    get detailed(){return route===-2},
    get pointer(){return route<0},
    get minutes(){return route<0?30:route || 15},
    next(i,dir){
      const list = pages();
      if (!list.length) return i+dir;
      return (dir>0 ? list.find(n=>n>i) : list.reverse().find(n=>n<i)) ?? i;
    }
  };
  document.addEventListener('DOMContentLoaded',()=>{
    if(root.dataset.preview) return;
    const slides = [...document.querySelectorAll('#deck-root>.slide')];
    const active = ()=>slides.find(s=>s.classList.contains('is-active'));
    const bar = document.querySelector('#deck-controls');
    slides.forEach(s=>s.querySelectorAll('.committee-card,.pf article,.pf.menu button').forEach((el,i)=>el.style.setProperty('--show-index',i)));
    const map=document.createElement('dialog');
    map.id='show-map';
    map.setAttribute('aria-label','แผนผังผลงานดิจิทัล');
    map.innerHTML='<div><img src="media/brand/school-logo.png" alt=""><strong>คำไผ่ดิจิทัล</strong></div>';
    const sections=[
      ['media-grid','คลังสื่อการสอน'],['game-grid','คลังเกมการศึกษา'],['inno-hub','กลุ่มสาระการเรียนรู้'],
      ['inno-s2','ระบบโรงเรียน'],['bank-virtue','สามธนาคาร'],['impact-all','ผลการดำเนินงาน']
    ];
    sections.forEach(([key,title],i)=>{
      const item=document.createElement('button');
      item.style.setProperty('--i',i);
      item.innerHTML='<small>0'+(i+1)+'</small>'+title;
      item.onclick=()=>{map.close();window.StepReveal.jumpTo(key)};
      map.append(item);
    });
    const closeMap=document.createElement('button');
    closeMap.textContent='ปิด ×';
    closeMap.onclick=()=>map.close();
    map.append(closeMap);
    document.body.append(map);
    const mapButton=document.createElement('button');
    mapButton.textContent='แผนผังดิจิทัล (D)';
    mapButton.onclick=()=>map.showModal();
    bar.prepend(mapButton);
    const setup = document.createElement('button');
    bar.prepend(setup);
    const dialog = document.createElement('dialog');
    dialog.id='show-settings';
    dialog.setAttribute('aria-labelledby','show-title');
    dialog.innerHTML = '<img src="media/brand/school-logo.png" alt=""><small>การประเมินครูผู้ช่วย · ครั้งที่ 4</small><h2 id="show-title">เตรียมนำเสนอ</h2>'+
      '<label>เส้นทาง<select id="show-route"><option value="-2">พอยเตอร์ · เล่าทีละจังหวะ</option><option value="-1">พอยเตอร์ · กระชับ '+(108+research.length)+' จังหวะ</option><option value="0">อิสระ · ทุกหน้า</option><option value="10">10 นาที · '+routes[10].length+' หน้า</option><option value="15">15 นาที · '+routes[15].length+' หน้า</option><option value="30">ฉบับเต็ม · 30 นาที</option></select></label>'+
      '<label>การเคลื่อนไหว<select id="show-motion"><option value="cinema">ภาพยนตร์</option><option value="pro">กระชับ</option><option value="still">ลดการเคลื่อนไหว</option></select></label>'+
      '<button id="begin-show">เริ่มจากหน้าแรก</button><button id="keep-show">ใช้กับหน้าปัจจุบัน</button>';
    document.body.append(dialog);
    const quiet = ()=>root.classList.contains('quiet');
    const mode = ()=>quiet()?'still':root.dataset.show;
    root.dataset.show='cinema';
    function label(){
      setup.textContent='ตั้งค่า · '+(Show.detailed?'พอยเตอร์ทีละจังหวะ':Show.pointer?'พอยเตอร์กระชับ':route?route+' นาที':'อิสระ')+' · '+({cinema:'ภาพยนตร์',pro:'กระชับ',still:'ภาพนิ่ง'})[mode()]+' (P)';
    }
    label();
    const routeInput = dialog.querySelector('#show-route');
    routeInput.querySelector('[value="-1"]').textContent='พอยเตอร์ · กระชับ '+slides.reduce((n,s)=>n+(s.querySelectorAll('[data-pack]').length||(demos.has(s.dataset.key)?2:1)),0)+' จังหวะ';
    const motion = dialog.querySelector('#show-motion');
    function open(){
      routeInput.value=String(route);
      motion.value=mode();
      dialog.showModal();
    }
    setup.onclick=open;
    dialog.onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      cancelFlights();
      route=Number(routeInput.value);
      root.classList.toggle('pointer-show',Show.pointer);
      if(motion.value!=='still') root.dataset.show=motion.value;
      if(quiet()!==(motion.value==='still')) bar.querySelector('[data-tool="motion"]').click();
      label();
      dialog.close();
      document.activeElement.blur();
      window.dispatchEvent(new Event('show-route'));
      if(e.target.id==='begin-show'){
        window.StepReveal.restart();
        if(active()===slides[0]) {if(!Show.pointer)play(active());} else window.StepReveal.jumpTo('committee');
      }
    };
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    // Capture screen coordinates before the old slide is hidden. Keep go() synchronous.
    const flights = new Set();
    function cancelFlights(){
      for(const flight of flights) flight.cancel();
      flights.clear();
    }
    function animate(el,frames,duration){
      const flight=el.animate(frames,{duration,easing:'cubic-bezier(.2,.78,.22,1)'});
      flights.add(flight);
      const clean=()=>{flights.delete(flight);if(el.classList.contains('show-flight'))el.remove()};
      flight.onfinish=flight.oncancel=clean;
    }
    reduced.addEventListener('change',cancelFlights);
    window.Show.prepareMorph=(from,to)=>{
      if(from===to)return;
      cancelFlights();
      if(mode()!=='cinema'||reduced.matches||!from.classList.contains('is-active'))return;
      const pictures=s=>[...s.querySelectorAll('.pf img,.game-covers img,.committee-photo img,.photo-card img')];
      const targets=pictures(to);
      const pairs=[];
      for(const img of pictures(from)){
        const dest=targets.find(t=>t.src===img.src && !t.closest('.photo-card[data-step]'));
        if(!dest || !img.naturalWidth || img.closest('.is-step-hidden'))continue;
        const rect=img.getBoundingClientRect();
        if(rect.width && rect.height)pairs.push({img,dest,rect});
      }
      const lesson=from.dataset.key.replace(/-demo$/,'');
      const flip=lesson.startsWith('lesson-') && lesson===to.dataset.key.replace(/-demo$/,'');
      const start=from.querySelector('.folio-line')?.style.getPropertyValue('--done');
      return ()=>{
        const line=to.querySelector('.folio-line');
        if(start && line)animate(line,[{'--done':start},{'--done':line.style.getPropertyValue('--done')}],450);
        if(flip)to.querySelectorAll('.pf article>button').forEach((el,i)=>{
          animate(el,[{transform:'perspective(1300px) rotateY(-64deg)',opacity:0},{transform:'none',opacity:1}],480+i*100);
        });
        for(const {img,dest,rect} of pairs){
          const card=dest.closest('.pf article,.pf.menu button,.committee-card');
          if(card)card.getAnimations().filter(a=>a.animationName==='shelf').forEach(a=>a.finish());
          const end=dest.getBoundingClientRect();
          if(!end.width || !end.height)continue;
          const copy=new Image();
          copy.className='show-flight';
          copy.alt='';
          copy.src=img.src;
          Object.assign(copy.style,{left:end.x+'px',top:end.y+'px',width:end.width+'px',height:end.height+'px',objectFit:getComputedStyle(dest).objectFit});
          document.body.append(copy);
          const scale=Math.min(rect.width/end.width,rect.height/end.height);
          const x=rect.x-end.x+(rect.width-scale*end.width)/2;
          const y=rect.y-end.y+(rect.height-scale*end.height)/2;
          const transform='translate('+x+'px,'+y+'px) scale('+scale+')';
          animate(copy,[{transform},{transform:'none'}],550);
          animate(dest,[{opacity:0},{offset:.92,opacity:0},{opacity:1}],550);
        }
      };
    };
    // Animate the lightbox from the actual thumbnail, including on a scaled stage.
    document.addEventListener('click',e=>{
      const thumb=e.target.closest('#deck-root .zoomable');
      if(!thumb || mode()!=='cinema' || reduced.matches)return;
      const from=thumb.getBoundingClientRect();
      requestAnimationFrame(()=>{
        const stage=document.querySelector('.lightbox.open .lightbox-stage');
        if(!stage)return;
        const to=stage.getBoundingClientRect();
        const dx=from.x+from.width/2-to.x-to.width/2;
        const dy=from.y+from.height/2-to.y-to.height/2;
        stage.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+Math.min(from.width/to.width,from.height/to.height)+')',opacity:.4},{transform:'none',opacity:1}],{duration:360,easing:'cubic-bezier(.2,.8,.2,1)'});
      });
    },true);
    const film=document.createElement('div');
    film.id='show-film';
    film.hidden=true;
    document.body.append(film);
    let timer;
    function stop(){
      clearTimeout(timer);
      film.hidden=true;
      film.replaceChildren();
    }
    function scene(end){
      const mosaic=document.createElement('div');
      mosaic.className='show-mosaic';
      if(end){
        const photos=[...document.querySelectorAll('#deck-root .evidence-gallery img')];
        for(let i=0;i<15 && photos.length;i++){
          const img=new Image();
          img.src=photos[Math.floor(i*photos.length/15)].src;
          img.alt='';
          mosaic.append(img);
        }
      }
      film.append(mosaic);
      const title=document.createElement('div');
      title.className='show-title';
      title.innerHTML='<img src="media/brand/school-logo.png" alt=""><small>โรงเรียนบ้านคำไผ่</small><i></i>'+
        (end?'<strong>ทุกนวัตกรรมที่สร้างขึ้น มีจุดหมายเดียวกัน</strong><span>เพื่อให้เด็กทุกคนเติบโตได้อย่างมีความสุข</span>':
        '<strong>การประเมินครูผู้ช่วย</strong><span>ครั้งที่ 4</span>');
      film.append(title);
      const skip=document.createElement('button');
      skip.textContent='ข้าม ›';
      skip.onclick=stop;
      film.append(skip);
      film.hidden=false;
      timer=setTimeout(stop,end?4400:3600);
    }
    let last=active();
    function play(s){
      stop();
      if(!s || quiet() || reduced.matches)return;
      if(mode()==='cinema' && ['committee','thanks'].includes(s.dataset.key)) scene(s.dataset.key==='thanks');
    }
    const observer=new MutationObserver(()=>{
      const s=active();
      if(last===s)return;
      last?.querySelector('.game-shelf h2 small')?.remove();
      last?.querySelector('.story-award')?.remove();
      last=s;
      stop();
      if(!Show.pointer && s?.dataset.key==='thanks')play(s);
      const title=s?.querySelector('.game-shelf h2');
      if(title && !quiet() && !reduced.matches && mode()==='cinema'){
        const count=Number(s.querySelector('.game-shelf nav span').textContent.match(/จาก (\d+)/)?.[1]);
        if(count){
          const start=performance.now();
          const number=document.createElement('small');
          title.append(number);
          function tick(now){
            if(last!==s || quiet() || mode()!=='cinema' || !number.isConnected){number.remove();return}
            const f=Math.min(1,(now-start)/950);
            number.textContent='  '+Math.round(count*(1-(1-f)**3));
            if(f<1)requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }
      }
      const next=slides[Show.next(slides.indexOf(s),1)];
      next?.querySelectorAll('img').forEach(img=>img.loading='eager');
    });
    slides.forEach(s=>observer.observe(s,{attributes:true,attributeFilter:['class']}));
    new MutationObserver(()=>{label();if(quiet()){stop();cancelFlights();active()?.querySelector('.story-award')?.remove();active()?.getAnimations({subtree:true}).filter(a=>a.id==='move-photo').forEach(a=>a.cancel())}}).observe(root,{attributes:true,attributeFilter:['class']});
    window.addEventListener('keydown',e=>{
      if(['PageDown','PageUp','ArrowDown','ArrowUp','ArrowRight','ArrowLeft',' ','Enter'].includes(e.key) && e.repeat && !dialog.open && !map.open){
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      if(map.open && e.key.toLowerCase()==='d'){map.close();e.stopImmediatePropagation();return}
      if(dialog.open || map.open){
        e.stopImmediatePropagation();
        return;
      }
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(!film.hidden){
        stop();
        if(['Escape',' ','Enter','ArrowRight','PageDown'].includes(e.key)){
          e.preventDefault();e.stopImmediatePropagation();return;
        }
      }
      if(document.querySelector('.lightbox.open,.overview.open,.notes-overlay.open,#focus-tool.black'))return;
      const key=e.key.toLowerCase();
      if(key==='d'){map.showModal();e.stopImmediatePropagation();return}
      if(!['p','r'].includes(key))return;
      e.preventDefault(); e.stopImmediatePropagation();
      if(key==='p')open();
      else{
        window.StepReveal.replay();
        if(!quiet())active().getAnimations({subtree:true}).forEach(a=>a.currentTime=0);
        if(!Show.pointer)play(active());
      }
    },true);
    window.Show.dismiss=()=>{if(map.open || dialog.open)return true;if(film.hidden)return false;stop();return true};
    root.classList.toggle('pointer-show',Show.pointer);
  });
})();
