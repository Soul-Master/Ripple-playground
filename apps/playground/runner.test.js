import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Worker } from 'node:worker_threads'
import ts from 'typescript'
import { compileQuery, workerSource } from './src/runner.js'
import { examples } from './src/examples.js'

const client = readFileSync(new URL(import.meta.resolve('@ripple/client/source')), 'utf8')

// Exercise the same isolated batch code with a Node message bridge.
function run(input, offset = 0) {
  const batch = compileQuery(ts, client, input, offset)
  const bridge = `const {parentPort} = require('node:worker_threads')
    const self = { postMessage: data => parentPort.postMessage(data) }
  `
  return new Promise((resolve, reject) => {
    const worker = new Worker(bridge + workerSource(batch), { eval: true })
    const results = []
    worker.on('message', msg => {
      if (msg.kind === 'set') results.push(msg)
      if (msg.kind === 'done') resolve(results)
    })
    worker.on('error', reject)
    worker.on('exit', () => reject(Error('Batch exited before completion')))
  })
}

test('JSON values and promises retain statement order and selection offsets', async () => {
  const sets = await run(`const id: number = 1042
    Ripple.getOrders(id, { limit: 1 })
    Ripple.getCustomer(id)
    undefined
    null`, 10)
  assert.deepEqual(sets.map(s => s.line), [12, 13, 15])
  assert.equal(JSON.parse(sets[0].json)[0].id, 8051)
  assert.equal(JSON.parse(sets[1].json).id, 1042)
  assert.equal(sets[2].json, 'null')
})

test('rejected expressions do not block later results', async () => {
  const sets = await run("Promise.reject(Error('failed')); return 42; 99")
  assert.equal(sets.length, 2)
  assert.equal(sets[0].error, 'failed')
  assert.equal(sets[1].json, '42')
})

test('syntax errors point to the source line', () => {
  assert.throws(() => compileQuery(ts, client, 'const x: = 0', 4), { line: 5 })
})

for (const example of examples) {
  test(example.name, async () => {
    const sets = await run(example.ts)
    assert.equal(sets.length, ['errors', 'summary'].includes(example.id) ? 3 : 2)
    assert.equal(sets.filter(s => s.error).length, example.id === 'errors' ? 1 : 0)
  })
}
