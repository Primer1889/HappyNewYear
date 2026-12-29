import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

async function sample(page){
  return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const gl=document.querySelector('#view').getContext('webgl2');
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight, pixels=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    let hot=0, luminance=0;
    for(let i=Math.floor(w*h*.39)*4;i<pixels.length;i+=4){
      const max=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
      if(max>172)hot++;
      luminance+=max;
    }
    resolve({hot,luminance,width:w,height:h});
  })));
}

for(const [name,width,height,scale] of [['mobile',393,852,2],['desktop',1440,900,1]]){
test(`offline ${name} show, controls, motion and sound`, {timeout:240000}, async t=>{
  await mkdir('test-results',{recursive:true});
  const args=process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader'];
  const browser=await chromium.launch({args});
  t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,offline:true,hasTouch:name==='mobile'});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
      const original=AudioNode.prototype.connect;
      window.meter={peak:0,output:0};
      AudioNode.prototype.connect=function(dest,...args){
        if(dest instanceof AudioDestinationNode){
          const probe=this.context.createAnalyser(), signal=new Float32Array(2048);
          original.call(this,probe);
          setInterval(()=>{
            probe.getFloatTimeDomainData(signal);
            window.meter.output=Math.max(...signal);
            window.meter.peak=Math.max(window.meter.peak,window.meter.output);
          },20);
        }
        return original.call(this,dest,...args);
      };
    });
    const entry=name==='desktop'?'../src/page.html':'../index.html';
    await page.goto(new URL(entry,import.meta.url).href);
    await page.waitForURL(new URL('../index.html',import.meta.url).href);
    await page.waitForSelector('#location:not(:empty), #warning:not([hidden])');
    assert.equal(await page.locator('video,time,#seek,#play,#next,#auto,#repeat,.timeline').count(),0);
    assert.doesNotMatch(await page.innerText('body'),/人间烟火|除夕|暂停|下一步/);
    assert.deepEqual(errors,[]);
    console.log(name,await page.evaluate(()=>{
      const gl=document.querySelector('#view').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    }));
    await page.screenshot({path:`test-results/${name}.jpg`,quality:96});
    const initial=await sample(page);
    assert.ok(initial.hot>200,JSON.stringify(initial));
    assert.equal(await page.locator('#finale,button:has-text("齐放")').count(),0);
    const boxes=await page.locator('.identity,nav,#choose,#lanterns').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
    for(const a of boxes){
      assert.ok(a.left>=0 && a.right<=width && a.bottom<=height && a.top>=0);
      for(const b of boxes)if(a!==b)assert.ok(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
    }
    await page.click('#sound');
    await page.mouse.click(width*.45,height*.34);
    await page.waitForFunction(()=>window.meter.peak>.015);
    const next=await sample(page);
    assert.notEqual(next.luminance,initial.luminance);
    await page.waitForTimeout(1250);
    await page.screenshot({path:`test-results/${name}-motion.jpg`,quality:95});
    await page.click('#sound');
    await page.waitForTimeout(660);
    const meter=await page.evaluate(()=>window.meter);
    assert.ok(meter.output<.001 && meter.peak<1);
    console.log(name,initial,next,meter);
    await page.click('#hide');
    assert.equal(await page.evaluate(()=>document.body.classList.contains('quiet')),true);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('footer')).opacity==='0');
    await page.mouse.move(10,10);
    assert.equal(await page.evaluate(()=>document.querySelector('header').inert),true);
    await page.mouse.click(width/2,height/2);
    assert.equal(await page.evaluate(()=>document.body.classList.contains('quiet')),false);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('header')).opacity==='1');
    await page.click('#options');
    await page.selectOption('#quality','low');
    await page.click('#smoke');
    for(const [index,label] of ['舒缓','稍慢','适中','密集','盛放'].entries()){
      await page.locator('#tempo').fill(String(index));
      assert.equal(await page.textContent('#rate'),label);
    }
    assert.equal(await page.isEnabled('#tempo'),true);
    await page.screenshot({path:'test-results/'+name+'-settings.jpg',quality:94,scale:'css'});
    await page.click('#settings .close');
    await page.click('#choose');
    assert.deepEqual(await page.locator('#types button').allTextContents(),['金冠繁花','银柳花海','绯芯银彗','金丝白闪']);
    const labels=new Set();
    for(const tab of await page.locator('#filters button').all()){
      await tab.click();
      for(const label of await page.locator('#types button').allTextContents())labels.add(label);
      if(name==='desktop')await page.screenshot({path:'test-results/catalog-'+await tab.textContent()+'.jpg',quality:92});
    }
    assert.equal(labels.size,114);
    await page.getByRole('button',{name:'特选'}).click();
    await page.screenshot({path:'test-results/'+name+'-picker.jpg',scale:'css'});
    await page.locator('#types button').last().click();
    assert.equal(await page.textContent('#kind'),'金丝白闪');
    const locationIs=title=>page.waitForFunction(t=>document.querySelector('#location').textContent===t,title);
    if(name==='desktop'){
      await page.click('#prevPlace');
      await locationIs('深圳湾');
      await page.click('#nextPlace');
      await locationIs('维多利亚港');
      await page.keyboard.press('ArrowRight');
    }else{
      const session=await page.context().newCDPSession(page);
      const swipe=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:40}]:[]});
      await swipe('touchStart',145);
      await swipe('touchMove',65);
      await swipe('touchEnd');
    }
    await locationIs('深圳市民中心');
    assert.equal(await page.isHidden('#gallery'),true);
    const mid=await sample(page);
    assert.notEqual((await sample(page)).luminance,mid.luminance);
    await page.keyboard.press('h');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('header')).opacity==='0');
    await page.screenshot({path:'test-results/'+name+'-civic.jpg',quality:95,scale:'css'});
    await page.keyboard.press('h');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('header')).opacity==='1');
    await page.click('#spot');
    await page.screenshot({path:'test-results/'+name+'-places.jpg',scale:'css'});
    const locations=await page.locator('#places button').all();
    assert.deepEqual(await page.locator('#places button').allTextContents(),['维多利亚港','深圳市民中心','深圳湾']);
    assert.equal(await page.locator('#bayViews button').count(),3);
    const thumbnails=await page.locator('.scene-grid button').evaluateAll(items=>items.map(el=>el.getBoundingClientRect().toJSON()));
    for(const a of thumbnails){
      for(const b of thumbnails)if(a!==b)assert.ok(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
    }
    for(let i=0;i<locations.length;i++){
      if(i)await page.click('#spot');
      const title=await locations[i].textContent();
      await locations[i].click();
      await page.waitForFunction(label=>document.querySelector('#location').textContent===label,title);
      assert.ok(await page.locator('#location').evaluate(el=>el.scrollWidth<=el.clientWidth+1),title);
      await page.waitForTimeout(100);
      assert.ok((await sample(page)).hot>1);
      await page.screenshot({path:'test-results/'+name+'-scene-'+i+'.jpg',quality:91,scale:'css'});
    }
    const lanterns=page.getByRole('switch',{name:'孔明灯'});
    assert.equal(await lanterns.getAttribute('aria-checked'),'false');
    await lanterns.click();
    assert.equal(await lanterns.getAttribute('aria-checked'),'true');
    await page.waitForTimeout(1050);
    for(const button of await page.locator('#bayViews button').all()){
      await page.click('#spot');
      const title=await button.textContent();
      await button.click();
      await locationIs('深圳湾');
      await page.waitForFunction(t=>document.querySelector('#sceneHint').textContent===t,title);
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await lanterns.getAttribute('aria-checked'),'true');
      await page.screenshot({path:'test-results/'+name+'-bay-'+title+'.jpg',quality:95,scale:'css'});
    }
    await page.keyboard.press('l');
    assert.equal(await lanterns.getAttribute('aria-checked'),'false');
    await page.keyboard.press('ArrowRight');
    await locationIs('维多利亚港');
    await page.keyboard.press('ArrowLeft');
    await locationIs('深圳湾');
    assert.equal(await page.textContent('#sceneHint'),'银紫天际');
    await page.click('#full');
    await page.waitForSelector('#full[aria-label="退出全屏"]');
    await page.click('#full');
    assert.equal(await page.isVisible('#warning'),false);
    assert.deepEqual(errors,[]);
    await page.goto(new URL('../harbour/index.html',import.meta.url).href);
    await page.waitForURL(new URL('../index.html',import.meta.url).href);
    await page.close();
});
}
