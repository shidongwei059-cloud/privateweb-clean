attribute vec4 site;
attribute vec3 jet;
uniform float clock, flash, bulb, viewport, exposure;
uniform bool simpleRain;
varying vec3 st;
varying vec3 tint;

void main(){
  vec3 kick=jet/29000.;
  bool sill=site.x < -1.;
  bool fall=kick.y==0.;
  float t=mod(clock+site.w,site.z);
  vec3 point=vec3(site.x,sill?.986:.003,site.y);
  float alpha;
  float width;
  float end=position.y;
  bool ring=kick.y<0.;
  st=vec3(position.x,2.*end-1.,ring?1.:0.);
  if(ring){
    // The high-quality floor carries its own refractive waves. The fallback
    // and sill only need these small blended quads at the actual impact sites.
    point.xz+=vec2(st.x,-st.y)*(sill?.008+.29*t:t*(.65-.194*t));
    alpha=sill?.45*(1.-smoothstep(.03,.209,t)):
      (simpleRain?.36:0.)*(1.-smoothstep(.05,.79,t));
  }else if(fall){
    float remaining=site.z-t;
    if(sill){
      // Wind carries these last two metres under the projecting slab.
      float h=remaining*8.6+end*.22;
      point+=vec3(-.126,1.,.089)*h;
      alpha=.48*(1.-smoothstep(1.73,2.,remaining*8.6));
    }else{
      float height=site.x<0.?2.77:2.87;
      float elapsed=max(0.,sqrt(height/4.905)-remaining-.013*end);
      point.y+=height-4.905*elapsed*elapsed+.009*end;
      alpha=.69;
    }
    alpha*=1.-end*.93;
    width=sill?.003:.005;
  }else{
    point+=kick*t;
    point.y+=.003-4.905*t*t;
    alpha=.98*(1.-smoothstep(.035,kick.y/4.905,t));
    width=.005;
  }
  // Reject the whole quad together when the emitter is between drops.
  if(alpha<=0.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec4 pos=viewMatrix*vec4(point,1.);
  if(!ring){
    float px=max(.05,-2.*pos.z)/(viewport*projectionMatrix[1][1]);
    float size=clamp(width/px,fall?1.58:2.25,4.);
    pos.x+=position.x*.5*px*size;
    if(!fall) pos.y+=(end-.5)*px*size*1.19;
  }
  gl_Position=projectionMatrix*pos;
  vec3 cold=vec3(.57,.77,1.)*(.74+.26*bulb+.55*flash);
  float amber=(1.-smoothstep(.0,.9,abs(point.z+3.2)))*smoothstep(-.47,.26,point.x);
  tint=mix(cold,vec3(1.,.62,.28),amber) * exposure * alpha;
  tint*=smoothstep(.27,.85,-pos.z)/(1.+.14*abs(pos.z));
}
