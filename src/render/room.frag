varying vec3 p,n,albedo;
varying vec2 st,tag;
#include <floor_zero_team>
#ifndef QUICK
#include <floor_zero_shadow>
#endif
uniform float clock,flash,bulb,lightOn,flareLight,exposure,omen,fadeDark;
uniform vec3 eye,torchDir;
uniform vec3 ambient;
uniform float decor;
uniform vec4 bounds;
#ifdef VERTEX_LAMPS
varying vec3 roomLight;
#else
uniform vec4 lamps[6], lampRGB[6];
#endif
uniform sampler2D plaster,finishes,grime,relics,fabric;
uniform sampler2D posters, shade, occlusion;
uniform float labelRows;
uniform sampler2D tape;
uniform float tapeOn;
uniform float bakeIntensity;
varying vec2 baked;
#if defined(PLANE) && !defined(QUICK)
uniform sampler2D mirror;
uniform mat4 mirrorVP;
#endif
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
vec2 atlas(vec2 uv,vec2 cell){
  return .5*cell+.004+.492*(1.-abs(mod(uv,2.)-1.));
}
vec3 tile(vec2 uv,vec2 cell){return texture2D(finishes,atlas(uv,cell)).rgb;}
vec3 spill(float amount){return vec3(1.,.415,.135)*amount;}

void main(){
  vec3 N=normalize(n);
  if(!gl_FrontFacing)N=-N;
  vec3 V=normalize(cameraPosition-p);
  float d=length(cameraPosition-p);
  vec3 A=abs(N);
  vec2 uv=A.y>.69?p.xz:vec2(A.x>.68?p.z:p.x,p.y);
  float k=floor(tag.x+.5);
  vec3 col=albedo;
  #ifdef VERTEX_LAMPS
  vec3 noise=vec3(0.),grain=vec3(0.);
  vec3 concrete=vec3(.5);
  float film=.995;
  #else
  vec3 noise=texture2D(grime,uv*.62).rgb-.5;
  vec3 grain=texture2D(grime,uv*.048).rgb-.5;
  vec3 concrete=tile(uv/2.63,vec2(1.));
  float film=.62+concrete.r*.75+grain.r*.16;
  #endif
  float wet=.0, gloss=.08,rough=.115;
  vec3 add=vec3(0.);
  float variation=bulb*fadeDark;
  #ifdef CLOTH
  if(k==11.){
    float i=floor(tag.y+.5);
    vec2 loc=vec2(mod(i,8.),labelRows-1.-floor(i/8.));
    vec4 label=texture2D(posters,(loc+.008+st*.984)/vec2(8.,labelRows));
    if(label.a<.38)discard;
    col*=label.rgb*film;
  }else if(k==13.){
    col*=film*vec3(1.,.99,.92);
  }else if(k==14.){
    // The coat's finer wet panels carry the rest coordinates of the weave.
    // Keep the threads attached to the cloth as the folds turn sideways.
    gloss=.08;
    rough=.17;
    if(tag.y>2.){
      float damp=sat(tag.y-2.);
      uv=mix(uv,st,smoothstep(.0,.12,damp));
      gloss+=.56*damp;
      rough-=.11*damp;
      float through=max(0.,dot(N,vec3(.81,.49,-.33)));
      add+=vec3(.038,.099,.114)*damp*(.31+.79*through)*variation;
    }
    col*=texture2D(fabric,atlas(uv/.9,vec2(0.))).rgb*1.29;
  }else if(k==15.){
    vec3 silk=texture2D(relics,atlas(uv/.74,vec2(1.,0.))).rgb;
    col=col*(.54+.71*silk.r)+vec3(.69,.54,.25)*smoothstep(.23,.54,silk.g);
    gloss=.36;
  }else if(k==18.){
    vec3 shroud=texture2D(relics,atlas(st,vec2(0.))).rgb;
    col*=1.21*shroud*(.85+.26*concrete.g);
    col*=mix(1.,.69+grain.r*.16,omen);
    rough=.2;
  }
  #else
  #ifndef PLANE
  if(k==0.){
    col*=.76+concrete*.52;
    gloss=tag.y;
  }else if(k==1.){
    col*=texture2D(plaster,vec2(uv.x/3.6,clamp(p.y/3.,0.,1.))).rgb;
  }else if(k==2.||k==5.||k==23.){
    #ifdef VERTEX_LAMPS
    concrete=tile(uv/2.63,vec2(1.));
    #endif
    col*=concrete*(k==2.?1.46:1.);
    if(k==5.)wet=.71;
  }else if(k==3.){
    col*=tile(uv/vec2(1.48,1.94),vec2(0.))*1.57;
    gloss=.46;
  }else if(k==4.){
    col*=tile(uv*1.18,vec2(1.,0.))*1.78;
    gloss=.67;
  }else
  #endif
  if(k==6.||k==19.){
    col*=tile(uv/1.95,vec2(0.,1.))*1.08;
    wet=.33+.58*smoothstep(.34,.66,concrete.g+grain.b*.3);
    if(k==19.){
      wet=1.;col*=.62;
      noise+=.23*sin(vec3(uv.y*34.,uv.x*42.,uv.x*58.)+clock*2.);
    }
  }else if(k==7.){
    vec2 cell=decor==1.?vec2(0.,1.):vec2(1.,0.);
    float repeatSize=decor==1.?1.32:1.25;
    col*=texture2D(fabric,atlas(uv/repeatSize,cell)).rgb*film;
    wet=.38;
    if(A.y>.9)wet+=.36*smoothstep(.38,.58,concrete.g+grain.b*.3);
    rough=.068;
  }
  #ifndef PLANE
  else if(k==8.){
    float flicker=.95+.045*sin(clock*17.+4.*p.x);
    if(tag.y>1.5){
      vec3 brocade=texture2D(relics,atlas(st*vec2(4.,1.),vec2(1.,0.))).rgb;
      col*=vec3(.55,.49,.5)+.71*brocade;
      col+=vec3(.5,.095,.009)*pow(1.-abs(2.*st.y-1.),1.2);
      col*=.79+.21*abs(sin(st.x*113.09));
    }
    gl_FragColor=vec4(col*(.09+.91*variation)*flicker*exposure,1.);
    return;
  }else if(k==9.){
    col*=vec3(.33,.46,.51)*film;
    gloss=.97;rough=.038;
    add=vec3(.122,.151,.183)*(.09+.81*pow(1.-abs(dot(V,N)),3.));
  }else if(k==10.){
    vec2 glassUV=uv/vec2(2.3,2.2);
    float streak=texture2D(grime,vec2(uv.x*.15,uv.y*.011+clock*.014)).r;
    vec3 sky=texture2D(fabric,atlas(glassUV+.018*(streak-.5),vec2(1.))).rgb;
    gl_FragColor=vec4(col*(sky*(1.07+flash*1.36)+.105*sq(streak))*exposure,1.);
    return;
  }else if(k==12.){
    gloss=.96;rough=.047;
    col*=.92+noise.z*.08;
    add+=col*(.03+.17*pow(1.-abs(dot(N,V)),3.));
  }else if(k==16.){
    col*=texture2D(relics,atlas(st,vec2(0.,1.))).rgb*1.18;
    gloss=.16;
  }else if(k==17.){
    vec2 tv=st-.5;
    float line=sin(tv.y*419.)*.12;
    float staticValue=texture2D(grime,st+floor(clock*23.)*.141).g;
    tv.x+=.026*smoothstep(.95,1.,sin(clock*2.+tv.y*6.));
    vec3 image=texture2D(relics,atlas(tv+.5,vec2(1.))).rgb;
    if(tapeOn>.5){
      vec3 feed=texture2D(tape,clamp(tv+vec2(.5),vec2(.002),vec2(.998))).rgb;
      float grey=dot(feed,vec3(.376,.51,.114));
      image=vec3(.036,.056,.061)+.65*feed+grey*vec3(.47,.68,.82);
      float corner=step(.394,tv.x)*step(tv.x,.423)*step(.401,tv.y)*step(tv.y,.446);
      image=mix(image,vec3(.91,.17,.105),corner);
    }
    float glitch=step(.984,sin(clock*1.8))+omen;
    float vig=1.-dot(tv,tv)*.83;
    vec3 cr=col*mix(image*1.27,vec3(.63,.83,1.)*staticValue,sat(.13+glitch));
    gl_FragColor=vec4((cr+vec3(.031,.05,.061))*(1.+line)*(.09+.91*variation)*vig*exposure,1.);
    return;
  }
  #endif
  #endif
  // Ambient contact, photographic grain and modular strips of moonlight.
  vec2 edges=min(p.xz-bounds.xy,bounds.zw-p.xz);
  float spec=gloss+.75*wet;
  vec3 lit=ambient*(.56+.44*fadeDark)+vec3(.072,.097,.119)*flash;
  #ifdef VERTEX_LAMPS
  float ao=.68+.32*smoothstep(.0,.4,min(p.y,3.08-p.y)+A.y);
  ao*=.76+.24*smoothstep(0.,.26,min(edges.x+.43*A.x,edges.y+.43*A.z));
  vec3 bump=N;
  lit+=roomLight;
  #else
  float edge=min(edges.x,edges.y);
  float ao=1.-.46*exp(-8.*max(0.,p.y))*(1.-A.y);
  ao*=.69+.31*smoothstep(0.,.41,max(.01,edge+max(A.x,A.z)*.4));
  ao*=.75+.25*smoothstep(0.,.26,min(edges.x+.43*A.x,edges.y+.43*A.z));
  ao*=1.-.31*exp(-8.*abs(p.y-3.05))*(1.-A.y);
  #ifdef PLANE
    vec2 footprint=(p.xz-bounds.xy)/(bounds.zw-bounds.xy);
    ao*=texture2D(shade,vec2(footprint.x,1.-footprint.y)).r;
  #endif
  vec3 bump=normalize(N+rough*(noise+.41*grain));
  vec3 R=reflect(-V,bump);
  float fresnel=pow(1.-sat(dot(N,V)),3.);
  vec3 sky=vec3(.114,.18,.26)*(1.+flash*1.74);
  for(int i=0;i<6;i++){
    vec3 L=lamps[i].xyz-p;
    float len=length(L);
    vec3 M=L/max(len,.01);
    float reach=1.-smoothstep(.15,1.,len*lamps[i].w);
    float fall=reach/(1.+.93*len*len);
    vec3 lamp=lampRGB[i].xyz;
    bool blue=lamp.b>lamp.r*1.2;
    float intensity=blue?.94+flash*1.07:variation;
    #ifndef QUICK
    if(blue&&abs(lamps[i].x)>2.4){
      float w=p.z-p.x*.32+p.y*.23;
      float bars=smoothstep(.035,.084,abs(mod(w,.54)-.27));
      float apron=1.-smoothstep(1.45,2.58,abs(p.z-lamps[i].z));
      intensity*=.77+.84*bars*apron;
    }
    #endif
    vec3 radiance=lamp*fall*intensity;
    lit+=radiance*(.192+.95*max(0.,dot(bump,M)));
    add+=radiance*spec*(.024+.91*pow(sat(dot(R,M)),52.));
  }
  #if defined(PLANE) && !defined(QUICK)
  vec4 screen=mirrorVP*vec4(p,1.);
  vec2 rc=screen.xy/screen.w*.5+.5;
  vec2 ripple=(noise.xy+.83*grain.xy)*vec2(.021,.032);
  vec3 reflection=texture2D(mirror,rc+ripple).rgb;
  add+=reflection*wet*(.24+.82*fresnel);
  #endif
  #endif
  // Camera-relative spotlight with warm filament, uneven corona and flare splash.
  // The CCTV and mirror have different viewpoints. Keep the torch
  // anchored to the investigator even when rendering from those cameras.
  vec3 delta=eye-p;
  float len=length(delta);
  vec3 dir=delta/max(len,.001);
  float a=length(dir+torchDir);
  float beam=.54*(1.-smoothstep(.105,.283,a))+.39*(1.-smoothstep(.0,.48,a));
  beam+=.14*(1.-smoothstep(.36,.71,a));
  #ifndef VERTEX_LAMPS
    beam+=.08*exp(-abs(a-.27)*82.);
  #endif
  #ifndef QUICK
    beam*=torchVisibility(p,beam);
  #endif
  vec3 torch=vec3(1.,.897,.725)*lightOn*beam/(.84+len*len*.10)+spill(flareLight*2./(1.+.18*len*len));
  float incident=max(0.,dot(bump,dir));
  lit+=torch*(.21+1.18*incident);
  lit+=teamLight(p,bump);
  #ifdef VERTEX_LAMPS
    add+=(torch*(.039+.31*smoothstep(.982,1.,incident))+vec3(.018,.029,.043)*variation)*spec;
  #else
    add+=torch*spec*(.03+.42*pow(sat(dot(R,dir)),19.));
    add+=sky*spec*(.045+.21*fresnel)*variation;
  #endif
  ao*=mix(1.,texture2D(occlusion,baked).r,bakeIntensity);
  vec3 color=(col*lit+add)*ao*exposure*1.188;
  color+=vec3(.009,.011,.015);
  color=mix(color,ambient*.51,.42*smoothstep(2.,16.,d));
  gl_FragColor=vec4(color*(.992+.043*noise.z),1.);
}
