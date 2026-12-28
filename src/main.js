import {createElement,MapPin,EyeOff,X,ChevronDown,Play,Pause,Volume2,VolumeX,SlidersHorizontal,Maximize,Minimize,SkipForward,ChevronUp,Sparkles} from 'lucide';
import {soundtrack} from './audio.js';
import {portrait} from './thumb.js';
import {shells,clamp} from './shells.js';
import {createView} from '../harbour/view.js';
import {thumbnail} from '../harbour/effects.js';
import {acts,score,makeShot,names,duration,fleet} from '../harbour/score.js';

import {families,group} from './collection.js';
import {places} from './places.js';
import placeTiles from '../assets/places/tiles.webp';
const $=id=>document.getElementById(id);
function icon(id,svg,title){
  $(id).replaceChildren(createElement(svg));$(id).title=title;
  $(id).setAttribute('aria-label',title);
}
function warning(text){$('warning').textContent=text;$('warning').hidden=false;}
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':');
async function start(){
  const view=await createView($('view'));
  const audio=soundtrack(()=>warning('声音未能加载，请重新打开网页。'));
  let muted=null,running=true, time=0,last,manual=[],active=[],cursor=0;
  let current=-1,selected=0,full=false,hide,menu=null,lock=0,drag=false,hidden=false;
  let vertical=innerWidth/innerHeight<.92, events=score(vertical);
  let place=0,held=null,nextManual=0,nextExtra=0,dirty=true;
  const auto=()=>$('auto').checked;
  const tempo=()=>Number($('tempo').value);
  function sound(value){
    muted=!value;
    if(value && +$('volume').value===0)$('volume').value=58;
    levels();
    audio.enabled=value && running;
    icon('sound',value?Volume2:VolumeX,value?'静音':'开启声音');
  }
  function listen(){if(muted===null)sound(true);}
  function playback(value){
    running=value;
    icon('play',value?Pause:Play,value?'暂停':'播放');
    if(muted===false)audio.enabled=value;
    last=undefined;
    dirty=true;
  }
  function levels(){
    for(const [id,output] of [['pitch','tiltLabel'],['volume','volLabel'],['size','scaleLabel'],['brightness','lightLabel']])
      $(output).textContent=$(id).value+'%';
    audio.volume=+$('volume').value/100;
    $('rate').textContent=['舒缓','稍慢','适中','密集','盛放'][tempo()];
    $('tempo').disabled=!auto();
    dirty=true;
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
    $('time').textContent=clock(time)+' / 12:00';
    $('finale').disabled=time<lock;
  }
  function seek(to){
    if(audio.enabled){audio.enabled=false;audio.enabled=true;}
    time=clamp(to,0,duration);last=undefined;manual=[];active=[];lock=nextManual=0;nextExtra=time+.32;
    cursor=events.findIndex(e=>e.burst>time-5.2);
    if(cursor<0)cursor=events.length;
    dirty=true;sync();
  }
  function jump(to){listen();seek(to);playback(true);toggle(null);}
  function add(x,y,type=selected,delay=0,size=.2){
    const boat=fleet.reduce((best,u,i)=>Math.abs(u-x)<Math.abs(fleet[best]-x)?i:best,0);
    const s=makeShot(clamp(x,.07,.93),clamp(y,.137,.492),type,size,0,boat);
    s.burst=time+s.flight+delay;
    if(manual.length<22)manual.push(s);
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
    if(hidden)return;
    document.body.classList.remove('quiet');clearTimeout(hide);
    if(full && !menu && !drag && running)hide=setTimeout(()=>document.body.classList.add('quiet'),3200);
  }
  function conceal(on){
    hidden=on;clearTimeout(hide);held=null;toggle(null);
    document.activeElement.blur();
    for(const el of document.querySelectorAll('header,footer'))el.inert=on;
    document.body.classList.toggle('quiet',on);
    if(!on)wake();
  }
  function toggle(id){
    menu=menu===id?null:id;
    for(const el of document.querySelectorAll('[aria-controls]')){
      const panel=el.getAttribute('aria-controls');
      $(panel).hidden=panel!==menu;
      el.setAttribute('aria-expanded',menu===panel);
    }
    wake();
  }
  function screen(on){
    full=on;icon('full',on?Minimize:Maximize,on?'退出全屏':'全屏观赏');wake();
  }
  const icons=new Map();
  function image(i){
    if(!icons.has(i))icons.set(i,i<6?portrait(shells[i],i):thumbnail(makeShot(.5,.3,i,.2,0,2)));
    const c=document.createElement('canvas');c.width=c.height=192;
    c.getContext('2d').drawImage(icons.get(i),0,0);
    return c;
  }
  function select(i){
    selected=i;
    $('kind').textContent=names[i];
    $('choose').title='选择烟花 · '+names[i];
    $('icon').replaceChildren(image(i));
    for(const b of $('types').children)b.setAttribute('aria-pressed',+b.dataset.kind===i);
  }
  function category(index){
    $('types').replaceChildren();
    names.forEach((name,i)=>{
      if(group(i)!==index)return;
      const button=document.createElement('button');
      button.dataset.kind=i;button.append(image(i),name);
      button.setAttribute('aria-pressed',selected===i);
      button.onclick=()=>{select(i);toggle(null);resume();add(.5,.287,i,0,.224);};
      $('types').append(button);
    });
    [...$('filters').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===index));
  }
  async function changePlace(i){
    if(!await view.place(i))return;
    place=i;
    $('location').textContent=places[i].name;
    $('view').setAttribute('aria-label',places[i].name+'烟花表演');
    [...$('places').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    dirty=true;
  }
  icon('options',SlidersHorizontal,'燃放设置');icon('next',SkipForward,'下一幕');
  icon('sound',VolumeX,'开启声音');icon('hide',EyeOff,'隐藏界面');playback(true);screen(false);
  $('chapter').append(createElement(ChevronUp));$('choose').append(createElement(ChevronUp));
  $('finale').prepend(createElement(Sparkles));$('spot').prepend(createElement(MapPin));$('spot').append(createElement(ChevronDown));
  $('location').textContent=places[place].name;
  for(const close of document.querySelectorAll('.close')){close.append(createElement(X));close.onclick=()=>toggle(null);}
  $('total').textContent=names.length+' 种';
  families.forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>category(i);$('filters').append(b);
  });
  $('places').style.setProperty('--tiles','url("'+placeTiles+'")');
  places.forEach((info,i)=>{
    const b=document.createElement('button'),img=document.createElement('span');
    img.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*20)+'%';
    b.append(img,info.name);b.setAttribute('aria-pressed',i===place);
    b.onclick=()=>{toggle(null);changePlace(i).catch(()=>warning('场景加载失败'));};
    $('places').append(b);
  });
  category(0);select(0);levels();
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
  window.onpointerup=window.onpointercancel=window.onblur=()=>{held=null;drag=false;wake();};
  for(const el of document.querySelectorAll('[aria-controls]'))el.onclick=()=>toggle(el.getAttribute('aria-controls'));
  $('hide').onclick=()=>conceal(true);
  $('finale').onclick=finale;
  $('sound').onclick=()=>sound(muted!==false);
  $('settings').oninput=levels;
  $('volume').oninput=()=>sound(+$('volume').value>0);
  $('quality').onchange=()=>{view.quality($('quality').value);dirty=true;};
  $('auto').onchange=()=>{
    if(!auto())active=active.filter(s=>s.burst-s.flight<=time);
    else{
      cursor=events.findIndex(s=>s.burst-s.flight>time);
      if(cursor<0)cursor=events.length;
      nextExtra=time;
    }
    levels();
  };
  $('full').onclick=async()=>{
    if(!document.fullscreenEnabled){screen(!full);return;}
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{screen(!full);}
  };
  document.onfullscreenchange=()=>screen(!!document.fullscreenElement);
  window.addEventListener('pointermove',e=>{
    wake();
    if(held && e.pointerId===held.id){held.x=e.clientX/innerWidth;held.y=e.clientY/innerHeight;}
  });
  window.addEventListener('pointerdown',e=>{
    if(document.body.classList.contains('quiet')){conceal(false);return;}
    wake();
    if(menu && !e.target.closest('section,button[aria-controls]')){toggle(null);if(e.target===$('view'))return;}
    if(e.target===$('view') && e.button===0){
      resume();held={id:e.pointerId,x:e.clientX/innerWidth,y:e.clientY/innerHeight};
      add(held.x,held.y,selected,0,.226);nextManual=time+.43;
    }
  });
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.code==='KeyH'){conceal(!hidden);return;}
    if(e.key==='Escape'){conceal(false);if(!document.fullscreenElement)screen(false);return;}
    wake();
    if(e.target.closest('input,select'))return;
    if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();finale();}
    if(e.code==='KeyF')$('full').click();
    if(e.code==='KeyM')$('sound').click();
    if(/^[1-6]$/.test(e.key)){category(0);$('types').children[+e.key-1].click();}
    if(e.code==='ArrowRight')seek(time+10);
    if(e.code==='ArrowLeft')seek(time-10);
  });
  document.onvisibilitychange=()=>{last=undefined;held=null;audio.visibility(document.hidden);};
  window.addEventListener('resize',()=>{
    dirty=true;
    const portrait=innerWidth/innerHeight<.92;
    if(vertical!==portrait){vertical=portrait;events=score(vertical);seek(time);}
  });
  function frame(ms){
    if((!running||drag) && !dirty){last=ms;requestAnimationFrame(frame);return;}
    const dt=last===undefined?0:Math.min((ms-last)/1000,.16);last=ms;
    if(running && !drag){
      time+=dt;
      if(time>=duration){
        if($('repeat').checked)seek(0);
        else{time=duration;playback(false);wake();}
      }
    }
    active=active.filter(s=>s.burst>time-5.2);
    if(auto()){
      const stride=[3,2,1,1,1][tempo()];
      while(cursor<events.length && events[cursor].burst<=time+2){
        if(cursor%stride===0)active.push({...events[cursor]});
        cursor++;
      }
      if(tempo()>2 && time>=nextExtra && active.length<20){
        add(.15+Math.random()*.7,.24+Math.random()*.21,Math.floor(Math.random()*names.length),0,.164);
        nextExtra=time+(tempo()===3?1.22:.56);
      }
    }
    if(held && time>=nextManual){add(held.x,held.y);nextManual=time+.34;}
    manual=manual.filter(s=>s.burst>time-5.2);
    const visible=active.concat(manual).filter(s=>s.burst-time<=s.flight).sort((a,b)=>b.burst-a.burst);
    for(const s of visible){
      if(!s.scaled){s.size*=+$('size').value/100;s.scaled=true;}
      if(!audio.ready || !running || drag)continue;
      const t=time-s.burst;
      if(!s.launched && !s.ground){s.launched=true;if(t+s.flight<.17)audio.launch(s);}
      if(!s.exploded && t>=0){s.exploded=true;if(t<.17)audio.burst(s);}
    }
    view.draw(visible,time,+$('pitch').value/100,$('smoke').checked,dt,+$('brightness').value/100);
    dirty=false;sync();requestAnimationFrame(frame);
  }
  seek(0);requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);warning('请使用支持 WebGL 2 的浏览器并开启硬件加速。');});
