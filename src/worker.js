import { DurableObject } from 'cloudflare:workers'
import santa from '../api/santa.js'

const EMPTY = { players: [], time: 0, round: 1 }
const pad = (n) => 'rev:' + String(n).padStart(15, '0')

// One Durable Object holds the whole event as JSON "files": `head` points at the
// latest revision, and every revision is kept (rev:000…1, rev:000…2, …) like before.
export class SantaStore extends DurableObject {
  async execute(body) {
    const storage = this.ctx.storage
    const store = async (method, rev, data) => {
      if (method === 'GET') {
        const head = (await storage.get('head')) ?? 0
        const doc = head ? await storage.get(pad(head)) : null
        return { rev: head, data: doc ? JSON.parse(doc) : structuredClone(EMPTY) }
      }
      if (((await storage.get('head')) ?? 0) !== rev) return false
      await storage.put({ [pad(rev + 1)]: JSON.stringify(data), head: rev + 1 })
      return true
    }
    // RPC drops custom error fields, so report the error as data instead.
    try {
      return { result: await santa.execute(body, store) }
    } catch (e) {
      return { error: e?.message ?? 'error', safe: Boolean(e?.safe) }
    }
  }
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== '/api/santa') return env.ASSETS.fetch(request)
    if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json'))
      return json({}, 405)
    let body
    try {
      body = await request.json()
    } catch {
      return json({ error: 'Yêu cầu không hợp lệ.' }, 400)
    }
    const stub = env.SANTA.get(env.SANTA.idFromName('event'))
    try {
      const out = await stub.execute(body)
      if (!out.error) return json(out.result)
      if (out.safe) return json({ error: out.error }, 400)
      console.error('santa error:', out.error)
    } catch (e) {
      console.error('durable object error:', e)
    }
    return json({ error: 'Chưa kết nối được dữ liệu. Vui lòng thử lại.' }, 503)
  },
}
