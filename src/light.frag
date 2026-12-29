varying vec3 p, n, albedo;
varying vec2 st, tag;
#include <floor_zero_team>
#include <floor_zero_shadow>
uniform float clock, flash, bulb, lightOn;
uniform float wrongDoor;
uniform vec4 courtyard;
uniform float flareLight,exposure,fadeDark;
uniform vec3 eye, torchDir;
uniform sampler2D plaster, finishes, facade, signage, track, grime;
#ifdef FLOOR
uniform sampler2D mirror;
uniform mat4 mirrorVP;
uniform vec4 leaks[8];
#endif

float saturate(float x){return clamp(x,0.,1.);}
vec3 tex(vec2 uv,vec2 index){
  vec2 q=1.-abs(mod(uv,2.)-1.);
  return texture2D(finishes,.5*index+.004+.492*q).rgb;
}

void main(){
  vec3 N=normalize(n);
  vec3 V=normalize(cameraPosition-p);
  float dist=length(cameraPosition-p);
  vec3 absN=abs(N);
  vec2 uv=absN.y>.68?p.xz:vec2(absN.x>.67?p.z:p.x,p.y);
  vec2 noiseUV=uv*.72;
  vec3 rand=texture2D(grime,noiseUV).rgb-.5;
  vec3 grain=texture2D(grime,noiseUV*.055).rgb-.5;
  vec3 col=albedo;
  float spec=0.;
  float k=floor(tag.x+.5);
  float rough=.13;
  float ao=1.;
  float wet=0.;
  float outer=1.-smoothstep(-1.45,.96,p.x);
  float edge=min(1.27-p.x,p.x+1.26);
  float sill = smoothstep(.74,1.43,p.y);
  float skylight=(.24+.76*sill+.42*outer)*(.34+.66*outer);
  float moon = smoothstep(-.25,.7,dot(N,normalize(vec3(-1.,.71,-.18))));
  vec3 tintSky=vec3(.54,.689,.91)*(1.+flash*1.35);
  vec3 ambient=vec3(.114,.121,.129)+tintSky*skylight*(.10+.315*moon);
  vec3 lit=vec3(0.);
  vec3 add=vec3(0.);
  float wallSeam=abs(mod(p.z+1.1,4.)-2.);
  float frameShadow=exp(-10.*abs(wallSeam-.55));
  ambient*=1.-.5*frameShadow*smoothstep(1.13,1.28,p.x)*(1.-smoothstep(2.22,2.39,p.y));
  // Cool backlight through the wired glass on the landings
  ambient+=vec3(.28,.52,.47)*exp(-.83*abs(p.z+18.79))*exp(-abs(p.x));

  #ifdef FLOOR
    vec2 v=p.xz;
    vec2 f=vec2(v.x/3.+.5,1.-(v.y+20.)/28.);
    float marks=texture2D(track,f).r;
    col*=tex(v/1.85,vec2(0.,1.))*(.91+grain.b*.20);
    ao*=marks;
    vec3 micro=texture2D(grime,v*.27).rgb-.5;
    float puddles=tex(v/4.0,vec2(1.,1.)).r+.14*grain.x+.24*outer;
    wet=.12+.88*smoothstep(.31,.66,puddles);
    // Sample only this beam bay, including the second pipe opposite 404.
    int bay=int(clamp(floor((7.-v.y)*.25),0.,6.));
    vec4 leak=leaks[bay==2&&v.x<-.27?7:bay];
    vec2 delta=v-leak.xy;
    float radius=length(delta);
    float pool=1.-smoothstep(.24,.42,radius+.17*grain.x+.055*micro.y);
    wet=max(wet,pool);
    col*=1.-.37*pool;
    rough=mix(.28,.093,pool);
    vec4 projected=mirrorVP*vec4(p,1.);
    vec2 screen=projected.xy/projected.w*.5+.5;
    vec2 ripple=(micro.xy+grain.xy*.53+rand.xy*.36)*vec2(.011,.026)*(1.-.69*pool);
    if(radius<.41 && dist<8.){
      float age=mod(clock+leak.w,leak.z);
      float crest=radius-age*(.51-.152*age)+.006*grain.y;
      vec2 radial=delta/max(radius,.01);
      // A leading wave and a weaker trailing crest tilt the reflecting surface.
      float spread=.008+.009*age+.001*dist;
      vec2 profile=vec2(crest,crest+.052)/spread;
      vec2 waves=max(vec2(0.),1.-abs(profile));
      float strength=pool*(1.-smoothstep(.08,.87,age))*(1.-smoothstep(4.,8.,dist));
      float rise=dot(waves,vec2(1.,.49))*strength;
      float trough=max(0.,1.-abs(profile.x+1.17))*strength;
      vec2 tilt=radial*(rise-trough*.76);
      N.xz+=tilt*.126;
      ripple+=(viewMatrix*vec4(tilt.x,0.,tilt.y,0.)).xy*.038;
      vec3 glint=bay==2&&leak.x>0.?vec3(1.,.54,.17):tintSky;
      float face=radial.x+.28*radial.y;
      add+=glint*rise*(.055+.27*face*face)*(.92+.7*grain.r);
      col*=1.-.52*trough;
    }
    float fresnel=pow(1.-max(0.,V.y),2.);
    vec3 reflected=texture2D(mirror,screen+ripple).rgb;
    add+=reflected*wet*(.26+fresnel*.89+.28*pool)*marks;
    add+=tintSky*(.012+.044*outer)*smoothstep(.02,.61,rand.r+.35*grain.g)*wet;
  #else
    if(k==1.){
      col*=texture2D(plaster,vec2(uv.x/3.6,p.y/3.)).rgb;
      ao*=.54+.46*smoothstep(0.,.36,min(p.y,3.-p.y));
    } else if(k==2. || k==5.){
      col*=tex(uv/2.5,vec2(1.,1.));
      if(k==5.){wet=.85; spec=.57;}
    } else if(k==3.){
      col*=tex(uv/vec2(1.05,2.3),vec2(0.))*1.5;
      spec=.27;
    } else if(k==4.){
      col*=tex(uv*1.5,vec2(1.,0.))*1.8;
      spec=.65;
    } else if(k==7.){
      vec3 farwall=texture2D(facade,st).rgb;
      float windows=smoothstep(.06,.21,farwall.r-farwall.b);
      farwall*=.56+flash*.8+.24*smoothstep(-5.,3.,p.y);
      farwall+=vec3(.54,.29,.095)*windows;
      gl_FragColor=vec4(mix(farwall,vec3(.11,.16,.23),smoothstep(12.,48.,dist)*.72),1.);
      return;
    } else if(k==8.){
      float state=tag.y>0.?bulb:1.;
      gl_FragColor=vec4(col*state,1.);
      return;
    } else if(k==9.){
      col*=vec3(.3,.42,.45);
      spec=.84;
      add+=tintSky*(.03+.08*pow(1.-abs(dot(V,N)),3.));
    } else if(k==11.){
      float id=floor(tag.y+.5);
      if(wrongDoor>.5&&id<8.)id=4.;
      vec2 pos=vec2(mod(id,4.),3.-floor(id/4.));
      col*=texture2D(signage,(pos+.02+st*.96)*.25).rgb;
      col*=.47+tex(uv/.6,vec2(1.,1.)).r;
    } else if(k==12.){
      float rim=pow(1.-abs(dot(N,V)),2.8);
      float folds=.5+.5*sin(uv.x*149.+grain.r*12.);
      vec3 wet=vec3(.031,.057,.056)*(.34+rim*.91+folds*.15+rand.r*.25);
      if(p.y>1.42)wet+=vec3(.044,.049,.044)*max(0.,dot(N,V))*max(0.,1.-abs(p.x+.051)*8.);
      gl_FragColor=vec4((wet+vec3(.005))*exposure,1.);return;
    } else if(k==0.){
      col*=.84+.38*tex(uv*2.,vec2(1.,0.)).g;
      spec=tag.y;
      if(N.y>.4 && p.x<-.92 && p.y>1.6) add+=tintSky*spec*max(0.,rand.x+grain.x)*.12;
      if(p.x<-.52 && p.y<1.17) {
        add+=tintSky*max(N.y,0.)*spec*.18;
        col*=1.27;
      }
    }
    rough=spec>.4?.078:.135;
  #endif

  // Analytic occlusion for floor-wall junctions, pillars and recessed frames.
  float pillar=abs(mod(p.z+5.,4.)-2.);
  ao*=1.-.37*exp(-max(0.,edge)*10.)*(1.-smoothstep(.01,.37,p.y));
  ao*=1.-.43*exp(-max(0.,p.y)*9.)*(1.-smoothstep(0.,.47,edge));
  ao*=1.-.43*(1.-smoothstep(.13,.66,pillar))*outer*step(p.x,-.24)*smoothstep(-1.23,-1.04,p.x);
  ao*=1.-.39*(1.-smoothstep(.0,.3,abs(3.-p.y)))*smoothstep(.51,1.17,abs(p.x));
  ao*=1.-.52*(1.-smoothstep(.01,.72,min(abs(p.z+18.8),abs(p.z-5.65))));
  ao*=1.-.48*(1.-smoothstep(0.,.19,p.y))*step(1.2,p.x);
  ao*=.98+rand.r*.055;

  // Rain on stone and uneven painted surfaces break up highlights.
  vec3 bump=vec3(rand.x+.5*grain.x,rand.y+.36*grain.z,rand.z+.48*grain.y);
  vec3 B=normalize(N+bump*rough);
  vec3 R=reflect(-V,B);
  float grazing=pow(1.-saturate(dot(N,V)),3.);
  float shiny=spec+wet*.67;
  add+=tintSky*shiny*(.025+.38*grazing)*saturate(-R.x+.53*R.y+.16);
  add+=tintSky*shiny*outer*pow(saturate(dot(R,normalize(vec3(-.51,.6,-.7)))),32.)*.46;

  // Suspended fluorescent fixtures, spaced eight metres apart.
  float dz=mod(p.z+3.,8.)-4.;
  vec3 L=vec3(-p.x,2.65-p.y,-dz);
  float ld=length(L);
  #ifdef FLOOR
  // Reflect each tube independently so streaks do not terminate between lights.
  float line=0.;
  for(int i=0;i<3;i++) {
    vec3 target=vec3(-p.x,2.65,1.-float(i)*8.-p.z);
    float aligned=saturate(dot(R,normalize(target)));
    line+=pow(aligned,62.)*.19+pow(aligned,176.)*.48;
  }
  add+=vec3(.52,.85,.73)*line*bulb*wet*(.49+.95*rand.b);
  add+=tintSky*smoothstep(.74,.96,outer)*smoothstep(.23,.56,rand.r+.21*grain.g)*.31;
  #else
  if(k==5.)add+=tintSky*max(N.y,0.)*(.09+smoothstep(.32,.56,rand.g+grain.b*.32)*.91);
  #endif
  if(k==4.)ao*=.85+.15*smoothstep(.01,.17,st.x);
  float power=bulb*(1.-smoothstep(2.65,2.89,p.y))/(1.+ld*ld*.66);
  vec3 green=vec3(.51,.94,.74);
  lit+=green*power*(.26+.86*max(dot(B,normalize(L)),0.));
  #ifndef FLOOR
  add+=green*shiny*bulb*pow(saturate(dot(R,normalize(L))),120.)*.8;
  #endif

  // A narrow opening in 404 lets light spill out just past the grille.
  float dx=max(0.,1.28-p.x);
  float seam=p.z+3.59-dx*.7;
  float litFloor=1.-smoothstep(.01,.36,p.y);
  float blade=(1.-smoothstep(.025+.045*dx,.07+.18*dx,abs(seam)))*litFloor;
  float gold=1./(1.+5.*dx*dx+10.*pow(abs(p.z+3.49),2.)+p.y*p.y*.51);
  vec3 ember=vec3(1.,.54,.185);
  lit+=ember*(gold*1.40+blade*1.42*exp(-1.21*dx));
  if(courtyard.w>0.){
    vec3 ray=courtyard.xyz-p;
    float red=courtyard.w/(1.+2.5*max(0.,1.21+p.x)+.27*ray.z*ray.z+.93*ray.y*ray.y);
    lit+=vec3(.72,.088,.02)*red*(.28+max(0.,-B.x));
    add+=vec3(.31,.042,.011)*wet*red*smoothstep(.46,.91,-R.x);
  }
  add+=ember*gold*.04;
  add+=ember*shiny*exp(-abs(R.z*dx/max(R.x,.12)+p.z+3.55)*12.)*exp(-.66*dx)*step(.0,R.x)*.63;
  add+=ember*litFloor*exp(-abs(p.x-1.25)*22.)*smoothstep(-.463,-.38,-abs(p.z+3.1))*.78;

  // Torch cone measured in world space; slight radial falloff and a brighter centre.
  vec3 d=p-eye;
  float len=length(d);
  vec3 dir=d/max(.001,len);
  float a=length(dir-torchDir);
  float cone=(1.-smoothstep(.105,.283,a))*.54+(1.-smoothstep(.0,.48,a))*.39;
  cone+=.14*(1.-smoothstep(.36,.71,a))+.08*exp(-abs(a-.27)*82.);
  float torch=cone*lightOn*torchVisibility(p,cone)/(.84+len*len*.10);
  float incident=saturate(dot(B,-dir));
  vec3 lamp=vec3(1.,.897,.725);
  lit+=lamp*torch*(.24+1.23*incident);
  lit+=teamLight(p,B);
  add+=lamp*torch*shiny*(.035+.53*pow(saturate(dot(R,-dir)),19.));
  lit+=vec3(1.,.44,.21)*flareLight*1.6/(.92+.22*len*len);
  vec3 color=(col*(ambient*fadeDark+lit)+add)*ao;
  color+=vec3(.011,.012,.016);
  color*=.99+rand.z*.046;
  color=mix(color,vec3(.062,.094,.105),smoothstep(3.,24.,dist)*.68);
  gl_FragColor=vec4(color*exposure,1.);
}
