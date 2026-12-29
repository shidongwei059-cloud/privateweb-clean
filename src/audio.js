// Rain transmission, air resonance, motor frequency and gain, discrete details.
// These are room acoustics and practical noises, all generated in the browser.
const spaces = {
  hall: [0.96, 216, 0.159, 91, 0.004, 'knock', 'step', 'lights'],
  home: [0.35, 371, 0.062, 50, 0.007, 'tick', 'knock', 'visitor'],
  office: [0.23, 655, 0.056, 100, 0.011, 'television', 'tick', 'switch'],
  ward: [0.41, 243, 0.078, 98, 0.014, 'curtain', 'lights', 'drip'],
  wedding: [0.25, 147, 0.079, 56, 0.002, 'curtain', 'hush', 'knock'],
  laundry: [0.29, 293, 0.123, 79, 0.016, 'valve', 'drip', 'step'],
  archive: [0.18, 871, 0.047, 50, 0.009, 'paper', 'radio', 'tick'],
  zero: [0.11, 122, 0.219, 59, 0.025, 'drip', 'knock', 'surge'],
}
const random = (lo, hi) => lo + Math.random() * (hi - lo)
const clamp = (x, lo = 0, hi = 1) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : lo)

export function createAudio() {
  let ctx, master, mix, room, noise, weather, outside, direction, veil
  let motor, machine, breeze, air, strain, wet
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
    const buffer = ctx.createBuffer(1, 13 * rate, rate)
    const data = buffer.getChannelData(0)
    const grains = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = random(-0.075, 0.075)
    for (let n = 0; n < 2800; n++) {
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

  function ambience() {
    noise = ctx.createBuffer(1, 24000 * 4, 24000)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)

    // Both sides of the room carry rain. Only the open side gets direct metal impacts.
    weather = gain(mix, 0.64)
    for (const p of [-0.82, 0.82]) {
      const bed = gain(stereo(weather, p), 0.056)
      loop(filter(bed, 'bandpass', 840, 0.54), noise, 1 + 0.063 * p)
    }
    direction = stereo(weather, side * 0.66)
    outside = gain(direction, 0.04 + 0.25 * exposure)
    veil = filter(outside, 'lowpass', 4200, -3)
    loop(veil, eaves())
    loop(filter(gain(veil, 0.21), 'bandpass', 2350, 0.75), noise, 0.956)

    // Slow gusts, an air duct and one transformer under changing mechanical load.
    air = gain(mix, 0.13)
    breeze = filter(air, 'bandpass', 185, 0.94)
    loop(breeze, noise, 0.866)
    oscillator(gain(breeze.frequency, 26), 0.079)
    machine = gain(mix, 0.005)
    motor = oscillator(machine, 91, 'triangle')
    oscillator(gain(motor.frequency, 0.63), 0.317)
    strain = gain(mix, 0)
    loop(filter(strain, 'bandpass', 105, 0.64), noise, 0.681)
    loop(filter(gain(strain, 0.19), 'bandpass', 438, 1.8), noise, 1.25)

    // Uneven stereo reflections keep the direction of the original transient.
    room = gain(mix, 1)
    wet = gain(mix, 0.93)
    for (const [p, delay, level] of [
      [-0.68, 0.047, 0.209],
      [0.72, 0.083, 0.163],
      [-0.27, 0.137, 0.073],
    ]) {
      const echo = connect(ctx.createDelay(0.25), gain(stereo(wet, p), level))
      echo.delayTime.value = delay
      const wall = filter(echo, 'lowpass', 1830, -4)
      room.connect(wall)
      echo.connect(gain(wall, 0.205))
    }
  }

  function target(param, value, tau = 0.12) {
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
      update(exposure, side)
      environment(state)
      level(0.19)
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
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
  function footfall(dest, t, running, remote) {
    const wetGround = ['hall', 'ward', 'laundry', 'zero'].includes(state.room)
    const sole = random(0.87, 1.087) * (running ? 1.23 : 1)
    const toe = t + random(0.045, 0.081) * (running ? 0.72 : 1)
    impact(dest, t, random(86, 128) * (remote ? 0.786 : 1), sole)
    burst(dest, toe, random(169, 255), 0.781, 0.513 * sole, 0.014, 0.282)
    burst(dest, toe, random(1300, 1800), 0.781, wetGround ? 0.151 : 0.083, 0.018, 0.297, 762)
    if (wetGround) {
      const level = state.room === 'zero' ? 0.158 : 0.074
      burst(dest, toe + 0.042, 2840, 0.66, level, 0.027, 0.392, 1377)
      sweep(dest, toe + 0.053, 427, 1011, level * 0.28, 0.003, 0.143)
    }
    if (remote) burst(dest, t + 0.159, 458, 0.89, 0.187, 0.053, 0.413, 172)
  }
  function step(running) {
    if (!ctx || muted || state.hidden || state.paused || active > 85) return
    footfall(stereo(room, (foot *= -1) * 0.15), ctx.currentTime, running, false)
  }
  function click() {
    cue('switch', 0.22)
  }
  function thunder() {
    if (!ctx || muted || ctx.currentTime - lastThunder < 1.41) return
    const t = (lastThunder = ctx.currentTime)
    const dest = gain(stereo(mix, side * 0.33), state.room === 'hall' ? 0.82 : 0.5)
    burst(dest, t, 391, -3, 0.613, 0.062, 2.53, 145, 'lowpass')
    for (let i = 0; i < 5; i++) {
      const start = t + i * random(0.47, 0.8)
      burst(dest, start, random(85, 148), 0.72, 1.81 - i * 0.246, random(0.12, 0.4), 4.61, 62)
    }
  }

  function heartbeat(t, stress) {
    const dest = gain(mix, stress * (state.hidden ? 0.93 : 0.78))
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
    Object.assign(state, changes)
    if (!ctx) return
    const t = ctx.currentTime
    const roomInfo = spaces[state.room] || spaces.hall
    const [rain, wind, airLevel, hz, drone] = roomInfo
    const factor = state.paused ? 0.24 : state.hidden ? 0.43 : 1
    const injury = clamp((58 - state.health) / 58)
    const stress = Math.max(clamp(state.danger), injury)
    const exertion = Math.max(stress, state.running ? 0.68 : 0)
    target(weather.gain, rain * factor, 0.44)
    target(air.gain, airLevel * factor, 0.52)
    target(breeze.frequency, wind, 0.54)
    target(machine.gain, drone * factor, 0.3)
    target(motor.frequency, hz, 0.34)
    target(strain.gain, 0.266 * stress * factor, 0.231)
    target(wet.gain, (state.room === 'zero' ? 1.58 : state.room === 'wedding' ? 1.13 : 0.86) * factor, 0.286)
    if (!nextIncident || before !== state.room) nextIncident = t + random(3.82, 9.97)
    if (state.paused || muted || state.health <= 0 || active > 65) return
    if (stress > 0.11 && t >= nextBeat) {
      heartbeat(t, stress)
      nextBeat = t + 1.014 - 0.645 * stress
    }
    if (exertion > 0.23 && t >= nextBreath) {
      respiration(gain(mix, 0.17 + 0.91 * exertion), t, exertion)
      nextBreath = t + 2.823 - 1.586 * exertion + random(0, 0.278)
    }
    if (t >= nextIncident) {
      const sound = roomInfo[5 + Math.floor(random(0, 3))]
      cue(sound, random(-0.93, 0.93), random(0.184, 0.392) * factor)
      nextIncident = t + random(7.11, 17.17)
    }
  }

  function cue(name, pan = 0, amount = 1) {
    if (!ctx || muted || amount <= 0 || active > 105) return
    const t = ctx.currentTime
    const panner = stereo(room, pan)
    const dest = gain(panner, clamp(amount, 0, 2))
    switch (name) {
      case 'start':
      case 'surge':
        burst(dest, t, 77, 0.713, 1.169, 0.083, 1.863, 193)
        burst(dest, t + 0.052, 584, 1.17, 0.298, 0.14, 1.348, 90)
        latch(dest, t + 0.164, 0.741)
        break
      case 'step':
        footfall(dest, t, false, true)
        break
      case 'switch':
      case 'button':
        latch(dest, t, name === 'button' ? 0.74 : 0.61)
        break
      case 'tick':
        burst(dest, t, 2298, 2.67, 0.307, 0.001, 0.059)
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
      case 'shot':
        // Muzzle crack, low pressure front, casing and long concrete slapback.
        burst(dest, t, 2333, 0.54, 0.697, 0.001, 0.244, 1189)
        burst(dest, t, 667, 0.701, 1.677, 0.002, 0.411, 143)
        sweep(dest, t, 187, 45, 0.484, 0.004, 0.441)
        for (const dt of [0.091, 0.217, 0.427]) burst(dest, t + dt, 412, 0.872, 0.89 - dt, 0.016, 0.976, 109)
        burst(dest, t + 0.071, 1424, 2.61, 0.193, 0.032, 0.942, 197)
        latch(dest, t + 0.398, 0.482)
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
        target(panner.pan, clamp(-pan + 0.41, -1, 1), 0.492)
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
  return { enable, mute, volume, step, thunder, click, update, environment, cue, context: () => ctx }
}
