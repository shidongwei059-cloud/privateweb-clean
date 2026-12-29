import * as T from 'three'
import { paper } from '../materials.js'
import { free, clear } from '../game/world.js'

// Place the track at the *time of the event*. Looking away, walking or
// another investigator entering the room must not make the marks follow you.
export function trackFor(echo) {
  let longest = []
  const { room } = echo
  for (const turn of [0, -0.31, 0.31, -0.68, 0.68, -1.2, 1.2, -1.75, 1.75, Math.PI]) {
    const yaw = echo.yaw + turn,
      c = Math.cos(yaw),
      b = Math.sin(yaw)
    const path = []
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1,
        d = 0.69 + i * 0.477
      const x = echo.x - b * d + side * c * 0.082,
        z = echo.z - c * d - side * b * 0.082
      if (!free(room, x, z, 0.082) || !clear(room, echo, { x, z }, 0.042, true)) break
      path.push({ x, z, yaw: yaw + Math.PI - side * 0.11, side })
    }
    if (path.length > longest.length) longest = path
    if (path.length === 6) break
  }
  return longest.reverse()
}

function moisture() {
  return paper(128, 224, (c) => {
    c.fillStyle = '#f3fcff'
    c.shadowColor = '#a7bdc8'
    c.shadowBlur = 8
    function print(x, y, w, h, a = 0) {
      c.beginPath()
      c.ellipse(x, y, w, h, a, 0, Math.PI * 2)
      c.fill()
    }
    print(60, 176, 21, 28, -0.18)
    print(66, 68, 36, 32, 0.34)
    print(83, 111, 13, 47, 0.235)
    for (let i = 0; i < 5; i++) print(37 + 15 * i, 21 + i * i * 1.25, 10 - i, 12 - i, -0.2)
    c.globalAlpha = 0.45
    for (let i = 0; i < 89; i++) print(65 + Math.sin(i * 2.9) * 56, 14 + i * 2.21, 1.4, 1.35)
    const image = c.getImageData(0, 0, 128, 224),
      source = image.data.slice()
    for (let y = 0; y < 224; y++)
      for (let x = 0; x < 128; x++) {
        const j = (y * 128 + x) * 4 + 3
        const dx = Math.round(Math.sin(x * 0.4 - y * 0.31) * 1.8 + Math.random() * 6 - 3)
        const dy = Math.round(Math.cos(y * 0.48 + x * 0.23) * 1.6 + Math.random() * 7 - 3.5)
        const a = source[j + 4 * (dx + 128 * dy)] || 0
        const grain = 0.48 + Math.random() * 0.65 + 0.16 * Math.sin(x * 0.18 + Math.sin(y * 0.27))
        image.data[j] = (0.6 * a + 0.4 * source[j]) * grain
      }
    c.putImageData(image, 0, 0)
  })
}

export function wetSteps() {
  const geo = new T.PlaneGeometry(0.202, 0.367)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: { shape: { value: null }, age: { value: 0 } },
    vertexShader: `varying vec2 coords;
     varying float start;
     void main(){
       coords=uv;
       if((gl_InstanceID%2)==1)coords.x=1.-coords.x;
       start=.374*float(gl_InstanceID);
       gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
     }`,
    fragmentShader: `uniform sampler2D shape;
     uniform float age;
     varying float start;
     varying vec2 coords;
     void main(){
       float a=age-start;
       float fill=smoothstep(0.,.136,a)*(1.-smoothstep(4.2,6.8,a));
       float spot=texture2D(shape,coords).a;
       float edge=max(0.,texture2D(shape,coords+vec2(.019,.011)).a-spot);
       gl_FragColor=vec4(vec3(.016,.029,.025)+vec3(.24,.32,.38)*edge,fill*min(.7,spot*.73+.72*edge));
     }`,
  })
  const feet = new T.InstancedMesh(geo, mat, 6)
  feet.frustumCulled = false
  const matrix = new T.Matrix4()
  let key = ''
  return function draw(scene, room, state) {
    const echo = state?.echo,
      age = echo ? state.time - echo.start : 100
    if (echo?.key !== 'prints' || echo.room !== room || age >= 8.8) {
      if (feet.parent) feet.removeFromParent()
      key = ''
      return
    }
    const current = room + ':' + echo.start
    if (key !== current) {
      mat.uniforms.shape.value ??= moisture()
      const points = trackFor(echo)
      feet.count = points.length
      for (const [i, p] of points.entries()) {
        matrix.makeRotationFromEuler(new T.Euler(-Math.PI / 2, p.yaw, 0, 'YXZ'))
        matrix.setPosition(p.x, 0.006, p.z)
        feet.setMatrixAt(i, matrix)
      }
      feet.instanceMatrix.needsUpdate = true
      scene.add(feet)
      key = current
    }
    mat.uniforms.age.value = age
  }
}
