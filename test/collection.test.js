import test from 'node:test';
import assert from 'node:assert/strict';
import {shape} from '../harbour/effects.js';
import {makeShot, names, createShow} from '../harbour/score.js';
import {prepare} from '../src/particles.js';
import {group,families,featuredStart} from '../src/collection.js';

test('featured rotation and automatic volleys stay on cadence at every tempo',()=>{
  for(const portrait of [true,false])for(let tempo=0;tempo<=4;tempo++){
    const show=createShow(), intervals=new Set(), origins=new Set(), peaks=new Set();
    let last=0,regular=0,special=0;
    for(let tick=0;tick<6000;tick++){
      const now=tick/10;
      const launches=show.update(now,portrait,tempo).filter(s=>
        !s.ground && s.burst===now+s.flight);
      if(!launches.length)continue;
      const primary=launches.filter(s=>!s.salvo);
      if(primary.length){
        assert.equal(primary.length,1);
        regular++;
        if(primary[0].kind>=featuredStart)special++;
        if(regular%5===0)assert.equal(special,regular*2/5);
      }
      const volley=launches.filter(s=>s.salvo);
      if(!volley.length)continue;
      assert.equal(volley.length,portrait?3:5);
      assert.ok(volley[0].burst-volley.at(-1).burst<.09);
      volley.sort((a,b)=>a.x-b.x);
      assert.ok(volley[Math.floor(volley.length/2)].kind>=featuredStart);
      for(const [i,s] of volley.entries()){
        assert.ok(s.x>0 && s.x<1 && s.launchX>0 && s.launchX<1);
        assert.ok(s.height>=.18 && s.height<=.49);
        if(i)assert.ok(s.x-volley[i-1].x>.1);
      }
      origins.add(volley.map(s=>s.boat).join(','));
      peaks.add(volley.indexOf(volley.reduce((a,b)=>a.height<b.height?a:b)));
      assert.ok(tick-last>=50 && tick-last<=(last?150:80));
      intervals.add(tick-last);
      last=tick;
    }
    assert.ok(regular>100 && intervals.size>4 && last>=5850);
    assert.ok(origins.size>=3 && peaks.size>=3);
  }
});

test('a volley does not delay a regular launch before, during or after it',t=>{
  // Fix the first volley at 6.5s and the regular interval at about 0.65s.
  t.mock.method(Math,'random',()=>.5);
  const regularAt=(shots,now)=>shots.some(s=>!s.salvo && !s.ground && s.burst===now+s.flight);
  for(const simultaneous of [false,true]){
    const show=createShow();
    show.update(0,false,3);
    if(!simultaneous)assert.ok(regularAt(show.update(6.3,false,3),6.3));
    const volley=show.update(6.5,false,3);
    assert.equal(volley.filter(s=>s.salvo).length,5);
    assert.equal(regularAt(volley,6.5),simultaneous);
    const after=show.update(7.2,false,3);
    assert.ok(regularAt(after,7.2));
    assert.ok(after.some(s=>s.salvo && s.burst>7.2));
  }
});

test('continuous launches cover the catalog and retire spent shells over two simulated hours',()=>{
  for(const portrait of [true,false]){
    const show=createShow(), seen=new Set();
    for(let tick=0;tick<72000;tick++){
      const now=tick/10;
      const shots=show.update(now,portrait,Math.floor(now/120)%5);
      const salvos=shots.filter(s=>s.salvo).length;
      assert.ok(shots.length>0 && salvos<=(portrait?6:10) && shots.length-salvos<=20);
      for(const s of shots){
        assert.ok(s.burst>now-5.2 && s.burst<=now+s.flight);
        if(now>720)seen.add(s.kind);
      }
    }
    assert.deepEqual(seen,new Set(names.keys()));
  }
});

test('a manual shell survives a change of orientation and no expired shots replay after a gap',()=>{
  const show=createShow();
  show.update(0,false,2);
  show.manual(1,.46,.32,2,.19);
  const shot=show.update(1.1,false,2).find(s=>s.x===.46 && s.kind===2);
  assert.ok(shot);
  assert.ok(show.update(1.2,true,2).includes(shot));
  const later=show.update(36000,true,2);
  assert.ok(later.length<=3 && later.every(s=>s.burst>=36000));
});

test('all named shells have distinct finite motion without relying on color',t=>{
  assert.equal(names.length,114);
  assert.ok(!families.includes('星图'));
  for(const old of '五角星 六芒星 方胜 笑脸 蝴蝶结 蝴蝶 四叶草 兔耳 爱心穿箭 皇冠 月牙 流星与星'.split(' '))assert.ok(!names.includes(old));
  assert.deepEqual(names.slice(-4),['金冠繁花','银柳花海','绯芯银彗','金丝白闪']);
  assert.equal(new Set(names).size,names.length);
  assert.equal(new Set(names.map((_,i)=>group(i))).size,families.length);
  const seen=new Map();
  let seed;
  // Restart at the same noise sequence for every entry.
  const random=Math.random;
  t.after(()=>{Math.random=random;});
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(const [kind,name] of names.entries()){
    seed=9876;
    const shot=makeShot(.5,.3,kind,.2,0,2);
    assert.equal(shot.ground,kind>=86 && kind<110);
    assert.ok(shot.ground?shot.flight===0:shot.flight>0);
    shape(shot,1,1);
    if(kind<6)prepare(shot,1,1);
    assert.ok(shot.stars.length>50);
    const motion=[];
    for(const star of shot.stars){
      assert.ok(star.life>0 && star.dt>0 && star.delay>=0 && star.trail>0);
      assert.equal(star.path.length,6*(star.count+1));
      assert.ok(star.path.every(Number.isFinite),name);
      assert.ok(star.color.every(Number.isFinite) && star.tail.every(Number.isFinite));
      for(const t of [.3,.76,1.3]){
        const k=Math.min(star.count,Math.round(t/star.dt))*6;
        motion.push(Math.round(star.path[k]*200),Math.round(star.path[k+1]*200));
      }
    }
    const key=motion.join(',');
    assert.ok(!seen.has(key),name+' duplicates '+seen.get(key));
    seen.set(key,name);
  }
});
