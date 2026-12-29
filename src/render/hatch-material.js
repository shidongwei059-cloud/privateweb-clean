import * as T from 'three'
import { withTeamLights } from '../materials.js'
import { hatchLabels } from './hatch-labels.js'

// Room surfaces use world-space vertices. The hatch needs a local hinge, so
// transform only these batches and keep all light and shadow inputs shared.
export function hatchMaterial(scene) {
  const room = scene.children.find((child) => child.material?.uniforms?.lampRGB)
  return new T.ShaderMaterial({
    uniforms: {
      ...room.material.uniforms,
      decals: { value: hatchLabels() },
      pilot: { value: new T.Vector3() },
      glow: { value: 0 },
      reply: { value: 0 },
    },
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 info;
      varying vec3 p,N,base,light,local;
      varying vec2 tag,st;
      uniform vec3 ambient;
      uniform vec4 lamps[6],lampRGB[6];
      uniform float bulb,fadeDark;
      void main(){
        local=position;
        p=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        light=ambient;
        for(int i=0;i<6;i++){
          vec3 L=lamps[i].xyz-p;
          float d2=dot(L,L);
          float incidence=max(0.,dot(N,L)*inversesqrt(d2+.001));
          float fall=(1.-smoothstep(.15,1.,sqrt(d2)*lamps[i].w))/(1.+.93*d2);
          light+=lampRGB[i].rgb*fall*(.2+.95*incidence);
        }
        light*=bulb*fadeDark;
        base=tint; tag=info; st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: withTeamLights(`
      #include <floor_zero_team>
      #include <floor_zero_shadow>
      uniform sampler2D decals,finishes,grime;
      uniform vec3 pilot,eye,torchDir;
      uniform float glow,reply,lightOn,flareLight,exposure;
      varying vec3 p,N,base,light,local;
      varying vec2 tag,st;
      void main(){
        vec3 col=base;
        vec3 n=normalize(N);
        vec2 uv=local.xy+vec2(.72,-.27)*local.z;
        vec3 grain=texture2D(grime,uv*.92).rgb-.5;
        vec3 patina=texture2D(finishes,vec2(.504,.004)+.492*fract(uv*.78+.51)).rgb;
        float gloss=tag.y;
        if(tag.y<0.){
          col*=texture2D(decals,st).rgb;
          col*=.8+patina.g*.48+grain.g*.07;
          gloss=.044;
        }else if(abs(tag.x-4.)<.1){
          col*=.32+1.23*patina;
          n=normalize(n+grain*.115);
        }else{
          col*=.86+.34*patina;
          n=normalize(n+grain*.044);
        }
        vec3 ray=eye-p;
        float d=length(ray);
        vec3 dir=ray/max(.001,d);
        float offAxis=length(dir+torchDir);
        float halo=.54*(1.-smoothstep(.105,.283,offAxis))+.39*(1.-smoothstep(.0,.48,offAxis))+.14*(1.-smoothstep(.36,.71,offAxis));
        vec3 torch=vec3(1.,.897,.725)*lightOn*halo*torchVisibility(p,halo)/(.86+.1*d*d);
        torch+=vec3(1.,.415,.135)*2.*flareLight/(1.+.18*d*d);
        vec3 R=reflect(normalize(p-cameraPosition),n);
        float spec=pow(max(0.,dot(R,dir)),24.);
        vec3 lit=light+teamLight(p,n)+torch*(.21+1.13*max(0.,dot(n,dir)));
        vec3 color=col*lit+gloss*(torch*(.025+.28*spec)+.18*vec3(1.,.6,.23)*pow(max(0.,R.y),6.));
        if(abs(tag.x-8.)<.1){
          color=pilot*(.36+.64*max(0.,dot(n,dir)))+color*.23;
          color+=vec3(.64,.4,.15)*pow(max(0.,dot(R,normalize(vec3(-.4,.48,.85)))),12.);
        }
        if(tag.y>1.4) color+=pilot*glow;
        if(tag.y>1.05 && tag.y<1.15){
          // The inside of the flared brass bell darkens towards the throat.
          float dist=length(local.xy-vec2(-.225,.038));
          color*=.24+.58*smoothstep(.056,.21,dist);
          color*=.92+patina.g*.21+.018*sin(dist*803.);
          color+=reply*.76*pilot*(1.-smoothstep(.0,.059,abs(dist-.125)));
        }
        if(tag.y<0.&&st.x>.75&&st.y>.46)color*=.81;
        color=(color*1.14+.009)*exposure;
        vec3 over=max(color-.77,0.);
        gl_FragColor=vec4(min(color,vec3(.77))+over/(1.+3.8*over),1.);
      }
    `),
  })
}
