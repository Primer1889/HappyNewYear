import test from 'node:test';
import assert from 'node:assert/strict';
import {shape} from '../harbour/effects.js';
import {makeShot, names, duration, score} from '../harbour/score.js';
import {prepare} from '../src/particles.js';
import {group,families} from '../src/collection.js';

test('both full shows contain every shell in burst order',()=>{
  assert.equal(duration,720);
  for(const portrait of [true,false]){
    const shots=score(portrait);
    assert.deepEqual(new Set(shots.map(s=>s.kind)),new Set(names.keys()));
    assert.ok(shots.every((s,i)=>s.burst<duration && (!i || s.burst>=shots[i-1].burst)));
  }
});

test('all named shells have distinct finite motion without relying on color',t=>{
  assert.equal(names.length,122);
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
    assert.equal(shot.ground,kind>=98);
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
