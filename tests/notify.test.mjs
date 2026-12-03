// Testa a função de avisos (functions/api/notify.js) com o Google simulado — sem credenciais reais.
// Rode com:  node --test tests/notify.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle } from '../functions/api/notify.js'

const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }
const b64url = b => Buffer.from(b).toString('base64url')
const PROJECT = 'proj-teste'

// "Google" que assina os logins e "conta de serviço" de mentira
const google = await crypto.subtle.generateKey(RS256, true, ['sign', 'verify'])
const saKeys = await crypto.subtle.generateKey(RS256, true, ['sign', 'verify'])
const pkcs8 = Buffer.from(await crypto.subtle.exportKey('pkcs8', saKeys.privateKey)).toString('base64')
const SA = JSON.stringify({ project_id: PROJECT, client_email: 'sa@teste', private_key: `-----BEGIN PRIVATE KEY-----\n${pkcs8.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n` })
const jwk = { ...(await crypto.subtle.exportKey('jwk', google.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' }

async function idToken(uid, over = {}, key = google.privateKey) {
  const now = Math.floor(Date.now() / 1000)
  const h = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }))
  const p = b64url(JSON.stringify({ aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, sub: uid, iat: now, exp: now + 3600, ...over }))
  const sig = await crypto.subtle.sign(RS256, key, new TextEncoder().encode(`${h}.${p}`))
  return `${h}.${p}.${b64url(sig)}`
}

// Firestore em memória, no formato da API REST
const sv = v => Array.isArray(v) ? { arrayValue: { values: v.map(sv) } } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v }
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, sv(v)]))

function fakeGoogle(docs) {
  const calls = { sent: [], deleted: [], tokenOk: false }
  const f = async (url, opt = {}) => {
    const u = String(url)
    if (u.includes('/jwk/')) return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'cache-control': 'max-age=60' } })
    if (u.startsWith('https://oauth2.googleapis.com/token')) {
      const assertion = new URLSearchParams(opt.body).get('assertion')
      const [h, p, s] = assertion.split('.')
      calls.tokenOk = await crypto.subtle.verify(RS256, saKeys.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${h}.${p}`))
      return new Response(JSON.stringify({ access_token: 'AT', expires_in: 3600 }))
    }
    const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`
    if (u === `${base}:runQuery`) {
      assert.equal(opt.headers.Authorization, 'Bearer AT')
      const q = JSON.parse(opt.body).structuredQuery
      const col = q.from[0].collectionId, ff = q.where.fieldFilter
      const val = ff.value.arrayValue ? ff.value.arrayValue.values.map(v => v.stringValue) : ff.value.stringValue
      const out = Object.entries(docs).filter(([path, d]) => path.split('/')[0] === col && path.split('/').length === 2)
        .filter(([, d]) => ff.op === 'IN' ? val.includes(d[ff.field.fieldPath]) : (d[ff.field.fieldPath] || []).includes(val))
        .map(([path, d]) => ({ document: { name: `${base}/${path}`, fields: fields(d) } }))
      return new Response(JSON.stringify(out.length ? out : [{ readTime: 'x' }]))
    }
    if (u.startsWith(base + '/')) {
      const path = decodeURIComponent(u.slice(base.length + 1))
      if (opt.method === 'DELETE') { calls.deleted.push(path); return new Response('{}') }
      const d = docs[path]
      return d ? new Response(JSON.stringify({ name: `${base}/${path}`, fields: fields(d) })) : new Response('{}', { status: 404 })
    }
    if (u === `https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`) {
      const m = JSON.parse(opt.body).message
      if (m.token.startsWith('morto')) return new Response(JSON.stringify({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }), { status: 404 })
      calls.sent.push(m)
      return new Response('{}')
    }
    throw new Error('URL inesperada: ' + u)
  }
  return { f, calls }
}

const req = (token, body) => new Request('https://x/api/notify', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
const env = { FIREBASE_SERVICE_ACCOUNT: SA }

const DOCS = {
  'requests/r1': { clientId: 'cli', title: 'Trocar tomada', bairro: 'Polvilho', categoryId: 'eletrica', status: 'aberto', clientName: 'Ana Lima' },
  'requests/r1/quotes/pro1': { proName: 'Rafael Souza', value: 120 },
  'pros/pro1': { status: 'aprovado', categoryIds: ['eletrica'] },
  'pros/pro2': { status: 'pendente', categoryIds: ['eletrica'] },
  'pros/pro3': { status: 'aprovado', categoryIds: ['eletrica'], available: false },
  'pushTokens/tok-pro1': { uid: 'pro1' },
  'pushTokens/morto-pro1': { uid: 'pro1' },
  'pushTokens/tok-pro2': { uid: 'pro2' },
  'pushTokens/tok-cli': { uid: 'cli' },
  'conversations/cli_pro1': { members: ['cli', 'pro1'], clientId: 'cli', lastFrom: 'pro1', lastText: 'Chego às 14h', clientName: 'Ana Lima', proName: 'Rafael Souza' }
}

test('sem a conta de serviço configurada: 503', async () => {
  const res = await handle(req('x', {}), {}, fakeGoogle(DOCS).f)
  assert.equal(res.status, 503)
})

test('login falso, de outro projeto ou assinado por outra chave: 401', async () => {
  const { f } = fakeGoogle(DOCS)
  assert.equal((await handle(req('lixo', { type: 'new_request', requestId: 'r1' }), env, f)).status, 401)
  assert.equal((await handle(req(await idToken('cli', { aud: 'outro' }), { type: 'new_request', requestId: 'r1' }), env, f)).status, 401)
  assert.equal((await handle(req(await idToken('cli', { exp: 1000 }), { type: 'new_request', requestId: 'r1' }), env, f)).status, 401)
  assert.equal((await handle(req(await idToken('cli', {}, saKeys.privateKey), { type: 'new_request', requestId: 'r1' }), env, f)).status, 401)
})

test('pedido novo avisa só prestadores aprovados e disponíveis da categoria e limpa aparelho morto', async () => {
  const { f, calls } = fakeGoogle(DOCS)
  const res = await handle(req(await idToken('cli'), { type: 'new_request', requestId: 'r1' }), env, f)
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { sent: 1 })
  assert.ok(calls.tokenOk, 'assinatura da conta de serviço válida')
  assert.deepEqual(calls.sent.map(m => m.token), ['tok-pro1'])
  assert.equal(calls.sent[0].data.title, 'Pedido novo: Eletricista')
  assert.equal(calls.sent[0].data.url, '/oportunidade/r1')
  assert.deepEqual(calls.deleted, ['pushTokens/morto-pro1'])
})

test('outra pessoa não pode disparar aviso do pedido de alguém: 403', async () => {
  const { f } = fakeGoogle(DOCS)
  assert.equal((await handle(req(await idToken('intruso'), { type: 'new_request', requestId: 'r1' }), env, f)).status, 403)
  assert.equal((await handle(req(await idToken('pro2'), { type: 'new_quote', requestId: 'r1' }), env, f)).status, 403)
})

test('orçamento novo avisa o cliente com nome e valor', async () => {
  const { f, calls } = fakeGoogle(DOCS)
  const res = await handle(req(await idToken('pro1'), { type: 'new_quote', requestId: 'r1' }), env, f)
  assert.equal(res.status, 200)
  assert.deepEqual(calls.sent.map(m => m.token), ['tok-cli'])
  assert.match(calls.sent[0].data.body, /^Rafael: R\$\s?120 para "Trocar tomada"$/)
})

test('mensagem avisa a outra parte; quem não mandou a última não dispara', async () => {
  const { f, calls } = fakeGoogle(DOCS)
  const ok = await handle(req(await idToken('pro1'), { type: 'new_message', convId: 'cli_pro1' }), env, f)
  assert.equal(ok.status, 200)
  assert.deepEqual(calls.sent.map(m => [m.token, m.data.title, m.data.body]), [['tok-cli', 'Rafael', 'Chego às 14h']])
  assert.equal((await handle(req(await idToken('cli'), { type: 'new_message', convId: 'cli_pro1' }), env, f)).status, 403)
})

test('ids com caracteres estranhos são recusados', async () => {
  const { f } = fakeGoogle(DOCS)
  assert.equal((await handle(req(await idToken('cli'), { type: 'new_request', requestId: '../users/x' }), env, f)).status, 400)
})
