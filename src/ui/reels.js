// The pencil silhouettes on the editing desk and the two projected images
// share the same locations. Use paths, not a network image or a system emoji.
const silhouettes = {
  伞: '<path d="M31 7v6M8 33C13 7 50 5 56 33c-6-4-11-4-16 0-6-4-11-4-17 0-5-4-10-4-15 0ZM31 14Q23 18 23 33M31 14q9 6 9 19M32 14v36c0 8 11 8 11 0"/>',
  鼓: '<ellipse cx="32" cy="24" rx="23" ry="8"/><path d="M9 24v20c0 10 46 10 46 0V24M10 38q22 12 44 0M33 23 14 5m19 18L53 6M15 30l8 12 10-9 9 10 8-13"/><circle cx="14" cy="6" r="2"/><circle cx="54" cy="6" r="2"/>',
  灯: '<path d="M31 5v6m-10 1h22v5H21zm0 5v26m22-26v26M21 18C1 19 1 43 21 43h22c20 0 20-24 0-25M32 18v25M21 43h22v5H21zm10 6v6m-5-3-2 6m14-6 2 6"/>',
  扇: '<path d="M4 26Q30-5 60 26L32 54ZM13 34Q32 16 51 34M32 54 16 18M32 54 26 12M32 54 39 12M32 54 49 17M27 58l10-1"/><circle cx="32" cy="48" r="2"/>',
}
export const sealArt = (prop) =>
  `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${silhouettes[prop]}</svg>`
const drips = Array.from({ length: 54 }, (_, i) => {
  const y = 7 + ((i * 71) % 106),
    x = 2 + ((i * 41) % 186)
  return 'M' + x + ' ' + y + 'l-2 8'
}).join('')
const factory = `<path d="M0 52l17-4V28h7v19l22-9v8l22-9v7l23-9v10l29-8v7l20-10V12h7v22l14 7v-7l19 5 12-3v70H0z" fill="#242929"/><path d="M0 74H190M2 91H190M12 83h48m38-5h80M19 95h83m4-7h90M122 97h34" stroke="#afb3a3" opacity=".45"/><path stroke="#ddd5be" stroke-width="5" stroke-dasharray="5 5" d="M8 55h155" opacity=".56"/>`
const figure = `<path d="M-6-31Q-8-42 0-42T6-31L5-28l7 4 6 22-5 5L8-11 9 9 5 10 4 32h-6L-4 9h-1l-6 21-6-2 5-23 1-12-6 8-2-5 6-20 8-4Z"/>`
const scenes = [
  factory +
    `<g fill="#101717"><g transform="translate(102 72) scale(.94)">${figure}</g><path d="M50 44Q94-10 150 43L125 39 104 43 80 39Z"/><path d="M98 15v50" stroke="#13191b" stroke-width="2"/></g>`,
  `<path d="M0 0h192v108H0Z" fill="#12181a"/><path d="M40 17h108v80H40Z" fill="#dedbce"/><path d="M43 19 87 28 87 84 43 98ZM143 21 125 30 125 88 143 95" fill="#353e3e"/><path d="M48 27 81 34M48 45 81 45M48 64 81 59M48 82 81 73M58 20V97M78 19V95" stroke="#787b73" stroke-width="2"/><g transform="translate(100 72) rotate(9)" fill="#12181b">${figure}</g><path d="M75 73 115 32h7" stroke="#16191b" stroke-width="4" fill="none"/>`,
  factory +
    `<path d="M0 108V46l40 10 20 5 20-6 11 5-10 7 10 3 10-4 3 6-20 12-17-1-23 6-28 19Z" fill="#141918"/><path d="M190 12v69l-39-21-23 9-15-1-18 5-4-4 5-5-12 3-3-5 17-14-6-3-4-7 20 2 11 5 29-19Z" fill="#e5decb"/><path d="M153 26l-21 39 12 27-13 10-6-38 14-29z" fill="#af8750"/><path d="M144 38 147 45 155 45 149 50 150 58 144 53 138 58 139 50 133 45 141 45Z" fill="#ecdba4"/>`,
]
export const frameArt = (id) =>
  `<svg class="reel-picture" viewBox="0 0 190 108" aria-hidden="true"><rect width="190" height="108" fill="#adae9e"/>${scenes[id]}<path d="${drips}" stroke="#ffffed" opacity=".28"/><path d="M22 0v108M126 0v108M185 0v108" stroke="#feebbe" opacity=".22"/></svg>`

export function ticketArt(s, small = false) {
  const hour = s?.flags?.power || s?.notes?.includes('playbill') ? s.case.showtime : '夜 场'
  return `<div class="last-ticket ${small ? 'mini-ticket' : ''}" aria-label="南纺工人礼堂，七排四座">
    <div class="ticket-main"><small>南纺工人礼堂　·　一九九七</small>
    <strong>渡口来信</strong><span>七月十五日　${hour}　叁角</span></div>
    <div class="admit"><small>凭票入场</small><b>七排四座</b><span>№ 071504</span></div></div>`
}
export function punchGrid(cells, label) {
  return `<div class="punch-card"><small>${label}</small><div>${Array.from({ length: 15 }, (_, i) => `<i class="${cells.includes(i) ? 'open' : ''}"></i>`).join('')}</div></div>`
}
export function filmStill(id, s) {
  if (['raincoat', 'punch', 'passageway'].includes(id)) return ticketArt(s, true)
  if (id === 'playbill')
    return `<div class="mini-playbill">${frameArt(0)}<span>渡口来信</span><small>夜场　${s.case.showtime}</small></div>`
  if (id === 'stubs')
    return `<div class="pair">${punchGrid(s.case.tickets[0], '七排二座') + punchGrid(s.case.tickets[1], '七排四座')}</div>`
  if (id === 'order') return `<div class="ink-props">${s.case.cues.map((p) => sealArt(p)).join('')}</div>`
  if (id === 'smallFish') return paperFish()
  const ix = { scarf: 0, trunkFilm: 1, edit: 2, openMic: 2 }[id]
  if (ix !== undefined) return `<div class="film-cell">${frameArt(ix)}</div>`
  if (id === 'joined')
    return `<div class="three-frames">${[0, 1, 2].map((i) => `<div class="film-cell">${frameArt(i)}</div>`).join('')}</div>`
  return ''
}
export function paperFish() {
  return `<svg class="ticket-fish" viewBox="0 0 196 100" aria-hidden="true"><path fill="#a84729" d="M6 53 23 39 19 29 39 32 53 23 68 10 112 25 146 47 184 16 189 44 168 60 184 79 169 91 140 69 80 85 52 81 22 68Z"/><path d="M9 54 64 36 101 45 144 48 142 67 76 64 55 71 25 65Z" fill="#deb378"/><path d="M60 37 134 53 77 56Z" fill="#974325"/><circle r="6.3" cx="37" cy="48" fill="#452a22"/><text x="69" y="71" font-size="10" font-family="monospace" fill="#b76b43">071504</text></svg>`
}
export function finalFrame(released) {
  return `<div class="final-reel" aria-hidden="true"><div class="film-cell">${frameArt(released ? 2 : 0)}</div><div class="film-cell">${frameArt(1)}</div>${paperFish()}</div>`
}
