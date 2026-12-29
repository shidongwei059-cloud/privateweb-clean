// Compare the receiver against the lit side of the skinned silhouette.
// Four bilinear, rotated taps keep fine hair and fingers from aliasing
// against a wall. Only the beam is attenuated, never the room's ambient.
uniform highp sampler2DShadow casterDepth;
uniform mat4 casterVP;
uniform float casting;

float torchVisibility(vec3 world, float beam) {
  if(casting<.5 || beam<.012) return 1.;
  vec4 clip = casterVP*vec4(world,1.);
  if(clip.w<.14 || clip.w>16.)return 1.;
  vec3 uv=.5*(clip.xyz/clip.w+1.);
  vec2 edge=abs(uv.xy-.5);
  if(max(edge.x,edge.y)>.495) return 1.;
  uv.z-=.00018;
  vec2 radius=vec2(.82,.36)/256.;
  vec2 crossRadius=vec2(-radius.y,radius.x);
  float lit=texture(casterDepth,vec3(uv.xy+radius,uv.z))
           +texture(casterDepth,vec3(uv.xy-radius,uv.z))
           +texture(casterDepth,vec3(uv.xy+crossRadius,uv.z))
           +texture(casterDepth,vec3(uv.xy-crossRadius,uv.z));
  return .08+.23*lit;
}
