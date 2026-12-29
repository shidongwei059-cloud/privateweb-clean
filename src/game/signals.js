import { asPoint, dist, layouts, doorNumber, locationName } from './world.js'

// Route an urgent call through the existing playable doors. The same destination
// is used for the in-world marker and for the investigator's paper map.
export function signalRoute(s, p) {
  if (!s.team || p.down || p.hidden) return null
  const peers = Object.values(s.players).filter((a) => a.id !== p.id && !a.offline)
  const closest = peers
    .filter((a) => a.down)
    .sort((a, b) => {
      const distance = (o) => (o.room === p.room ? dist(p, o) : 1000)
      return distance(a) - distance(b)
    })[0]
  const recent = peers.filter((a) => a.ping && s.time - a.pingAt < 7.5).sort((a, b) => b.pingAt - a.pingAt)[0]
  const owner = closest || recent
  if (!owner) return null
  const point = closest || owner.ping
  const room = point.room
  const local = room === p.room
  const via = local
    ? null
    : s.mode === 'film'
      ? p.room === 'foyer'
        ? 'cinema'
        : p.room === 'cinema' && room !== 'foyer'
          ? room
          : 'exit'
      : p.room === 'zero' && room === 'refuge' && !s.flags.remembered
        ? 'panel'
        : p.room !== 'hall'
          ? 'exit'
          : ['zero', 'refuge'].includes(room)
            ? 'lift'
            : String(doorNumber(s, room))
  const name = locationName(s, room)
  const target = local
    ? { x: point.x, z: point.z, y: closest ? 0.76 : 1.16 }
    : asPoint(layouts[p.room].spots[via])
  return {
    ...target,
    owner: owner.id,
    help: !!closest,
    via,
    caption: (closest ? '救援' : '集合') + ' · ' + (local ? owner.name : name),
  }
}
