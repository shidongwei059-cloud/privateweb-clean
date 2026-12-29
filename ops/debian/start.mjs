import { createGameServer } from './play.mjs'

const port = Number(process.env.PORT)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid service port')
const { server, close } = createGameServer()
server.listen(port, '0.0.0.0', () => console.log('Floor Zero listening on port ' + port))
process.once('SIGTERM', close)
process.once('SIGINT', close)
