varying vec2 uvScreen;
uniform sampler2D fire, panorama, noiseMap;
uniform float clock, aspect, horizon, angle, exposure;
uniform vec4 centers[16], colors[16];
uniform vec2 fleet[5];
uniform int count;
uniform bool smoke;
uniform int sceneMode;
uniform float focus, waterline;

float grain(vec2 p) {
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
vec3 sparks(vec2 uv, float level) {
  return textureLod(fire,vec2(uv.x,1.-uv.y),level).rgb;
}
float scale(){
  return clamp(aspect,1.10,2.14);
}
// The narrower phone crop follows Central instead of flattening the skyline.
float longitude(float u){
  float span=min(1.,aspect/scale());
  return span*u+(1.-span)*.936;
}
vec3 skyline(vec2 uv) {
  float y=(horizon-uv.y)/(scale()*.32422);
  vec3 city=texture2D(panorama,vec2(longitude(uv.x),.2875+y)).rgb;
  vec3 sky=mix(vec3(.009,.013,.033),vec3(.038,.042,.086),smoothstep(.0,horizon,uv.y));
  return mix(city,sky,smoothstep(.47,.70,y));
}
vec3 water(vec2 uv) {
  float z=(uv.y-horizon)/(1.-horizon);
  vec2 q=vec2(uv.x*aspect*.39,log(1.+z*2.)*2.33);
  vec2 motion=vec2(clock*.005,clock*.026);
  vec3 a=texture2D(noiseMap,q+motion).rgb-.5;
  vec3 b=texture2D(noiseMap,q*vec2(1.45,.85)-motion*.65).rgb-.5;
  float w=a.g+.65*b.g+.45*a.b+.28*b.b;
  float dx=(a.g+b.g*.75)*(.004+.083*z)/aspect;
  float v=abs(z+w*(.074+z*.24));
  float u=longitude(uv.x+dx);
  vec3 source=texture2D(panorama,vec2(u,.2875-clamp(v*.313,.0,.284))).rgb;
  vec3 city=texture2D(panorama,vec2(u,.2875+v*.47+.04*w)).rgb;
  vec3 base=vec3(.012,.026,.051)+source*vec3(.79,.84,.91)*(.83+w*.54);
  base+=city*max(.03,w+.31)*.67;
  vec2 mirror=vec2(uv.x+dx,horizon-abs(.012+.58*z+w*(.13+.36*z)));
  vec3 light=sparks(mirror,1.7)+sparks(mirror,3.2)*1.22+sparks(mirror,5.1)*1.18;
  base+=light*max(0.,.53+w*.61)*smoothstep(.01,.16,z);
  for(int i=0;i<16;i++){
    if(i>=count)break;
    vec4 s=centers[i];
    float d=((uv.x+dx)*aspect-s.x)/(s.w*.57+.041);
    if(s.z>0.)base+=colors[i].rgb*exp(-d*d-s.z*1.23)*(.105+w*.083)*smoothstep(.0,.19,z);
  }
  return base*(1.-.49*smoothstep(.32,1.,z));
}
vec3 otherView(vec2 uv){
  float y=uv.y+.685-horizon;
  float span=min(1.,aspect/1.53);
  float u=clamp(focus-.5*span,0.,1.-span)+uv.x*span;
  float bottom=sceneMode==1?.767:waterline;
  vec3 sky=mix(vec3(.01,.014,.034),vec3(.0353,.0471,.0902),smoothstep(.0,.46,y));
  vec3 c=sky;
  float d=clamp((y-bottom)/max(.11,1.-bottom),0.,1.);
  vec2 q=vec2(uv.x*aspect*.38,log(1.+2.*d)*2.4);
  vec2 v=vec2(clock*.005,clock*.028);
  vec3 a=texture2D(noiseMap,q+v).rgb-.5;
  vec3 b=texture2D(noiseMap,q*vec2(1.41,.85)-v*.68).rgb-.5;
  float w=a.g+.6*b.g+.48*a.b+.26*b.b;
  float dx=(a.g+b.g*.73)*(.004+.062*d)/aspect;
  if(sceneMode==1){
    float h=clamp(aspect,1.24,2.12)*.18229;
    float lon=mix(uv.x,.49+uv.x*.4,1.-smoothstep(.52,1.16,aspect));
    float alt=clamp(y/bottom,0.,1.);
    sky+=vec3(.169,.075,.053)*pow(alt,5.);
    if(y<bottom){
      vec4 bank=texture2D(panorama,vec2(lon,(bottom-y)/h));
      c=mix(sky,bank.rgb,bank.a);
    }else{
      vec4 reflected=texture2D(panorama,vec2(lon+dx,abs(y-bottom+w*(.025+.21*d))/h));
      c=vec3(.035,.045,.081)+reflected.rgb*reflected.a*(.62+w*.34);
    }
  }else{
    float flow=smoothstep(.0,.14,d);
    vec3 tex=texture2D(panorama,vec2(u+.12*dx*flow,1.-(y-.24+.018*flow*w)/.86)).rgb;
    c=mix(sky,tex,smoothstep(.205,.292,y));
  }
  if(y>bottom && bottom<.999){
    vec2 mirror=vec2(uv.x+dx,bottom+horizon-.685-abs(.03+.51*d+w*(.15+.36*d)));
    c+=(sparks(mirror,1.65)+sparks(mirror,3.4)+sparks(mirror,5.1))*max(.0,.58+.72*w)*smoothstep(.0,.15,d);
    for(int i=0;i<16;i++){
      if(i>=count)break;
      vec4 s=centers[i];
      float f=((uv.x+dx)*aspect-s.x)/(s.w*.61+.048);
      if(s.z>0.)c+=colors[i].rgb*exp(-f*f-s.z*1.21)*(.12+w*.09)*smoothstep(.0,.12,d);
    }
  }
  return c;
}
vec3 barge(vec3 c,vec2 uv,vec2 pos,float id){
  vec2 p=(uv-pos)*vec2(aspect,1.);
  float halfWidth=(.021+(pos.y-horizon)*.148)*min(1.,aspect*1.30);
  vec2 d=p/halfWidth;
  if(abs(d.x)>2.||abs(d.y)>1.55)return c;
  d.y+=.054*d.x*sin(id*3.73)+.013*sin(clock*1.65+id*4.);
  float hull=1.-smoothstep(.92,1.03,abs(d.x)+max(0.,d.y)*.72);
  float width=.118+angle*.10;
  c=mix(c,vec3(.009,.013,.022),hull*(1.-smoothstep(width,width+.035,abs(d.y))));
  if(abs(d.y+.08)<.046 && abs(d.x)<.96)c+=vec3(.040,.046,.053);
  if(abs(d.x+.61)<.143 && abs(d.y+.16)<.118)c=vec3(.028,.04,.064);
  for(int j=0;j<5;j++){
    vec2 v=d-vec2(-.84+.42*float(j),-.115);
    vec3 l=j==0?vec3(1.,.15,.058):j==4?vec3(.1,.83,.76):vec3(1.,.75,.36);
    c+=l*(1.6*exp(-length(v)*31.)+.18*exp(-length(v)*6.));
    if(d.y>width)c+=l*.26*exp(-abs(v.x)*14.-d.y*2.4)*grain(floor(uv*vec2(760.,2070.))+floor(clock*9.));
  }
  return c;
}
vec3 air(vec2 uv){
  vec2 p=uv*vec2(aspect,1.);
  vec2 wind=p-vec2(clock*.008,-clock*.001);
  float a=texture2D(noiseMap,wind*.78).r;
  float cloud=a*.49+texture2D(noiseMap,wind*2.61+a*.14).r*.34+texture2D(noiseMap,wind*5.61+clock*.014).r*.17;
  vec3 glow=vec3(.012,.017,.025)*cloud*cloud;
  for(int i=0;i<16;i++) {
    if(i>=count)break;
    vec4 s=centers[i];
    vec3 color=colors[i].rgb;
    vec2 off=p-s.xy;
    float t=s.z;
    if(t<0.){
      float age=t+colors[i].a;
      glow+=vec3(.29,.13,.05)*exp(-age*5.5-100.*length(off));
      continue;
    }
    float dd=dot(off,off);
    float hot=exp(-t*9.),light=exp(-t*1.42);
    glow+=hot*exp(-dd*45.)*(vec3(.28,.19,.09)+color*.49);
    glow+=color*exp(-dd*9.)*light*.096;
    if(smoke){
      float r=.03+s.w*(1.-exp(-t*2.45))*.86+t*.021;
      vec2 d=off-vec2(.025*t,-.013*t);
      float mask=exp(-dot(d,d)/(r*r))*smoothstep(.27,.78,cloud);
      glow+=color*light*(.38*hot+.36)*mask;
      glow+=vec3(.09,.098,.136)*exp(-t*.51)*mask;
    }
  }
  return glow*mix(.68,1.,smoothstep(.58,1.38,aspect));
}
void main(){
  vec2 uv=uvScreen;
  vec3 c;
  if(sceneMode!=0)c=otherView(uv);
  else if(uv.y<horizon)c=skyline(uv);
  else{
    c=water(uv);
    for(int i=0;i<5;i++)c=barge(c,uv,fleet[i],float(i));
  }
  // The fireworks originate between the camera and the far shore.
  float near=1.-smoothstep(horizon+.135,horizon+.175,uv.y);
  if(near>0.){
    vec3 light=sparks(uv,0.)+.31*sparks(uv,1.55)+.38*sparks(uv,2.8)+.49*sparks(uv,4.55)+.48*sparks(uv,6.);
    light=(light+air(uv))*exposure*near;
    c+=min(light,vec3(.53))+.54*(1.-exp(-max(light-.53,vec3(0.))*1.83));
  }
  c*=1.-.19*pow(length((uv-.5)*1.42),2.);
  c+=(grain(gl_FragCoord.xy)-.5)*.009;
  gl_FragColor=vec4(c,1.);
}
