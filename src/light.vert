#ifdef INDOOR
attribute vec2 bakeUV;
varying vec2 baked;
uniform float pressure;
#else
uniform float advance;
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
  #else
  if(info.x==12.){
    p.x+=sin(13.*p.y+advance*2.6)*.013*min(1.,advance);
    p.z+=advance;
  }
  #endif
  n=normal;
  albedo=tint;
  st=uv;
  tag=info;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
