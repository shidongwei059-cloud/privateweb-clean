const icons = {
  washer:
    '<circle cx="15" cy="14.5" r="6.6"/><circle cx="15" cy="14.5" r="3"/><path d="m2 7 5 3M8 3l3 3m-9 8h3"/>',
  movie: '<path d="M3 4h18v16H3zM3 8h18M3 16h18M8 4v4m8-4v4M8 16v4m8-4v4"/>',
  flip: '<path d="M4 9a8 8 0 1 1 1 8M4 3v6h6"/>',
  gun: '<path d="m2 6 18-1v6h-8l-1.4 3.6H8l-1.7 5.3H2l2.3-9L2 10zm6 8.6 1-4m9-5.3V11m3-6v6M4.2 8h7"/>',
  bar: '<path d="M2.3 21.7 3 18l13-14c1.8-2 4-2 5.4-.7 1.8 1.8.5 4.2-2.1 5.4l-1-1.4.9-1.2L5.1 21zM7.3 13.4l2 1.9M12 8.4l2.1 2"/>',
  swap: '<path d="M2 8h18l-4-4M22 16H4l4 4"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  back: '<path d="m11 5-7 7 7 7M4 12h17"/>',
  next: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  quiet: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  unfull: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  settings:
    '<path d="M10 3H8l-1 3-3 1-1 3 2 2-2 3 2 3 3 .5L10 21h4l2-2.5 3-.5 2-3-2-3 2-2-1-3-3-1-1-3h-2l-2 2z"/><circle cx="12" cy="12" r="3"/>',
  book: '<path d="M5 3h14v18H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 3v18m3-13h5m-5 4h4M3 7h2m-2 5h2m-2 5h2"/>',
  pause: '<path stroke-width="3.1" d="M8 5v14m8-14v14"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/>',
  light: '<path d="M6 3h12v5l-3 4v9H9v-9L6 8zm0 4h12m-6 6v2"/>',
  grab: '<path d="M7 13V6a1.5 1.5 0 0 1 3 0v5-7.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8l-3 5H9l-6-8c-1-1.5 1.3-3 2.6-1.6z"/>',
  shot: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  med: '<path d="M4 6h16v14H4zM9 6V3h6v3m-6 7h6m-3-3v6"/>',
  pulse: '<path d="M2 12h5l2-7 4 15 3-11 2 3h4"/>',
  ammo: '<path d="M4 20h6V6L7 3 4 6zm-1-3h8m3 3h6V6l-3-3-3 3zm-1-3h8"/>',
  team: '<circle cx="9" cy="7" r="3.3"/><path d="M2.5 20v-1q0-5 6.5-5t6.5 5v1zm12-16q6.5 3 0 7m3 3q4 1 4 5v1h-3"/>',
  headphones: '<path d="M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v6H5q-2 0-2-2zm18 0h-4v6h2q2 0 2-2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="M12 22 5 12a8 8 0 0 1 0-6q7-7 14 0a8 8 0 0 1 0 6z"/><circle cx="12" cy="9" r="2.5"/>',
  cassette: '<path d="M2 5h20v14H2zM6 19l1-4h10l1 4M8 8h8a2 2 0 1 1 0 4H8a2 2 0 0 1 0-4zm0 2h.2m7.6 0h.2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9c0-4 6-4 6 0 0 3-3 2.5-3 5m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  copy: '<path d="M8 8h12v13H8zM4 16H3V3h12v1"/>',
  qr: '<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h4m-7 0v4h3m4-7v-1m0 8h-1"/>',
  check: '<path d="m4 13 5 5L20 6"/>',
  key: '<path d="m6 13 7-7h8v8l-6 2-2-2-7 7H3v-5z"/><circle cx="17" cy="10" r="1.2"/>',
  aim: '<path d="m3 12 9-9 9 9-9 9z"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  still: '<path d="M5 4h14v17H5zM8 7h8v8H8zM8 18h5"/>',
}
export function icon(key) {
  return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + icons[key] + '</svg>'
}
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const glyph = (cmd, key, label, more = '') =>
  '<button type="button" data-cmd="' +
  cmd +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '" class="icon-btn ' +
  more +
  '">' +
  icon(key) +
  '</button>'
export const btn = (cmd, text, extra = '', value = '') =>
  '<button type="button" class="action ' +
  extra +
  '" data-cmd="' +
  cmd +
  '" data-value="' +
  esc(value) +
  '">' +
  text +
  '</button>'
