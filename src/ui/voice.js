const sources = import.meta.glob('../voices/*.mp3', { eager: true, import: 'default' })
const source = (id) => sources['../voices/' + id + '.mp3']

// Speech is scheduled on the same audio clock as the rain. Decoding before
// starting the call also keeps the second speaker independent of UI timers.
export function voiceover(prefs, context) {
  const cache = new Map(),
    active = new Set()
  let fallback,
    volume,
    timer,
    session = 0
  function sync() {
    const level = Math.min(1, prefs.volume * 1.26)
    const mute = prefs.muted || document.hidden
    if (volume) volume.gain.setTargetAtTime(mute ? 0 : level, volume.context.currentTime, 0.012)
    if (fallback) {
      fallback.volume = level
      fallback.muted = mute
    }
  }
  function stop() {
    session++
    clearTimeout(timer)
    if (fallback) {
      fallback.pause()
      fallback.onended = null
    }
    for (const node of active) {
      node.onended = null
      node.stop()
      node.disconnect()
    }
    active.clear()
  }
  function decode(ctx, id) {
    if (cache.has(id)) return cache.get(id)
    const data = fetch(source(id))
      .then((response) => {
        if (!response.ok) throw new Error('Audio unavailable')
        return response.arrayBuffer()
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
    cache.set(id, data)
    data.catch(() => cache.delete(id))
    return data
  }
  function stream(ids) {
    fallback ??= new Audio()
    fallback.src = source(ids[0])
    sync()
    fallback.onended = ids.length > 1 ? () => stream(ids.slice(1)) : null
    fallback.play().catch(() => {})
  }
  async function perform(id, after, delay = 0) {
    stop()
    if (!source(id) || prefs.muted || document.hidden) return
    const ctx = context(),
      key = session,
      ids = after ? [id].concat(after) : [id]
    if (ctx) {
      try {
        const due = ctx.currentTime + delay / 1000
        const clips = await Promise.all(ids.map((name) => decode(ctx, name)))
        if (session !== key) return
        if (!volume) {
          volume = ctx.createGain()
          volume.connect(ctx.destination)
        }
        sync()
        let at = Math.max(ctx.currentTime + 0.024, due)
        for (const clip of clips) {
          const node = ctx.createBufferSource()
          node.buffer = clip
          node.connect(volume)
          node.onended = () => {
            active.delete(node)
            node.disconnect()
          }
          active.add(node)
          node.start(at)
          at += clip.duration + 0.12
        }
        return
      } catch {
        if (session !== key) return
      }
    }
    // Native audio is also available in browsers that cannot decode an MP3
    // through Web Audio. It uses the same local asset, including in the HTML.
    if (delay) timer = setTimeout(() => stream(ids), delay)
    else stream(ids)
  }
  function prepare(id) {
    const ctx = context()
    if (ctx && source(id) && !prefs.muted) decode(ctx, id)
  }
  function buffers(ids) {
    const ctx = context()
    if (!ctx) return Promise.resolve([])
    return Promise.all(ids.map((id) => (source(id) ? decode(ctx, id).catch(() => null) : null)))
  }
  return { sync, stop, perform, prepare, buffers }
}
