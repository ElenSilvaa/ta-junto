import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import { PROS } from './data/mock'
import { REAL_PROS } from './auth'

// Preferências guardadas no próprio aparelho: papel escolhido (cliente/prestador) e favoritos.
// Pedidos, orçamentos e conversas ficam no Firestore (src/data/live.js).
const KEY = 'tajunto:v2'

const initial = () => ({ role: null, favorites: [] })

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
    case 'fav':
      return { ...s, favorites: s.favorites.includes(a.id) ? s.favorites.filter(f => f !== a.id) : [...s.favorites, a.id] }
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
    toggleFav: id => dispatch({ type: 'fav', id })
  }), [state])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export const proById = id => REAL_PROS.find(p => p.id === id) || PROS.find(p => p.id === id)

export const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export const money = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

export function timeAgo(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000))
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ontem' : `há ${d} dias`
}
