// Envia os avisos (push) da TÁ JUNTO — Cloudflare Pages Function.
// O app chama POST /api/notify com o token de login da pessoa e { type, requestId | convId }.
// A função confere no banco se quem chamou realmente fez a ação e só então avisa a outra parte.
//
// Precisa da variável secreta FIREBASE_SERVICE_ACCOUNT no Cloudflare
// (o JSON da conta de serviço do Firebase, colado inteiro). Nunca coloque esse JSON no código.
//
// Sem firebase-admin (não roda no Cloudflare): usa direto as APIs REST do Google
// com WebCrypto — confere o login (JWT do Firebase), lê o Firestore e envia pelo FCM v1.
import { CATEGORIES } from '../../src/config/categories.js'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const catName = id => CATEGORIES.find(c => c.id === id)?.name || 'serviço'
const money = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const first = n => (n || '').split(' ')[0]

/* ---------------- JWT / chaves ---------------- */
const enc = new TextEncoder()
const b64urlToBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0))
const bytesToB64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const jsonB64url = o => bytesToB64url(enc.encode(JSON.stringify(o)))
const RS256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
let jwksCache = { keys: null, until: 0 }

async function googleKeys(f) {
  if (jwksCache.keys && Date.now() < jwksCache.until) return jwksCache.keys
  const res = await f(JWKS_URL)
  if (!res.ok) throw new Error('jwks')
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600)
  jwksCache = { keys: (await res.json()).keys, until: Date.now() + maxAge * 1000 }
  return jwksCache.keys
}

// Confere o token de login do Firebase e devolve o uid de quem chamou
export async function verifyIdToken(token, projectId, f = fetch) {
  const parts = (token || '').split('.')
  if (parts.length !== 3) throw new Error('formato')
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])))
  const p = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])))
  if (header.alg !== 'RS256') throw new Error('alg')
  const jwk = (await googleKeys(f)).find(k => k.kid === header.kid)
  if (!jwk) throw new Error('kid')
  const key = await crypto.subtle.importKey('jwk', jwk, RS256, false, ['verify'])
  const ok = await crypto.subtle.verify(RS256, key, b64urlToBytes(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`))
  if (!ok) throw new Error('assinatura')
  const now = Math.floor(Date.now() / 1000)
  if (p.aud !== projectId || p.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('projeto')
  if (!(p.exp > now - 60) || !(p.iat <= now + 300)) throw new Error('expirado')
  if (typeof p.sub !== 'string' || !p.sub) throw new Error('sub')
  return p.sub
}

// Troca a conta de serviço por um token de acesso do Google (dura 1 h)
let accessCache = { token: null, until: 0, email: null }
async function accessToken(sa, f) {
  if (accessCache.token && accessCache.email === sa.client_email && Date.now() < accessCache.until) return accessCache.token
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging'
  }
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), RS256, false, ['sign'])
  const unsigned = `${jsonB64url({ alg: 'RS256', typ: 'JWT' })}.${jsonB64url(claims)}`
  const sig = await crypto.subtle.sign(RS256, key, enc.encode(unsigned))
  const res = await f('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${unsigned}.${bytesToB64url(sig)}`
  })
  if (!res.ok) throw new Error(`token google ${res.status}`)
  const data = await res.json()
  accessCache = { token: data.access_token, until: Date.now() + (data.expires_in - 120) * 1000, email: sa.client_email }
  return accessCache.token
}

/* ---------------- Firestore (REST) ---------------- */
function fromValue(v) {
  if ('stringValue' in v) return v.stringValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('booleanValue' in v) return v.booleanValue
  if ('nullValue' in v) return null
  if ('timestampValue' in v) return v.timestampValue
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue)
  if ('mapValue' in v) return fromFields(v.mapValue.fields)
  return undefined
}
const fromFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromValue(v)]))
const toValue = v => (Array.isArray(v) ? { arrayValue: { values: v.map(toValue) } } : { stringValue: String(v) })

function firestore(projectId, token, f) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`
  const auth = { Authorization: `Bearer ${token}` }
  return {
    async get(path) {
      const res = await f(`${base}/${path}`, { headers: auth })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`firestore get ${res.status}`)
      const d = await res.json()
      return { id: d.name.split('/').pop(), data: fromFields(d.fields) }
    },
    async where(collection, field, op, value) {
      const res = await f(`${base}:runQuery`, {
        method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op, value: toValue(value) } } } })
      })
      if (!res.ok) throw new Error(`firestore query ${res.status}`)
      return (await res.json()).filter(r => r.document).map(r => ({ id: r.document.name.split('/').pop(), data: fromFields(r.document.fields) }))
    },
    async remove(path) {
      await f(`${base}/${path}`, { method: 'DELETE', headers: auth }).catch(() => {})
    }
  }
}

/* ---------------- Envio ---------------- */
async function send({ db, f, projectId, token }, uids, msg) {
  const list = [...new Set(uids)].filter(Boolean)
  if (!list.length) return 0
  const tokens = []
  for (let i = 0; i < list.length; i += 30) {
    (await db.where('pushTokens', 'uid', 'IN', list.slice(i, i + 30))).forEach(d => tokens.push(d.id))
  }
  let sent = 0
  await Promise.all(tokens.map(async t => {
    const res = await f(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: {
        token: t,
        data: { title: msg.title, body: msg.body, url: msg.url, tag: msg.tag || '' },
        webpush: { headers: { Urgency: 'high', TTL: '86400' } }
      } })
    })
    if (res.ok) { sent++; return }
    // Remove códigos de aparelhos que não existem mais
    const err = await res.text()
    if (res.status === 404 || /UNREGISTERED|registration token is not a valid/i.test(err)) await db.remove(`pushTokens/${encodeURIComponent(t)}`)
  }))
  return sent
}

export async function handle(request, env, f = fetch) {
  if (request.method !== 'POST') return json(405, { error: 'use POST' })
  let sa
  try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || '') } catch { return json(503, { error: 'FIREBASE_SERVICE_ACCOUNT não configurada' }) }
  const projectId = sa.project_id

  // Quem está chamando
  let caller
  try { caller = await verifyIdToken((request.headers.get('authorization') || '').replace(/^Bearer /, ''), projectId, f) } catch { return json(401, { error: 'login inválido' }) }

  let body
  try { body = await request.json() } catch { return json(400, { error: 'corpo inválido' }) }
  const { type, requestId, convId } = body || {}

  try {
    const token = await accessToken(sa, f)
    const db = firestore(projectId, token, f)
    const a = { db, f, projectId, token }

    if (['new_request', 'new_quote', 'updated_quote', 'accepted'].includes(type)) {
      if (typeof requestId !== 'string' || !/^[\w-]+$/.test(requestId)) return json(400, { error: 'requestId' })
      const snap = await db.get(`requests/${requestId}`)
      if (!snap) return json(404, { error: 'pedido não encontrado' })
      const r = snap.data

      if (type === 'new_request') {
        if (r.clientId !== caller) return json(403, { error: 'não é seu pedido' })
        let uids
        if (r.proId) uids = [r.proId]
        else {
          const s = await db.where('pros', 'categoryIds', 'ARRAY_CONTAINS', r.categoryId)
          uids = s.filter(d => d.data.status === 'aprovado' && d.data.available !== false && d.id !== caller).map(d => d.id)
        }
        const sent = await send(a, uids, {
          title: r.proId ? 'Pedido direto para você' : `Pedido novo: ${catName(r.categoryId)}`,
          body: `${r.title} · ${r.bairro}`, url: `/oportunidade/${requestId}`, tag: `req-${requestId}`
        })
        return json(200, { sent })
      }

      if (type === 'new_quote' || type === 'updated_quote') {
        const q = await db.get(`requests/${requestId}/quotes/${caller}`)
        if (!q) return json(403, { error: 'orçamento não encontrado' })
        const sent = await send(a, [r.clientId], {
          title: type === 'new_quote' ? 'Você recebeu um orçamento' : 'Orçamento atualizado',
          body: `${first(q.data.proName)}: ${money(q.data.value)} para "${r.title}"`,
          url: `/pedidos/${requestId}`, tag: `quote-${requestId}-${caller}`
        })
        return json(200, { sent })
      }

      if (type === 'accepted') {
        if (r.clientId !== caller || r.status !== 'fechado' || !r.acceptedProId) return json(403, { error: 'aceite inválido' })
        const sent = await send(a, [r.acceptedProId], {
          title: 'Seu orçamento foi aceito!',
          body: `${r.clientName} fechou "${r.title}". Combine os detalhes na conversa.`,
          url: `/conversas/${r.clientId}_${r.acceptedProId}`, tag: `acc-${requestId}`
        })
        return json(200, { sent })
      }
    }

    if (type === 'new_message') {
      if (typeof convId !== 'string' || !/^[\w-]+$/.test(convId)) return json(400, { error: 'convId' })
      const snap = await db.get(`conversations/${convId}`)
      if (!snap) return json(404, { error: 'conversa não encontrada' })
      const c = snap.data
      if (!c.members?.includes(caller) || c.lastFrom !== caller) return json(403, { error: 'não participa' })
      const iAmClient = c.clientId === caller
      const sent = await send(a, c.members.filter(m => m !== caller), {
        title: iAmClient ? first(c.clientName) || 'Cliente' : first(c.proName) || 'Prestador',
        body: c.lastText || 'Nova mensagem', url: `/conversas/${convId}`, tag: `conv-${convId}`
      })
      return json(200, { sent })
    }

    return json(400, { error: 'tipo desconhecido' })
  } catch (e) {
    console.error('notify', type, e)
    return json(500, { error: 'falha ao enviar' })
  }
}

export const onRequest = ({ request, env }) => handle(request, env)
