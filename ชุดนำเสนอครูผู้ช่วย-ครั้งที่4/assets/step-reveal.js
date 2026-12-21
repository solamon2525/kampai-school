/* step-reveal.js — เปิดภาพและองค์ประกอบทีละขั้นด้วยปุ่มลูกศร / Space / รีโมต (แบบ A)
 * รองรับ:
 *   - revealMode: 'step' (กดทีละขั้น) หรือ 'auto' (แสดงทั้งหมดอัตโนมัติ)
 *   - ปุ่ม V หรือปุ่ม "แสดงทั้งหมด" บนแถบควบคุม เพื่อเปิดครบทุกภาพทันที
 *   - ใน Overview (O), Presenter Preview (?preview=N) และ Print/PDF แสดงครบทุกภาพอัตโนมัติ
 */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    if (document.body.getAttribute('data-preview') === '1') return;

    var cfg = window.DECK_CONFIG || {};
    var mode = cfg.revealMode || 'step';
    var channel;
    try { channel = new BroadcastChannel('html-ppt-presenter-' + location.pathname); } catch {}
    function staged(slide) { return slide && ['awards','bank-flow','impact','ranking'].includes(slide.dataset.layout); }
    function labelMode() {
      var btn = document.getElementById('btn-reveal-mode');
      btn.textContent = mode === 'step' ? 'ทีละภาพ ✓' : 'แสดงพร้อมกัน ✓';
      btn.setAttribute('aria-pressed',String(mode === 'step'));
    }
    labelMode();
    var deck = document.getElementById('deck-root');
    if (!deck) return;

    var slides = Array.prototype.slice.call(deck.querySelectorAll('.slide'));
    let stopOffsets;
    function progress(idx,part){
      if(!stopOffsets){
        stopOffsets=[0];
        slides.forEach((s,i)=>stopOffsets.push(stopOffsets[i]+Show.stops(s)));
      }
      return (stopOffsets[idx]+part+1)+'/'+stopOffsets[slides.length];
    }
    var stepState = {}; // slideIdx -> currentStep (0..maxStep)
    var lastSlideIdx = 0;
    var reverseTarget = -1;

    function getActiveIdx() {
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].classList.contains('is-active')) return i;
      }
      return 0;
    }

    function getMaxStep(slide) {
      if (!slide) return 0;
      if(Show.pointer)return Show.stops(slide)-1;
      var items = slide.querySelectorAll('[data-step]');
      var max = 0;
      for (var i = 0; i < items.length; i++) {
        var v = parseInt(items[i].getAttribute('data-step'), 10) || 0;
        if (v > max) max = v;
      }
      return max;
    }

    function applySlideSteps(slideIdx) {
      var slide = slides[slideIdx];
      if (!slide) return;
      var max = getMaxStep(slide);
      if(Show.pointer){
        const part=Math.min(max,stepState[slideIdx] || 0);
        stepState[slideIdx]=part;
        slide.querySelectorAll('[data-step]').forEach(el=>{
          el.classList.remove('is-step-hidden','is-step-focus','is-step-past');
          el.classList.add('is-step-revealed');
        });
        const fill=slide.querySelector('.timeline-track-fill');
        if(fill)fill.style.width='100%';
        Show.renderStop(slide,part,true);
        updateStepBadge(part,max);
        return;
      }
      Show.renderStop(slide,0,false);
      if (max === 0) {
        updateStepBadge(0, 0);
        return;
      }

      var cur = ((mode === 'auto' && !staged(slide)) || slide.getAttribute('data-reveal-mode') === 'auto')
        ? max
        : (stepState[slideIdx] != null ? stepState[slideIdx] : 0);

      cur = Math.max(slide.dataset.layout==='bank-flow' ? 1 : 0, Math.min(max, cur));
      stepState[slideIdx] = cur;

      var items = slide.querySelectorAll('[data-step]');
      var isComplete = cur >= max;

      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        var stepNum = parseInt(el.getAttribute('data-step'), 10) || 1;
        el.classList.remove('is-step-hidden', 'is-step-revealed', 'is-step-focus', 'is-step-past');
        if (el.classList.contains('hotspot-pin')) {
          el.classList.toggle('is-open', stepNum === cur);
        }

        if (stepNum <= cur) {
          el.classList.add('is-step-revealed');
          if (!isComplete) {
            if (stepNum === cur) el.classList.add('is-step-focus');
            else el.classList.add('is-step-past');
          }
        } else {
          el.classList.add('is-step-hidden');
        }
      }

      /* Sync timeline progress bar if present */
      var trackFill = slide.querySelector('.timeline-track-fill');
      if (trackFill && max > 0) {
        var pct = cur === 0 ? 0 : Math.min(100, Math.round((cur / max) * 100));
        trackFill.style.width = pct + '%';
      }

      updateStepBadge(cur, max);
    }

    function updateStepBadge(cur, max) {
      if(Show.pointer){
        const idx=getActiveIdx();
        const label=Show.cue(slides[idx],cur,Show.detailed)||'หน้า '+(idx+1)+'/'+slides.length;
        const nextLabel=cur<max?Show.cue(slides[idx],cur+1,Show.detailed):'';
        if(channel)channel.postMessage({type:'step',idx,cur,max,label,nextLabel,pointer:true,detailed:Show.detailed,progress:progress(idx,cur)});
        document.getElementById('step-indicator-pill').style.display='none';
        return;
      }
      if(channel) channel.postMessage({type:'step',idx:getActiveIdx(),cur:cur,label:(mode==='step'||staged(slides[getActiveIdx()])) && max ? 'ขั้นที่ '+cur+'/'+max+' · เหลือ '+(max-cur) : 'แสดงครบ'});
      var badge = document.getElementById('step-indicator-pill');
      var dotsEl = document.getElementById('step-dots');
      var textEl = document.getElementById('step-text');
      if (!badge || !dotsEl || !textEl) return;

      if (max <= 0 || (mode === 'auto' && !staged(slides[getActiveIdx()]))) {
        badge.style.display = 'none';
        return;
      }

      badge.style.display = 'inline-flex';
      var dots = '';
      for (var i = 1; i <= max; i++) {
        dots += '<span class="step-dot' + (i <= cur ? ' active' : '') + (i === cur && cur < max ? ' current' : '') + '"></span>';
      }
      dotsEl.innerHTML = dots;
      textEl.textContent = cur < max ? ('ขั้นที่ ' + cur + '/' + max + ' (กด →)') : ('ครบ ' + max + '/' + max);
    }

    function syncSlideEntry(newIdx, dir) {
      var slide = slides[newIdx];
      if (!slide) return;
      var max = getMaxStep(slide);
      if(Show.pointer){
        stepState[newIdx]=reverseTarget===newIdx?max:0;
        reverseTarget=-1;
      } else if ((mode === 'auto' && !staged(slide)) || slide.getAttribute('data-reveal-mode') === 'auto') {
        stepState[newIdx] = max;
      } else if (dir < 0 && !(['bank-flow','impact'].includes(slide.dataset.layout) && stepState[newIdx]===0)) {
        stepState[newIdx] = max;
      } else if (stepState[newIdx] == null) {
        stepState[newIdx] = 0;
      }
      applySlideSteps(newIdx);
    }

    function stepNext() {
      var idx = getActiveIdx();
      var slide = slides[idx];
      var max = getMaxStep(slide);
      var cur = stepState[idx] != null ? stepState[idx] : 0;

      if (cur < max && (Show.pointer || ((staged(slide) || mode === 'step') && slide.getAttribute('data-reveal-mode') !== 'auto'))) {
        stepState[idx] = cur + 1;
        applySlideSteps(idx);
        return true;
      }
      /* Already revealed all steps: move to next slide at step 0 */
      if (idx < slides.length - 1) {
        stepState[Show.next(idx,1)] = 0;
      }
      return false;
    }

    function stepPrev() {
      var idx = getActiveIdx();
      var slide = slides[idx];
      var cur = stepState[idx] != null ? stepState[idx] : 0;

      const first = !Show.pointer && slide.dataset.layout==='bank-flow' ? 1 : 0;
      if (cur > first && (Show.pointer || ((staged(slide) || mode === 'step') && slide.getAttribute('data-reveal-mode') !== 'auto'))) {
        stepState[idx] = cur - 1;
        applySlideSteps(idx);
        return true;
      }
      /* Going back to previous slide: show all steps on that slide */
      if (idx > 0) {
        const target = Show.next(idx,-1);
        if(Show.pointer)reverseTarget=target;
        stepState[target] = getMaxStep(slides[target]);
      }
      return false;
    }

    function revealAllCurrent() {
      var idx = getActiveIdx();
      var max = getMaxStep(slides[idx]);
      stepState[idx] = max;
      applySlideSteps(idx);
    }

    function toggleMode() {
      mode = (mode === 'step') ? 'auto' : 'step';
      labelMode();
      if (mode==='step') stepState[getActiveIdx()] = 0;
      applySlideSteps(getActiveIdx());
    }

    /* Watch active slide changes (from hash jumps, overview clicks, etc.) */
    var observer = new MutationObserver(function () {
      var curIdx = getActiveIdx();
      if (curIdx !== lastSlideIdx) {
        var dir = curIdx > lastSlideIdx ? 1 : -1;
        lastSlideIdx = curIdx;
        syncSlideEntry(curIdx, dir);
      }
    });
    slides.forEach(function (s) {
      observer.observe(s, { attributes: true, attributeFilter: ['class'] });
    });

    /* Capture-phase key interception (runs after Lightbox check) */
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('.lightbox.open') || document.querySelector('.overview.open')) return;

      /* Let interactive buttons/links handle Enter/Space themselves */
      var activeTag = document.activeElement && document.activeElement.tagName;
      if ((e.key === 'Enter' || e.key === ' ') && (activeTag === 'BUTTON' || activeTag === 'A')) return;

      if(Show.pointer && (e.key==='ArrowDown'||e.key==='ArrowUp')){
        e.preventDefault();e.stopImmediatePropagation();
        if(e.key==='ArrowDown')window.StepReveal.next();else window.StepReveal.prev();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown' || e.key === 'Enter') {
        if (stepNext()) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') {
        if (stepPrev()) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
      } else if (e.key === 'v' || e.key === 'V') {
        revealAllCurrent();
      }
    }, true);

    /* Expose API for bottom control bar */
    window.StepReveal = {
      sync(){applySlideSteps(getActiveIdx());},
      restart(){stepState={};applySlideSteps(getActiveIdx());},
      replay(){const i=getActiveIdx();stepState[i]=0;applySlideSteps(i);},
      next: function () {
        if (!Show.dismiss() && !stepNext()) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        }
      },
      prev: function () {
        if (!Show.dismiss() && !stepPrev()) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        }
      },
      revealAll: revealAllCurrent,
      replayImpact: function(){
        const idx=getActiveIdx();
        if(slides[idx].dataset.layout!=='impact')return;
        stepState[idx]=0;
        applySlideSteps(idx);
      },
      toggleMode: toggleMode,
      jumpTo: function (slideRef) {
        var targetNum = parseInt(slideRef, 10);
        if (isNaN(targetNum) && window.SLIDE_KEY_MAP && window.SLIDE_KEY_MAP[slideRef]) {
          targetNum = window.SLIDE_KEY_MAP[slideRef];
        }
        if (isNaN(targetNum)) targetNum = 1;
        var targetIdx = Math.max(0, Math.min(slides.length - 1, targetNum - 1));
        stepState[targetIdx] = 0;
        location.hash = '#/' + (targetIdx + 1);
      }
    };

    window.addEventListener('show-route',()=>{
      stopOffsets=null;
      stepState={};
      applySlideSteps(getActiveIdx());
    });
    /* Initial render */
    lastSlideIdx = getActiveIdx();
    syncSlideEntry(lastSlideIdx, 1);
  });
})();

document.addEventListener('click', function(e) {
  if (e.target.closest('#deck-root>.is-active .bank-story, #deck-root>.is-active .rankwall') && !e.target.closest('a,button') && !document.body.hasAttribute('data-preview')) window.StepReveal.next();
});

(function(){
 const root=document.getElementById('deck-root'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const numbers=[...root.querySelectorAll('.impact [data-count]')],frames=new Map();
 function sync(){
 for(const el of numbers){
 const active=el.closest('.is-active'), part=el.closest('.im-part'),hidden=part.querySelector('.is-step-hidden');
 const old=frames.get(el);
 const settled=active && active.dataset.story && Number(active.dataset.story)>=Number(part.querySelector('[data-step]').dataset.step);
 if(settled||!active||hidden||motion.matches||document.documentElement.classList.contains('quiet')){
   if(old)cancelAnimationFrame(old);frames.delete(el);
   if(active&&hidden)el.dataset.live=el.hasAttribute('data-money')?'0.00':'0';else delete el.dataset.live;
   continue;
 }
 if(frames.has(el))continue;
 const start=performance.now(),duration=document.documentElement.dataset.show==='pro'?450:part.classList.contains('im-value')?1100:800;
 const formatter=new Intl.NumberFormat('en-US',{minimumFractionDigits:el.hasAttribute('data-money')?2:0,maximumFractionDigits:2});
 function draw(now){
   const p=Math.max(0,Math.min(1,(now-start)/duration));
   if(p>=1){delete el.dataset.live;frames.set(el,0);return}
   let n=Number(el.dataset.count)*(1-Math.pow(1-p,3));
   el.dataset.live=formatter.format(el.hasAttribute('data-money')?n:Math.floor(n));
   frames.set(el,requestAnimationFrame(draw));
 }
 draw(start);
 }}
 const watch=new MutationObserver(sync);
 root.querySelectorAll('.impact').forEach(el=>watch.observe(el.closest('.slide'),{attributes:true,subtree:true,attributeFilter:['class']}));
 watch.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 motion.addEventListener('change',sync);
 document.addEventListener('click',e=>{if(document.body.hasAttribute('data-preview')||!e.target.closest('#deck-root>.is-active .impact'))return;
 if(e.target.closest('.im-replay')){e.target.blur();window.StepReveal.replayImpact();return}
 window.StepReveal.next()});
 sync();
})();

document.addEventListener('DOMContentLoaded',()=>{
 const obs=new MutationObserver(changes=>{for(const {target:el} of changes){
 const label=el.querySelector('[data-views]');if(!label)continue;
 const on=el.classList.contains('is-step-focus')&&el.closest('.is-active');
 if(Boolean(on)===!!el.animatingView)continue;
 el.animatingView=!!on;cancelAnimationFrame(el.frame);label.textContent=label.dataset.views;
 if(!on||matchMedia('(prefers-reduced-motion: reduce)').matches)continue;
 const start=performance.now();function tick(now){const k=Math.max(0,Math.min(1,(now-start)/1050));label.textContent=Math.round(+label.dataset.views*(1-(1-k)**3));if(k<1)el.frame=requestAnimationFrame(tick)}el.frame=requestAnimationFrame(tick);
 }});
 document.querySelectorAll('.ranktile').forEach(e=>obs.observe(e,{attributes:true,attributeFilter:['class']}));
});
