// Static demo client. Replace these functions with your API adapter.
export type Status = 'Delivered' | 'Shipped' | 'Pending'
export interface Customer {
  id: number
  name: string
  email: string
  plan: 'Pro' | 'Team' | 'Free'
}
export interface Order {
  id: number
  date: string
  status: Status
  total: number
}
const customers: Customer[] = [
  { id: 1042, name: 'Alex Morgan', email: 'alex@example.com', plan: 'Pro' },
  { id: 1043, name: 'Maya Chen', email: 'maya@example.com', plan: 'Team' },
  { id: 1044, name: 'Noah Park', email: 'noah@example.com', plan: 'Free' }
]
const orders: Record<number, Order[]> = {
  1042: [
    { id: 8051, date: '2026-06-18', status: 'Pending', total: 89.5 },
    { id: 8047, date: '2026-06-15', status: 'Shipped', total: 124 },
    { id: 8032, date: '2026-06-09', status: 'Delivered', total: 59.99 },
    { id: 8019, date: '2026-06-02', status: 'Delivered', total: 210 },
  ],
  1043: [
    { id: 8048, date: '2026-06-16', status: 'Shipped', total: 159 },
    { id: 8041, date: '2026-06-13', status: 'Delivered', total: 85 }
  ],
  1044: []
}
const delay = () => new Promise<void>(resolve => setTimeout(resolve, 120))
export function getCustomer(id: number): Customer {
  const customer = customers.find(c => c.id === id)
  if (!customer) throw new Error('Customer ' + id + ' was not found')
  return { ...customer }
}
export function listCustomers(): Customer[] {
  return customers.map(c => ({ ...c }))
}
export async function getOrders(id: number, filter?: {status?: Status, limit?: number}): Promise<Order[]> {
  await delay()
  getCustomer(id)
  const rows = orders[id].filter(o => !filter?.status || o.status === filter.status)
  return rows.slice(0, filter?.limit ?? rows.length).map(o => ({ ...o }))
}
export async function getOrder(id: number): Promise<Order> {
  await delay()
  const row = Object.values(orders).flat().find(o => o.id === id)
  if (!row) throw new Error('Order ' + id + ' was not found')
  return { ...row }
}
export function summarize(rows: Order[]) {
  const cents = rows.reduce((n, row) => n + Math.round(row.total * 100), 0)
  return { orders: rows.length, total: cents / 100, currency: 'USD' }
}
