// The server on the booth machine: whatever is asked of it, it gives out its own folder and nothing else, and it stays up.
import test from 'node:test'
import assert from 'node:assert/strict'
import { get } from 'node:http'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
import { serve } from '../tools/serve.mjs'

/** What the server says to an address that no browser has tidied up before. 0: nothing, for a second */
const ask = (port, address) => new Promise(done => { get({ host: '127.0.0.1', port, path: address, agent: false, timeout: 1000 }, answer => { answer.resume(); done(answer.statusCode) }).on('timeout', function () { this.destroy(); done(0) }).on('error', () => done(0)) })

test('an address that is nonsense is not found, and does not stop the server', async () => {
  const { port, close } = await serve(0)
  try {
    for (const address of ['/%', '/%E0%A4%A.html', '//', '/%00.html', '/..%2f..%2fx.json', '/%5c..%5cx.json', '/README.md']) assert.equal(await ask(port, address), 404, address)
    assert.equal(await ask(port, '/'), 200)
  } finally { close() }
})

// There path.normalize('/') is '\\', and the first page was not found. Its disk takes both kinds of slash, ours does not
test('the game opens on Windows too, where a path has other slashes', async () => {
  const ours = { normalize: path.normalize, extname: path.extname, join: path.join }, { win32 } = path
  const { port, close } = await serve(0)
  Object.assign(path, { normalize: win32.normalize, extname: win32.extname, join: (...parts) => win32.join(...parts).replaceAll('\\', '/') }); syncBuiltinESMExports()
  try { for (const address of ['/', '/?at=NAME', '/index.html', '/today.html', '/assets/cord.png']) assert.equal(await ask(port, address), 200, address) } finally { Object.assign(path, ours); syncBuiltinESMExports(); close() }
})
