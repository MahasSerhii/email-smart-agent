import { createServer } from 'node:http'

const PORT = Number(process.env.CRM_PORT ?? 4100)

const ORDERS = {
  'ORD-1001': {
    orderId: 'ORD-1001',
    status: 'shipped',
    items: [{ name: 'Garden gloves, medium', quantity: 2 }],
    carrier: 'PostBox',
    trackingNumber: 'PB123456789',
    estimatedDelivery: '2026-12-16',
  },
  'ORD-1002': {
    orderId: 'ORD-1002',
    status: 'processing',
    items: [{ name: 'Work boots, size 43', quantity: 1 }],
    carrier: null,
    trackingNumber: null,
    estimatedDelivery: null,
  },
  'ORD-1003': {
    orderId: 'ORD-1003',
    status: 'delivered',
    items: [{ name: 'Waterproof jacket, L', quantity: 1 }],
    carrier: 'PostBox',
    trackingNumber: 'PB987654321',
    estimatedDelivery: '2026-12-02',
  },
  'ORD-1004': {
    orderId: 'ORD-1004',
    status: 'shipped',
    items: [{ name: 'Pruning shears', quantity: 1 }],
    carrier: 'ParcelGo',
    trackingNumber: 'PG555000111',
    estimatedDelivery: '2026-12-18',
  },
  'ORD-1005': {
    orderId: 'ORD-1005',
    status: 'returned',
    items: [{ name: 'Work boots, size 41', quantity: 1 }],
    carrier: 'ParcelGo',
    trackingNumber: 'PG555000222',
    estimatedDelivery: null,
  },
  'ORD-1006': {
    orderId: 'ORD-1006',
    status: 'cancelled',
    items: [{ name: 'Seed starter kit', quantity: 3 }],
    carrier: null,
    trackingNumber: null,
    estimatedDelivery: null,
  },
}

const send = (response, status, body) => {
  response.writeHead(status, { 'content-type': 'application/json' })
  response.end(JSON.stringify(body))
}

const server = createServer((request, response) => {
  const match = /^\/orders\/([A-Z]{3}-\d{4,8})$/.exec(request.url ?? '')
  if (request.method === 'GET' && request.url === '/health') return send(response, 200, { status: 'ok' })
  if (request.method !== 'GET' || !match) return send(response, 404, { error: 'not_found' })
  const order = ORDERS[match[1]]
  return order ? send(response, 200, order) : send(response, 404, { error: 'order_not_found' })
})

server.listen(PORT, '0.0.0.0', () => process.stdout.write(`mock CRM on ${PORT}\n`))
