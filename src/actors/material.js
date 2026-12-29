import * as T from 'three'

// Start decoding the atlases before an apparition is due. Bind each
// close-up portrait on demand. Release GPU storage with the last rig.
const peopleURL = new URL('./people.webp', import.meta.url).href
const portraitURL = new URL('./silk.webp', import.meta.url).href
const wardURL = new URL('./patient.webp', import.meta.url).href
let people,
  portrait,
  wardPortrait,
  count = 0,
  veils = 0,
  patients = 0

function skin(url) {
  const tex = new T.TextureLoader().load(url)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 2
  return tex
}

export function warmFaces() {
  people ??= skin(peopleURL)
  portrait ??= skin(portraitURL)
}

export function warmWard() {
  wardPortrait ??= skin(wardURL)
}

// Keep the same single skinned draw for dry canvas, wet hair, eyes and
// teeth. Derivatives of the filtered albedo provide a small-scale relief
// without repeatedly sampling the atlas for specular and height maps.
export function appearance(type, security) {
  warmFaces()
  const cold = type === 'drowned'
  const patient = type === 'patient'
  const bride = type === 'bride'
  const mapped = bride || patient
  count++
  if (bride) veils++
  if (patient) {
    warmWard()
    patients++
  }
  const mat = new T.MeshPhongMaterial({
    map: people,
    vertexColors: true,
    side: T.DoubleSide,
    specular: cold ? 0x6f797c : bride ? 0x746964 : 0x594f4a,
    shininess: cold ? 48 : 55,
  })
  const response = { value: new T.Vector2(1, 0) }
  mat.customProgramCacheKey = () => 'patina-' + (patient ? 'ward' : Number(bride)) + '-' + Number(security)
  mat.onBeforeCompile = (shader) => {
    if (mapped) shader.uniforms.portrait = { value: patient ? wardPortrait : portrait }
    shader.uniforms.response = response
    // Project the skin tile along the temples in the bind pose. Its texture
    // then follows the jaw without smearing the edge of the front portrait.
    const skinVarying = mapped ? '' : 'varying vec2 skinUv;\n'
    const projectSkin = mapped
      ? ''
      : 'skinUv=clamp(vec2(.17 + position.z*.66 + position.x*.26,.166 + (position.y-1.533)*.68),.01,.32);'
    shader.vertexShader =
      skinVarying +
      'attribute vec4 patina;varying vec4 finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfinish=patina;' + projectSkin,
      )
    const map = mapped
      ? 'finish.b > .5 ? texture2D(portrait,vMapUv) : texture2D(map,vMapUv)'
      : 'texture2D(map,vMapUv)'
    shader.fragmentShader =
      skinVarying +
      'varying vec4 finish; uniform vec2 response;\n' +
      (mapped ? 'uniform sampler2D portrait;\n' : '') +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `vec4 pigment = ${map};
          ${mapped ? '' : 'if(finish.b>0.) pigment=mix(pigment,texture2D(map,skinUv),finish.b);'}
          ${
            patient
              ? `if(finish.b>.5) {
             vec2 delta=vec2(abs(vMapUv.x-.5)-.25,vMapUv.y-.736);
             pigment.rgb*=.26+.74*smoothstep(.051,.083,length(delta));
             totalEmissiveRadiance+=vec3(1.15,1.32,1.26)*(1.-smoothstep(.0028,.0063,length(delta+vec2(.009,-.004))));
          } else if(finish.a>.55) {
             float thread = smoothstep(.265,.388,abs(fract(vMapUv.x*107.)-.5));
             pigment.rgb *= mix(vec3(1.),vec3(.16,.39,.51),thread);
          }`
              : ''
          }
          diffuseColor *= pigment;`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `float wet = finish.r * (255. / 42.);
          float pigmentY = dot(pigment.rgb,vec3(.26,.62,.12));
          float specularStrength = wet * (.037 + .30 * min(.68,pigmentY));
          totalEmissiveRadiance += diffuseColor.rgb * (finish.g * 3.);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 vx = normalize(dFdx(vViewPosition));
          vec3 vy = normalize(dFdy(vViewPosition));
          float relief = sqrt(max(.0001,pigmentY));
          vec3 gradient = (vx*dFdx(relief) + vy*dFdy(relief));
          normal = normalize(normal + (.26-.14*finish.b) * (gradient-normal*dot(gradient,normal)));
          float fresnel = 1. - abs(dot(normal, normalize(vViewPosition)));
          specularStrength *= 1. + .77*fresnel;
          totalEmissiveRadiance += fresnel*fresnel * (.016 + .022*finish.a) *
             mix(vec3(.26,.42,.52), vec3(.6,.32,.14),finish.a) * min(wet,1.);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `// Soften the torch hotspot at arm's length without lifting the blacks.
          float nearEye = 1. - smoothstep(.12,1.24,length(vViewPosition));
          outgoingLight *= response.x * mix(vec3(1.),vec3(.181,.225,.269),nearEye);
          outgoingLight += diffuseColor.rgb * nearEye * vec3(.061,.1,.17);
          float top=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          if(top>.62) outgoingLight *= (.62 + .38*(1.-exp(-2.63*(top-.62))))/top;
          if (response.y>0.) {
            float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
            if(noise<response.y) discard;
          }
          #include <opaque_fragment>`,
        )
    if (security) {
      // The CRT renders into a linear texture and samples it in display space.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(.61));',
      )
    }
  }
  mat.addEventListener('dispose', () => {
    if (--count === 0) people.dispose()
    if (bride && --veils === 0) portrait.dispose()
    if (patient && --patients === 0) wardPortrait.dispose()
  })
  return { mat, response: response.value }
}
