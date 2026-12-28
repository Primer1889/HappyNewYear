import recording from '../assets/field.mp3';
import cues from '../assets/cues.json';
import { choose, random } from './shells.js';

export function soundtrack(onError){
  let ctx, master, buffer, room, volume=.65, enabled=false;
  const active=new Set();
  function init(){
    ctx=new AudioContext();
    master=ctx.createGain();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-11; limiter.knee.value=9; limiter.ratio.value=11;
    limiter.attack.value=.002; limiter.release.value=.28;
    master.connect(limiter).connect(ctx.destination);
    // A diffuse stereo return and sparse reflections from the opposite shore.
    room=ctx.createConvolver();
    const impulse=ctx.createBuffer(2,ctx.sampleRate*2,ctx.sampleRate);
    for(let channel=0;channel<2;channel++){
      const a=impulse.getChannelData(channel);
      for(let i=0;i<a.length;i++){
        const t=i/ctx.sampleRate;
        a[i]=t<.096?0:random(-1,1)*Math.exp(-t*2.8);
      }
    }
    room.buffer=impulse;
    const low=ctx.createBiquadFilter(); low.frequency.value=2600;
    const wet=ctx.createGain();wet.gain.value=.42;
    room.connect(low).connect(wet).connect(master);
    const bytes=Uint8Array.from(atob(recording.split(',')[1]),c=>c.charCodeAt(0));
    ctx.decodeAudioData(bytes.buffer).then(b=>{buffer=b;}).catch(onError);
  }
  function gain(){if(ctx)master.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.016);}
  function play(group,pan,delay,amplitude,rate,cutoff=13500,duration=10){
    if(!buffer || !enabled || active.size>80)return;
    const [offset,length]=choose(cues[group]);
    const at=ctx.currentTime+delay, seconds=Math.min(duration,length/rate);
    const src=ctx.createBufferSource(), eq=ctx.createBiquadFilter();
    const speaker=ctx.createStereoPanner(), env=ctx.createGain();
    eq.frequency.value=cutoff; eq.Q.value=.38;
    src.buffer=buffer; src.playbackRate.value=rate;
    speaker.pan.value=pan;
    env.gain.setValueAtTime(amplitude,at);
    env.gain.setValueAtTime(amplitude,at+seconds*.74);
    env.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    src.connect(eq).connect(env).connect(speaker);
    speaker.connect(master);speaker.connect(room);
    src.start(at,offset,seconds*rate);
    active.add(src);src.onended=()=>{active.delete(src);speaker.disconnect();};
  }
  return {
    get enabled(){return enabled;},
    set volume(v){volume=v;gain();},
    set enabled(v){
      if(v && !ctx)init();
      enabled=v;gain();
      if(enabled)ctx.resume().catch(onError);
      else if(ctx)for(const src of active)src.stop(ctx.currentTime+.06);
    },
    get ready(){return enabled && !!buffer;},
    visibility(hidden){
      if(!ctx)return;
      if(hidden)ctx.suspend(); else if(enabled)ctx.resume().catch(onError);
    },
    launch(s){
      const pan=(s.x-.5)*1.45, power=1-s.range*.48;
      play('thud',pan,.02,power*.53,random(.68,.89),1330);
      play('snap',pan,.031,power*.17,random(.59,.81),3800);
      play('rise',pan,.095,power*.21,random(.52,.83),4300,s.flight+.03);
    },
    burst(s){
      const pan=(s.x-.5)*1.55;
      if(s.ground){
        play('rain',pan,.04,.34,random(.68,.97),7200);
        play('rain',pan,.83,.24,random(.78,1.17),5700);
        return;
      }
      const delay=.13+.48*s.range, power=.98-s.range*.47;
      const tone=random(.84,1.06)+.16*s.range;
      play('report',pan,delay,power,tone,9800-6200*s.range);
      play('thud',pan,delay+.018,power*.78,tone*.60,520);
      play('snap',pan,delay+.006,power*.43,tone,9800);
      play('report',-pan*.62,delay+random(.23,.40),power*.16,tone*.9,1480);
      if(s.type===0 || s.type===4 || s.type===5) {
        play('rain',pan,delay+.61,power*.26,random(.82,1.14),8900);
        for(let i=0;i<8;i++)play('snap',pan+random(-.16,.16),delay+random(.46,1.74),power*random(.04,.17),random(.7,1.44));
      }
    }
  };
}
