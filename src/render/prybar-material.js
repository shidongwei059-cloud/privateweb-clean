import * as T from 'three'
import { wrist } from './prybar-model.js'

// A tiny, repeatable grain tile. Mipmaps keep the sharp enamel chips and
// pores from sparkling as the tool moves past the camera.
function grain() {
  const data = new Uint8Array(128 * 128 * 4)
  let seed = 12403
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = i % 4 === 3 ? 0 : seed >>> 24
  }
  // Store water bead height in the otherwise unused alpha channel.
  for (let k = 0; k < 60; k++) {
    const x = data[k * 4] >> 1,
      y = data[k * 4 + 1] >> 1,
      r = 0.95 + data[k * 4 + 2] / 119
    for (let i = -3; i <= 3; i++)
      for (let j = -4; j <= 4; j++) {
        const at = 4 * (((y + j) & 127) * 128 + ((x + i) & 127)) + 3
        const dome = Math.max(0, 1 - (i * i + j * j * 0.74) / (r * r))
        data[at] = Math.max(data[at], Math.round(255 * Math.sqrt(dome)))
      }
  }
  const tex = new T.DataTexture(data, 128, 128)
  tex.wrapT = tex.wrapS = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function prybarMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain() },
      wrist: { value: wrist },
      elbow: { value: new T.Matrix3() },
      light: { value: new T.Vector3() },
      opacity: { value: 1 },
    },
    transparent: true,

    vertexShader: `
      attribute vec4 finish;
      uniform vec3 wrist;
      uniform mat3 elbow;
      varying vec3 N,V,surface;
      varying vec2 st;
      varying float h;
      void main() {
        vec3 p=mix(position, wrist + elbow*(position-wrist), finish.w);
        vec4 view=modelViewMatrix*vec4(p,1.);
        V=-view.xyz;
        N=normalMatrix*mix(normal,elbow*normal,finish.w);
        surface=finish.xyz;
        st=uv;
        h=position.y;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader: `
      varying vec3 N,V,surface;
      varying vec2 st;
      varying float h;
      uniform sampler2D grain;
      uniform vec3 light;
      uniform float opacity;
      float sat(float v){return clamp(v,0.,1.);}
      void main(){
        vec3 n=normalize(N);
        vec3 view=normalize(V);
        float kind=surface.x;
        float ao=surface.y;
        vec4 dirt=texture2D(grain,st*.011);
        vec4 fleck=texture2D(grain,st*.043);
        vec4 grit=texture2D(grain,st*.117);
        vec4 fine=texture2D(grain,st*.26);
        float patina=mix(dirt.r,fleck.g,.42);
        float sparkle=(grit.r+fine.b-1.);
        float finish=.15;
        float ground=0.;
        float rough=.38;
        vec3 base;
        if(kind<.5) {
          float score=texture2D(grain,st*vec2(.075,.0053)).b;
          float a=2.28-abs(2.28-abs(st.x));
          float arris=1.-smoothstep(.01,.093,min(abs(a-.89),abs(a-1.5)));
          float damage=surface.z+.31*arris+.37*(1.-score)+.68*fleck.r+.51*dirt.g+.52*grit.g;
          float chip=smoothstep(1.39,1.53,damage);
          float raw=smoothstep(1.51,1.73,damage);
          float bevel=smoothstep(1.02,1.45,surface.z);
          vec3 paint=vec3(.54,.115,.067)*(.65+.69*patina);
          vec3 ferric=vec3(.171,.104,.062)*(.51+patina);
          vec3 metal=mix(vec3(.126,.159,.185),vec3(.47,.545,.605),.51*bevel+.30*score+.19*fleck.b);
          base=mix(mix(paint,ferric,chip),metal,raw);
          base+=vec3(.092,.117,.144)*bevel;
          ground=smoothstep(1.,1.23,surface.z)*(1.-smoothstep(28.3,31.2,h))+
            (.23+.77*score)*arris;
          finish=mix(.47,.18,chip)+raw*(.68+.28*bevel);
          rough=.41-.19*raw;
          ao*=.57+.43*smoothstep(9.,13.,abs(h));
        } else if(kind<1.5) {
          base=mix(vec3(.218,.149,.085),vec3(.669,.575,.431),patina);
          float weave=sin(st.y*40.)*cos(st.x*24.);
          base*=.97+.22*weave;
          ao*=.31+.69*smoothstep(3.8,6.8,abs(h));
        } else if(kind<3.5) {
          base=kind<2.5?vec3(.351,.286,.262):vec3(.413,.331,.315);
          base*=.82+.28*patina+.115*fleck.r;
          finish=kind<2.5?.348:.416;
          rough=.36;
        } else {
          float rib=.5+.5*cos(st.x*13.3);
          base=kind<4.5?vec3(.154,.165,.171)*(.34+.74*rib):vec3(.113,.134,.118);
          if(kind>4.5) {
            float thread=step(.2,fract(st.x*2.4))*(1.-smoothstep(.04,.14,min(abs(st.y-1.35),abs(st.y-3.82))));
            base+=vec3(.094,.074,.053)*thread;
          }
          base*=.69+.53*patina;
          finish=.17;
        }
        // Cool window light on the rain side, warm spill from the apartment
        // on the bevels. Long reflections keep the steel legible in shadow.
        float wet=smoothstep(.16,.71,grit.a);
        vec2 slope=vec2(dFdx(grit.a),dFdy(grit.a));
        vec3 bump=(fleck.rgb+grit.rgb+fine.rgb-1.5);
        n=normalize(n+bump*.082-vec3(slope,0.)*.96*wet);
        vec3 reflection=reflect(-view,n);
        vec3 rain=vec3(.48,.716,1.);
        vec3 room=vec3(1.,.811,.58);
        vec3 sky=vec3(-.825,.455,.34);
        vec3 door=vec3(.786,.59,-.19);
        float rim=1.-sat(dot(n,view));
        vec3 diffuse=vec3(.212,.202,.23)+rain*.63*sat(dot(n,sky))
           +room*.42*sat(dot(n,door))+.21*sat(n.y+.33*n.z);
        float window=1.-smoothstep(.06,rough+.29,abs(reflection.x+.79));
        float tungsten=1.-smoothstep(.03,rough+.14,abs(reflection.x-.9));
        vec3 spec=rain*window*(.11+.28*sat(reflection.y+.34))+
                  room*tungsten*(.115+.29*sat(reflection.y+.15))+
                  vec3(.74,.901,1.)*.42*pow(sat(reflection.y),15.);
        spec+=rim*rim*(rain*.31+room*.058);
        spec+=rain*.45*pow(sat(dot(n,vec3(-.42,.87,.257))),16.);
        spec+=rain*.294*pow(sat(dot(n,vec3(-.301,.748,.591))),29.);
        spec+=rain*1.16*wet*sat(dot(slope,vec2(.67,-.56)));
        spec+=vec3(.72,.847,.98)*ground*(.124+fleck.b*.12);
        spec*=finish*(.79+sparkle*.58+wet*1.02);
        vec3 col=(base*diffuse*(.99+sparkle*.119-.14*wet)+spec)*ao;
        col*=light.x*mix(vec3(.77,.864,1.),vec3(1.),light.y)+light.z*vec3(.73,1.16,1.7);
        gl_FragColor=vec4(col,opacity);
      }
    `,
  })
}
