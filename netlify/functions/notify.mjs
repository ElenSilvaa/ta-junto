// Envia os avisos (push) da TÁ JUNTO.
// O app chama POST /.netlify/functions/notify com o token de login da pessoa e { type, requestId | convId }.
// A função confere no banco se quem chamou realmente fez a ação e só então avisa a outra parte.
//
// Precisa da variável de ambiente FIREBASE_SERVICE_ACCOUNT no Netlify
// (o JSON da conta de serviço do Firebase, colado inteiro). Nunca coloque esse JSON no código.
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { CATEGORIES } from '../../src/config/categories.js'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const catName = id => CATEGORIES.find(c => c.id === id)?.name || 'serviço'
const money = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const first = n => (n || '').split(' ')[0]

function admin() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT não configurada')
    initializeApp({ credential: cert(JSON.parse(raw)) })
  }
  return { auth: getAuth(), db: getFirestore(), fcm: getMessaging() }
}

async function tokensOf(db, uids) {
  const out = []
  for (let i = 0; i < uids.length; i += 30) {
    const s = await db.collection('pushTokens').where('uid', 'in', uids.slice(i, i + 30)).get()
    s.forEach(d => out.push(d.id))
  }
  return out
}

async function send({ db, fcm }, uids, msg) {
  const list = [...new Set(uids)].filter(Boolean)
  if (!list.length) return 0
  const tokens = await tokensOf(db, list)
  if (!tokens.length) return 0
  let sent = 0
  for (let i = 0; i < tokens.length; i += 500) {
    const batch = tokens.slice(i, i + 500)
    const res = await fcm.sendEachForMulticast({
      tokens: batch,
      data: { title: msg.title, body: msg.body, url: msg.url, tag: msg.tag || '' },
      webpush: { headers: { Urgency: 'high', TTL: '86400' } }
    })
    sent += res.successCount
    // Remove códigos de aparelhos que não existem mais
    const dead = res.responses.map((r, j) => (!r.success && /not-registered|invalid-argument|invalid-registration/.test(r.error?.code || '') ? batch[j] : null)).filter(Boolean)
    await Promise.all(dead.map(t => db.collection('pushTokens').doc(t).delete().catch(() => {})))
  }
  return sent
}

export default async req => {
  if (req.method !== 'POST') return json(405, { error: 'use POST' })
  let a
  try { a = admin() } catch (e) { return json(503, { error: e.message }) }

  // Quem está chamando
  const idToken = (req.headers.get('authorization') || '').replace(/^Bearer /, '')
  let caller
  try { caller = (await a.auth.verifyIdToken(idToken)).uid } catch { return json(401, { error: 'login inválido' }) }

  let body
  try { body = await req.json() } catch { return json(400, { error: 'corpo inválido' }) }
  const { type, requestId, convId } = body || {}
  const { db } = a

  try {
    if (['new_request', 'new_quote', 'updated_quote', 'accepted'].includes(type)) {
      if (typeof requestId !== 'string' || !requestId) return json(400, { error: 'requestId' })
      const snap = await db.collection('requests').doc(requestId).get()
      if (!snap.exists) return json(404, { error: 'pedido não encontrado' })
      const r = snap.data()

      if (type === 'new_request') {
        if (r.clientId !== caller) return json(403, { error: 'não é seu pedido' })
        let uids
        if (r.proId) uids = [r.proId]
        else {
          const s = await db.collection('pros').where('categoryIds', 'array-contains', r.categoryId).get()
          uids = s.docs.filter(d => d.data().status === 'aprovado' && d.data().available !== false && d.id !== caller).map(d => d.id)
        }
        const sent = await send(a, uids, {
          title: r.proId ? 'Pedido direto para você' : `Pedido novo: ${catName(r.categoryId)}`,
          body: `${r.title} · ${r.bairro}`, url: `/oportunidade/${requestId}`, tag: `req-${requestId}`
        })
        return json(200, { sent })
      }

      if (type === 'new_quote' || type === 'updated_quote') {
        const q = await db.collection('requests').doc(requestId).collection('quotes').doc(caller).get()
        if (!q.exists) return json(403, { error: 'orçamento não encontrado' })
        const sent = await send(a, [r.clientId], {
          title: type === 'new_quote' ? 'Você recebeu um orçamento' : 'Orçamento atualizado',
          body: `${first(q.data().proName)}: ${money(q.data().value)} para "${r.title}"`,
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
      if (typeof convId !== 'string' || !convId) return json(400, { error: 'convId' })
      const snap = await db.collection('conversations').doc(convId).get()
      if (!snap.exists) return json(404, { error: 'conversa não encontrada' })
      const c = snap.data()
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

