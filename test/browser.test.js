import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

async function sample(page){
  return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
    const gl=document.querySelector('#lake').getContext('webgl2');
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
test(`offline ${name} show, controls, motion and sound`, {timeout:170000}, async t=>{
  await mkdir('test-results',{recursive:true});
  const args=process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader'];
  const browser=await chromium.launch({args});
  t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,offline:true});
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
    await page.waitForSelector('#types button, #message:not([hidden])');
    assert.deepEqual(errors,[]);
    console.log(name,await page.evaluate(()=>{
      const gl=document.querySelector('#lake').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    }));
    await page.screenshot({path:`test-results/${name}.jpg`,quality:96});
    const initial=await sample(page);
    assert.ok(initial.hot>200,JSON.stringify(initial));
    const boxes=await page.locator('h1,nav,#types,#auto,#salvo').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
    for(const a of boxes){
      assert.ok(a.left>=0 && a.right<=width && a.bottom<=height && a.top>=0);
      for(const b of boxes)if(a!==b)assert.ok(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
    }
    await page.click('#sound');
    await page.mouse.click(width*.45,height*.34);
    await page.waitForFunction(()=>window.meter.peak>.015);
    const next=await sample(page);
    assert.notEqual(next.luminance,initial.luminance);
    await page.click('#salvo');
    await page.waitForTimeout(2550);
    await page.screenshot({path:`test-results/${name}-salvo.jpg`,quality:95});
    await page.click('#sound');
    await page.waitForTimeout(660);
    const meter=await page.evaluate(()=>window.meter);
    assert.ok(meter.output<.001 && meter.peak<1);
    console.log(name,initial,next,meter);
    await page.click('#auto');
    assert.equal(await page.getAttribute('#auto','aria-pressed'),'false');
    assert.equal(await page.locator('#types button').evaluateAll(buttons=>buttons.every(el=>{
      el.click();return el.getAttribute('aria-pressed')==='true';
    })),true);
    await page.click('#settings');
    await page.selectOption('#quality','low');
    await page.click('#smoke');
    await page.screenshot({path:`test-results/${name}-settings.jpg`,quality:94});
    await page.click('#close');
    await page.click('#auto');
    await page.click('#full');
    await page.waitForSelector('#full[aria-label="退出全屏"]');
    await page.click('#full');
    assert.equal(await page.isVisible('#message'),false);
    assert.deepEqual(errors,[]);
    await page.close();
});
}
