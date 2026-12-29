uniform float seconds,exposure,bulb,quality;
uniform vec3 lamps[6],lampColors[6],wake[4];
uniform sampler2D mirror,grime;
uniform mat4 mirrorVP;
varying vec3 pt;

float sat(float v) {return clamp(v,0.,1.);}
vec2 wave(vec2 k, float speed, float amount) {
  return normalize(k)*amount*cos(dot(k,pt.xz)+speed*seconds);
}
vec2 splash(vec2 from,float age,float strength) {
  vec2 v=pt.xz-from;
  float r=length(v);
  float a=(r-age*0.87);
  float phase=42.*a;
  float fade=strength*(1.-smoothstep(.13,1.35,age))*smoothstep(-.41,-.04,a)*(1.-smoothstep(.0,.10,a));
  return v/(r+.001)*fade*cos(phase);
}
void main() {
  vec3 toEye=cameraPosition-pt;
  float dist=length(toEye);
  vec3 V=toEye/dist;
  vec2 st=pt.xz;
  // Corrugations coming from the door, crossing travelling waves, and
  // independent concentric rings where the overhead pipes leak.
  vec2 slope=wave(vec2(.94,5.51),-2.82,.039)
    +wave(vec2(-4.,2.86),-1.85,.022)
    +wave(vec2(12.9,-3.41),4.73,.011)
    +wave(vec2(1.94,16.9),-3.48,.028);
  slope+=splash(vec2(-.36,1.08),mod(seconds,1.32),.088);
  slope+=splash(vec2(1.13,-3.48),mod(seconds+.37,1.57),.094);
  slope+=splash(vec2(-2.83,-.75),mod(seconds+.83,1.18),.082);
  for(int i=0;i<4;i++)slope+=splash(wake[i].xy,seconds-wake[i].z,.142);
  vec3 sw=texture2D(grime,st*.071+vec2(.017,-.019)*seconds).rgb-.5;
  vec3 fine=texture2D(grime,st*.21+vec2(-.025,.036)*seconds+.02*sw.xy).rgb-.5;
  slope+=(sw.xy*.088+fine.xy*.047)*(.44+sat(2.88-dist));
  vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 R=reflect(-V,N);
  float f=pow(1.-sat(dot(V,N)),3.);
  vec3 light=vec3(0.);
  vec3 glimmer=vec3(0.);
  // A low cost approximation of the fluorescent strips also gives a
  // moving, recognisable reflection on the lowest quality setting.
  for(int i=0;i<6;i++){
    vec3 lv=lamps[i]-pt;
    float d=length(lv);
    vec3 l=lv/d;
    float shine=sat(dot(R,l));
    float fall=1./(1.+.081*d*d);
    vec3 source=lampColors[i]*fall;
    light+=source*(.047+.165*sat(dot(l,N)));
    glimmer+=source*(.084*pow(shine,22.)+.51*pow(shine,102.)+1.05*pow(shine,424.));
  }
  vec3 depths=vec3(.024,.071,.076)+light*vec3(.093,.184,.164);
  vec3 reflection=vec3(.089,.137,.15)*(.47+sw.x*.22+fine.x*.055)+light*.22;
  if (quality > .5) {
    vec4 m=mirrorVP*vec4(pt,1.);
    vec2 uv=m.xy/max(m.w,.001)*.5+.5;
    vec2 delta=slope*vec2(.18,.52)+fine.xy*vec2(.0025,.008);
    vec2 pos=uv+delta;
    float visible=smoothstep(.0,.03,min(min(pos.x,pos.y),min(1.-pos.x,1.-pos.y)));
    vec3 color=texture2D(mirror,clamp(pos,.001,.999)).rgb;
    reflection=mix(reflection,color,visible*.97);
  }
  float churn=smoothstep(3.9,5.28,st.y)*exp(-abs(st.x-.46));
  float foam=smoothstep(.13,.36,.61*sw.b+.33*fine.y+.07*slope.x+churn*.18);
  float edge=smoothstep(0.,.16,min(3.78-abs(st.x),5.36-abs(st.y)));
  vec3 water=mix(depths*exposure,reflection*.84,.35+.54*f)+glimmer*exposure*(.86-.43*quality)*bulb;
  water+=foam*(.059+.28*churn)*vec3(.67,.84,.89)*exposure;
  gl_FragColor=vec4(water*(.55+.45*edge),1.);
}
