varying vec2 uvScreen;
uniform sampler2D embers;
uniform sampler2D shore;
uniform sampler2D noiseMap;
uniform float clock;
uniform float aspect;
uniform float horizon;
uniform float smoke;
uniform float exposure;
uniform vec4 centers[12]; // center, age and scale in camera coordinates
uniform vec4 colors[12];
uniform int count;

float grain(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
vec3 radiance(vec2 uv,float level){
  return textureLod(embers,vec2(uv.x,1.-uv.y),level).rgb;
}
vec4 city(vec2 uv){
  float w=clamp(aspect,1.02,2.14);
  // Keep the pagoda in the frame on narrow screens.
  float u=mix(uv.x, .49+uv.x*.40,1.-smoothstep(.52,1.16,aspect));
  float h=mix(aspect/.4,w,smoothstep(.52,1.16,aspect))*.18229;
  return texture2D(shore,vec2(u,(horizon-uv.y)/h));
}
vec3 lights(vec2 uv,float cloud){
  vec3 glow=vec3(0.);
  vec2 p=uv*vec2(aspect,1.);
  for(int i=0;i<12;i++){
    if(i>=count)break;
    vec4 s=centers[i];
    vec3 color=colors[i].rgb;
    vec2 off=p-s.xy;
    float t=s.z;
    if(t<0.) {
      float flame=clamp(1.+t/colors[i].a,0.,1.);
      off.y-=(horizon-s.y)*pow(1.-flame,1.74);
      glow+=vec3(.16,.067,.014)*exp(-90.*length(off));
      continue;
    }
    float dist=dot(off,off);
    float flash=exp(-t*7.);
    float strength=exp(-t*1.23);
    float r=s.w*(1.-exp(-t*2.4));
    glow+=(vec3(.40,.27,.15)+color*.44)*exp(-dist*32.)*flash;
    glow+=color*exp(-dist*6.)*strength*.067;
    if(smoke>0.){
      float width=.03+r*.83+t*.019;
      vec2 wind=off-vec2(.019*t,-.011*t);
      float mask=exp(-dot(wind,wind)/(width*width));
      float haze=smoothstep(.33,.75,cloud)*mask;
      glow+=color*strength*(.39*flash+.35)*haze;
      glow+=vec3(.100,.112,.145)*exp(-t*.54)*haze;
    }
  }
  return glow;
}
vec3 sky(vec2 uv){
  vec2 p=uv*vec2(aspect,1.);
  vec2 wind=p-vec2(clock*.006,-clock*.002);
  vec3 noise=texture2D(noiseMap,wind*.76).rgb;
  float clouds=noise.r*.46+texture2D(noiseMap,wind*2.53+noise.r*.17).r*.39+texture2D(noiseMap,wind*6.+clock*.018).r*.15;
  float alt=uv.y/horizon;
  vec3 base=mix(vec3(.010,.017,.043), vec3(.041,.068,.143),alt*alt);
  base+=vec3(.179,.082,.069)*pow(alt,5.)*(.65+clouds);
  base+=vec3(.019,.020,.039)*clouds*clouds;
  float star=texture2D(noiseMap,p*1.01).b;
  base+=.48*vec3(.85,.88,1.)*smoothstep(.966,1.,star)*(1.-alt*.69);
  base+=lights(uv,clouds)*mix(.66,1.,smoothstep(.5,1.35,aspect));
  vec3 fire=radiance(uv,0.);
  vec3 glow=.33*radiance(uv,1.55)+.39*radiance(uv,2.8)+.55*radiance(uv,4.6)+.55*radiance(uv,6.);
  vec3 light=(fire+glow)*exposure;
  // A soft shoulder keeps overlapping fountains from flattening into white discs.
  vec3 extra=max(light-.53,vec3(0.));
  base+=min(light,vec3(.53))+.57*(1.-exp(-extra*1.75));
  vec4 bank=city(uv);
  return mix(base,bank.rgb,bank.a);
}
vec3 lake(vec2 uv){
  float depth=(uv.y-horizon)/(1.-horizon);
  vec2 p=vec2(uv.x*aspect,depth);
  vec2 motion=vec2(clock*.004,clock*.033);
  vec2 q=vec2(p.x*.33,p.y*3.3)/(1.+depth*.61);
  vec3 n=texture2D(noiseMap,q+motion).rgb-.5;
  vec3 m=texture2D(noiseMap,q*vec2(1.6,.88)-motion*.75).rgb-.5;
  float wave=n.g+.61*m.g+.43*n.b+.22*m.b;
  float err=wave*(.035+.29*depth)+m.r*.055;
  vec2 reflected=vec2(uv.x+(n.g+m.g*.62)*(.008+depth*.074)/aspect,
    horizon-abs(uv.y-horizon+err));
  vec4 bank=city(reflected);
  float shine=clamp(.56+n.g*.28+wave*.3,.12,1.05);
  vec3 color=vec3(.022,.036,.067)+vec3(.061,.045,.057)*(1.-depth)*(.77+wave*.44);
  color+=bank.rgb*bank.a*shine;
  // Rough patches catch the higher lights even when the direct image is out of view.
  vec2 skyUV=vec2(reflected.x,horizon-abs(.04+.42*depth+err*1.55+wave*.3));
  vec3 glints=radiance(skyUV,1.7)+radiance(skyUV,3.)*.98+radiance(skyUV,5.)*.83;
  color+=glints*shine*(1.-exp(-depth*40.))*1.18;
  for(int i=0;i<12;i++){
    if(i>=count)break;
    vec4 s=centers[i];
    float t=s.z;
    float dx=reflected.x*aspect-s.x;
    float u=dx/(s.w*.62+.06);
    if(t>0.)color+=colors[i].rgb*exp(-u*u-t*1.24)*(.16+wave*.11)*(.6+.55*depth);
  }
  return color*(1.-.75*smoothstep(.15,1.,depth));
}
void main(){
  vec2 uv=uvScreen;
  vec3 c;
  if(uv.y<horizon)c=sky(uv);
  else c=lake(uv);
  c*=1.-.29*pow(length((uv-.5)*1.43),2.);
  c+=(grain(gl_FragCoord.xy)-.5)*.009;
  gl_FragColor=vec4(c,1.);
}
