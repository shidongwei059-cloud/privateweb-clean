import * as T from 'three'
import { wrist } from './prybar-model.js'

// A single mipmapped tile serves the arm, the pistol and the smoke.
// RG contain two independent grain fields, B holds scratches and A
// the hemispherical height of the rain beads.
function weather() {
  const data = new Uint8Array(256 * 256 * 4)
  let seed = 376152
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = rand() * 256
    data[i + 1] = rand() * 256
  }
  for (let i = 0; i < 270; i++) {
    const x = rand() * 256,
      y = rand() * 256
    const r = 1.06 + rand() ** 2 * 2.84
    for (let j = -4; j <= 4; j++)
      for (let k = -5; k <= 5; k++) {
        const at = 4 * (((x + j) & 255) + 256 * ((y + k) & 255)) + 3
        const h = Math.sqrt(Math.max(0, 1 - (j * j + 0.68 * k * k) / (r * r)))
        data[at] = Math.max(data[at], 255 * h)
      }
  }
  for (let i = 0; i < 185; i++) {
    const x = rand() * 256,
      y = rand() * 256,
      slope = rand() * 2 - 1
    const l = 3 + rand() ** 2 * 27
    for (let k = 0; k < l; k++) {
      const j = k * slope + 0.65 * rand()
      const at = 4 * (((x + j) & 255) + 256 * ((y + k) & 255)) + 2
      data[at] = Math.max(data[at], (110 + 145 * rand()) * Math.sin((Math.PI * k) / l))
    }
  }
  const map = new T.DataTexture(data, 256, 256)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function flareMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: weather() },
      wrist: { value: wrist },
      elbow: { value: new T.Matrix3() },
      barrel: { value: new T.Matrix4() },
      hammer: { value: new T.Matrix4() },
      trigger: { value: new T.Matrix4() },
      shell: { value: new T.Matrix4() },
      light: { value: new T.Vector4() },
      opacity: { value: 1 },
    },
    transparent: true,
    vertexShader: `
      attribute vec4 finish;
      uniform vec3 wrist;
      uniform mat3 elbow;
      uniform mat4 barrel,hammer,trigger,shell;
      varying vec3 N,V,surface,local;
      varying vec2 st;
      void main(){
        vec3 p=position,n=normal;
        float j=finish.w;
        if(j>5.5){
          float pull=smoothstep(1.37,3.66,-position.z);
          p=mix(p,(trigger*vec4(p,1.)).xyz,pull);
          n=mix(n,mat3(trigger)*n,pull);
        }else if(j>1.5){
          mat4 m=j<2.5?barrel:j<3.5?hammer:j<4.5?trigger:shell;
          p=(m*vec4(p,1.)).xyz;
          n=mat3(m)*n;
        }else if(j>0.){
          p=mix(p,wrist+elbow*(p-wrist),j);
          n=mix(n,elbow*n,j);
        }
        vec4 view=modelViewMatrix*vec4(p,1.);
        V=-view.xyz;
        N=normalMatrix*n;
        local=position;
        surface=finish.xyz;
        st=uv;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader: `
      varying vec3 N,V,surface,local;
      varying vec2 st;
      uniform sampler2D grain;
      uniform vec4 light;
      uniform float opacity;
      float sat(float x){return clamp(x,0.,1.);}
      float band(float x,float r,float feather){
        return 1.-smoothstep(r,r+feather,abs(x));
      }
      void main(){
        vec3 n=normalize(N),view=normalize(V);
        float kind=surface.x,ao=surface.y,edge=surface.z;
        vec4 mottling=texture2D(grain,st*.0063);
        vec4 patina=texture2D(grain,st*.018);
        vec4 fleck=texture2D(grain,st*.043);
        vec4 fine=texture2D(grain,st*.103);
        float grainy=fleck.r+fine.g-1.;
        float dirt=.46*mottling.g+.54*patina.r;
        float wet=smoothstep(.2,.82,fleck.a);
        vec2 slope=vec2(dFdx(fleck.a),dFdy(fleck.a));
        float gloss=.34,rough=.22,height=0.;
        vec3 base;
        vec3 west=vec3(.48,.69,.98),east=vec3(1.,.742,.44);
        if(kind<4.5||kind>8.5) {
          float scratch=fleck.b+.63*patina.b;
          float bare=.27*edge+.43*dirt+.57*patina.g+.56*fleck.g+.39*fine.r+.7*scratch;
          float stain=smoothstep(1.23,1.39,bare);
          float chip=smoothstep(1.39,1.57,bare);
          float polished=.51*chip+.39*edge+.37*scratch;
          float bottom=1.-smoothstep(5.47,6.84,local.y);
          if(kind<.5){
            // Layers of signal red enamel, ferric oxide and bare steel.
            // Salt collects where the casting meets the lower rail.
            float seam=band(local.z+2.98,.05,.16)+band(local.z+12.71,.04,.28)+band(local.z+14.38,.04,.28);
            float scar=bare+.184*bottom+.178*seam;
            float scale=smoothstep(1.24,1.39,scar);
            chip=smoothstep(1.41,1.56,scar);
            vec3 red=vec3(.425,.159,.113)*(.646+.463*dirt+.195*mottling.r);
            vec3 oxide=vec3(.156,.089,.061)*(.38+1.18*patina.r);
            vec3 under=mix(vec3(.102,.112,.129),vec3(.365,.406,.45),sat(.78*edge+.42*scratch+.14*mottling.r));
            base=mix(mix(red,oxide,scale),under,chip);
            float lip=1.-smoothstep(.0,.083,abs(scar-1.44));
            height=.44*lip-.61*scale;
            gloss=.36-.21*scale+.38*chip+.32*lip+.31*edge;
            rough=.23-.11*polished;
            if(local.z< -2.2&&local.y>5.26)ao*=.63+.37*smoothstep(5.29,6.74,local.y);
            ao*=1.-.24*seam;
          } else if(kind<3.5) {
            bool iron=kind>1.5&&kind<2.5;
            base=kind<1.5?vec3(.231,.257,.274):iron?vec3(.107,.104,.108):vec3(.72,.455,.17);
            base*=.56+.68*dirt+.24*fleck.r;
            base=mix(base,vec3(.132,.085,.053),stain*.58);
            base+=polished*vec3(.16,.163,.17);
            height=-stain*.51;
            gloss=(iron?.42:.69)+.26*polished-.32*stain;
            rough=iron?.18:.11;
            // Slotted screw heads. The same cut removes both the warm
            // diffuse bounce and the specular return from the recess.
            if(local.x>1.61&&local.z>-8.){
              vec2 d=local.zy;
              vec2 delta=local.z< -5.?d-vec2(-7.16,4.46):d-vec2(2.42,6.59);
              float slot=band(dot(delta,vec2(.68,.734)),.037,.043)
                *(1.-smoothstep(.22,.34,length(delta)));
              ao*=1.-.89*slot;
              height-=.93*slot;
            }
            // Fine ridges on the raised hammer spur.
            if(iron&&local.y>9.7&&local.z>1.83) {
              float ridge=sin((local.z-.54*local.y)*23.);
              base*=.84+.31*ridge;
              height+=ridge*.46;
            }
          } else if(kind<4.5) {
            float check=sin((local.y+local.z)*14.)*cos((local.y-local.z)*14.);
            base=vec3(.097,.095,.093)*(.76+.4*check+.42*dirt);
            height=.51*check;
            gloss=.17;
            ao*=1.-.55*smoothstep(-4.4,.02,local.y);
          } else {
            base=vec3(.47,.087,.047)*(.64+.62*dirt);
            base+=.52*band(local.z+4.1,.12,.04);
          }
          if(kind<2.5&&local.z> -8.1){
            vec2 plate=local.zy;
            float rim=min(length(plate-vec2(-7.16,4.46))-.52,length(plate-vec2(2.42,6.59))-.37);
            rim=min(rim,length(plate-vec2(-1.74,4.59))-.32);
            ao*=1.-.47*band(rim-.14,.051,.24);
            ao*=.56+.44*smoothstep(3.56,5.37,local.y+.34*abs(local.z-.87));
          }
        } else if(kind<6.5) {
          float pad=smoothstep(.7,3.24,local.x);
          float fold=local.z-.52+local.y*.02-.17*(patina.g-.5);
          float crease=(.61*band(fold,.007,.063)+.32*band(fold+.19,.01,.044))*pad;
          float joint=local.z+.267*local.y-4.38+.051*(patina.g-.5);
          float foldMask=smoothstep(1.14,2.34,local.y)*band(joint,.42,.65)*pad;
          float wrinkles=sat(sin(joint*23.53));
          crease+=foldMask*(.38*wrinkles*wrinkles+.46*band(joint,.024,.078));
          float curl=local.y+.29*local.x-1.31+.064*(patina.g-.5);
          crease+=band(local.z-5.64,.36,1.21)*pad*(.49*band(curl,.021,.151)+.36*band(curl-.31,.012,.073));
          wet*=.56;
          grainy*=.68;
          float cuticle=band(edge,.008,.154);
          float nail=smoothstep(.017,.14,edge);
          base=mix(vec3(.415,.351,.33),vec3(.549,.451,.426),nail);
          base*=vec3(1.,1.-.044*pad,1.-.045*pad)*(.902+.2*dirt+.064*grainy-.22*crease-.22*cuticle);
          // Thumb web and finger pads stay in the occlusion of the grip.
          ao*=mix(1.,.83,smoothstep(.2,2.5,local.x)*(1.-smoothstep(1.72,2.87,local.y)));
          ao*=.63+.37*smoothstep(1.52,2.84,max(local.x,local.z-1.51)+.38*abs(local.x+.5));
          height=-1.02*crease-.47*cuticle;
          gloss=.264+.218*nail;
          rough=.29;
        } else {
          float rib=.5+.5*cos(st.x*13.3);
          base=kind<7.5?vec3(.162,.181,.199)*(.43+.68*rib):vec3(.104,.138,.116);
          if(kind>7.5){
            float thread=step(.19,fract(st.x*2.4))*band(min(abs(st.y-1.33),abs(st.y-3.88)),.032,.084);
            base+=vec3(.088,.078,.052)*thread;
            height=.39*thread;
          } else height=.48*rib;
          base*=.71+.52*dirt;
          gloss=kind<7.5?.098:.225;
          rough=.34;
        }
        vec3 bump=vec3(fleck.rg+fine.rg-1.,grainy);
        vec2 relief=vec2(dFdx(height),dFdy(height));
        n=normalize(n+.095*bump-vec3(.23*relief+.83*slope*wet,0.));
        vec3 reflected=reflect(-view,n);
        float rim=1.-sat(dot(n,view));
        float sky=dot(n,vec3(-.75,.61,.25));
        float room=dot(n,vec3(.81,.56,-.12));
        vec3 diffuse=vec3(.198,.192,.211)+west*.65*sat(sky+.09)+east*.56*sat(room+.12)+.21*sat(n.y+.36*n.z);
        // Elongated reflections of the cool corridor windows and tungsten
        // practicals. The lower reflection grazes the edges of the barrel.
        float window=band(reflected.x+.72,.027,rough+.21);
        float amber=band(reflected.x-.85,.038,rough+.13);
        vec3 spec=west*window*(.109+.34*sat(reflected.y+.38))
                 +east*amber*(.086+.44*sat(.04-reflected.y));
        spec+=west*.63*pow(sat(reflected.y),12.)+rim*rim*(west*.36+east*.05);
        spec+=west*.61*pow(sat(dot(n,vec3(-.31,.855,.41))),23.);
        spec+=west*.38*pow(sat(dot(n,vec3(-.052,.78,.623))),37.);
        spec+=west*.52*pow(sat(dot(n,vec3(.357,.867,.348))),18.);
        spec+=east*.42*pow(sat(dot(n,vec3(.863,-.36,.353))),28.);
        // Long, soft reflections stretch across the tube and change
        // direction with the arm, without an environment-map lookup.
        float top=band(reflected.y-.54,.02,.17);
        if(kind<3.5) {
          spec+=west*.46*top*sat(.7+reflected.z);
          spec+=vec3(1.,.551,.223)*.97*pow(sat(dot(n,vec3(.836,-.493,.24))),41.);
        }
        if(kind>4.5&&kind<6.5){
          spec+=west*.42*pow(sat(dot(n,vec3(.377,.447,.81))),28.);
          spec+=vec3(.33,.315,.289)*pow(sat(dot(n,vec3(.71,.23,.66))),32.);
        }
        spec+=wet*west*1.51*sat(dot(slope,vec2(-.68,-.57)));
        spec*=gloss*(.84+.68*grainy+wet*1.33);
        vec3 color=(base*diffuse*(1.+grainy*.13-.21*wet)+spec)*ao;
        color*=light.x*mix(vec3(.74,.858,1.),vec3(1.),light.y)+light.z*vec3(.78,1.23,1.7);
        vec3 hot=vec3(1.,.41,.12)*light.w;
        color+=hot*ao*(.12+.88*sat(dot(n,vec3(.37,.61,-.69))))*(.39+base+gloss*rim);
        gl_FragColor=vec4(color,opacity);
      }
    `,
  })
}
