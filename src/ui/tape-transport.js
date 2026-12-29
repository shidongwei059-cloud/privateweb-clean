import { reel } from '../game/recordings.js'

// Keep all sounds on the game's audio clock, including after a seek across
// a splice. Without an audio device the same transport runs the transcript.
export function tapeTransport(audio, voice, prefs, changed) {
  const ctx = audio.context()
  const master = ctx?.createGain()
  const meter = ctx?.createAnalyser()
  const signal = new Float32Array(1024)
  if (meter) {
    meter.fftSize = signal.length
    meter.connect(master)
    master.connect(ctx.destination)
  }
  // A suspended AudioContext must never change the time origin of
  // an already running transcript (notably on mobile after tab switches).
  let onDevice = false
  const clock = () => (onDevice ? ctx.currentTime : performance.now() / 1000)
  let data,
    epoch,
    offset = 0,
    playing = false,
    request = 0,
    alive = true
  let scheduled = []
  const now = () => (playing ? Math.min(data.duration, Math.max(0, clock() - epoch)) : offset)
  function cancel() {
    for (const node of scheduled) {
      node.stop()
      node.disconnect()
    }
    scheduled = []
    playing = false
  }
  function gain() {
    if (!master) return
    master.gain.setTargetAtTime(
      document.hidden || prefs.muted ? 0 : Math.min(1, prefs.volume * 1.26),
      ctx.currentTime,
      0.01,
    )
  }
  gain()
  function play(t) {
    cancel()
    offset = t >= data.duration ? 0 : Math.max(t, 0)
    onDevice = ctx?.state === 'running'
    epoch = clock() + 0.026 - offset
    playing = true
    if (!onDevice) return
    for (const row of data.tracks) {
      if (!row.buffer || offset >= row.time + row.length) continue
      const node = ctx.createBufferSource()
      node.buffer = row.buffer
      node.connect(meter)
      node.start(epoch + Math.max(offset, row.time), Math.max(0, offset - row.time))
      scheduled.push(node)
    }
  }
  function stop(t = now()) {
    cancel()
    offset = t
  }
  function seek(t, resume = playing) {
    if (!data) return
    if (resume) play(t)
    else stop(Math.max(0, Math.min(data.duration, t)))
  }
  async function load(clips, first) {
    cancel()
    offset = 0
    const seq = ++request
    data = null
    const buffers = await voice.buffers(clips.map((c) => c[0]))
    if (!alive || seq !== request) return
    data = reel(clips, buffers)
    changed(data)
    const start = data.tracks[first]?.time ?? 0
    seek(start, !document.hidden)
  }
  function sample() {
    const t = now()
    if (playing && t >= data.duration) stop(t)
    let peak = 0
    if (meter && playing && prefs.motion) {
      meter.getFloatTimeDomainData(signal)
      for (let i = 0; i < signal.length; i += 4) peak = Math.max(peak, Math.abs(signal[i]))
    }
    return { t, playing, level: Math.min(1, Math.sqrt(peak * 1.9)) }
  }
  function destroy() {
    alive = false
    cancel()
    meter?.disconnect()
    master?.disconnect()
  }
  return { load, seek, stop, sample, destroy, gain }
}
