// The game on this machine only: node tools/serve.mjs [port]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.flac': 'audio/flac' }

export const serve = port => new Promise(done => {
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)).replace(/\/$/, '/index.html'), kind = kinds[extname(path)]
    const body = kind && !path.includes('..') ? await readFile(join(root, path)).catch(() => null) : null
    if (body) response.writeHead(200, { 'content-type': kind, 'cache-control': 'no-store' }).end(body)
    else response.writeHead(404).end()
  })
  server.listen(port, '127.0.0.1', () => done({ port: server.address().port, close: () => server.close() }))
})
if (argv[1] === import.meta.filename) { const { port } = await serve(Number(argv[2] ?? 5180)); console.log(`http://127.0.0.1:${port}/`) }
