// A small, shared pool for both speeds. The click itself always calls play()
// synchronously so it retains user activation in mobile WebViews.
export function createPlayer(sources, fail, AudioElement = Audio) {
  const pool = new Map()
  let current
  function prepare(text) {
    if (!sources[text]) return
    let audio = pool.get(text)
    if (audio) pool.delete(text)
    if (!audio || audio.error) {
      audio = new AudioElement()
      audio.preload = 'auto'
      audio.src = sources[text]
      audio.load()
    }
    pool.set(text, audio)
    if (pool.size > 16) {
      for (const [key, old] of pool) {
        if (old === current?.audio) continue
        pool.delete(key)
        old.removeAttribute('src')
        old.load()
        break
      }
    }
    return audio
  }
  function stop() {
    if (!current) return
    const { audio, button, timer } = current
    clearTimeout(timer)
    current = null
    audio.onplaying = audio.onended = audio.onerror = null
    audio.pause()
    button.classList.remove('playing', 'waiting')
    button.removeAttribute('aria-busy')
  }
  function play(button, text) {
    stop()
    const audio = prepare(text)
    if (!audio) return fail()
    const session = { audio, button }
    current = session
    const failed = () => {
      if (current !== session) return
      stop()
      pool.delete(text)
      fail()
    }
    session.timer = setTimeout(failed, 12000)
    audio.onerror = failed
    audio.onended = () => {
      if (current === session && audio.ended) stop()
    }
    audio.onplaying = () => {
      if (current !== session) return
      clearTimeout(session.timer)
      button.classList.remove('waiting')
      button.removeAttribute('aria-busy')
    }
    button.classList.add('playing')
    if (audio.readyState < 3) {
      button.classList.add('waiting')
      button.setAttribute('aria-busy', 'true')
    }
    try {
      if (audio.currentTime || audio.ended) audio.currentTime = 0
      audio.preservesPitch = true
      audio.defaultPlaybackRate = audio.playbackRate = Number(button.dataset.speed)
      audio.play().catch(failed)
    } catch {
      failed()
    }
  }
  return { prepare, play, stop }
}
