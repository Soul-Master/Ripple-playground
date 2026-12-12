export const examples = [
  {
    id:'orders', name:'Customer orders', icon:'cart',
    description:'Get a customer and their recent orders in a single run.',
    ts:`const customerId: number = 1042

// Get the customer profile
Ripple.getCustomer(customerId)

// Fetch the four most recent orders
Ripple.getOrders(customerId, {
  limit: 4
})`
  },
  {
    id:'customers', name:'List customers', icon:'users',
    description:'Read a collection and project the fields you need.',
    ts:`const customers: Ripple.Customer[] =
  Ripple.listCustomers()

// All customer records
customers

// Select names and plans
customers.map(({ name, plan }) => ({
  name,
  plan
}))`
  },
  {
    id:'filter', name:'Filter orders', icon:'filter',
    description:'Compare two filtered queries for the same customer.',
    ts:`const id: number = 1042

const status: Ripple.Status = 'Delivered'
Ripple.getOrders(id, { status })

Ripple.getOrders(id, {
  status: 'Pending'
})`
  },
  {
    id:'details',name:'Order details',icon:'form',
    description:'Use an awaited result to look up a single order.',
    ts:`const rows: Ripple.Order[] =
  await Ripple.getOrders(1042, { limit: 2 })

rows

// Look up the newest order
await Ripple.getOrder(rows[0].id)`
  },
  {
    id:'summary',name:'Sales summary',icon:'chart',
    description:'Compare totals for each customer with a combined total.',
    ts:`const first = await Ripple.getOrders(1042)
const second = await Ripple.getOrders(1043)

// One result set per expression
Ripple.summarize(first)
Ripple.summarize(second)

// Combine both arrays
Ripple.summarize([...first, ...second])`
  },
  {
    id:'errors',name:'Error handling',icon:'alert',
    description:'Inspect a rejected promise and continue with the next query.',
    ts:`// Missing order
Ripple.getOrder(9999)

// Valid order
Ripple.getOrder(8051)

// A customer with no orders
Ripple.getOrders(1044)`
  }
]
export const api = {
  getCustomer:['getCustomer(id: number): Customer','Return a customer immediately. An unknown ID throws an error.', 'const id: number = 1042\nRipple.getCustomer(id)'],
  listCustomers:['listCustomers(): Customer[]','Read all sample customers synchronously. Each item includes id, name, email and plan.', 'Ripple.listCustomers()'],
  getOrders:['getOrders(id: number, filter?: { status?: Status, limit?: number }): Promise<Order[]>','Fetch orders for a customer, newest first. Status accepts Delivered, Shipped or Pending. A customer without orders returns an empty array.', "Ripple.getOrders(1042, {\n  status: 'Delivered',\n  limit: 2\n})"],
  getOrder:['getOrder(id: number): Promise<Order>','Fetch one order asynchronously. Missing order IDs reject the promise.', 'await Ripple.getOrder(8051)'],
  summarize:['summarize(rows: Order[]): { orders: number, total: number, currency: string }','Sum the order amounts in USD. The sample client uses integer cents to calculate totals.', 'const rows = await Ripple.getOrders(1042)\nRipple.summarize(rows)']
}
