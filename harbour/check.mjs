import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {score,acts} from './score.js';
const paths=process.platform==='darwin'?['--use-angle=metal','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader'];
const b=await chromium.launch({args:paths});
try {
  for(const [name,width,height,scale] of [['desktop',1440,900,1],['mobile',393,852,2]]){
    const cues=score(width<height);
    const kinds=new Set(cues.map(s=>s.kind));
    assert.equal(kinds.size,14);
    const gaps=cues.slice(1).map((s,i)=>s.burst-cues[i].burst);
    console.log(name,cues.length,'bursts, longest gap',Math.max(...gaps));
    const page=await b.newPage({viewport:{width,height},deviceScaleFactor:scale,offline:true});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',e=>{console.log(e.message);errors.push(e.message);});
    page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text());}});
    await page.addInitScript(()=>{
      const original=AudioNode.prototype.connect;
      window.audioPeak=0;
      AudioNode.prototype.connect=function(dest,...args){
        if(dest instanceof AudioDestinationNode){
          const analyser=this.context.createAnalyser(),sample=new Float32Array(2048);
          original.call(this,analyser);
          setInterval(()=>{analyser.getFloatTimeDomainData(sample);window.audioPeak=Math.max(window.audioPeak,...sample);},27);
        }
        return original.call(this,dest,...args);
      };
    });
    await page.goto(new URL('./index.html',import.meta.url).href);
    await page.waitForSelector('#act:not(:empty)');
    const capture=async slug=>page.screenshot({path:'/private/tmp/vh-'+name+slug+'.jpg',quality:94,scale:'css'});
    const pixels=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      const gl=document.getElementById('view').getContext('webgl2'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const data=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      let n=0,sum=0;
      for(let i=w*Math.floor(h*.5)*4;i<data.length;i+=4){
        if(data[i]+data[i+1]+data[i+2]>485)n++;
        sum+=data[i+1];
      }
      resolve({n,sum});
    })));
    await capture('');
    const a=await pixels();
    assert.ok(a.n>100);
    await page.click('#sound');
    await page.waitForFunction(()=>window.audioPeak>.01);
    const z=await pixels();
    assert.notEqual(a.sum,z.sum);
    console.log(name,a,z,'peak',await page.evaluate(()=>window.audioPeak));
    await page.click('#play');
    for(let i=0;i<6;i++){
      await page.evaluate(i=>{
        const p=document.querySelector('#position');
        p.value=i*120+36.5;p.dispatchEvent(new Event('input'));
      },i);
      await page.waitForFunction(act=>document.querySelector('#act').innerText===act,acts[i]);
      if(i===3)await capture('-middle');
    }
    await page.click('#options');
    await page.locator('#pitch').fill('100');
    await page.click('#options');
    await page.click('#choose');
    await capture('-menu');
    await page.locator('#picker button').nth(8).click();
    await page.click('#finale');
    await page.waitForTimeout(1970);
    await capture('-salvo');
    await page.evaluate(()=>{
      const pos=document.getElementById('position');
      pos.value=719.6;pos.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(()=>+document.querySelector('#position').value<2);
    const rects=await page.locator('nav,.identity,#play,#next,#chapter,#choose,#finale,time,#timeline').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    for(const [i,a] of rects.entries()){
      assert.ok(a.left>=0&&a.right<=width+.1&&a.bottom<=height,JSON.stringify(a));
      for(const c of rects.slice(i+1))assert.ok(a.right<=c.left||a.left>=c.right||a.top>=c.bottom||c.top>=a.bottom,JSON.stringify({a,c}));
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await b.close();}

