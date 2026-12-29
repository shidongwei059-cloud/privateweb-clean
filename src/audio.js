import { dreadRate, dreadVoice } from './actors/dread-sound.js'

// Rain transmission, wind resonance and level, motor Hz and level,
// reflection level, wall low-pass cutoff, then incidental noises.
const spaces = {
  foyer: [0.56, 321, 0.094, 53, 0.0025, 0.82, 2020, ['drip', 'paper', 'punching']],
  cinema: [0.16, 194, 0.072, 68, 0.005, 1.64, 1850, ['seats', 'cloth', 'punching']],
  wings: [0.33, 586, 0.047, 112, 0.003, 0.51, 970, ['cloth', 'paper', 'knock']],
  booth: [0.12, 432, 0.083, 57, 0.013, 0.56, 1410, ['switch', 'radio', 'filmrun']],
  hall: [0.87, 216, 0.14, 91, 0.004, 0.81, 2420, ['knock', 'drip', 'lights']],
  home: [0.35, 371, 0.057, 50, 0.007, 0.41, 1090, ['tick', 'knock', 'television']],
  office: [0.23, 655, 0.051, 100, 0.009, 0.52, 1480, ['television', 'radio', 'switch']],
  ward: [0.41, 243, 0.072, 98, 0.012, 0.94, 2720, ['curtain', 'lights', 'drip']],
  wedding: [0.25, 147, 0.074, 56, 0.002, 1.08, 1300, ['curtain', 'hush', 'knock']],
  laundry: [0.29, 293, 0.102, 79, 0.014, 0.99, 2860, ['valve', 'drip', 'lights']],
  archive: [0.18, 871, 0.041, 50, 0.009, 0.36, 875, ['paper', 'radio', 'tick']],
  zero: [0.11, 122, 0.174, 59, 0.019, 1.53, 3090, ['drip', 'knock', 'surge']],
  refuge: [0.53, 173, 0.127, 70, 0.012, 1.17, 1120, ['drip', 'curtain', 'knock']],
}
const random = (lo, hi) => lo + Math.random() * (hi - lo)
const clamp = (x, lo = 0, hi = 1) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo)
const closeCues = ['intake', 'gasp', 'shriek']
const threatCues = new Set(['monster', 'bride', 'lunge', 'omen', 'repel'])

// Grating and threshold dimensions follow the floor geometry in src/rooms.
function surface(room, { x = 0, z = 0 } = {}) {
  if (room === 'foyer') return z > 3.84 ? 'damp' : 'tile'
  if (room === 'wings' || room === 'cinema') return 'wood'
  if (room === 'booth') return z > 2.7 ? 'tile' : 'grate'
  if (room === 'refuge') return 'water'
  if (room === 'zero') {
    if (Math.abs(Math.abs(x) - 2.239) < 0.186 && z > -12.52) return 'grate'
    return 'water'
  }
  if (room === 'laundry') {
    if (
      (Math.abs(x - 3.219) < 0.214 && Math.abs(z + 0.196) < 1.724) ||
      (Math.abs(x + 3.009) < 0.161 && Math.abs(z - 1.31) < 1.888) ||
      (Math.abs(x - 1.311) < 0.31 && Math.abs(z + 2.577) < 0.311)
    )
      return 'grate'
    return 'damp'
  }
  if (room === 'home' && Math.abs(x - 1.46) < 0.715 && Math.abs(z + 0.82) < 0.15) return 'wood'
  if (room === 'home' || room === 'office') return 'tile'
  if (room === 'hall' || room === 'ward') return 'damp'
  return 'stone'
}

export function createAudio(spatialCue) {
  let ctx, master, mix, room, noise, weather, outside, direction, veil
  let motor, machine, breeze, air, strain, wet, background, lastDetail
  let surroundings, threats, gateNoise, gatePan, gateTone
  const walls = []
  const tracking = new Set()
  const targets = new WeakMap()
  let nextAir = 0,
    quietUntil = 0
  let muted = false,
    volumeLevel = 1,
    exposure = 0.65,
    side = -1,
    foot = 1,
    nextUpdate = 0
  let nextBeat = 0,
    nextBreath = 0,
    nextIncident = 0,
    lastThunder = -10
  let active = 0
  const state = { room: 'hall', danger: 0, health: 100, hidden: false, running: false, paused: false }

  function connect(node, dest) {
    node.connect(dest)
    return node
  }
  function gain(dest, amount) {
    const node = connect(ctx.createGain(), dest)
    node.gain.value = amount
    return node
  }
  function stereo(dest, amount) {
    const node = connect(ctx.createStereoPanner(), dest)
    node.pan.value = clamp(amount, -1, 1)
    return node
  }
  function filter(dest, type, hz, q = 0.65) {
    const node = connect(ctx.createBiquadFilter(), dest)
    node.type = type
    node.frequency.value = hz
    node.Q.value = q
    return node
  }
  function loop(dest, buffer, rate = 1) {
    const src = connect(ctx.createBufferSource(), dest)
    src.buffer = buffer
    src.loop = true
    src.playbackRate.value = rate
    src.start(0, Math.random() * buffer.duration)
    return src
  }
  function oscillator(dest, hz, type = 'sine') {
    const src = connect(ctx.createOscillator(), dest)
    src.type = type
    src.frequency.value = hz
    src.start()
    return src
  }

  // Bake aperiodic rain impacts. Metal strikes excite the roof's two strongest modes.
  function eaves() {
    const rate = 24000
    const buffer = ctx.createBuffer(1, 8 * rate, rate)
    const data = buffer.getChannelData(0)
    const grains = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = random(-0.075, 0.075)
    for (let n = 0; n < 1600; n++) {
      const pos = Math.floor(Math.random() * data.length)
      const metal = Math.random() < 0.04
      const pitch = (Math.PI * 2 * random(590, 1430)) / rate
      const amp = metal ? random(0.13, 0.32) : random(0.025, 0.19)
      const decay = Math.exp(-1 / random(30, 115))
      const ring = Math.exp(-1 / random(200, 490))
      let splash = amp,
        body = amp * 0.55
      for (let j = 0; j < (metal ? 2400 : 500); j++) {
        const phase = j * pitch
        let sample = splash * grains[(n * 73 + j) % grains.length]
        if (metal) sample += body * (Math.sin(phase) + 0.4 * Math.sin(phase * 2.31))
        data[(pos + j) % data.length] += sample
        splash *= decay
        body *= ring
      }
    }
    return buffer
  }

  // A two second loop of a 24 fps intermittent movement. Each frame has
  // the pull-down, then the lighter register pin seating against the film.
  function projector() {
    const rate = 24000,
      b = ctx.createBuffer(1, rate * 2, rate),
      out = b.getChannelData(0)
    for (let n = 0; n < 48; n++) {
      const start = n * 1000 + Math.floor(random(0, 20))
      const stress = random(0.78, 1.16) * (n % 8 === 3 ? 1.32 : 1)
      for (let i = 0; i < 915; i++) {
        const hd = i / rate,
          snap = i - 307
        const strike = (Math.sin(hd * 2940) + random(-0.9, 0.9)) * Math.exp(-i / 83)
        const pin = snap <= 0 ? 0 : (Math.sin(snap * 0.31) + random(-0.7, 0.7)) * Math.exp(-snap / 46)
        out[start + i] += 0.28 * stress * (strike + pin * 0.56) + random(-0.035, 0.035)
      }
    }
    return b
  }
  function ambience() {
    noise = ctx.createBuffer(1, 24000 * 4, 24000)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)

    // Both sides of the room carry rain. Only the open side gets direct metal impacts.
    surroundings = gain(mix, 1)
    background = gain(surroundings, 1)
    weather = gain(background, 0.64)
    for (const p of [-0.82, 0.82]) {
      const bed = gain(stereo(weather, p), 0.056)
      loop(filter(bed, 'bandpass', 840, 0.54), noise, 1 + 0.063 * p)
    }
    direction = stereo(weather, side * 0.66)
    outside = gain(direction, 0.04 + 0.25 * exposure)
    veil = filter(outside, 'lowpass', 4200, -3)
    // Two asynchronous roof sections drift apart under the same gust.
    const roof = eaves()
    const drift = oscillator(gain(veil.frequency, 157), 0.067)
    for (const speed of [0.897, 1.071]) {
      const layer = loop(gain(veil, 0.67), roof, speed)
      drift.connect(gain(layer.playbackRate, speed < 1 ? 0.029 : -0.041))
    }
    loop(filter(gain(veil, 0.21), 'bandpass', 2350, 0.75), noise, 0.956)

    // Slow gusts, an air duct and one transformer under changing mechanical load.
    air = gain(background, 0.13)
    breeze = filter(air, 'bandpass', 185, 0.94)
    loop(breeze, noise, 0.866)
    oscillator(gain(breeze.frequency, 26), 0.079)
    machine = gain(background, 0.005)
    motor = oscillator(machine, 91, 'triangle')
    oscillator(gain(motor.frequency, 0.63), 0.317)
    gatePan = stereo(background, 0)
    gateTone = filter(gatePan, 'lowpass', 1530, -3)
    gateNoise = gain(gateTone, 0)
    loop(gateNoise, projector())
    strain = gain(background, 0)
    loop(filter(strain, 'bandpass', 105, 0.64), noise, 0.681)
    loop(filter(gain(strain, 0.19), 'bandpass', 438, 1.8), noise, 1.25)

    // Uneven stereo reflections keep the direction of the original transient.
    room = gain(mix, 1)
    threats = gain(room, 1)
    wet = gain(mix, 0.93)
    for (const [p, delay, level] of [
      [-0.68, 0.047, 0.209],
      [0.72, 0.083, 0.163],
      [-0.27, 0.137, 0.073],
    ]) {
      const echo = connect(ctx.createDelay(0.25), gain(stereo(wet, p), level))
      echo.delayTime.value = delay
      const wall = filter(echo, 'lowpass', 1830, -4)
      walls.push(wall)
      room.connect(wall)
      echo.connect(gain(wall, 0.205))
    }
  }

  function target(param, value, tau = 0.12) {
    if (targets.get(param) === value) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, tau)
  }
  function level(tau = 0.031) {
    if (master) target(master.gain, muted ? 0 : 0.76 * volumeLevel, tau)
  }
  function mute(value) {
    muted = !!value
    level()
  }
  function volume(value) {
    volumeLevel = clamp(value)
    level()
  }
  function enable() {
    if (!ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      ctx = new Context()
      master = gain(ctx.destination, 0)
      // The compressor precedes the volume trim, keeping overlapping shots comfortable.
      const limiter = connect(ctx.createDynamicsCompressor(), master)
      limiter.threshold.value = -13
      limiter.knee.value = 7
      limiter.ratio.value = 6
      limiter.attack.value = 0.002
      limiter.release.value = 0.18
      mix = filter(limiter, 'highpass', 34, -3)
      ambience()
      warmVoices()
      update(exposure, side)
      environment(state)
      level(0.19)
    }
    if (ctx.state !== 'running' && !ctx.startRendering) ctx.resume().catch(() => {})
  }

  function update(outdoorAmount, pan) {
    exposure = clamp(outdoorAmount)
    side = clamp(pan, -1, 1)
    if (!ctx || ctx.currentTime < nextUpdate) return
    nextUpdate = ctx.currentTime + 0.04
    target(direction.pan, side * 0.66, 0.065)
    target(outside.gain, 0.058 + 0.197 * exposure, 0.15)
    target(veil.frequency, 830 + 5230 * exposure, 0.16)
  }

  // Source timing lives entirely on the audio clock, including echoes and toe contacts.
  function envelope(dest, time, attack, duration, amount) {
    const env = gain(dest, 0)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(Math.max(0.00002, amount), time + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    return env
  }
  function play(src, t, duration, offset = 0) {
    active++
    src.onended = () => {
      active--
    }
    if (src.buffer) src.start(t, offset)
    else src.start(t)
    src.stop(t + duration + 0.002)
  }
  function burst(dest, t, hz, q, amount, attack, duration, end = hz, type = 'bandpass') {
    const band = filter(envelope(dest, t, attack, duration, amount), type, hz, q)
    if (end !== hz) {
      band.frequency.setValueAtTime(hz, t)
      band.frequency.exponentialRampToValueAtTime(end, t + duration)
    }
    const src = connect(ctx.createBufferSource(), band)
    src.loop = true
    src.buffer = noise
    play(src, t, duration, random(0, noise.duration))
  }
  function sweep(dest, t, hz, end, amount, attack, duration, type = 'sine') {
    const src = connect(ctx.createOscillator(), envelope(dest, t, attack, duration, amount))
    src.type = type
    src.frequency.setValueAtTime(hz, t)
    src.frequency.exponentialRampToValueAtTime(end, t + duration)
    play(src, t, duration)
  }
  function impact(dest, t, hz = 125, amount = 1) {
    burst(dest, t, hz, 0.71, 0.817 * amount, 0.004, 0.33, hz * 0.76)
    burst(dest, t, hz * 4.18, 1.16, 0.192 * amount, 0.003, 0.123)
    sweep(dest, t, hz * 1.12, hz * 0.548, 0.094 * amount, 0.003, 0.291)
  }
  function latch(dest, t, amount = 1) {
    burst(dest, t, 1782, 2, 0.455 * amount, 0.001, 0.052)
    burst(dest, t + 0.029, 778, 1.36, 0.716 * amount, 0.001, 0.108)
    burst(dest, t + 0.03, 3035, 1.32, 0.213 * amount, 0.001, 0.041)
  }
  function scrape(dest, t, duration, scale = 1) {
    burst(dest, t, 448 * scale, 3.8, 0.382, 0.042, duration, 179 * scale)
    burst(dest, t + 0.052, 1696 * scale, 6.2, 0.162, 0.094, duration, 471 * scale)
    burst(dest, t + 0.124, 275 * scale, 0.7, 0.351, 0.112, duration, 493 * scale)
  }
  // Model a contact as short bursts of noise exciting damped resonances.
  // Cache a few variants per material. A step then needs only one source,
  // even for the little splashes and loose bars on a drain cover.
  const contacts = new Map()
  function imprint(material, variant) {
    const key = material + variant
    if (contacts.has(key)) return contacts.get(key)
    const rate = 24000
    const buffer = ctx.createBuffer(1, rate * 0.49, rate)
    const pcm = buffer.getChannelData(0)
    const grains = noise.getChannelData(0)
    function grain(time, hz, q, level, attack, decay) {
      // Constant-peak bandpass, driven by a different noise slice each time.
      const angle = (2 * Math.PI * hz) / rate
      const alpha = Math.sin(angle) / (2 * q)
      const b = alpha / (1 + alpha)
      const u = (2 * Math.cos(angle)) / (1 + alpha)
      const v = (1 - alpha) / (1 + alpha)
      const start = Math.round(time * rate)
      const end = Math.min(pcm.length, start + Math.ceil((attack + decay * 7) * rate))
      const offset = Math.floor(random(2, grains.length - pcm.length))
      const falloff = Math.exp(-1 / (decay * rate))
      const rise = 1 / (attack * rate)
      let y = 0,
        prev = 0,
        amp = level
      for (let i = start; i < end; i++) {
        const next = b * (grains[i + offset] - grains[i + offset - 2]) + u * y - v * prev
        const fade = (i - start) * rise
        pcm[i] += next * amp * Math.min(1, fade)
        if (fade >= 1) amp *= falloff
        prev = y
        y = next
      }
    }
    const toe = random(0.049, 0.083)
    const wet = material === 'water' || material === 'drowned'
    const tile = material === 'tile'
    // Heel load, foot roll, then the sole sliding off the floor.
    grain(0, random(94, 126), 1.17, 1.43, 0.005, 0.034)
    grain(0, tile ? 648 : 415, 1.25, wet ? 0.18 : 0.38, 0.002, 0.018)
    grain(toe, 203, 0.86, 0.71, 0.011, 0.029)
    grain(toe + 0.013, tile ? 2190 : 1180, 0.91, tile ? 0.12 : 0.079, 0.019, 0.041)
    if (material === 'grate') {
      grain(0, 397, 8, 0.92, 0.002, 0.044)
      grain(0.009, 1465, 16, 0.64, 0.001, 0.024)
      grain(toe, 761, 7, 0.39, 0.003, 0.058)
    } else if (material === 'wood') {
      grain(0, 269, 3.4, 0.88, 0.002, 0.036)
      grain(toe, 593, 4.1, 0.47, 0.01, 0.053)
    } else if (wet || material === 'damp') {
      // Spray first, then sparse droplets landing after the shoe lifts.
      const spray = wet ? 1 : 0.46
      grain(0.013, 881, 0.6, 0.19 * spray, 0.019, 0.034)
      grain(toe, 2592, 0.95, 0.154 * spray, 0.008, 0.043)
      for (let i = 0; i < (wet ? 13 : 4); i++) {
        const dt = random(0, 0.23)
        grain(toe + dt, random(962, 3912), 4, (0.21 - 0.6 * dt) * spray, 0.0009, 0.006)
      }
      if (material === 'drowned') grain(toe + 0.07, 386, 0.79, 0.42, 0.043, 0.05)
    }
    contacts.set(key, buffer)
    return buffer
  }
  function footfall(dest, t, running, drowned, point) {
    const material = drowned ? 'drowned' : surface(point?.room || state.room, point)
    const src = connect(ctx.createBufferSource(), gain(dest, random(0.72, 0.94) * (running ? 1.19 : 1)))
    src.buffer = imprint(material, Math.floor(random(0, 4)))
    const rate = random(0.92, 1.08) * (drowned ? 0.79 : running ? 1.15 : 1)
    src.playbackRate.value = rate
    play(src, t, src.buffer.duration / rate)
  }
  function step(running, p) {
    if (!ctx || muted || !volumeLevel || state.hidden || state.paused || active > 65) return
    footfall(stereo(room, (foot *= -1) * 0.15), ctx.currentTime, running, false, p)
  }
  function click() {
    cue('switch', 0.22)
  }
  function thunder() {
    if (!ctx || muted || !volumeLevel || ctx.currentTime - lastThunder < 1.41) return
    const t = (lastThunder = ctx.currentTime)
    const dest = gain(stereo(background, side * 0.33), state.room === 'hall' ? 0.64 : 0.38)
    burst(dest, t, 391, -3, 0.613, 0.062, 2.53, 145, 'lowpass')
    for (let i = 0; i < 5; i++) {
      const start = t + i * random(0.47, 0.8)
      burst(dest, start, random(85, 148), 0.72, 1.81 - i * 0.246, random(0.12, 0.4), 4.61, 62)
    }
  }

  function heartbeat(t, stress) {
    const dest = gain(surroundings, stress * (state.hidden ? 0.93 : 0.78))
    sweep(dest, t, 96, 47, 0.156, 0.017, 0.314)
    burst(dest, t, 105, 0.73, 0.625, 0.022, 0.296)
    sweep(dest, t + 0.138, 123, 58, 0.119, 0.009, 0.278)
    burst(dest, t + 0.141, 163, 0.59, 0.358, 0.012, 0.233)
  }
  function respiration(dest, t, effort = 0) {
    const duration = 1.38 - 0.59 * effort
    burst(dest, t, 409, 1.43, 0.132, 0.126, duration, 768)
    burst(dest, t + 0.029, 1589, 1.88, 0.067, 0.118, 0.609, 2321)
    burst(dest, t + 0.268, 570, 0.991, 0.161, 0.151, duration, 299)
    burst(dest, t + 0.277, 1167, 1.37, 0.074, 0.168, duration, 781)
  }
  function whisper(dest, t, sharp = false) {
    // Whispered unvoiced syllables using moving vocal-tract resonances.
    const rate = sharp ? 0.77 : 1
    for (const [dt, hz, end, q, level] of [
      [0, 657, 421, 2, 0.149],
      [0.026, 2173, 1241, 3.6, 0.119],
      [0.184, 4598, 2399, 1.69, 0.061],
      [0.429, 771, 316, 1.9, 0.23],
      [0.419, 1922, 946, 3.14, 0.149],
    ]) {
      burst(dest, t + dt * rate, hz, q, level, 0.08 * rate, 0.847 * rate, end)
    }
  }
  function growl(dest, t, violent = false) {
    const f = violent ? 1.4 : 1
    const dur = violent ? 0.769 : 1.59
    const throat = gain(dest, 0.795)
    const tremor = connect(ctx.createOscillator(), gain(throat.gain, 0.371))
    tremor.frequency.value = violent ? 29 : 17
    play(tremor, t, dur + 0.173)
    burst(throat, t, 166 * f, 0.89, 1.44, 0.085, dur, 76)
    burst(throat, t, 473 * f, 3.91, 0.793, 0.107, dur, 174)
    burst(throat, t + 0.029, 1012 * f, 2.8, 0.262, 0.105, dur, 401)
    sweep(throat, t, 108 * f, 49, 0.097, 0.071, dur, 'triangle')
    if (violent) burst(throat, t + 0.043, 2494, 1, 0.183, 0.048, 0.443, 1175)
  }

  const voices = new Map()
  // Complete an unfinished voice on demand if the scare precedes warmup.
  function voiceBuffer(name, until = Infinity) {
    if (!voices.has(name)) voices.set(name, { render: dreadVoice(name) })
    const voice = voices.get(name)
    if (voice.buffer) return voice.buffer
    do {
      const { done, value } = voice.render.next()
      if (done) {
        voice.buffer = ctx.createBuffer(1, value.length, dreadRate)
        voice.buffer.getChannelData(0).set(value)
        return voice.buffer
      }
    } while (performance.now() < until)
  }
  function warmVoices() {
    const pending = [...closeCues]
    function warm(idle) {
      const budget = idle && !idle.didTimeout ? Math.min(3, idle.timeRemaining() - 1) : 2
      if (voiceBuffer(pending[0], performance.now() + budget)) pending.shift()
      if (pending.length) schedule()
    }
    function schedule() {
      if (globalThis.requestIdleCallback) globalThis.requestIdleCallback(warm, { timeout: 80 })
      else setTimeout(warm, 20)
    }
    schedule()
  }
  // Separate gain stages let the room keep updating underneath the
  // close voice. A second cue replaces the pending recovery on both.
  function duck(bus, t, amount, hold) {
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(amount, t, 0.011)
    bus.gain.setTargetAtTime(1, t + hold, 0.26)
  }
  function closeVoice(name, pan, amount) {
    const buffer = voiceBuffer(name)
    const t = ctx.currentTime
    const intake = name === 'intake'
    const gasp = name === 'gasp'
    const hold = intake ? 0.43 : gasp ? 0.87 : 1.29
    duck(surroundings, t, intake ? 0.16 : 0.32, hold)
    duck(threats, t, intake ? 0.19 : 0.28, hold)
    quietUntil = Math.max(quietUntil, t + hold)

    // Breath starts behind one ear. The mouth moves in front of the
    // listener, with the hiss of air and spray reaching the other ear.
    const position = clamp(pan, -0.92, 0.92) || (intake ? 0.58 : 0)
    const opposite = position > 0 ? -1 : 1
    const panner = stereo(room, position)
    panner.pan.setTargetAtTime(position * (intake ? 0.64 : 0.08), t + 0.017, 0.096)
    const level = amount * (intake ? 0.53 : gasp ? 0.5 : 0.59)
    const dest = gain(panner, level)
    const edge = gain(stereo(mix, opposite * 0.68), level)
    const src = connect(ctx.createBufferSource(), dest)
    src.buffer = buffer
    const speed = random(0.957, 1.036)
    src.playbackRate.value = speed
    play(src, t, buffer.duration / speed)
    if (intake) {
      burst(edge, t, 1099, 1.31, 0.23, 0.011, 0.214, 437)
      burst(edge, t + 0.026, 3096, 1.6, 0.116, 0.054, 0.227, 1750)
      burst(dest, t + 0.29, 1434, 2.3, 0.13, 0.002, 0.046)
      return
    }

    // A slower, muffled double crosses the room as the direct
    // voice falls away. Both feed the current room's reflections.
    dest.gain.setTargetAtTime(level * 0.85, t + 0.119, 0.128)
    dest.gain.setTargetAtTime(level * 0.46, t + (gasp ? 0.58 : 0.92), 0.33)
    const width = stereo(room, opposite * 0.74)
    width.pan.setTargetAtTime(-opposite * 0.47, t + 0.42, 0.359)
    const tail = gain(width, level * (gasp ? 0.39 : 0.31))
    tail.gain.setTargetAtTime(level * (gasp ? 0.74 : 0.62), t + 0.51, 0.315)
    const echo = connect(ctx.createBufferSource(), filter(tail, 'lowpass', gasp ? 1080 : 2110, -3))
    echo.buffer = buffer
    echo.playbackRate.value = speed * (gasp ? 0.72 : 0.827)
    play(echo, t + 0.064, buffer.duration / echo.playbackRate.value)
    const slap = connect(ctx.createDelay(0.45), gain(stereo(room, opposite * 0.41), 0.32))
    slap.delayTime.value = 0.197
    tail.connect(filter(slap, 'lowpass', 1470, -3))
    burst(dest, t, 112, 0.73, 2.56, 0.018, 1.089, 51)
    burst(edge, t, 577, 0.87, 0.79, 0.009, 0.693, 173)
    if (gasp) {
      // Teeth strike just before the first cough. The second spray
      // follows the break in the throat.
      burst(dest, t, 2204, 3.1, 0.43, 0.001, 0.053)
      burst(dest, t + 0.012, 877, 2.1, 0.57, 0.0017, 0.089)
      burst(dest, t, 126, 0.77, 1.29, 0.013, 0.476, 79)
      burst(edge, t + 0.021, 2060, 0.68, 0.23, 0.018, 0.33, 3440)
      burst(edge, t + 0.638, 2131, 0.92, 0.23, 0.029, 0.447, 1221)
      burst(dest, t + 0.941, 1369, 1.71, 0.46, 0.023, 0.457, 771)
      burst(edge, t + 1.177, 721, 1.34, 0.23, 0.049, 0.728, 191)
    } else {
      burst(dest, t, 174, 0.93, 1.79, 0.017, 0.663, 81)
      burst(edge, t + 0.006, 2338, 0.91, 0.23, 0.018, 0.562, 3869)
      burst(edge, t + 0.947, 1892, 0.63, 0.126, 0.174, 1.047, 701)
      // A faint, narrow band of noise hangs in the ear as the voice fails.
      burst(edge, t + 1.245, 2841, 127, 0.46, 0.237, 2.94)
    }
  }
  function knock(dest, t, amount = 1) {
    impact(dest, t, 193, amount)
    sweep(dest, t, 364, 321, 0.047 * amount, 0.006, 0.161)
    burst(dest, t, 886, 2.97, 0.257 * amount, 0.003, 0.163)
  }
  function paper(dest, t) {
    for (let i = 0; i < 4; i++) {
      const p = t + i * 0.067
      burst(dest, p, random(1280, 2920), 0.79, 0.117, 0.012, 0.167, 3720)
      burst(dest, p + 0.009, 578, 0.74, 0.145, 0.025, 0.173, 310)
    }
  }
  function radio(dest, t) {
    burst(dest, t, 2597, 0.68, 0.175, 0.009, 0.496, 1388)
    burst(dest, t + 0.101, 811, 3.91, 0.398, 0.093, 0.844, 546)
    burst(dest, t + 0.201, 1338, 2.91, 0.213, 0.057, 0.519, 976)
    burst(dest, t + 0.538, 2108, 0.65, 0.239, 0.013, 0.346, 1411)
    latch(dest, t + 0.69, 0.45)
  }
  function environment(changes = {}) {
    const before = state.room
    const wasPaused = state.paused
    Object.assign(state, changes)
    if (!ctx) return
    const t = ctx.currentTime
    const crossing = before !== state.room
    if (crossing || !nextIncident || (wasPaused && !state.paused)) {
      nextIncident = t + random(4.1, 9.97)
      lastDetail = null
    }
    if (crossing) {
      quietUntil = 0
      for (const track of tracking)
        if (track.room === state.room) quietUntil = Math.max(quietUntil, track.until)
    }
    const info = spaces[state.room] || spaces.hall
    const factor = state.paused ? 0.2 : state.hidden ? 0.45 : 1
    const stress = Math.max(clamp(state.danger), clamp((58 - state.health) / 58))
    const exertion = Math.max(stress, state.running ? 0.68 : 0)
    if (crossing || wasPaused !== state.paused || t >= nextAir) {
      nextAir = t + 0.055
      const [rain, wind, airLevel, hz, drone, reflections, damping] = info
      // Leave a little space around movement, distant voices and threats.
      const quiet = t < quietUntil || stress > 0.22
      target(background.gain, factor * (quiet ? 0.58 : 1), quiet || state.paused ? 0.075 : 0.37)
      target(weather.gain, rain, 0.26)
      target(air.gain, airLevel, 0.47)
      target(breeze.frequency, wind, 0.54)
      const cabin = state.room === 'booth',
        auditorium = state.room === 'cinema'
      const projecting = state.projected && (cabin || auditorium) && state.listener?.room === state.room
      if (projecting) {
        const { x, z, yaw } = state.listener
        const dx = (cabin ? -1.24 : -4.75) - x,
          dz = (cabin ? -2.56 : 9.32) - z
        const d = Math.max(1, Math.hypot(dx, dz))
        target(gatePan.pan, (0.89 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / d, 0.1)
        target(gateTone.frequency, cabin ? 5600 : 1650, 0.12)
        target(gateNoise.gain, (cabin ? 0.24 : 0.09) / (1 + (d / 8) ** 2), 0.18)
      } else target(gateNoise.gain, 0, 0.16)
      target(machine.gain, drone + (projecting ? 0.006 : 0), 0.3)
      target(motor.frequency, hz, 0.34)
      target(strain.gain, 0.21 * stress, 0.23)
      target(wet.gain, reflections * factor, 0.22)
      for (const wall of walls) target(wall.frequency, damping, 0.32)
      for (const track of tracking) {
        if (t > track.until || state.room !== track.room || muted) {
          target(track.level.gain, 0, 0.075)
          tracking.delete(track)
        } else if (state.listener?.room === state.room) {
          const point = track.locate(state.listener)
          target(track.panner.pan, point.pan, 0.049)
          target(track.tone.frequency, point.cutoff, 0.085)
          target(track.level.gain, point.amount * (state.paused ? 0.24 : 1), 0.08)
        }
      }
    }
    if (state.paused || muted || !volumeLevel || state.health <= 0 || active > 58) return
    if (stress > 0.11 && t >= nextBeat) {
      heartbeat(t, stress)
      nextBeat = t + 1.014 - 0.645 * stress
    }
    if (exertion > 0.23 && t >= nextBreath) {
      respiration(gain(surroundings, 0.17 + 0.72 * exertion), t, exertion)
      nextBreath = t + 2.823 - 1.586 * exertion + random(0, 0.278)
    }
    if (t >= nextIncident) {
      nextIncident = t + random(8.11, 18.17)
      if (quietUntil > t || stress > 0.12 || state.hidden || state.running) return
      const choices = info[7].filter((name) => name !== lastDetail)
      const name = (lastDetail = choices[Math.floor(random(0, choices.length))])
      const level = random(0.23, 0.4)
      if (spatialCue && state.listener?.room === state.room) spatialCue(api, name, state.listener, null, level)
      else cue(name, random(-0.88, 0.88), level)
    }
  }

  const sustained = {
    linenTug: 0.43,
    linenPalm: 0.61,
    linenMouth: 1.74,
    linenDrop: 0.91,
    clink: 1.24,
    punching: 0.84,
    seats: 1.45,
    cloth: 1.92,
    filmrun: 1.57,
    tear: 0.82,
    splice: 0.52,
    monster: 1.72,
    bride: 1.6,
    lunge: 1.07,
    curtain: 0.96,
    veil: 2.54,
    knock: 1.11,
    television: 0.85,
    ring: 0.79,
    radio: 0.96,
    visitor: 1.47,
    rail: 0.61,
    teeth: 1.02,
    surge: 1.89,
    valve: 2.17,
    siren: 2.05,
    procession: 5.8,
  }
  function cue(name, pan = 0, amount = 1, location) {
    if (!ctx || muted || !volumeLevel || amount <= 0 || active > 90) return
    if (closeCues.includes(name)) return closeVoice(name, pan, clamp(amount, 0, 2))
    const t = ctx.currentTime
    const panner = stereo(threatCues.has(name) ? threats : room, pan)
    const tone = location ? filter(panner, 'lowpass', location.cutoff, -3) : panner
    const dest = gain(tone, clamp(amount, 0, 2))
    const duration = sustained[name]
    if (location && duration) {
      tracking.add({
        room: location.room,
        until: t + duration,
        locate: location.locate,
        panner,
        tone,
        level: dest,
      })
    }
    if (duration || name === 'step' || name === 'prints')
      quietUntil = Math.max(quietUntil, t + (duration || 0.55))
    switch (name) {
      case 'toss':
        burst(dest, t, 860, 0.87, 0.196, 0.011, 0.33, 2360)
        burst(dest, t + 0.005, 1980, 1.45, 0.21, 0.003, 0.11, 482)
        break
      case 'clink': {
        // Inharmonic modes of a brass ring. Bounces get closer and softer.
        const alloy = random(0.92, 1.07)
        for (const [d, level] of [
          [0, 1],
          [0.183, 0.49],
          [0.296, 0.27],
          [0.357, 0.12],
        ]) {
          const at = t + d,
            g = gain(dest, level)
          burst(g, at, 3240, 1.3, 0.48, 0.001, 0.065)
          sweep(g, at, 1471 * alloy, 1459 * alloy, 0.096, 0.002, 0.57)
          sweep(g, at, 3027 * alloy, 3023 * alloy, 0.048, 0.001, 0.376)
          sweep(g, at, 4745 * alloy, 4759 * alloy, 0.024, 0.001, 0.215)
        }
        impact(dest, t, 305, 0.24)
        break
      }
      case 'punching':
        for (const delay of [0, 0.35]) {
          latch(dest, t + delay, 1.15)
          burst(dest, t + delay + 0.14, 3800, 2, 0.23, 0.004, 0.061, 1080)
          sweep(dest, t + delay + 0.032, 1157, 1114, 0.046, 0.0015, 0.274)
        }
        break
      case 'seats':
        for (const d of [0, 0.32, 0.46, 0.97]) {
          burst(dest, t + d, 304, 0.92, 0.81, 0.013, 0.49, 135)
          sweep(dest, t + d + 0.02, 606, 246, 0.026, 0.036, 0.24, 'triangle')
          impact(dest, t + d + 0.169, 146, 0.77)
        }
        break
      case 'tear':
        burst(dest, t, 1218, 0.83, 0.85, 0.015, 0.612, 4287)
        for (let i = 0; i < 6; i++) burst(dest, t + i * 0.061, random(1340, 3210), 2.6, 0.5, 0.002, 0.052)
        impact(dest, t + 0.239, 74, 0.87)
        break
      case 'linenTug':
        burst(dest, t, 1380, 1.8, 0.19, 0.022, 0.31, 358)
        burst(dest, t + 0.057, 403, 0.84, 0.36, 0.047, 0.34, 636)
        sweep(dest, t + 0.19, 863, 819, 0.037, 0.004, 0.17)
        break
      case 'linenPalm':
        impact(dest, t, 146, 1.24)
        burst(dest, t, 490, 0.71, 0.68, 0.003, 0.269, 216)
        // The palm reaches the cloth first and the fingertips follow.
        for (const lag of [0.027, 0.038, 0.044, 0.081]) {
          burst(dest, t + lag, 1700, 1.62, 0.092, 0.003, 0.123, 610)
          sweep(dest, t + lag, 372 + lag * 6300, 940 + lag * 4900, 0.032, 0.005, 0.049)
        }
        break
      case 'linenMouth': {
        const cloth = filter(dest, 'lowpass', 1740, -0.82)
        closeVoice('intake', pan, 0.69 * amount)
        respiration(cloth, t + 0.11, 0.84)
        whisper(cloth, t + 0.38, true)
        burst(cloth, t + 0.226, 296, 3.46, 0.62, 0.094, 1.31, 144)
        sweep(cloth, t + 0.23, 171, 77, 0.113, 0.211, 1.307, 'triangle')
        sweep(cloth, t + 0.314, 177, 79, 0.036, 0.28, 1.27)
        respiration(cloth, t + 0.62, 0.82)
        break
      }
      case 'linenDrop':
        scrape(gain(dest, 0.65), t, 0.56, 0.86)
        burst(dest, t + 0.063, 1218, 0.62, 0.27, 0.155, 0.672, 373)
        impact(dest, t + 0.49, 99, 0.72)
        sweep(dest, t + 0.601, 469, 1438, 0.052, 0.003, 0.156)
        break
      case 'cloth':
        burst(dest, t, 759, 0.685, 0.43, 0.42, 1.44, 224)
        burst(dest, t + 0.175, 2889, 0.93, 0.21, 0.62, 1.56, 830)
        scrape(gain(dest, 0.31), t + 0.08, 1.17, 1.34)
        break
      case 'filmrun':
        latch(dest, t, 0.96)
        burst(dest, t + 0.025, 417, 0.7, 0.51, 0.25, 1.42, 1160)
        for (let i = 0; i < 13; i++) burst(dest, t + 0.09 + i * 0.086, 1640, 1.65, 0.27, 0.003, 0.056, 887)
        break
      case 'splice':
        burst(dest, t, 955, 0.93, 0.6, 0.01, 0.342, 3302)
        latch(dest, t + 0.13, 0.68)
        impact(dest, t + 0.16, 288, 0.56)
        break
      case 'procession': {
        // Wet cloth passes across the courtyard. A loose railing trembles,
        // then the trailing fabric recedes under the rain.
        burst(dest, t, 251, 1.13, 0.61, 1.85, 5.68, 79)
        burst(dest, t + 0.31, 1381, 1.48, 0.19, 1.28, 3.46, 352)
        for (const dt of [0.82, 1.39, 2.75, 3.12, 4.49]) {
          const strength = 1 - 0.24 * Math.abs(dt - 2.56)
          burst(dest, t + dt, random(322, 613), 5, 0.61 * strength, 0.015, 0.56, 249)
          burst(dest, t + dt + 0.046, random(1500, 2710), 3.3, 0.27 * strength, 0.009, 0.31)
        }
        whisper(gain(dest, 1.48), t + 2.11)
        burst(dest, t + 3.26, 771, 1.51, 0.31, 0.5, 2.42, 181)
        break
      }
      case 'start':
      case 'surge':
        burst(dest, t, 77, 0.713, 1.169, 0.083, 1.863, 193)
        burst(dest, t + 0.052, 584, 1.17, 0.298, 0.14, 1.348, 90)
        latch(dest, t + 0.164, 0.741)
        break
      case 'step': {
        const actor = location?.source
        if (actor?.type === 'usher') {
          burst(dest, t + 0.02, 1550, 1.5, 0.169, 0.006, 0.17, 4120)
          sweep(dest, t, 229, 83, 0.052, 0.003, 0.16)
        }
        footfall(dest, t, actor?.speed > 2.6, !actor || actor.type === 'drowned', actor)
        break
      }
      case 'switch':
      case 'button':
        latch(dest, t, name === 'button' ? 0.74 : 0.61)
        break
      case 'tick':
        burst(dest, t, 2298, 2.67, 0.307, 0.001, 0.059)
        break
      case 'developerTray':
        // Water rolls down one side of the enamel tray, then back.
        burst(dest, t, 1036, 0.62, 0.126, 0.073, 0.447, 1622)
        burst(dest, t + 0.034, 308, 0.83, 0.228, 0.094, 0.327, 664)
        for (const [lag, hz] of [
          [0.097, 524],
          [0.208, 418],
          [0.233, 761],
          [0.275, 498],
        ])
          sweep(dest, t + lag, hz, hz * 1.82, 0.019, 0.002, 0.054)
        break
      case 'drip':
        sweep(dest, t, 496, 1363, 0.077, 0.004, 0.201)
        burst(dest, t, 1614, 1.32, 0.167, 0.003, 0.221)
        sweep(dest, t + 0.14, 624, 1125, 0.037, 0.006, 0.197)
        break
      case 'door':
      case 'hide':
      case 'unhide':
        latch(dest, t)
        scrape(dest, t + 0.024, 0.687, name === 'door' ? 1 : 0.77)
        impact(dest, t + 0.416, 99, name === 'door' ? 1.1 : 0.7)
        break
      case 'lift':
        impact(dest, t, 141, 0.919)
        scrape(dest, t + 0.109, 1.821, 0.678)
        burst(dest, t + 0.042, 204, 0.784, 0.759, 0.336, 1.338, 82)
        impact(dest, t + 1.097, 103, 1.28)
        latch(dest, t + 1.111, 0.87)
        break
      case 'pickup':
      case 'heal':
        paper(dest, t)
        latch(dest, t + 0.171, 0.822)
        sweep(dest, t + 0.178, 779, 672, 0.039, 0.002, 0.139)
        break
      case 'read':
      case 'paper':
        paper(dest, t)
        break
      case 'success':
        latch(dest, t)
        burst(dest, t + 0.07, 176, 0.57, 0.685, 0.032, 0.624, 739)
        impact(dest, t + 0.211, 277, 0.718)
        break
      case 'wrong':
        sweep(dest, t, 116, 98, 0.081, 0.013, 0.29, 'sawtooth')
        burst(dest, t, 388, 1.42, 0.389, 0.014, 0.296)
        break
      case 'swap':
        burst(dest, t, 218, 0.7, 0.37, 0.06, 0.28, 915)
        latch(dest, t + 0.132, 0.42)
        break
      case 'graphite':
        burst(dest, t, 2570, 1.45, 0.21, 0.009, 0.109, 3641)
        burst(dest, t + 0.01, 870, 0.6, 0.23, 0.015, 0.084, 2231)
        break
      case 'stamp':
        impact(dest, t, 119, 1.08)
        burst(dest, t, 232, 0.68, 0.5, 0.01, 0.135, 1387)
        paper(dest, t + 0.2)
        break
      case 'dry':
        latch(dest, t, 0.78)
        break
      case 'swing':
      case 'blow':
        burst(dest, t, 175, 0.66, 1.16, 0.11, 0.37, 731)
        burst(dest, t + 0.04, 1498, 1.04, 0.31, 0.089, 0.24, 561)
        if (name === 'blow') {
          impact(dest, t + 0.146, 156, 1.72)
          sweep(dest, t + 0.15, 1151, 1082, 0.067, 0.002, 0.35)
          burst(dest, t + 0.18, 621, 0.88, 0.54, 0.03, 0.33, 152)
        }
        break
      case 'pry':
        latch(dest, t + 0.09, 0.75)
        scrape(dest, t + 0.175, 0.41, 1.57)
        sweep(dest, t + 0.27, 524, 847, 0.033, 0.044, 0.33, 'triangle')
        impact(dest, t + 0.564, 185, 1.06)
        latch(dest, t + 0.628, 1)
        sweep(dest, t + 0.57, 1072, 1057, 0.064, 0.001, 0.41)
        break
      case 'porcelain':
        // A cup on a lacquered table, then the lighter click of chopsticks.
        for (const [dt, level] of [
          [0, 0.14],
          [0.095, 0.032],
          [0.49, 0.07],
          [0.68, 0.044],
        ]) {
          burst(dest, t + dt, 810, 1.7, level * 2, 0.002, 0.085, 412)
          sweep(dest, t + dt, 1734, 1726, level * 0.46, 0.001, 0.33)
          sweep(dest, t + dt, 2901, 2894, level * 0.2, 0.002, 0.18)
        }
        break
      case 'bottle':
        sweep(dest, t, 787, 753, 0.067, 0.004, 0.43)
        sweep(dest, t + 0.086, 1423, 1416, 0.039, 0.001, 0.26)
        burst(dest, t, 781, 2, 0.32, 0.014, 0.49, 120)
        break
      case 'crossing':
        burst(dest, t, 309, 0.67, 0.94, 0.14, 1.24, 74)
        burst(dest, t + 0.23, 392, 0.71, 0.67, 0.04, 1.5, 2400)
        impact(dest, t + 0.17, 94, 0.8)
        break
      case 'tube':
      case 'answer':
        for (const time of name === 'answer' ? [0.19, 0.55, 1.27] : [0]) {
          const at = t + time
          knock(dest, at, 0.92)
          sweep(dest, at, 717, 705, 0.093, 0.002, 0.26)
          sweep(dest, at + 0.012, 1583, 1581, 0.025, 0.002, 0.28)
          impact(dest, at + 0.075, 287, 0.4)
        }
        break
      case 'shot':
        // Muzzle crack, low pressure front and long concrete slapback.
        burst(dest, t, 2333, 0.54, 0.697, 0.001, 0.244, 1189)
        burst(dest, t, 667, 0.701, 1.677, 0.002, 0.411, 143)
        sweep(dest, t, 187, 45, 0.484, 0.004, 0.441)
        for (const dt of [0.091, 0.217, 0.427]) burst(dest, t + dt, 412, 0.872, 0.89 - dt, 0.016, 0.976, 109)
        burst(dest, t + 0.071, 1424, 2.61, 0.193, 0.032, 0.942, 197)
        break
      case 'breech':
        latch(dest, t, 0.86)
        burst(dest, t + 0.021, 2743, 3.7, 0.128, 0.015, 0.192, 680)
        break
      case 'eject':
        burst(dest, t, 3370, 1.8, 0.28, 0.002, 0.092, 1260)
        sweep(dest, t + 0.015, 1753, 1563, 0.072, 0.002, 0.124)
        // The empty cartridge lands off the left shoulder, away from the new shell.
        for (const [lag, level] of [
          [0.338, 0.8],
          [0.464, 0.24],
          [0.53, 0.1],
        ]) {
          burst(dest, t + lag, 2792, 2.1, level * 0.24, 0.001, 0.059)
          sweep(dest, t + lag, 2439, 2408, level * 0.041, 0.001, 0.13)
          sweep(dest, t + lag, 3695, 3707, level * 0.013, 0.001, 0.08)
        }
        break
      case 'insert':
        burst(dest, t, 973, 0.91, 0.183, 0.017, 0.084, 2860)
        impact(dest, t + 0.049, 371, 0.46)
        burst(dest, t + 0.058, 2843, 1.74, 0.18, 0.001, 0.051, 856)
        break
      case 'closeBreech':
        impact(dest, t, 236, 0.63)
        latch(dest, t, 0.91)
        burst(dest, t + 0.065, 3403, 1.68, 0.213, 0.001, 0.062, 1240)
        break
      case 'hit':
      case 'down':
        impact(dest, t, 94, 1.91)
        burst(dest, t, 633, 0.778, 0.448, 0.012, 0.393, 114)
        respiration(dest, t + 0.091, 1)
        if (name === 'down') sweep(dest, t, 147, 37, 0.171, 0.014, 1.69)
        break
      case 'repel':
        growl(dest, t, true)
        burst(dest, t, 1785, 0.46, 0.266, 0.097, 1.097, 143)
        break
      case 'monster':
        growl(dest, t)
        break
      case 'lunge':
        burst(dest, t, 347, 0.68, 0.759, 0.033, 0.44, 1911)
        growl(dest, t + 0.042, true)
        impact(dest, t + 0.25, 93, 1.34)
        break
      case 'bride':
      case 'omen':
        if (!location) target(panner.pan, clamp(-pan + 0.41, -1, 1), 0.492)
        whisper(dest, t)
        burst(dest, t + 0.081, 213, 2.77, 0.753, 0.18, 1.429, 74)
        if (name === 'bride') scrape(dest, t + 0.272, 0.998, 1.523)
        break
      case 'revive':
        respiration(dest, t, 1)
        impact(dest, t + 0.221, 121, 0.713)
        latch(dest, t + 0.339, 0.514)
        break
      case 'valve':
        scrape(dest, t, 1.481, 1.226)
        for (let i = 0; i < 5; i++) latch(dest, t + 0.161 * i, 0.385)
        burst(dest, t + 0.381, 1882, 0.649, 0.295, 0.191, 1.711, 394)
        impact(dest, t + 0.773, 114, 0.986)
        break
      case 'siren':
        sweep(dest, t, 305, 602, 0.078, 0.272, 1.312, 'triangle')
        sweep(dest, t + 0.411, 599, 238, 0.069, 0.239, 1.548, 'triangle')
        burst(dest, t, 228, 0.78, 0.344, 0.144, 1.719)
        break
      case 'ping':
        sweep(dest, t, 1433, 1390, 0.057, 0.003, 0.364)
        burst(dest, t, 2851, 2.9, 0.177, 0.002, 0.091)
        break
      case 'ending':
        radio(dest, t)
        burst(dest, t + 0.643, 646, 0.59, 0.346, 0.39, 2.27, 117)
        impact(dest, t + 0.893, 93, 1.094)
        break
      case 'lost':
        growl(dest, t)
        impact(dest, t + 0.216, 89, 1.711)
        burst(dest, t + 0.06, 576, 0.55, 0.468, 0.122, 2.793, 74)
        break
      case 'knock':
        knock(dest, t)
        knock(dest, t + random(0.215, 0.287), 0.744)
        knock(dest, t + random(0.593, 0.716), 0.84)
        break
      case 'prints':
        for (let i = 0; i < 6; i++) footfall(dest, t + i * 0.374, false, true)
        break
      case 'numbers':
        latch(dest, t, 0.81)
        whisper(dest, t + 0.41, true)
        break
      case 'veil':
        scrape(dest, t, 0.61, 1.46)
        respiration(dest, t + 0.85)
        break
      case 'visitor':
        footfall(dest, t, false, true)
        footfall(dest, t + 0.549, false, true)
        knock(dest, t + 1.004, 0.61)
        break
      case 'hush':
        whisper(dest, t, true)
        break
      case 'breath':
        respiration(dest, t)
        break
      case 'lights':
        latch(dest, t, 0.837)
        burst(dest, t + 0.033, 3540, 1.73, 0.27, 0.008, 0.194)
        sweep(dest, t + 0.021, 148, 51, 0.096, 0.017, 0.701, 'triangle')
        break
      case 'radio':
        radio(dest, t)
        break
      case 'television':
        burst(dest, t, 3169, 0.531, 0.189, 0.029, 0.732, 1091)
        burst(dest, t + 0.213, 1631, 0.664, 0.193, 0.021, 0.528, 3412)
        sweep(dest, t, 101, 87, 0.037, 0.027, 0.513, 'triangle')
        break
      case 'rail':
        duck(surroundings, t, 0.14, 0.74)
        burst(dest, t, 1504, 0.69, 0.212, 0.072, 0.322, 532)
        for (const d of [0.019, 0.053, 0.084, 0.127, 0.18]) {
          sweep(dest, t + d, 2384 - 3210 * d, 1071, 0.032, 0.001, 0.093)
          burst(dest, t + d, 2293, 4.1, 0.139, 0.001, 0.079)
        }
        break
      case 'teeth':
        // A wet breath pulsing with three increasingly close bites.
        impact(dest, t, 91, 0.85)
        burst(dest, t, 722, 1.3, 0.344, 0.041, 0.673, 274)
        burst(dest, t + 0.093, 1811, 0.81, 0.32, 0.081, 0.74, 589)
        for (const d of [0, 0.212, 0.33, 0.392, 0.603]) {
          const f = random(1.02, 1.22)
          burst(dest, t + d, 1731 * f, 4.4, 0.38, 0.001, 0.061, 871 * f)
          sweep(dest, t + d, 707 * f, 169 * f, 0.133, 0.001, 0.049, 'triangle')
          burst(dest, t + d + 0.016, 3519, 3.3, 0.224, 0.001, 0.036)
        }
        break
      case 'curtain':
        burst(dest, t, 1758, 0.613, 0.149, 0.137, 0.929, 693)
        scrape(dest, t + 0.026, 0.654, 1.841)
        break
      case 'ring':
        for (let i = 0; i < 5; i++) {
          const start = t + i * 0.089
          sweep(dest, start, 881, 865, 0.045, 0.002, 0.273)
          sweep(dest, start, 2269, 2193, 0.019, 0.002, 0.157)
          burst(dest, start, 1820, 2.169, 0.163, 0.002, 0.084)
        }
        break
      case 'candle':
        burst(dest, t, 1968, 0.84, 0.207, 0.009, 0.134)
        burst(dest, t + 0.043, 719, 0.591, 0.257, 0.034, 0.396, 416)
        break
    }
  }
  const api = { enable, mute, volume, step, thunder, click, update, environment, cue, context: () => ctx }
  return api
}
