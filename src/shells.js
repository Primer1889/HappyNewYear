export const shells = [
  { name:'金柳', hues:['#ffb94c','#ffda83','#ffa133'], count:208, life:2.65, trail:1.1, gravity:.087, fall:1.19 },
  { name:'红梅', hues:['#ff1433','#ff264e','#ff5027'], count:252, life:1.53, trail:.49, gravity:.048, fall:.90 },
  { name:'青玉', hues:['#12ffd1','#28ff98','#4fdbff'], count:182, life:1.88, trail:.72, gravity:.054, fall:.96 },
  { name:'紫藤', hues:['#bc53ff','#e266ff','#804dff'], count:181, life:2.1, trail:.78, gravity:.075, fall:1.18 },
  { name:'银瀑', hues:['#eaf6ff','#9bcfff','#fff7da'], count:148, life:2.56, trail:1.07, gravity:.096, fall:1.1 },
  { name:'锦绣', hues:['#fe3558','#ffaa30','#27edff','#a861ff','#ff63ba','#4afeac'], count:244, life:1.89, trail:.59, gravity:.049, fall:1.0 }
];
export const random = (a,b) => a + Math.random() * (b-a);
export const choose = a => a[Math.floor(Math.random()*a.length)];
export const clamp = (v,lo=0,hi=1) => Math.min(hi, Math.max(lo,v));
const rgb = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
for (const type of shells) type.rgb = type.hues.map(rgb);
const gold = [1,.55,.16], champagne = [1,.81,.46], white = [1,.95,.83];

// Sample concentric spherical layers in solid angle. Positions are in camera-height units.
export function stars(type, radius, density) {
  const recipe=shells[type], points=[];
  const rotation=random(0,Math.PI*2);
  function layer(n, speed, life, tint, style) {
    for(let i=0;i<n;i++) {
      const theta = rotation + i*2.399963 + random(-.08,.08);
      const z = 1-2*(i+Math.random())/n;
      const xy = Math.sqrt(1-z*z);
      let dx = Math.cos(theta)*xy, dy = Math.sin(theta)*xy;
      let depth = z;
      if(style==='ring') {
        dx=Math.cos(theta); dy=Math.sin(theta)*.52;
        depth=Math.sin(theta)*.85;
        [dx,dy]=[.94*dx+.342*dy, .94*dy-.342*dx];
      }
      const R = radius*speed*random(.91,1.08);
      const long = type===0 || type===4;
      const drag = random(1.42,1.78)/recipe.fall;
      const color=tint || (type===5 ? recipe.rgb[i%6] : choose(recipe.rgb));
      const glitter = style==='pistil' || long || Math.random()<.20;
      const star={
        x:dx*R,y:dy*R,z:depth*R,drag,
        g:recipe.gravity*random(.92,1.12)*Math.min(1,radius/.21),
        wiggle:random(-.003,.003), sway:random(-.003,.003),
        delay:Math.random()*.028, life:life*random(.74,1.14),
        trail:recipe.trail*random(.62,1.36)*(glitter?1.12:.76),
        width:random(.66,1.30)*(style==='pistil'?.8:1),
        power:random(.62,1.3)*(1+depth*.19),
        seed:random(0,100), color,
        tail:style==='pistil' ? champagne : long ? color : Math.random()<.48 ? gold:color,
        glitter, long, strobe:type===4 || (type===3 && i%3===0)
      };
      points.push(star);
    }
  }
  const n=Math.round(recipe.count*density);
  layer(n,1,recipe.life,null);
  if(type===2) layer(74,.71,1.61,white,'ring');
  if(type===3) layer(71,.64,1.58,[1,.29,.70]);
  if(type===1 || type===5) layer(70,.62,1.38,type===1?[1,.14,.09]:null);
  layer(Math.round(n*.33),type===0?.45:.37,1.08,type===0 ? white : champagne,'pistil');
  return points;
}

// Closed form acceleration under constant gravity and linear drag.
export function trajectory(star,t,out) {
  const k=star.drag, travel=1-Math.exp(-k*t);
  const distance=travel*1.14;
  const perspective=1/(1-star.z*distance*.78);
  out.x=(star.x*distance+star.wiggle*t*Math.sin(t*4+star.seed)+.004*t*t)*perspective;
  out.y=(star.y*distance+star.g*(t-travel/k)/k+star.sway*t*Math.sin(3*t))*perspective;
  return out;
}

export function rocketPath(s,u,aspect,out) {
  const lift=1-Math.pow(1-u,1.74);
  out.x=s.x*aspect - (1-u)*s.lean + .002*Math.sin(13*u+s.seed)*(1-u);
  out.y=s.base+(s.y-s.base)*lift;
  return out;
}

export function shell(x,y,type,size,burst,base) {
  return {x,y,type,size,burst,base,seed:random(0,30),lean:random(-.053,.053),
    flight:random(1.05,1.38)*Math.sqrt(clamp((base-y)/.43,.5,1.2)),
    range:clamp(1.3-size*3.7,.1,.95)};
}
