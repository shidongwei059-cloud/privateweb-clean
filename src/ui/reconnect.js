// Keep the current view and any puzzle draft intact while a seat is held.
// A modal dialog also prevents click-through to the frozen game or lobby.
export function reconnectDialog(quit) {
  const find = (id) => document.getElementById('retry-' + id)
  const panel = document.getElementById('reconnect')
  const leave = find('leave'),
    stay = find('stay')
  let until = 0,
    running = false,
    timer
  function countdown() {
    if (!until) return
    const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000))
    const text = '剩余 ' + seconds + ' 秒' + (running ? ' · 队友仍在调查' : ' · 正在恢复原席位')
    if (find('info').textContent !== text) find('info').textContent = text
  }
  function confirm(value) {
    find('title').textContent = value ? '确定放弃重连？' : '连接中断，正在重连'
    leave.textContent = value ? '确认离开' : '离开房间'
    leave.classList.toggle('primary', value)
    stay.hidden = !value
    if (value) stay.focus()
    else if (panel.open) leave.focus()
  }
  leave.addEventListener('click', () => (stay.hidden ? confirm(true) : quit()))
  stay.addEventListener('click', () => confirm(false))
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    confirm(false)
  })
  document.addEventListener('visibilitychange', countdown)
  return {
    get open() {
      return panel.open
    },
    update(deadline, code, playing) {
      clearInterval(timer)
      until = deadline
      if (!deadline) {
        panel.close()
        return
      }
      running = playing
      find('code').textContent = code
      confirm(false)
      countdown()
      timer = setInterval(countdown, 250)
      panel.showModal()
    },
  }
}
