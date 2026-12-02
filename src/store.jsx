import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { PROS, ME_PRO, SEED_REQUESTS, SEED_CONVERSATIONS } from './data/mock'
import { REAL_PROS } from './auth'

// Estado do app guardado no próprio aparelho (localStorage).
// Pedidos feitos como cliente aparecem no painel do profissional no mesmo aparelho,
// o que permite demonstrar o fluxo completo sem servidor.
const KEY = 'tajunto:v1'
const uid = p => p + Math.random().toString(36).slice(2, 8)

const initial = () => ({
  role: null,
  requests: SEED_REQUESTS,
  conversations: SEED_CONVERSATIONS,
  favorites: [],
  proAvailable: true
})

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...initial(), ...JSON.parse(raw) } : initial()
  } catch {
    return initial()
  }
}

function reducer(s, a) {
  switch (a.type) {
    case 'role':
      return { ...s, role: a.role }
    case 'reset':
      return { ...initial(), role: s.role }
    case 'fav':
      return { ...s, favorites: s.favorites.includes(a.id) ? s.favorites.filter(f => f !== a.id) : [...s.favorites, a.id] }
    case 'available':
      return { ...s, proAvailable: !s.proAvailable }
    case 'request':
      return { ...s, requests: [a.request, ...s.requests] }
    case 'quote':
      return {
        ...s,
        requests: s.requests.map(r => r.id !== a.requestId ? r : {
          ...r, status: r.status === 'fechado' ? r.status : 'orcado',
          quotes: [...r.quotes.filter(q => q.proId !== a.quote.proId), a.quote]
        })
      }
    case 'accept':
      return {
        ...s,
        requests: s.requests.map(r => r.id !== a.requestId ? r : { ...r, status: 'fechado', acceptedQuote: a.quoteId })
      }
    case 'read':
      return { ...s, conversations: s.conversations.map(c => c.id === a.convId ? { ...c, [`read_${s.role}`]: Date.now() } : c) }
    case 'message': {
      const exists = s.conversations.find(c => c.id === a.convId)
      const msg = { from: a.from, text: a.text, at: Date.now() }
      if (exists) {
        return { ...s, conversations: s.conversations.map(c => c.id === a.convId ? { ...c, messages: [...c.messages, msg] } : c) }
      }
      return { ...s, conversations: [{ id: a.convId, proId: a.proId, clientName: a.clientName, messages: [msg] }, ...s.conversations] }
    }
    default:
      return s
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* sem armazenamento: segue em memória */ }
  }, [state])

  const api = useMemo(() => ({
    state,
    setRole: role => dispatch({ type: 'role', role }),
    reset: () => dispatch({ type: 'reset' }),
    toggleFav: id => dispatch({ type: 'fav', id }),
    toggleAvailable: () => dispatch({ type: 'available' }),
    createRequest: data => {
      const request = { id: uid('r'), mine: true, clientName: 'Marina Alves', status: 'aberto', quotes: [], createdAt: Date.now(), ...data }
      dispatch({ type: 'request', request })
      return request
    },
    sendQuote: (requestId, proId, value, message) =>
      dispatch({ type: 'quote', requestId, quote: { id: uid('q'), proId, value, message, createdAt: Date.now() } }),
    markRead: convId => dispatch({ type: 'read', convId }),
    acceptQuote: (requestId, quoteId) => dispatch({ type: 'accept', requestId, quoteId }),
    sendMessage: ({ convId, proId, clientName, from, text }) =>
      dispatch({ type: 'message', convId: convId || uid('c'), proId, clientName, from, text })
  }), [state])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export const proById = id => REAL_PROS.find(p => p.id === id) || PROS.find(p => p.id === id)
export const meAsPro = () => proById(ME_PRO)

// Conversa não lida: a última mensagem é do outro lado e chegou depois da última vez que abri
export const isUnread = (c, role) => {
  const last = c.messages[c.messages.length - 1]
  return !!last && last.from !== role && last.at > (c[`read_${role}`] || 0)
}

export const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export function timeAgo(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000))
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ontem' : `há ${d} dias`
}
