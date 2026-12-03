// Testes das regras de segurança (firestore.rules) no emulador local.
// Rode com:  npm run test:rules
// Não toca no Firebase real: usa o projeto "demo-ta-junto", que só existe no emulador.
import { test, before, after, beforeEach } from 'node:test'
import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment, assertSucceeds, assertFails
} from '@firebase/rules-unit-testing'
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, writeBatch, increment, serverTimestamp
} from 'firebase/firestore'

let env
const now = new Date()
const YM = now.getUTCFullYear() * 100 + now.getUTCMonth() + 1

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ta-junto',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 }
  })
})
after(() => env.cleanup())

// Cenário base: Ana (cliente), Bia (prestadora aprovada de Design, Free),
// Caio (prestador aprovado de Elétrica, Pro), Duda (prestadora de Design em análise), Eva (admin)
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/eva'), { nome: 'Eva' })
    await setDoc(doc(db, 'users/ana'), { role: 'cliente', name: 'Ana Lima' })
    const pro = (name, cats, status, plan) => ({ name, categoryIds: cats, status, plan, badges: [], services: [{ name: 'X', price: 10 }], headline: 'h' })
    await setDoc(doc(db, 'pros/bia'), pro('Bia Souza', ['design'], 'aprovado', 'free'))
    await setDoc(doc(db, 'pros/caio'), pro('Caio Reis', ['eletrica'], 'aprovado', 'pro'))
    await setDoc(doc(db, 'pros/duda'), pro('Duda Melo', ['design'], 'pendente', 'free'))
  })
})

const as = uid => env.authenticatedContext(uid).firestore()
const anon = () => env.unauthenticatedContext().firestore()

const newRequest = (over = {}) => ({
  clientId: 'ana', clientName: 'Ana L.', categoryId: 'design', proId: null,
  title: 'Logo para minha loja', description: '', when: 'Esta semana', bairro: 'Polvilho', city: 'Cajamar',
  status: 'aberto', quoteCount: 0, acceptedProId: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  ...over
})

async function seedRequest(id = 'r1', over = {}) {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'requests', id), { ...newRequest(over), createdAt: new Date(), updatedAt: new Date() }))
}

// Mesmo formato de gravação que o app usa (src/data/live.js → sendQuote)
function quoteBatch(db, proUid, rid, { value = 500, currentCount = 0, currentYm = YM, status = 'aberto', proName = 'Bia Souza' } = {}) {
  const b = writeBatch(db)
  const cur = currentYm === YM ? currentCount : 0
  b.set(doc(db, 'requests', rid, 'quotes', proUid), { proId: proUid, proName, value, message: 'Faço sim', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  b.update(doc(db, 'pros', proUid), { quotesMonth: { ym: YM, count: cur + 1 } })
  b.update(doc(db, 'requests', rid), { quoteCount: increment(1), updatedAt: serverTimestamp(), ...(status === 'aberto' ? { status: 'orcado' } : {}) })
  return b.commit()
}

/* ---------------- Pedidos ---------------- */

test('cliente cria pedido aberto', async () => {
  await assertSucceeds(setDoc(doc(as('ana'), 'requests/r1'), newRequest()))
})

test('ninguém cria pedido em nome de outra pessoa', async () => {
  await assertFails(setDoc(doc(as('bia'), 'requests/r1'), newRequest()))
  await assertFails(setDoc(doc(anon(), 'requests/r1'), newRequest()))
})

test('pedido não pode nascer já fechado ou com orçamentos', async () => {
  await assertFails(setDoc(doc(as('ana'), 'requests/r1'), newRequest({ status: 'fechado' })))
  await assertFails(setDoc(doc(as('ana'), 'requests/r1'), newRequest({ quoteCount: 3 })))
})

test('prestador aprovado vê pedidos abertos; quem está em análise ou visitante não', async () => {
  await seedRequest('r1')
  await assertSucceeds(getDocs(query(collection(as('bia'), 'requests'), where('proId', '==', null))))
  await assertFails(getDocs(query(collection(as('duda'), 'requests'), where('proId', '==', null))))
  await assertFails(getDocs(query(collection(anon(), 'requests'), where('proId', '==', null))))
})

test('cliente vê só os próprios pedidos', async () => {
  await seedRequest('r1')
  await assertSucceeds(getDocs(query(collection(as('ana'), 'requests'), where('clientId', '==', 'ana'))))
  await assertFails(getDoc(doc(as('zeca'), 'requests/r1')))
  await assertFails(getDocs(collection(as('zeca'), 'requests')))
})

test('pedido direto para um prestador não aparece para outro', async () => {
  await seedRequest('r1', { proId: 'caio', categoryId: 'eletrica' })
  await assertSucceeds(getDoc(doc(as('caio'), 'requests/r1')))
  await assertFails(getDoc(doc(as('bia'), 'requests/r1')))
})

/* ---------------- Orçamentos ---------------- */

test('prestador aprovado manda orçamento (com contador do mês)', async () => {
  await seedRequest('r1')
  await assertSucceeds(quoteBatch(as('bia'), 'bia', 'r1'))
  let r
  await env.withSecurityRulesDisabled(async ctx => { r = (await getDoc(doc(ctx.firestore(), 'requests/r1'))).data() })
  if (r.quoteCount !== 1 || r.status !== 'orcado') throw new Error('pedido não foi atualizado')
})

test('orçamento sem contar no limite do mês é recusado', async () => {
  await seedRequest('r1')
  const db = as('bia'), b = writeBatch(db)
  b.set(doc(db, 'requests/r1/quotes/bia'), { proId: 'bia', proName: 'Bia Souza', value: 500, message: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  b.update(doc(db, 'requests/r1'), { quoteCount: increment(1), status: 'orcado', updatedAt: serverTimestamp() })
  await assertFails(b.commit())
})

test('plano Free: o 4º orçamento do mês é recusado', async () => {
  await seedRequest('r1'); await seedRequest('r2'); await seedRequest('r3'); await seedRequest('r4')
  const db = as('bia')
  await assertSucceeds(quoteBatch(db, 'bia', 'r1', { currentCount: 0 }))
  await assertSucceeds(quoteBatch(db, 'bia', 'r2', { currentCount: 1 }))
  await assertSucceeds(quoteBatch(db, 'bia', 'r3', { currentCount: 2 }))
  await assertFails(quoteBatch(db, 'bia', 'r4', { currentCount: 3 }))
})

test('prestador não consegue zerar o próprio contador', async () => {
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), 'pros/bia'), { quotesMonth: { ym: YM, count: 3 } }))
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { quotesMonth: { ym: YM, count: 0 } }))
})

test('plano Pro: orçamentos além de 3 são aceitos', async () => {
  for (const id of ['e1', 'e2', 'e3', 'e4']) await seedRequest(id, { categoryId: 'eletrica' })
  const db = as('caio')
  for (const [i, id] of ['e1', 'e2', 'e3', 'e4'].entries()) await assertSucceeds(quoteBatch(db, 'caio', id, { currentCount: i, proName: 'Caio Reis' }))
})

test('prestador em análise não manda orçamento', async () => {
  await seedRequest('r1')
  await assertFails(quoteBatch(as('duda'), 'duda', 'r1', { proName: 'Duda Melo' }))
})

test('ninguém manda orçamento em nome de outro prestador', async () => {
  await seedRequest('r1')
  await assertFails(quoteBatch(as('caio'), 'bia', 'r1'))
})

test('cliente vê os orçamentos do pedido; outro prestador não vê o orçamento alheio', async () => {
  await seedRequest('r1')
  await quoteBatch(as('bia'), 'bia', 'r1')
  await assertSucceeds(getDocs(collection(as('ana'), 'requests/r1/quotes')))
  await assertSucceeds(getDoc(doc(as('bia'), 'requests/r1/quotes/bia')))
  await assertFails(getDoc(doc(as('caio'), 'requests/r1/quotes/bia')))
})

/* ---------------- Aceite e cancelamento ---------------- */

test('cliente aceita um orçamento que existe', async () => {
  await seedRequest('r1')
  await quoteBatch(as('bia'), 'bia', 'r1')
  await assertSucceeds(updateDoc(doc(as('ana'), 'requests/r1'), { status: 'fechado', acceptedProId: 'bia', updatedAt: serverTimestamp() }))
  // depois de fechado, o orçamento não pode mais ser alterado
  await assertFails(updateDoc(doc(as('bia'), 'requests/r1/quotes/bia'), { value: 1, updatedAt: serverTimestamp() }))
})

test('não dá para aceitar orçamento que não existe, nem aceitar pedido de outra pessoa', async () => {
  await seedRequest('r1')
  await assertFails(updateDoc(doc(as('ana'), 'requests/r1'), { status: 'fechado', acceptedProId: 'caio', updatedAt: serverTimestamp() }))
  await quoteBatch(as('bia'), 'bia', 'r1')
  await assertFails(updateDoc(doc(as('bia'), 'requests/r1'), { status: 'fechado', acceptedProId: 'bia', updatedAt: serverTimestamp() }))
})

test('cliente cancela o próprio pedido', async () => {
  await seedRequest('r1')
  await assertSucceeds(updateDoc(doc(as('ana'), 'requests/r1'), { status: 'cancelado', updatedAt: serverTimestamp() }))
})

/* ---------------- Conversas ---------------- */

const conv = (lastFrom = 'ana') => ({
  members: ['ana', 'bia'], clientId: 'ana', proId: 'bia', clientName: 'Ana L.', proName: 'Bia Souza',
  lastText: 'Oi', lastAt: serverTimestamp(), lastFrom, readBy: { [lastFrom]: serverTimestamp() }
})

function sendMsg(db, from, text = 'Oi', first = false) {
  const b = writeBatch(db)
  if (first) b.set(doc(db, 'conversations/ana_bia'), conv(from), { merge: true })
  else b.set(doc(db, 'conversations/ana_bia'), { lastText: text, lastAt: serverTimestamp(), lastFrom: from, readBy: { [from]: serverTimestamp() } }, { merge: true })
  b.set(doc(collection(db, 'conversations/ana_bia/messages')), { from, text, at: serverTimestamp() })
  return b.commit()
}

test('cliente abre conversa e os dois trocam mensagens', async () => {
  await assertSucceeds(sendMsg(as('ana'), 'ana', 'Oi Bia!', true))
  await assertSucceeds(sendMsg(as('bia'), 'bia', 'Oi Ana!'))
  await assertSucceeds(getDocs(collection(as('ana'), 'conversations/ana_bia/messages')))
  await assertSucceeds(getDocs(query(collection(as('bia'), 'conversations'), where('members', 'array-contains', 'bia'))))
})

test('quem não participa não lê nem escreve na conversa', async () => {
  await sendMsg(as('ana'), 'ana', 'Oi', true)
  await assertFails(getDoc(doc(as('caio'), 'conversations/ana_bia')))
  await assertFails(getDocs(collection(as('caio'), 'conversations/ana_bia/messages')))
  await assertFails(sendMsg(as('caio'), 'caio', 'Ei'))
})

test('ninguém manda mensagem fingindo ser outra pessoa', async () => {
  await sendMsg(as('ana'), 'ana', 'Oi', true)
  const db = as('bia')
  await assertFails(setDoc(doc(collection(db, 'conversations/ana_bia/messages')), { from: 'ana', text: 'falso', at: serverTimestamp() }))
})

test('conversa com id que não bate com os participantes é recusada', async () => {
  await assertFails(setDoc(doc(as('ana'), 'conversations/qualquer'), conv()))
})

/* ---------------- Cadastro do prestador ---------------- */

test('prestador não se aprova, não muda plano nem dá selo para si', async () => {
  await assertFails(updateDoc(doc(as('duda'), 'pros/duda'), { status: 'aprovado' }))
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { plan: 'premium' }))
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { badges: ['verificado'] }))
})

test('prestador pausa e volta a ficar disponível', async () => {
  await assertSucceeds(updateDoc(doc(as('bia'), 'pros/bia'), { available: false }))
  await assertSucceeds(updateDoc(doc(as('bia'), 'pros/bia'), { available: true }))
})

test('admin aprova, dá selo e muda plano', async () => {
  await assertSucceeds(updateDoc(doc(as('eva'), 'pros/duda'), { status: 'aprovado', badges: ['verificado'], plan: 'pro' }))
})

test('dados privados e perfis de usuários ficam protegidos', async () => {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'prosPrivate/bia'), { docType: 'CPF', docNumber: '00000000000' }))
  await assertFails(getDoc(doc(as('ana'), 'prosPrivate/bia')))
  await assertSucceeds(getDoc(doc(as('eva'), 'prosPrivate/bia')))
  await assertFails(getDoc(doc(as('bia'), 'users/ana')))
  await assertFails(getDocs(query(collection(anon(), 'pros'))))
  await assertSucceeds(getDocs(query(collection(anon(), 'pros'), where('status', '==', 'aprovado'))))
})

/* ---------------- Excluir conta e avisos ---------------- */

test('pessoa apaga o próprio perfil e cadastro, mas não o de outra', async () => {
  await assertSucceeds(deleteDoc(doc(as('ana'), 'users/ana')))
  await assertSucceeds(deleteDoc(doc(as('bia'), 'pros/bia')))
  await assertFails(deleteDoc(doc(as('ana'), 'pros/caio')))
})

test('código de aviso: só o dono grava, lê e apaga', async () => {
  await assertSucceeds(setDoc(doc(as('ana'), 'pushTokens/tok-ana'), { uid: 'ana', ua: 'x', updatedAt: serverTimestamp() }))
  await assertFails(setDoc(doc(as('bia'), 'pushTokens/tok-ana'), { uid: 'bia', ua: 'x', updatedAt: serverTimestamp() }))
  await assertFails(setDoc(doc(as('bia'), 'pushTokens/tok-x'), { uid: 'ana', ua: 'x', updatedAt: serverTimestamp() }))
  await assertFails(getDoc(doc(as('bia'), 'pushTokens/tok-ana')))
  await assertSucceeds(getDocs(query(collection(as('ana'), 'pushTokens'), where('uid', '==', 'ana'))))
  await assertSucceeds(deleteDoc(doc(as('ana'), 'pushTokens/tok-ana')))
})

/* ---------------- Fotos ---------------- */

const PH = 'https://res.cloudinary.com/ck2jjogb/image/upload/v1/tajunto/abc.jpg'
const many = n => Array.from({ length: n }, (_, i) => ({ url: PH.replace('abc', 'f' + i) }))

test('prestador salva foto do Cloudinary da TÁ JUNTO, mas não de outro site', async () => {
  await assertSucceeds(updateDoc(doc(as('bia'), 'pros/bia'), { photoUrl: PH }))
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { photoUrl: 'https://exemplo.com/x.jpg' }))
  await assertSucceeds(updateDoc(doc(as('bia'), 'pros/bia'), { photoUrl: null }))
})

test('portfólio respeita o limite do plano (Free 5, Pro 10)', async () => {
  await assertSucceeds(updateDoc(doc(as('bia'), 'pros/bia'), { portfolio: many(5) }))
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { portfolio: many(6) }))
  await assertSucceeds(updateDoc(doc(as('caio'), 'pros/caio'), { portfolio: many(10) }))
  await assertFails(updateDoc(doc(as('caio'), 'pros/caio'), { portfolio: many(11) }))
})

/* ---------------- Denúncias e bloqueio ---------------- */

const report = (over = {}) => ({ reporterId: 'ana', targetUid: 'bia', targetType: 'perfil', convId: null, reason: 'golpe', details: 'x', status: 'aberta', createdAt: serverTimestamp(), ...over })

test('pessoa denuncia outra; só a equipe lê a denúncia', async () => {
  await assertSucceeds(setDoc(doc(as('ana'), 'reports/r1'), report()))
  await assertFails(setDoc(doc(as('ana'), 'reports/r2'), report({ reporterId: 'caio' })))
  await assertFails(setDoc(doc(as('ana'), 'reports/r3'), report({ targetUid: 'ana' })))
  await assertFails(getDoc(doc(as('ana'), 'reports/r1')))
  await assertFails(getDoc(doc(as('bia'), 'reports/r1')))
  await assertSucceeds(getDoc(doc(as('eva'), 'reports/r1')))
  await assertSucceeds(updateDoc(doc(as('eva'), 'reports/r1'), { status: 'resolvida' }))
})

test('conversa bloqueada não recebe mensagens; só quem bloqueou desbloqueia', async () => {
  await sendMsg(as('ana'), 'ana', 'Oi', true)
  await assertSucceeds(updateDoc(doc(as('ana'), 'conversations/ana_bia'), { blockedBy: ['ana'] }))
  await assertFails(sendMsg(as('bia'), 'bia', 'Ei'))
  await assertFails(sendMsg(as('ana'), 'ana', 'Ei'))
  await assertFails(updateDoc(doc(as('bia'), 'conversations/ana_bia'), { blockedBy: [] }))
  await assertSucceeds(updateDoc(doc(as('ana'), 'conversations/ana_bia'), { blockedBy: [] }))
  await assertSucceeds(sendMsg(as('bia'), 'bia', 'Voltou'))
})

test('equipe lê mensagens de conversa denunciada; outros não', async () => {
  await sendMsg(as('ana'), 'ana', 'Oi', true)
  await assertSucceeds(getDocs(collection(as('eva'), 'conversations/ana_bia/messages')))
  await assertFails(getDocs(collection(as('caio'), 'conversations/ana_bia/messages')))
})

/* ---------------- Cliente suspenso ---------------- */

test('equipe suspende cliente; ele não se reativa sozinho', async () => {
  await assertSucceeds(updateDoc(doc(as('eva'), 'users/ana'), { suspended: true, suspendedNote: 'teste' }))
  await assertFails(updateDoc(doc(as('ana'), 'users/ana'), { suspended: false }))
  await assertSucceeds(updateDoc(doc(as('ana'), 'users/ana'), { bairro: 'Centro' }))
})

test('cliente suspenso não faz pedido nem manda mensagem', async () => {
  await sendMsg(as('ana'), 'ana', 'Oi', true)
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), 'users/ana'), { suspended: true }))
  await assertFails(setDoc(doc(as('ana'), 'requests/r9'), newRequest()))
  await assertFails(sendMsg(as('ana'), 'ana', 'Ei'))
  await env.withSecurityRulesDisabled(ctx => updateDoc(doc(ctx.firestore(), 'users/ana'), { suspended: false }))
  await assertSucceeds(setDoc(doc(as('ana'), 'requests/r9'), newRequest()))
})

test('ninguém cria a própria conta já com suspensão', async () => {
  await assertFails(setDoc(doc(as('novo'), 'users/novo'), { role: 'cliente', name: 'Novo', suspended: true }))
  await assertSucceeds(setDoc(doc(as('novo'), 'users/novo'), { role: 'cliente', name: 'Novo' }))
})

test('só a equipe marca plano sem vencimento', async () => {
  await assertFails(updateDoc(doc(as('bia'), 'pros/bia'), { planLifetime: true }))
  await assertSucceeds(updateDoc(doc(as('eva'), 'pros/bia'), { plan: 'premium', planLifetime: true }))
})
