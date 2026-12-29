import { rooms } from '../game/world.js'
import { buildRoom, packRoom } from './room-model.js'

self.onmessage = ({ data: id }) => {
  const model = buildRoom(id, rooms[id].furnish)
  const { data, transfer } = packRoom(model)
  self.postMessage({ id, data }, transfer)
}
