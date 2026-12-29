#ifdef INDOOR
attribute vec2 bakeUV;
varying vec2 baked;
uniform float pressure, drape;
#endif
#ifdef VERTEX_LAMPS
uniform vec4 lamps[6],lampRGB[6];
uniform float flash, bulb, fadeDark;
varying vec3 roomLight;
#endif
attribute vec2 info;
attribute vec3 tint;
varying vec3 p, n, albedo;
varying vec2 st;
varying vec2 tag;
void main(){
  #ifdef INDOOR
  baked=bakeUV;
  #endif
  p=position;
  #ifdef INDOOR
  // The palm and face impressions are part of the curtain's actual mesh.
  if(info.x==18.0&&pressure>0.){
     vec2 head=(uv-vec2(.504,.804))*vec2(5.6,5.3);
     vec2 palm=(uv-vec2(.174,.55))*vec2(9.,8.9);
     vec2 palm2=(uv-vec2(.822,.49))*vec2(9.,8.9);
     p.x-=pressure*(.15*exp(-dot(head,head))+.125*exp(-dot(palm,palm))+.082*exp(-dot(palm2,palm2)));
  }
  // The top stays on its rings. Pull the loose edge and the bottom
  // binding back along the rail, compressing the pleats as they gather.
  if(drape>0. && (info.x==18. || (info.x==14. && info.y<-.5))) {
    float lift=drape*(1.-smoothstep(1.898,2.25,p.y));
    p.xz-=vec2(.278,1.35)*(.862*uv.x*lift);
    p.x+=lift*(.065*sin(uv.x*71.)+.044*sin(10.*p.y+19.*uv.x));
    p.y+=.055*lift*uv.x*uv.x;
  }
  #endif
  #ifdef VERTEX_LAMPS
  // The low-power shader interpolates only the six room lamps. The torch
  // and teammates are still evaluated at the surface of each fragment.
  vec3 N=normal;
  #ifdef CLOTH
    N=faceforward(normal,p-cameraPosition,normal);
  #endif
  roomLight=vec3(0.);
  for(int i=0;i<6;i++){
    vec3 L=lamps[i].xyz-p;
    float d2=dot(L,L);
    float reach=1.-smoothstep(.15,1.,sqrt(d2)*lamps[i].w);
    float incidence=max(0.,dot(N,L)*inversesqrt(d2+.001));
    vec3 lamp=lampRGB[i].xyz;
    float gain=mix(bulb*fadeDark,.94+flash*1.07,step(lamp.r*1.2,lamp.b));
    roomLight+=lamp*(gain*reach*(.192+.95*incidence)/(1.+.93*d2));
  }
  #endif
  n=normal;
  albedo=tint;
  st=uv;
  tag=info;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
