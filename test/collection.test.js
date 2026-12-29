import test from 'node:test';
import assert from 'node:assert/strict';
import {shape} from '../harbour/effects.js';
import {makeShot, names, createShow} from '../harbour/score.js';
import {prepare} from '../src/particles.js';
import {group,families,featuredStart} from '../src/collection.js';

test('featured rotation and automatic volleys stay on cadence at every tempo',()=>{
  for(const portrait of [true,false])for(let tempo=0;tempo<=4;tempo++){
    const show=createShow(), intervals=new Set();
    let last=0,regular=0,special=0;
    for(let tick=0;tick<6000;tick++){
      const now=tick/10;
      const launches=show.update(now,portrait,tempo).filter(s=>
        !s.ground && s.burst===now+s.flight);
      if(!launches.length)continue;
      if(launches.length===1){
        regular++;
        if(launches[0].kind>=featuredStart)special++;
        if(regular%5===0)assert.equal(special,regular*2/5);
        continue;
      }
      assert.equal(launches.length,portrait?3:5);
      assert.equal(new Set(launches.map(s=>s.boat)).size,launches.length);
      assert.ok(launches.find(s=>s.boat===2).kind>=featuredStart);
      assert.ok(launches[0].burst-launches.at(-1).burst<.09);
      assert.ok(tick-last>=50 && tick-last<=(last?150:80));
      intervals.add(tick-last);
      last=tick;
    }
    assert.ok(regular>100 && intervals.size>4 && last>=5850);
  }
});

test('continuous launches cover the catalog and retire spent shells over two simulated hours',()=>{
  for(const portrait of [true,false]){
    const show=createShow(), seen=new Set();
    for(let tick=0;tick<72000;tick++){
      const now=tick/10;
      const shots=show.update(now,portrait,Math.floor(now/120)%5);
      assert.ok(shots.length>0 && shots.length<=25);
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
