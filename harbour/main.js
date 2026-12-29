import {createElement,MapPin,Play,Pause,Volume2,VolumeX,SlidersHorizontal,Maximize,Minimize,SkipForward,ChevronUp,Sparkles} from 'lucide';
import {soundtrack} from '../src/audio.js';
import {portrait} from '../src/thumb.js';
import {shells,clamp} from '../src/shells.js';
import {createView} from './view.js';
import {thumbnail} from './effects.js';
import {acts,score,makeShot,names,duration,fleet} from './score.js';

const $=id=>document.getElementById(id);
function icon(id,svg,title){
  $(id).replaceChildren(createElement(svg));$(id).title=title;
  $(id).setAttribute('aria-label',title);
}
function warning(text){$('warning').textContent=text;$('warning').hidden=false;}
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':');
async function start(){
  const draw=await createView($('view'));
  const audio=soundtrack(()=>warning('声音未能加载，请重新打开网页。'));
  audio.volume=.58;
  let soundChosen=false, running=true, time=0,last,manual=[],active=[],cursor=0;
  let current=-1,selected=0,full=false,hide,menu=null,lock=0,drag=false;
  let vertical=innerWidth/innerHeight<.92, events=score(vertical);

  function sound(value){
    soundChosen=true;
    if(value && +$('volume').value===0){$('volume').value=58;audio.volume=.58;}
    audio.enabled=value;
    icon('sound',value?Volume2:VolumeX,value?'静音':'开启声音');
  }
  function listen(){if(!soundChosen)sound(true);}
  function playback(value){
    running=value;
    icon('play',value?Pause:Play,value?'暂停':'播放');
    if(!running && audio.enabled)audio.enabled=false;
    else if(running && +$('volume').value>0 && $('sound').title==='静音')audio.enabled=true;
    last=undefined;
  }
  function sync(){
    const act=Math.min(5,Math.floor(time/120));
    if(current!==act){
      current=act;
      $('act').textContent=acts[act];
      [...$('chapters').children].forEach((e,i)=>e.setAttribute('aria-pressed',i===act));
    }
    if(!drag)$('position').value=time;
    $('timeline').style.setProperty('--progress',time/duration*100+'%');
    for(const [i,b] of [...$('bars').children].entries())
      b.style.setProperty('--part',clamp(time/120-i)*100+'%');
    const label=clock(time)+' / 12:00';
    if($('time').textContent!==label)$('time').textContent=label;
    $('finale').disabled=time<lock;
  }
  function seek(to){
    if(audio.enabled){audio.enabled=false;audio.enabled=true;}
    time=clamp(to,0,duration);last=undefined;manual=[];active=[];lock=0;
    cursor=events.findIndex(e=>e.burst>time-5.2);
    if(cursor<0)cursor=events.length;
    sync();
  }
  function jump(to){listen();seek(to);playback(true);toggle(null);}
  function add(x,y,type=selected,delay=0,size=.2){
    const boat=fleet.reduce((best,u,i)=>Math.abs(u-x)<Math.abs(fleet[best]-x)?i:best,0);
    const s=makeShot(clamp(x,.07,.93),clamp(y,.137,.492),type,size,0,boat);
    s.burst=time+s.flight+delay;
    if(manual.length<17)manual.push(s);
  }
  function resume(){
    listen();
    if(time>=duration-3)seek(0);
    if(!running)playback(true);
  }
  function finale(){
    resume();
    if(lock>time)return;
    lock=time+3.1;
    for(const b of (vertical?[1,2,3]:[0,1,2,3,4])){
      const d=Math.abs(2-b);
      add(fleet[b],.249+.09*d,[1,4,selected,4,1][b],.37*(2-d),.22-.044*d);
    }
    add(.5,.29,0,1.78,.272);
  }
  function wake(){
    document.body.classList.remove('quiet');clearTimeout(hide);
    if(full && !menu && !drag && running)
      hide=setTimeout(()=>document.body.classList.add('quiet'),3200);
  }
  function toggle(id){
    menu=menu===id?null:id;
    for(const [key,panel] of [['options','settings'],['chapter','chapters'],['choose','picker']]){
      $(panel).hidden=panel!==menu;
      $(key).setAttribute('aria-expanded',menu===panel);
    }
    wake();
  }
  function screen(on){
    full=on;icon('full',on?Minimize:Maximize,on?'退出全屏':'全屏观赏');wake();
  }
  function select(i){
    selected=i;
    $('kind').textContent=names[i];
    const thumb=$('picker').children[i].firstChild;
    const c=document.createElement('canvas');c.width=c.height=192;
    c.getContext('2d').drawImage(thumb,0,0);
    $('icon').replaceChildren(c);
    [...$('picker').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  }
  icon('options',SlidersHorizontal,'视角与声音');icon('next',SkipForward,'下一幕');
  icon('sound',VolumeX,'开启声音');playback(true);screen(false);
  $('chapter').append(createElement(ChevronUp));$('choose').append(createElement(ChevronUp));
  $('finale').prepend(createElement(Sparkles));$('spot').prepend(createElement(MapPin));
  for(const [i,name] of names.entries()){
    const button=document.createElement('button');
    button.append(i<6?portrait(shells[i],i):thumbnail(makeShot(.5,.3,i,.2,0,2)),name);
    button.onclick=()=>{select(i);toggle(null);resume();add(.5,.287,i,0,.234);};
    $('picker').append(button);
  }
  select(0);
  acts.forEach((act,i)=>{
    const button=document.createElement('button'),stamp=document.createElement('span');
    stamp.textContent=clock(120*i);
    button.append(act,stamp);button.onclick=()=>jump(120*i);
    $('chapters').append(button);$('bars').append(document.createElement('i'));
  });
  $('next').onclick=()=>jump((current+1)%6*120);
  $('play').onclick=()=>{if(!running)listen();if(time>=duration)seek(0);playback(!running);wake();};
  $('position').onpointerdown=()=>{drag=true;wake();};
  $('position').oninput=()=>seek(+$('position').value);
  window.addEventListener('pointerup',()=>{drag=false;wake();});
  window.addEventListener('pointercancel',()=>{drag=false;wake();});
  $('options').onclick=()=>toggle('settings');
  $('chapter').onclick=()=>toggle('chapters');
  $('choose').onclick=()=>toggle('picker');
  $('finale').onclick=finale;
  $('sound').onclick=()=>sound($('sound').title!=='静音');
  $('volume').oninput=()=>{const v=+$('volume').value;audio.volume=v/100;sound(v>0);};
  $('full').onclick=async()=>{
    if(!document.fullscreenEnabled){screen(!full);return;}
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{screen(!full);}
  };
  document.onfullscreenchange=()=>screen(!!document.fullscreenElement);
  window.addEventListener('pointermove',wake);
  window.addEventListener('pointerdown',e=>{
    wake();
    if(menu && !e.target.closest('section,button[aria-controls]')){toggle(null);return;}
    if(e.target===$('view') && e.button===0){
      resume();add(e.clientX/innerWidth,e.clientY/innerHeight,selected,0,.226);
    }
  });
  window.addEventListener('keydown',e=>{
    wake();
    if(e.key==='Escape'){toggle(null);if(!document.fullscreenElement)screen(false);}
    if(e.target.closest('input')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();$('play').click();}
    if(e.code==='KeyF')$('full').click();
    if(e.code==='KeyM')$('sound').click();
    if(e.code==='ArrowRight')seek(time+10);
    if(e.code==='ArrowLeft')seek(time-10);
  });
  document.onvisibilitychange=()=>{last=undefined;audio.visibility(document.hidden);};
  window.addEventListener('resize',()=>{
    const portrait=innerWidth/innerHeight<.92;
    if(vertical!==portrait){vertical=portrait;events=score(vertical);seek(time);}
  });
  let previousView='';
  function frame(ms){
    const signature=[time,innerWidth,innerHeight,$('pitch').value,$('smoke').checked].join(':');
    if((!running||drag) && signature===previousView){
      last=ms;
      requestAnimationFrame(frame);return;
    }
    const dt=last===undefined?0:Math.min((ms-last)/1000,.16);last=ms;
    if(running && !drag){
      time+=dt;
      if(time>=duration){
        if($('repeat').checked)seek(0);
        else{time=duration;playback(false);wake();}
      }
    }
    // Keep only the current flight window. Seeking or looping recreates
    // the active particles without retaining a whole performance in RAM.
    active=active.filter(s=>s.burst>time-5.2);
    while(cursor<events.length && events[cursor].burst<=time+2){
      active.push({...events[cursor++]});
    }
    manual=manual.filter(s=>s.burst>time-5.2);
    const visible=active.concat(manual).filter(s=>s.burst-time<=s.flight).sort((a,b)=>b.burst-a.burst);
    if(audio.ready && running && !drag)for(const s of visible){
      const t=time-s.burst;
      if(!s.launched){s.launched=true;if(t+s.flight<.17)audio.launch(s);}
      if(!s.exploded && t>=0){s.exploded=true;if(t<.17)audio.burst(s);}
    }
    draw(visible,time,+$('pitch').value/100,$('smoke').checked,dt);
    previousView=signature;
    sync();
    requestAnimationFrame(frame);
  }
  seek(0);requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);warning('请使用支持 WebGL 2 的浏览器并开启硬件加速。');});
