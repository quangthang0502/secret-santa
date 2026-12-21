// Chèn một người gửi wishlist muộn vào vòng tặng quà đã ghép trên prod.
// Chạy: node scripts/latejoin.mjs "<Họ tên>" "<wishlist>" — mật khẩu quản trị được hỏi ẩn, không lưu.
import { createInterface } from 'node:readline'
const URL_API = process.env.SANTA_URL || 'https://secret-santa.iecgames.workers.dev/api/santa'
const [name, wish] = process.argv.slice(2)
if (!name || !wish) { console.error('Cách dùng: node scripts/latejoin.mjs "<Họ tên>" "<wishlist>"'); process.exit(1) }
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY })
const lines = [], waiting = []
rl.on('line', (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)))
let muted = false
const write = rl._writeToOutput.bind(rl)
rl._writeToOutput = (s) => { if (!muted) write(s) }
// Hidden prompt for the password: nothing typed is echoed.
const ask = (q, hidden) => {
  process.stdout.write(q); muted = !!hidden
  return new Promise((res) => {
    const done = (l) => { if (hidden) { muted = false; process.stdout.write('\n') } res(l.trim()) }
    lines.length ? done(lines.shift()) : waiting.push(done)
  })
}
const call = async (body) => {
  const r = await fetch(URL_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json(); if (!r.ok || j.error) throw Error(j.error || r.status); return j
}
const password = await ask('Mật khẩu quản trị: ', true)
const a = await call({ action: 'admin', password })
const same = a.players.find((p) => p.name.trim().toLowerCase() === name.trim().toLowerCase())
console.log(same ? `Đã có "${same.name}" trong danh sách (team: ${same.team || 'chưa xếp'}).` : `"${name}" chưa có trong danh sách, sẽ thêm mới.`)
for (const t of a.teams) console.log(`  team "${t}": ${a.players.filter((p) => p.team === t && p.sent).length} người đã gửi wishlist, ${a.players.filter((p) => p.team === t && p.sent && !p.seen).length} người chưa mở quà`)
let team = await ask(`Team cho ${name} [${same?.team || 'bỏ trống = không team'}]: `)
if (!team) team = same?.team || ''
if (team && !a.teams.includes(team)) { console.error('Không có team này.'); process.exit(1) }
if ((await ask(`Chèn "${name}" vào team "${team || '(không team)'}" với wishlist trên? (gõ CO): `)) !== 'CO') process.exit(0)
const out = await call({ action: 'latejoin', password, version: a.version, name, wish, team })
const k = out.players.find((p) => p.name.trim().toLowerCase() === name.trim().toLowerCase())
console.log('Xong:', k)
rl.close()
