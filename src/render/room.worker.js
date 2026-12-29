import { rooms } from '../game/world.js'
import { buildRoom, packRoom } from './room-model.js'
import { prepareSkin } from '../actors/model.js'

self.onmessage = ({ data: id }) => {
  if (id.startsWith('@')) {
    const { data, transfer } = prepareSkin(id.slice(1))
    self.postMessage({ id, data }, transfer)
    return
  }
  const model = buildRoom(id, rooms[id].furnish)
  const { data, transfer } = packRoom(model)
  self.postMessage({ id, data }, transfer)
}
