import {createElement,Check,ChevronLeft,ChevronRight,EyeOff,X,ChevronDown,Volume2,VolumeX,SlidersHorizontal,Maximize,Minimize,ChevronUp,Sparkles,Flame} from 'lucide';
import {soundtrack} from './audio.js';
import {portrait} from './thumb.js';
import {shells,clamp} from './shells.js';
import {createView} from '../harbour/view.js';
import {thumbnail} from '../harbour/effects.js';
import {createShow,makeShot,names,fleet} from '../harbour/score.js';

import {families,group,featuredStart} from './collection.js';
import {places,bay} from './places.js';
import placeTiles from '../assets/places/previews.webp';
const $=id=>document.getElementById(id);
function icon(id,svg,title){
  $(id).replaceChildren(createElement(svg));$(id).title=title;
  $(id).setAttribute('aria-label',title);
}
function warning(text){$('warning').textContent=text;$('warning').hidden=false;}
async function start(){
  const view=await createView($('view'));
  const audio=soundtrack(()=>warning('声音未能加载，请重新打开网页。'));
  const show=createShow();
  let muted=null,time=0,last;
  let selected=0,full=false,hide,menu=null,lock=0,hidden=false;
  const vertical=()=>innerWidth/innerHeight<.92;
  let place=0,requestedPlace=0,variant=0,requestedVariant=0,held=null,nextManual=0;
  const tempo=()=>Number($('tempo').value);
  function sound(value){
    muted=!value;
    if(value && +$('volume').value===0)$('volume').value=58;
    levels();
    audio.enabled=value;
    icon('sound',value?Volume2:VolumeX,value?'静音':'开启声音');
  }
  function listen(){if(muted===null)sound(true);}
  function levels(){
    for(const [id,output] of [['pitch','tiltLabel'],['volume','volLabel'],['size','scaleLabel'],['brightness','lightLabel']])
      $(output).textContent=$(id).value+'%';
    audio.volume=+$('volume').value/100;
    $('rate').textContent=['舒缓','稍慢','适中','密集','盛放'][tempo()];
  }
  function add(x,y,type=selected,delay=0,size=.2){
    show.manual(time,x,y,type,size,delay);
  }
  function finale(){
    listen();
    if(lock>time)return;
    lock=time+3.1;
    for(const b of (vertical()?[1,2,3]:[0,1,2,3,4])){
      const d=Math.abs(2-b);
      add(fleet[b],.249+.09*d,Math.floor(Math.random()*names.length),Math.random()*.5,.18+Math.random()*.1);
    }
    add(.5,.29,Math.floor(Math.random()*names.length),1.78,.2+Math.random()*.09);
  }
  function wake(){
    if(hidden)return;
    document.body.classList.remove('quiet');clearTimeout(hide);
    if(full && !menu)hide=setTimeout(()=>document.body.classList.add('quiet'),3200);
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
    if(menu==='gallery')revealPlace();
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
      button.onclick=()=>{select(i);toggle(null);listen();add(.5,.287,i,0,.224);};
      $('types').append(button);
    });
    for(const b of $('filters').children)b.setAttribute('aria-pressed',+b.dataset.family===index);
  }
  const bayIndex=places.indexOf(bay);
  // Atlas columns: harbour, civic centre, then each bay panorama.
  const tilePosition=i=>100*i/(places.length+bay.views.length-2)+'% center';
  function revealPlace(){
    $('places').children[place].scrollIntoView({block:'nearest'});
  }
  function showPlace(){
    const name=places[place].name;
    const detail=place===bayIndex?bay.views[variant].name:'';
    const title=detail?name+' · '+detail:name;
    $('location').textContent=name;
    $('sceneHint').textContent=detail||'切换场景';
    $('places').children[bayIndex].style.backgroundPosition=tilePosition(bayIndex+variant);
    $('sceneThumb').style.backgroundPosition=tilePosition(place+(detail?variant:0));
    $('sceneCount').textContent=String(place+1).padStart(2,'0')+' / '+places.length;
    $('spot').setAttribute('aria-label',title+'，切换场景');
    $('spot').title='切换场景 · '+title;
    $('view').setAttribute('aria-label',title+'烟花表演');
    [...$('places').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===place));
    [...$('bayViews').children].forEach((b,k)=>b.setAttribute('aria-pressed',place===bayIndex && variant===k));
    if(menu==='gallery')revealPlace();
  }
  async function changePlace(i,v=variant){
    if(i===requestedPlace && v===requestedVariant)return;
    requestedPlace=i;requestedVariant=v;
    try{
      if(!await view.place(i,v))return;
      place=i;variant=v;
      showPlace();
    }catch{
      if(i!==requestedPlace || v!==requestedVariant)return;
      requestedPlace=place;requestedVariant=variant;
      warning('场景加载失败，请重新选择。');
      setTimeout(()=>$('warning').hidden=true,2600);
    }
  }
  function stepPlace(direction){
    changePlace((requestedPlace+direction+places.length)%places.length);
  }
  // Only the scene switcher handles swipes; drags on the sky still fire shells.
  const switcher=document.querySelector('.identity');
  let startTouch=null;
  switcher.addEventListener('touchstart',e=>{
    startTouch=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  switcher.addEventListener('touchend',e=>{
    if(!startTouch)return;
    const end=e.changedTouches[0], dx=end.clientX-startTouch.clientX, dy=end.clientY-startTouch.clientY;
    startTouch=null;
    if(Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)){
      if(e.cancelable)e.preventDefault();
      stepPlace(dx<0?1:-1);
    }
  },{passive:false});
  icon('prevPlace',ChevronLeft,'上一个场景');
  icon('nextPlace',ChevronRight,'下一个场景');
  $('prevPlace').onclick=()=>stepPlace(-1);
  $('nextPlace').onclick=()=>stepPlace(1);
  icon('options',SlidersHorizontal,'燃放设置');
  icon('sound',VolumeX,'开启声音');icon('hide',EyeOff,'隐藏界面');screen(false);
  $('choose').append(createElement(ChevronUp));
  $('finale').prepend(createElement(Sparkles));$('spot').append(createElement(ChevronDown));
  for(const close of document.querySelectorAll('.close')){close.append(createElement(X));close.onclick=()=>toggle(null);}
  $('total').textContent=names.length+' 种';
  families.forEach((name,i)=>{
    const b=document.createElement('button');
    b.dataset.family=i;b.textContent=name;b.onclick=()=>category(i);
    if(i===group(featuredStart))$('filters').prepend(b);
    else $('filters').append(b);
  });
  document.querySelector('header').style.setProperty('--tiles','url("'+placeTiles+'")');
  function tile(grid,info,column,choose){
    const b=document.createElement('button'),label=document.createElement('span');
    b.className='tile';
    b.style.backgroundPosition=tilePosition(column);
    label.textContent=info.name;
    b.append(label,createElement(Check));
    b.onclick=()=>{toggle(null);$('spot').focus({preventScroll:true});choose();};
    $(grid).append(b);
  }
  places.forEach((info,i)=>tile('places',info,i,()=>changePlace(i)));
  bay.views.forEach((info,i)=>tile('bayViews',info,bayIndex+i,()=>changePlace(bayIndex,i)));
  showPlace();
  category(group(featuredStart));select(featuredStart);levels();
  const lanterns=$('lanterns');
  lanterns.prepend(createElement(Flame));
  lanterns.onclick=()=>{
    const on=lanterns.getAttribute('aria-checked')!=='true';
    lanterns.setAttribute('aria-checked',on);
    lanterns.title=(on?'收起':'放飞')+'孔明灯 (L)';
    view.lanterns(on);
  };
  window.onpointerup=window.onpointercancel=window.onblur=()=>{held=null;wake();};
  for(const el of document.querySelectorAll('[aria-controls]'))el.onclick=()=>toggle(el.getAttribute('aria-controls'));
  $('hide').onclick=()=>conceal(true);
  $('finale').onclick=finale;
  $('sound').onclick=()=>sound(muted!==false);
  $('settings').oninput=levels;
  $('volume').oninput=()=>sound(+$('volume').value>0);
  $('quality').onchange=()=>view.quality($('quality').value);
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
    if(menu && !e.target.closest('section,button[aria-controls]') && !(menu==='gallery' && e.target.closest('.identity'))){
      toggle(null);
      if(e.target===$('view'))return;
    }
    if(e.target===$('view') && e.button===0){
      listen();held={id:e.pointerId,x:e.clientX/innerWidth,y:e.clientY/innerHeight};
      add(held.x,held.y,selected,0,.226);nextManual=time+.43;
    }
  });
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.code==='KeyH'){conceal(!hidden);return;}
    if(e.key==='Escape'){
      if(menu){
        const opener=document.querySelector('[aria-expanded="true"]');
        toggle(null);opener.focus({preventScroll:true});return;
      }
      conceal(false);if(!document.fullscreenElement)screen(false);return;
    }
    wake();
    if(e.target.closest('input,select'))return;
    if(e.code==='BracketLeft'||e.code==='BracketRight'){
      stepPlace(e.code==='BracketLeft'?-1:1);return;
    }
    if(e.target===$('spot') && e.code==='ArrowDown'){
      e.preventDefault();
      if(menu!=='gallery')toggle('gallery');
      $('places').children[place].focus();return;
    }
    if(e.target.closest('.scene-grid') && e.code.startsWith('Arrow')){
      e.preventDefault();
      const buttons=[...$('gallery').querySelectorAll('.scene-grid button')];
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-places.length,ArrowDown:places.length};
      buttons[clamp(buttons.indexOf(e.target)+delta[e.code],0,buttons.length-1)].focus();return;
    }
    if(e.code==='KeyL')lanterns.click();
    if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();finale();}
    if(e.code==='KeyF')$('full').click();
    if(e.code==='KeyM')$('sound').click();
    if(/^[1-6]$/.test(e.key)){category(0);$('types').children[+e.key-1].click();}
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      e.preventDefault();stepPlace(e.code==='ArrowLeft'?-1:1);
    }
  });
  document.onvisibilitychange=()=>{last=undefined;held=null;audio.visibility(document.hidden);};
  function frame(ms){
    const dt=last===undefined?0:Math.min((ms-last)/1000,.16);
    last=ms;time+=dt;
    if(held && time>=nextManual){add(held.x,held.y);nextManual=time+.34;}
    const visible=show.update(time,vertical(),tempo());
    for(const s of visible){
      if(!s.scaled){s.size*=+$('size').value/100;s.scaled=true;}
      if(!audio.ready)continue;
      const t=time-s.burst;
      if(!s.launched && !s.ground){s.launched=true;if(t+s.flight<.17)audio.launch(s);}
      if(!s.exploded && t>=0){s.exploded=true;if(t<.17)audio.burst(s);}
    }
    view.draw(visible,time,+$('pitch').value/100,$('smoke').checked,dt,+$('brightness').value/100);
    $('finale').disabled=time<lock;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);warning('请使用支持 WebGL 2 的浏览器并开启硬件加速。');});
