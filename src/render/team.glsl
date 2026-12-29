// Up to three teammates illuminate the same surfaces as the local player.
// xyz contains the beam's origin or direction. w supplies its effective range.
uniform int teamCount;
uniform vec3 teamOrigins[3];
uniform vec4 teamBeams[3];

vec3 teamLight(vec3 position, vec3 normal){
  vec3 total=vec3(0.);
  for(int i=0;i<3;i++){
    if(i>=teamCount)break;
    vec3 ray=position-teamOrigins[i];
    float square=dot(ray,ray);
    if(square<.008)continue;
    float len=sqrt(square);
    vec3 dir=ray/len;
    float view=dot(dir,teamBeams[i].xyz);
    float edge=smoothstep(.82,.994,view);
    float cone=.47*edge+.45*smoothstep(.955,.994,view);
    float fall=1.-smoothstep(teamBeams[i].w-.18,teamBeams[i].w+.31,len);
    float incidence=.19+.86*max(0.,dot(-dir,normal));
    total+=vec3(.94,.824,.643)*cone*incidence*fall/(1.+square*.18);
  }
  return min(total,vec3(1.25));
}
