// Invitations intentionally contain only the room code. The temporary seat
// ticket must never be copied to another player's phone.
export function invitationURL(code, address) {
  const { protocol, origin, hostname, pathname } = new URL(address)
  if (
    !['http:', 'https:'].includes(protocol) ||
    !/^[A-Z0-9]{5}$/.test(code) ||
    /^(?:127\.|0\.0\.0\.0$|\[::1?\]$|(?:.*\.)?localhost\.?$)/.test(hostname)
  )
    return ''
  const invite = new URL(origin)
  invite.pathname = pathname.endsWith('/index.html') ? pathname.slice(0, -10) : pathname
  invite.searchParams.set('join', code)
  return invite.href
}

export function joinedRoomCode(search) {
  const code = new URLSearchParams(search).get('join')?.trim().toUpperCase()
  return /^[A-Z0-9]{5}$/.test(code) ? code : ''
}
