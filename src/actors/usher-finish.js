import { SRGBColorSpace, TextureLoader } from 'three'
import { appearance } from './material.js'
import { clamp, lerp } from './rig.js'

// The three tickets, armband and badges all come from the same print run.
// Leave the alpha around the edges of the punched paper in the lookup.
const prints = [
  [0, 0, 1152, 352],
  [0, 352, 1152, 704],
  [0, 704, 1152, 1056],
  [13, 1065, 759, 1310],
  [783, 1076, 1137, 1200],
  [783, 1221, 1137, 1306],
]

export function print(p, id) {
  const [left, top, right, bottom] = prints[id]
  p.u = lerp(left, right, clamp(p.u, 0, 1)) / 1152
  p.v = lerp(top, bottom, clamp(p.v, 0, 1)) / 1320
  p.cotton = true
}

let portrait,
  paper,
  readers = 0
function load(url) {
  const tex = new TextureLoader().load(url.href)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 2
  return tex
}

export function warmUsher() {
  portrait ??= load(new URL('./usher.webp', import.meta.url))
  paper ??= load(new URL('./usher-tickets.webp', import.meta.url))
}

export function finish() {
  warmUsher()
  const actor = appearance('drowned')
  const mat = actor.mat
  const arrest = { value: 0 },
    bite = { value: 0 }
  readers++
  const patina = mat.onBeforeCompile
  mat.customProgramCacheKey = () => 'patina-usher'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.arrest = arrest
    shader.uniforms.bite = bite
    shader.uniforms.face = { value: portrait }
    shader.uniforms.printRun = { value: paper }
    // Patch the atlas sample before the common skin shader installs its
    // lighting, wet specular relief, beam falloff and dissolve response.
    shader.vertexShader =
      'varying vec2 temple;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         temple=clamp(vec2(.174 + position.z*.98 + position.x*.42,
                           .154 + (position.y-1.845)*1.32),.01,.32);`,
      )
    shader.fragmentShader =
      'varying vec2 temple; uniform sampler2D face, printRun; uniform float arrest, bite;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `vec4 pigment;
         if (finish.b < .5) {
           pigment = texture2D(map, vMapUv);
           if (vMapUv.x > .333 && vMapUv.x < .667 && vMapUv.y < .333) {
             vec2 fibre = vec2(.408,.068) + abs(fract(vMapUv * 18.) - .5) * .376;
             vec3 grain = texture2D(map,fibre).rgb;
             pigment.rgb *= .74 + min(grain,vec3(.28)) * 2.26;
           }
         }
         else if (finish.a > .5) {
           pigment = texture2D(printRun, vMapUv);
           if (pigment.a < .48) discard;
           if (arrest > 0. && vMapUv.y > .201) {
             float edge = 1. - smoothstep(.45,.995,texture2D(printRun,vMapUv,1.47).a);
             pigment.rgb *= 1. - vec3(.18,.47,.53) * arrest;
             totalEmissiveRadiance += vec3(.57,.073,.009) * edge * arrest;
           }
         } else {
           pigment = texture2D(face, vMapUv);
           float edge = smoothstep(.446,.498, max(abs(vMapUv.x-.5),abs(vMapUv.y-.5)));
           if (edge > 0.) {
             pigment.rgb = mix(pigment.rgb,texture2D(map,temple).rgb * vec3(1.13,1.17,1.14),edge);
           }
         }
         diffuseColor *= pigment;`,
      )
    // A moving glint along the ridges of the lips, knuckles and teeth
    // preserves their form at contact when the player has killed the beam.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `if (bite > 0.) {
       float sideLight = max(0.,dot(normal,vec3(-.76,.24,.596)));
       vec3 halfLight = normalize(vec3(-.76,.24,.596)+normalize(vViewPosition));
       float glint = pow(max(0.,dot(normal,halfLight)),42.)*finish.r;
       totalEmissiveRadiance += bite * vec3(.82,1.06,1.49) *
          (diffuseColor.rgb * sideLight + glint * .41);
       }`,
    )
    patina(shader)
  }
  mat.addEventListener('dispose', () => {
    if (--readers === 0) {
      portrait.dispose()
      paper.dispose()
    }
  })
  return { ...actor, arrest, bite }
}
