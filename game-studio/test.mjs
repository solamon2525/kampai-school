import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const root = new URL('../public/', import.meta.url);
const html = readFileSync(new URL('game-feel-lab.html', root),'utf8');
const server = createServer((req,res)=>{
  const path=req.url.slice(1);
  if (path==='game-feel-lab.html'){
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(html);
  } else if (/^fonts\/Sarabun-(Regular|Bold)\.woff$/.test(path)){
    res.setHeader('Content-Type','font/woff');
    res.end(readFileSync(new URL(path,root)));
  } else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/game-feel-lab.html';
const browser=await chromium.launch({headless:true});
const fails=[];
try{
  for(const [width,height] of [[360,800],[768,1024],[1280,720],[1920,1080]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    page.on('pageerror',e=>fails.push(e.message));
    page.on('console',e=>{if(e.type()==='error')fails.push(e.text())});
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,document.querySelector('#world').offsetWidth]));
    if(process.env.LAB_SHOTS)await page.screenshot({path:process.env.LAB_SHOTS+'/lab'+width+'.png',fullPage:true});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('button,th,td,output')].filter(el=>el.offsetWidth && el.scrollWidth>el.clientWidth+2 && el.clientWidth).map(el=>el.textContent)),[]);
    const btn=selector=>page.locator(selector);
    await btn('[data-move=jump]').tap();
    await page.waitForFunction(()=>player.y<335);
    await btn('#reset').click();
    await btn('#fall').fill('1');
    await btn('#copy').click();
    await btn('button[data-slot=B]').click();
    await btn('#fall').fill('2');
    const [a,b]=await btn('#numbers tr').allTextContents();
    assert.equal(a,'A115 px717 ms130 px');
    assert.equal(b,'B115 px617 ms130 px');
    console.log('Measured profiles',a,b);
    await btn('[data-tab="1"]').click();
    await btn('#dash').fill('200');
    await btn('[data-tab="2"]').click();
    await btn('#shake').fill('0');
    await page.emulateMedia({reducedMotion:'reduce'});
    await btn('#tip').getByText(/ลดการเคลื่อนไหว/).waitFor({timeout:3000});
    await page.reload();
    assert.equal(await btn('#fall').inputValue(),'1');
    await btn('button[data-slot=B]').click();
    assert.equal(await btn('#fall').inputValue(),'2');
    const filePromise=page.waitForEvent('download');
    await btn('#download').click();
    const profile=await (await filePromise).path();
    const json=JSON.parse(readFileSync(profile,'utf8'));
    assert.equal(json.B.dash,200);
    assert.equal(json.A.dash,130);
    await btn('#preset').selectOption({index:3});
    await btn('#file').setInputFiles(profile);
    await btn('#note').getByText(/นำเข้าทั้งสองชุด/).waitFor();
    await btn('#file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')});
    await btn('#note').getByText(/ไม่ถูกต้อง/).waitFor();
    assert.equal(await btn('#fall').inputValue(),'2');
    await btn('#sound').click();
    assert.equal(await btn('#sound').getAttribute('aria-pressed'),'true');
    await btn('#sound').click();
    await btn('#preset').selectOption({index:0});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    const wait=ms=>page.clock.runFor(ms);
    const key=page.keyboard;
    const go=async (action,ms)=>{
      await key.down(action);await wait(ms);await key.up(action);
    };
    await key.press('r');
    await go('Shift',180);
    assert.ok(Math.abs(await page.evaluate(()=>player.x)-216)<.01);
    for(const id of ['grace','buffer'])await btn('#'+id).fill('0');
    await key.press('r');
    await go('Space',200);
    assert.ok(await page.evaluate(()=>player.y<floor-50));
    await key.press('r');
    await key.press('Space');
    await wait(90);
    assert.ok(await page.evaluate(()=>player.y<floor));
    await btn('#preset').selectOption({index:0});
    const mode=async name=>{await btn('#mode').selectOption(name);await key.press('r')};
    const read=()=>page.evaluate(()=>({x:player.x,y:player.y,ground:player.ground,points,wave,done}));
    async function runTo(x){
      await key.down('d');
      for(let n=0;n<80;n++){
        if((await read()).x>=x)break;
        await wait(32);
      }
      await key.up('d');
      await wait(260);
    }
    async function leapTo(x){
      await key.down('Space');await wait(30);
      await runTo(x-30);
      await key.up('Space');await wait(420);
    }
    if(width===1280){
      // Probe the same pure step used by the frame loop without changing live state.
      const probes=await page.evaluate(()=>{
        const idle={left:false,right:false,dash:false,jump:false,held:true};
        const press={...idle,jump:true};
        function edge(after){
          const p={...spawn(),x:377,y:shelves[0][2],vx:320};
          const config={...presets[0],grace:100};
          advance(p,config,{...idle,right:true},shelves);
          for(let i=0;i<after;i++)advance(p,config,idle,shelves);
          const first=advance(p,config,press,shelves).includes('jump');
          const second=advance(p,config,press,shelves).includes('jump');
          return [first,second];
        }
        function queued(buffer){
          const p={...spawn(),y:floor-12,vy:300,ground:false};
          const config={...presets[0],buffer};
          for(let i=0;i<12;i++){
            if(advance(p,config,i===0?press:idle,[]).includes('jump'))return true;
          }
          return false;
        }
        const aligned=presets.every(config=>{
          const prediction=trajectory(config);
          const p=spawn();
          let height=0,ticks=0;
          do {
            advance(p,config,ticks?idle:press,[]);
            ticks++;
            height=Math.max(height,floor-p.y);
          }while(!p.ground&&ticks<250);
          return Math.abs(height-prediction.height)<.01 && Math.abs(ticks*step*1000-prediction.ms)<.01;
        });
        return {early:queued(100),expired:queued(10),zero:queued(0),inside:edge(7),outside:edge(15),aligned};
      });
      assert.deepEqual(probes,{early:true,expired:false,zero:false,inside:[true,false],outside:[false,false],aligned:true});
      for(let round=0;round<2;round++){
        await mode('ridge');
        await runTo(143);
        await leapTo(298);
        await runTo(337);
        await leapTo(496);
        await runTo(557);
        await leapTo(713);
        if(round===1){
          await btn('#jump').fill('740');
          await btn('#gravity').fill('1300');
          await go('w',560);
          assert.ok((await read()).y<0);
          if(process.env.LAB_SHOTS)await page.screenshot({path:process.env.LAB_SHOTS+'/lab-apex.png'});
          await wait(650);
        }
        await runTo(794);
        const finish=await read();
        assert.ok(finish.done&&finish.points===3,JSON.stringify(finish));
        await btn('#preset').selectOption({index:0});
        await mode('lights');
        await runTo(181);
        await go('Space',790);
        assert.equal((await read()).points,2);
        await runTo(752);await go('Space',790);
        assert.equal((await read()).points,4);
        await mode('wave');
        await key.press('d');await wait(4100);
        assert.ok((await read()).done);
        await key.press('r');
        await key.press('d');
        for(let i=0;i<5;i++){
          const state=await read();
          await wait(Math.floor((state.wave-state.x)/(260+i*36)*1000)-270);
          await go('Space',840);
          assert.equal((await read()).points,i+1);
        }
        assert.equal((await read()).points,5);
      }
    }
    await page.close();
  }
  assert.deepEqual(fails,[]);
}finally{
  await browser.close();
  server.close();
}
