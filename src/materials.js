import fabric from './maps/fabric.webp'
import relics from './maps/relics.webp'
import wall from './maps/wall.webp'
import surfaces from './maps/surfaces.webp'
import flats from './maps/flats.webp'
import * as THREE from 'three'
import moveShader from './move.frag?raw'
import vertexShader from './light.vert?raw'
import fullShader from './light.frag?raw'
import teamShader from './render/team.glsl?raw'
import occluder from './render/occluder.glsl?raw'

// A shared shader chunk avoids drift between indoor, wet-floor and low-power variants.
export function withTeamLights(fragmentShader) {
  return fragmentShader
    .replace('#include <floor_zero_team>', teamShader)
    .replace('#include <floor_zero_shadow>', occluder)
}

export const S = {
  paint: 0,
  wall: 1,
  masonry: 2,
  wood: 3,
  steel: 4,
  wet: 5,
  ground: 6,
  building: 7,
  light: 8,
  glass: 9,
  plain: 10,
  ink: 11,
  ghost: 12,
}

// All light math uses display-referred RGB, including the reflection buffer.
export async function materials() {
  const loader = new THREE.TextureLoader()
  const textures = await Promise.all(
    [wall, surfaces, flats, fabric, relics].map(async (url) => {
      const tex = await loader.loadAsync(url)
      tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping
      tex.anisotropy = 1
      return { value: tex }
    }),
  )
  const track = contactMap()
  track.format = THREE.RedFormat
  const uniforms = {
    plaster: textures[0],
    fabric: textures[3],
    relics: textures[4],
    flareLight: { value: 0 },
    fadeDark: { value: 1 },
    exposure: { value: 1 },
    omen: { value: 0 },
    pressure: { value: 0 },
    drape: { value: 0 },
    wrongDoor: { value: 0 },
    courtyard: { value: new THREE.Vector4(0, 0, 0, 0) },
    tapeOn: { value: 0 },
    tape: { value: null },
    viewport: { value: 800 },
    finishes: textures[1],
    facade: textures[2],
    grime: { value: makeNoise() },
    signage: { value: labels() },
    track: { value: track },
    clock: { value: 0 },
    bulb: { value: 1 },
    flash: { value: 0 },
    lightOn: { value: 1 },
    teamCount: { value: 0 },
    teamOrigins: { value: Array.from({ length: 3 }, () => new THREE.Vector3()) },
    teamBeams: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) },
    torchDir: { value: new THREE.Vector3() },
    eye: { value: new THREE.Vector3() },
    mirror: { value: null },
    mirrorVP: { value: new THREE.Matrix4() },
    casting: { value: 0 },
    casterVP: { value: new THREE.Matrix4() },
    casterDepth: { value: null },
  }
  const mat = (defines = {}, fragmentShader = fullShader) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader: withTeamLights(fragmentShader),
      uniforms,
      defines,
    })
  return {
    uniforms,
    surface: mat(),
    floor: mat({ FLOOR: 1 }),
    quick: mat({}, moveShader),
    quickFloor: mat({ FLOOR: 1 }, moveShader),
  }
}

export function paper(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  paint(c)
  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 2
  return tex
}

function makeNoise() {
  const tex = paper(512, 512, (c) => {
    const p = c.createImageData(512, 512)
    for (let i = 0; i < p.data.length; i += 4) {
      for (let k = 0; k < 3; k++) p.data[i + k] = Math.random() * 256
      p.data[i + 3] = 255
    }
    c.putImageData(p, 0, 0)
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

// Each drawing occupies its own cell in one atlas to keep all the signs in the static batch.
function labels() {
  return paper(1024, 1024, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
      c.beginPath()
      c.rect(0, 0, 256, 256)
      c.clip()
      if (i < 8) {
        c.fillStyle = '#e2decb'
        c.fillRect(0, 0, 256, 256)
        c.strokeStyle = c.fillStyle = '#132846'
        c.lineWidth = 9
        c.strokeRect(6, 9, 244, 238)
        c.font = 'bold 166px Georgia,serif'
        c.scale(1, 1.35)
        c.fillText(408 - i, 128, 102, 213)
      } else if (i < 12) {
        c.fillStyle = ['#bb4334', '#c54029', '#c1331d', '#b53726'][i - 8]
        c.fillRect(0, 0, 256, 256)
        c.fillStyle = '#180e0b'
        const word = ['福', '萬事如意', '出入平安', '春'][i - 8]
        c.translate(128, 128)
        if (word.length === 1) c.rotate(Math.PI / 4)
        c.scale(1, 1 / word.length)
        c.font = 'bold 175px "Kaiti SC","KaiTi","Noto Serif CJK SC",serif'
        for (let j = 0; j < word.length; j++) c.fillText(word[j], 0, (j - (word.length - 1) / 2) * 243 + 10)
      } else if (i === 12) {
        c.fillStyle = '#cfccbb'
        c.fillRect(0, 0, 256, 256)
        c.fillStyle = '#292829'
        c.fillRect(36, 66, 184, 46)
        c.font = 'bold 36px monospace'
        c.fillText('DD 862', 128, 37)
        c.fillText('220 V', 128, 188)
        c.fillStyle = '#efe9d8'
        c.fillText('021365', 128, 91)
        c.fillStyle = '#443934'
        c.fillRect(25, 136, 206, 9)
        c.fillRect(36, 225, 184, 3)
      } else if (i === 13) {
        c.fillStyle = '#9a3430'
        c.fillRect(0, 0, 256, 256)
        c.fillStyle = '#eed7a9'
        c.font = 'bold 150px sans-serif'
        c.fillText('4', 128, 138)
      } else {
        c.fillStyle = '#a69570'
        c.fillRect(0, 0, 256, 256)
        c.fillStyle = '#28262a'
        c.font = 'bold 43px serif'
        c.fillText(i === 14 ? '停水通知' : '寻人启事', 128, 37)
        c.fillRect(15, 62, 226, 2)
        c.font = '16px serif'
        const lines =
          i === 14
            ? [
                '因四楼水管检修，本楼自',
                '今晚十一点起临时停水。',
                '请各户住户提前备水。',
                '若夜间仍听见滴水声，',
                '请勿擅自打开水表箱。',
                '后勤科',
              ]
            : [
                '本楼住户陈某于七月十五日',
                '深夜在四楼走廊失去联系。',
                '身穿深色外套，手持电筒。',
                '知情者请到值班室登记。',
                '若在楼道里见到他，',
                '请先看看他有没有影子。',
              ]
        lines.forEach((line, j) => c.fillText(line, 128, 87 + j * 27, 224))
      }
      c.restore()
    }
  })
}

// White = fully exposed. The baked footprints also reduce the wet-floor specular.
function contactMap() {
  return paper(384, 4096, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 384, 4096)
    c.translate(192, (4096 * 20) / 28)
    c.scale(128, 4096 / 28)
    function shadow(x, z, w, h, amount) {
      c.save()
      c.translate(x, z)
      c.scale(w, h)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, 'rgba(0,0,0,' + amount + ')')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (const [x, z, w, h] of [
      [-0.96, -1.48, 0.51, 1.61],
      [-1, -3.83, 0.44, 0.73],
      [-0.95, -15.2, 0.51, 0.7],
      [-1, 4.82, 0.46, 0.68],
      [-1, -3.15, 0.33, 0.44],
      [-0.94, -5.55, 0.62, 0.66],
      [-1, -7.1, 0.6, 0.62],
      [-1, -14, 0.55, 0.79],
      [-1, -11.3, 0.52, 0.88],
      [0.96, 2.1, 0.48, 0.53],
      [-1, 3.95, 0.46, 0.6],
      [0.92, -2.26, 0.35, 0.26],
      [0.84, -2.02, 0.31, 0.23],
    ])
      shadow(x, z, w, h, 0.86)
    for (let i = -4; i <= 28; i++) {
      let s = i % 2 === 0 ? 1 : -1
      const x = 0.25 + s * 0.1 + Math.sin(i * 0.58) * 0.09 + 0.22 * Math.cos((i - 4) * 0.31)
      const z = -i * 0.55
      c.save()
      c.translate(x, z)
      c.rotate(s * 0.15 + 0.1 * Math.sin(i))
      c.scale(s, 1)
      c.fillStyle = 'rgba(15,7,3,' + (0.65 + 0.16 * Math.cos(i * 7)) + ')'
      function oval(x, y, w, h, r = 0) {
        c.beginPath()
        c.ellipse(x, y, w, h, r, 0, Math.PI * 2)
        c.fill()
      }
      oval(0, 0.065, 0.036, 0.053)
      oval(0.018, 0, 0.02, 0.058, 0.09)
      oval(0, -0.055, 0.049, 0.054, -0.25)
      for (let k = 0; k < 5; k++)
        oval(-0.036 + k * 0.02, -0.122 + 0.002 * k * k, 0.013 - 0.0015 * k, 0.018 - 0.002 * k)
      c.restore()
    }
  })
}
