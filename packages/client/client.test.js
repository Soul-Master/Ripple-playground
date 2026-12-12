import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as client from './src/index.ts'

test('customer lookup is synchronous and returns independent objects', () => {
  const profile = client.getCustomer(1042)
  assert.equal(profile.id,1042)
  profile.name = 'Changed'
  assert.equal(client.getCustomer(1042).name,'Alex Morgan')
})
test('order query resolves to a list and respects filter and limit',async () => {
  const rows = client.getOrders(1042,{status:'Delivered',limit:1})
  assert.ok(rows instanceof Promise)
  assert.deepEqual((await rows).map(row=>row.id),[8032])
})
test('empty array for customer with no orders',async () => {
  assert.deepEqual(await client.getOrders(1044),[])
})
test('errors preserve synchronous or promise behavior',async () => {
  assert.throws(()=>client.getCustomer(-1), /not found/)
  await assert.rejects(client.getOrder(-1), /not found/)
})
test('summary uses cent precision',async () => {
  const rows = await client.getOrders(1042)
  assert.deepEqual(client.summarize(rows),{orders:4,total:483.49,currency:'USD'})
})
