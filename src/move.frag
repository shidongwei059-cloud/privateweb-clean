// Fast path for browsers with no hardware acceleration, only while the camera moves.
varying vec3 p, n, albedo;
varying vec2 st, tag;
#include <floor_zero_team>
uniform float flash,bulb,lightOn;
uniform float wrongDoor;
uniform vec4 courtyard;
uniform float flareLight,exposure,fadeDark;
uniform vec3 eye,torchDir;
uniform sampler2D plaster,finishes,facade,signage,track;
float sq(float x){return x*x;}
vec3 tile(vec2 uv,vec2 quadrant){
  return texture2D(finishes,.5*quadrant+.004+.492*(1.-abs(mod(uv,2.)-1.))).rgb;
}
void main(){
  float k=floor(tag.x+.5);
  vec3 col=albedo;
  vec3 D=p-eye;
  float dist=length(D);
  vec3 V=-D/dist;
  vec2 uv=abs(n.y)>.68?p.xz:vec2(abs(n.x)>.67?p.z:p.x,p.y);
  float outer=1.-smoothstep(-1.45,.96,p.x);
  vec3 moon=vec3(.54,.689,.91)*(1.+flash*1.35);
  float sky=(.24+.76*smoothstep(.74,1.43,p.y)+.42*outer)*(.34+.66*outer);
  vec3 fill=vec3(.124,.133,.142)+moon*sky*(.10+.315*smoothstep(-.25,.7,dot(n,vec3(-.81,.57,-.145))));
  float ao=1.;
  vec3 add=vec3(0.);
  #ifdef FLOOR
    vec3 chip=tile(p.xz/1.85,vec2(0.,1.));
    col*=chip*.91;
    ao=texture2D(track,vec2(p.x/3.+.5,1.-(p.z+20.)/28.)).r;
    add=moon*(.017+.08*outer)*chip;
    vec2 h=eye.xz+(p.xz-eye.xz)*2.7;
    float l=.041*mod(h.y+3.,8.)-.164;
    add+=vec3(.34,.63,.51)*bulb*sq(chip.b)*.025/(.024+l*l+h.x*h.x);
    ao*=.55+.45*smoothstep(0.,.3,1.26-abs(p.x));
  #else
    if(k==1.){col*=texture2D(plaster,vec2(uv.x/3.6,p.y/3.)).rgb;
      ao*=.54+.46*smoothstep(0.,.36,min(p.y,3.-p.y));}
    else if(k==2.||k==5.)col*=tile(uv/2.5,vec2(1.));
    else if(k==3.)col*=tile(uv/vec2(1.05,2.3),vec2(0.))*1.5;
    else if(k==4.)col*=tile(uv*1.5,vec2(1.,0.))*1.8;
    else if(k==7.){
      vec3 f=texture2D(facade,st).rgb;
      gl_FragColor=vec4(f*(.82+.8*flash)+vec3(.42,.25,.11)*smoothstep(.06,.2,f.r-f.b),1.);return;}
    else if(k==8.){gl_FragColor=vec4(col*(tag.y>0.?bulb:1.),1.);return;}
    else if(k==11.){
      float id=floor(tag.y+.5);
      if(wrongDoor>.5&&id<8.)id=4.;
      col*=texture2D(signage,(vec2(mod(id,4.),3.-floor(id/4.))+.02+st*.96)*.25).rgb;}
    else if(k==12.)col*=.055;
    add+=moon*sq(1.-max(0.,dot(n,V)))*outer*.11;
  #endif
  vec3 L=vec3(-p.x,2.65-p.y,4.-mod(p.z+3.,8.));
  fill+=vec3(.51,.94,.74)*bulb*(.26+.86*max(dot(n,normalize(L)),0.))/(1.+dot(L,L)*.66);
  float dx=max(0.,1.28-p.x);
  float blade=(1.-smoothstep(.025+.045*dx,.07+.18*dx,abs(p.z+3.59-dx*.7)))*(1.-smoothstep(.01,.36,p.y));
  fill+=vec3(1.,.54,.185)*(1.6/(1.+5.*dx*dx+10.*sq(p.z+3.49)+.51*p.y*p.y)+blade*1.44/(1.+2.*dx));
  float a=length(V+torchDir);
  float cone=(1.-smoothstep(.105,.283,a))*.54+(1.-smoothstep(.0,.48,a))*.39+.14*(1.-smoothstep(.36,.71,a));
  fill+=vec3(1.,.897,.725)*cone*lightOn*(.24+1.23*max(0.,dot(n,V)))/(.84+dist*dist*.1);
  fill+=vec3(1.,.44,.21)*flareLight*1.6/(.92+.22*dist*dist);
  fill+=teamLight(p,n);
  if(courtyard.w>0.)fill+=vec3(.54,.071,.018)*courtyard.w/(1.+2.5*max(0.,1.21+p.x)+.27*sq(p.z-courtyard.z));
  gl_FragColor=vec4(mix((col*fill+add)*ao+.012,vec3(.062,.094,.105),smoothstep(3.,24.,dist)*.68)*exposure*(.37+.63*fadeDark),1.);
}
