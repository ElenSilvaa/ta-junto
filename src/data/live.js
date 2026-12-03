// Dados reais no Firestore: pedidos, orçamentos e conversas.
//
// requests/{id}                       pedido do cliente
// requests/{id}/quotes/{proUid}       orçamento de um prestador (um por prestador)
// conversations/{clienteUid_proUid}   conversa entre cliente e prestador
// conversations/{id}/messages/{auto}  mensagens
import { useEffect, useState } from 'react'
import {
  collection, doc, query, where, orderBy, onSnapshot, writeBatch, serverTimestamp,
  increment, updateDoc, setDoc, limit, getDocs, deleteDoc, arrayUnion, arrayRemove
} from 'firebase/firestore'
import { db, auth } from '../firebase'
import { notify } from '../push'

// Mês atual no formato AAAAMM (o mesmo que as regras de segurança calculam)
export const nowYm = () => { const d = new Date(); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1 }

const tsMs = t => (t?.toMillis ? t.toMillis() : typeof t === 'number' ? t : Date.now())
const withMs = d => ({ id: d.id, ...d.data(), createdAt: tsMs(d.data().createdAt) })

// Nome curto para mostrar ao outro lado: "Marina A."
export const shortName = name => {
  const p = (name || '').trim().split(/\s+/)
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || 'Cliente'
}

/* ---------------- Cliente ---------------- */

export function useMyRequests(uid) {
  const [list, setList] = useState(null)
  useEffect(() => {
    if (!uid) { setList([]); return }
    return onSnapshot(query(collection(db, 'requests'), where('clientId', '==', uid)),
      s => setList(s.docs.map(withMs).sort((a, b) => b.createdAt - a.createdAt)),
      () => setList([]))
  }, [uid])
  return list
}

export function useRequest(id) {
  const [r, setR] = useState(undefined)
  useEffect(() => {
    if (!id) return
    return onSnapshot(doc(db, 'requests', id), s => setR(s.exists() ? withMs(s) : null), () => setR(null))
  }, [id])
  return r
}

// Orçamentos de um pedido (o cliente vê todos; o prestador só o dele)
export function useQuotes(requestId, enabled = true) {
  const [list, setList] = useState(null)
  useEffect(() => {
    if (!requestId || !enabled) { setList([]); return }
    return onSnapshot(collection(db, 'requests', requestId, 'quotes'),
      s => setList(s.docs.map(withMs).sort((a, b) => a.value - b.value)),
      () => setList([]))
  }, [requestId, enabled])
  return list
}

export async function createRequest({ uid, clientName, data }) {
  const ref = doc(collection(db, 'requests'))
  await setDoc(ref, {
    clientId: uid, clientName: shortName(clientName),
    categoryId: data.categoryId, proId: data.proId || null,
    title: data.title.trim(), description: (data.description || '').trim(),
    when: data.when, bairro: (data.bairro || '').trim(), city: 'Cajamar',
    status: 'aberto', quoteCount: 0, acceptedProId: null,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp()
  })
  notify('new_request', { requestId: ref.id })
  return ref.id
}

export async function acceptQuote(requestId, proId) {
  await updateDoc(doc(db, 'requests', requestId), {
    status: 'fechado', acceptedProId: proId, updatedAt: serverTimestamp()
  })
  notify('accepted', { requestId })
}

export function cancelRequest(requestId) {
  return updateDoc(doc(db, 'requests', requestId), { status: 'cancelado', updatedAt: serverTimestamp() })
}

/* ---------------- Prestador ---------------- */

// Pedidos que chegam para o prestador: abertos nas categorias dele + diretos para ele
export function useOpportunities(pro) {
  const [open, setOpen] = useState(null)
  const [direct, setDirect] = useState(null)
  const uid = pro?.id
  const approved = pro?.status === 'aprovado'
  useEffect(() => {
    if (!uid || !approved) { setOpen([]); setDirect([]); return }
    const offs = [
      onSnapshot(query(collection(db, 'requests'), where('proId', '==', null), limit(200)),
        s => setOpen(s.docs.map(withMs)), () => setOpen([])),
      onSnapshot(query(collection(db, 'requests'), where('proId', '==', uid)),
        s => setDirect(s.docs.map(withMs)), () => setDirect([]))
    ]
    return () => offs.forEach(f => f())
  }, [uid, approved])
  if (open === null || direct === null) return null
  const cats = pro.categoryIds || []
  return [...direct, ...open.filter(r => cats.includes(r.categoryId))]
    .filter(r => r.status !== 'cancelado' && (r.status !== 'fechado' || r.acceptedProId === uid))
    .sort((a, b) => b.createdAt - a.createdAt)
}

// O orçamento que eu (prestador) mandei para cada pedido da lista
export function useMyQuotes(uid, requestIds) {
  const [map, setMap] = useState({})
  const key = requestIds.join(',')
  useEffect(() => {
    if (!uid) return
    const offs = requestIds.map(rid => onSnapshot(doc(db, 'requests', rid, 'quotes', uid),
      s => setMap(m => ({ ...m, [rid]: s.exists() ? withMs(s) : null })),
      () => setMap(m => ({ ...m, [rid]: null }))))
    return () => offs.forEach(f => f())
  }, [uid, key]) // eslint-disable-line react-hooks/exhaustive-deps
  return map
}

// Envia ou atualiza o orçamento. Num orçamento novo, conta 1 no limite mensal do plano
// e marca o pedido como "orçado" — tudo numa gravação só, que as regras conferem.
export async function sendQuote({ request, pro, value, message, isNew }) {
  const uid = auth.currentUser.uid
  const b = writeBatch(db)
  const qRef = doc(db, 'requests', request.id, 'quotes', uid)
  const data = { proId: uid, proName: pro.name, value: Number(value), message: message.trim(), updatedAt: serverTimestamp() }
  if (isNew) {
    const ym = nowYm()
    const cur = pro.quotesMonth?.ym === ym ? pro.quotesMonth.count : 0
    b.set(qRef, { ...data, createdAt: serverTimestamp() })
    b.update(doc(db, 'pros', uid), { quotesMonth: { ym, count: cur + 1 } })
    b.update(doc(db, 'requests', request.id), {
      quoteCount: increment(1), updatedAt: serverTimestamp(),
      ...(request.status === 'aberto' ? { status: 'orcado' } : {})
    })
  } else {
    b.update(qRef, data)
  }
  await b.commit()
  notify(isNew ? 'new_quote' : 'updated_quote', { requestId: request.id })
}

export const quotesUsedThisMonth = pro => (pro?.quotesMonth?.ym === nowYm() ? pro.quotesMonth.count : 0)

/* ---------------- Conversas ---------------- */

export const convId = (clientId, proId) => `${clientId}_${proId}`

export function useConversations(uid) {
  const [list, setList] = useState(null)
  useEffect(() => {
    if (!uid) { setList([]); return }
    return onSnapshot(query(collection(db, 'conversations'), where('members', 'array-contains', uid)),
      s => setList(s.docs.map(d => ({ id: d.id, ...d.data(), lastAt: tsMs(d.data().lastAt) })).sort((a, b) => b.lastAt - a.lastAt)),
      () => setList([]))
  }, [uid])
  return list
}

export function useConversation(id) {
  const [c, setC] = useState(undefined)
  useEffect(() => {
    if (!id) return
    return onSnapshot(doc(db, 'conversations', id), s => setC(s.exists() ? { id: s.id, ...s.data() } : null), () => setC(null))
  }, [id])
  return c
}

export function useMessages(id, enabled) {
  const [list, setList] = useState(null)
  useEffect(() => {
    if (!id || !enabled) { setList([]); return }
    return onSnapshot(query(collection(db, 'conversations', id, 'messages'), orderBy('at', 'asc'), limit(300)),
      s => setList(s.docs.map(d => ({ id: d.id, ...d.data(), at: tsMs(d.data().at) }))),
      () => setList([]))
  }, [id, enabled])
  return list
}

// Envia uma mensagem; cria a conversa se for a primeira
export async function sendMessage({ conv, clientId, clientName, proId, proName, text }) {
  const uid = auth.currentUser.uid
  const id = conv?.id || convId(clientId, proId)
  const b = writeBatch(db)
  const cRef = doc(db, 'conversations', id)
  const meta = { lastText: text.slice(0, 140), lastAt: serverTimestamp(), lastFrom: uid, readBy: { [uid]: serverTimestamp() } }
  // merge: cria a conversa se não existir, ou só atualiza o resumo se já existir
  b.set(cRef, conv ? meta : {
    members: [clientId, proId], clientId, proId,
    clientName: shortName(clientName), proName, ...meta
  }, { merge: true })
  b.set(doc(collection(db, 'conversations', id, 'messages')), { from: uid, text, at: serverTimestamp() })
  await b.commit()
  notify('new_message', { convId: id })
  return id
}

export function markRead(conv) {
  const uid = auth.currentUser?.uid
  if (!uid || !conv) return
  return updateDoc(doc(db, 'conversations', conv.id), { [`readBy.${uid}`]: serverTimestamp() }).catch(() => {})
}

export const isUnreadConv = (c, uid) =>
  !!c.lastFrom && c.lastFrom !== uid && tsMs(c.lastAt) > tsMs(c.readBy?.[uid] || 0)

/* ---------------- Excluir conta (LGPD) ---------------- */

// Apaga os dados da pessoa e depois a conta de login.
// Antes de chamar, a pessoa precisa ter feito login de novo (reautenticação).
export async function deleteMyData() {
  const uid = auth.currentUser.uid

  // Pedidos em aberto viram "cancelado"
  const reqs = await getDocs(query(collection(db, 'requests'), where('clientId', '==', uid)))
  for (const d of reqs.docs) {
    if (['aberto', 'orcado'].includes(d.data().status)) {
      await updateDoc(d.ref, { status: 'cancelado', updatedAt: serverTimestamp() }).catch(() => {})
    }
  }
  // Nome removido das conversas
  const convs = await getDocs(query(collection(db, 'conversations'), where('members', 'array-contains', uid)))
  for (const d of convs.docs) {
    const field = d.data().clientId === uid ? 'clientName' : 'proName'
    await updateDoc(d.ref, { [field]: 'Conta excluída' }).catch(() => {})
  }
  // Códigos de aviso do celular
  const toks = await getDocs(query(collection(db, 'pushTokens'), where('uid', '==', uid)))
  for (const d of toks.docs) await deleteDoc(d.ref).catch(() => {})
  // Perfil, cadastro de prestador e documento
  for (const path of [`prosPrivate/${uid}`, `pros/${uid}`, `users/${uid}`]) {
    await deleteDoc(doc(db, path)).catch(() => {})
  }
}

/* ---------------- Denúncias e bloqueio ---------------- */

export const REPORT_REASONS = [
  ['golpe', 'Golpe ou cobrança suspeita'],
  ['ofensa', 'Ofensa, assédio ou ameaça'],
  ['falso', 'Perfil falso ou enganoso'],
  ['servico', 'Serviço não realizado ou mal feito'],
  ['outro', 'Outro motivo']
]

// Cria uma denúncia. Só a equipe (backoffice) consegue ler.
export function createReport({ targetUid, targetType, convId = null, reason, details = '' }) {
  return setDoc(doc(collection(db, 'reports')), {
    reporterId: auth.currentUser.uid, targetUid, targetType, convId,
    reason, details: details.trim().slice(0, 500), status: 'aberta', createdAt: serverTimestamp()
  })
}

// Bloqueia (ou desbloqueia) uma conversa: ninguém manda mais mensagem enquanto estiver bloqueada.
export function setConversationBlocked(convId, blocked) {
  const uid = auth.currentUser.uid
  return updateDoc(doc(db, 'conversations', convId), { blockedBy: blocked ? arrayUnion(uid) : arrayRemove(uid) })
}
