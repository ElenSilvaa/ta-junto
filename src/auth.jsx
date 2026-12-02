import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, signOut, sendPasswordResetEmail, updateProfile
} from 'firebase/auth'
import {
  doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, where, serverTimestamp
} from 'firebase/firestore'
import { auth, db } from './firebase'

// Contexto de conta: usuário logado, perfil (users/{uid}), cadastro de prestador
// (pros/{uid}), se é administrador (admins/{uid}) e a lista pública de prestadores aprovados.
const Ctx = createContext(null)

// Cache de prestadores reais aprovados, lido por proById() em store.jsx
export let REAL_PROS = []

const COLORS = ['#302B78', '#FF633F', '#3E7B5B', '#6B4FA3', '#2F6FB2']
const colorFor = id => COLORS[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length]
export const initialsOf = name => (name || '?').trim().split(/\s+/).map(p => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()

// Converte um documento pros/{uid} no formato usado pelas telas
export function toCard(id, p) {
  const prices = (p.services || []).map(s => Number(s.price) || 0).filter(Boolean)
  return {
    id, real: true,
    name: p.name, initials: initialsOf(p.name), color: colorFor(id),
    categoryIds: p.categoryIds || [], headline: p.headline || '', bio: p.bio || '',
    services: p.services || [], bairro: p.bairro || '', radiusKm: p.radiusKm || 10,
    rating: p.rating || 0, reviews: p.reviews || 0, reviewsList: [],
    distanceKm: null, priceFrom: prices.length ? Math.min(...prices) : 0,
    responseTime: 'Novo na TÁ JUNTO', available: p.available === false ? 'Pausado' : 'Hoje',
    verified: (p.badges || []).includes('verificado'),
    top: (p.badges || []).includes('top'),
    plan: p.plan || 'free', status: p.status, whatsapp: p.whatsapp || '',
    photoUrl: p.photoUrl || null, portfolio: p.portfolio || []
  }
}

const ERRORS = {
  'auth/email-already-in-use': 'Esse e-mail já tem conta. Tente entrar.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'Não encontramos conta com esse e-mail.',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'auth/popup-closed-by-user': 'Login com Google cancelado.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique sua internet.',
  'auth/requires-recent-login': 'Por segurança, entre de novo e repita a ação.',
  'auth/user-mismatch': 'Use a mesma conta Google com que você entrou no app.',
  'auth/missing-password': 'Digite sua senha.',
  'permission-denied': 'Sem permissão para essa ação.'
}
export const errorText = e => ERRORS[e?.code] || 'Algo deu errado. Tente de novo.'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = carregando
  const [profile, setProfile] = useState(null)
  const [pro, setPro] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [realPros, setRealPros] = useState([])
  // Para qual usuário já lemos o perfil e o cadastro de prestador (evita decidir antes da hora)
  const [loadedFor, setLoadedFor] = useState({ profile: null, pro: null, admin: null })

  useEffect(() => onAuthStateChanged(auth, u => {
    setUser(u)
    if (!u) { setProfile(null); setPro(null); setIsAdmin(false) }
  }), [])

  // Perfil e cadastro de prestador do usuário logado, em tempo real
  useEffect(() => {
    if (!user) return
    const uid = user.uid
    const done = k => setLoadedFor(l => (l[k] === uid ? l : { ...l, [k]: uid }))
    const offs = [
      // "Não existe" vindo só do cache do aparelho não conta: espera a resposta do servidor
      // (senão, logo após limpar o navegador, o app pediria o cadastro de novo por engano)
      onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: true }, s => {
        if (!s.exists() && s.metadata.fromCache) return
        setProfile(s.exists() ? s.data() : null); done('profile')
      }, () => { setProfile(null); done('profile') }),
      onSnapshot(doc(db, 'pros', uid), { includeMetadataChanges: true }, s => {
        if (!s.exists() && s.metadata.fromCache) return
        setPro(s.exists() ? { id: s.id, ...s.data() } : null); done('pro')
      }, () => { setPro(null); done('pro') })
    ]
    getDoc(doc(db, 'admins', uid)).then(s => setIsAdmin(s.exists())).catch(() => setIsAdmin(false)).finally(() => done('admin'))
    return () => offs.forEach(f => f())
  }, [user])

  // Prestadores aprovados (vitrine pública)
  useEffect(() => onSnapshot(
    query(collection(db, 'pros'), where('status', '==', 'aprovado')),
    s => {
      const list = s.docs.map(d => toCard(d.id, d.data()))
      REAL_PROS = list
      setRealPros(list)
    },
    () => { REAL_PROS = []; setRealPros([]) }
  ), [])

  const api = useMemo(() => ({
    user, profile, pro, isAdmin, realPros,
    // carregando enquanto não sabemos quem é o usuário ou ainda não lemos o perfil dele
    adminChecked: !!user && loadedFor.admin === user.uid,
    loading: user === undefined || (!!user && (loadedFor.profile !== user.uid || loadedFor.pro !== user.uid)),

    signUp: async ({ name, email, password }) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
      await updateProfile(cred.user, { displayName: name.trim() })
      return cred.user
    },
    signIn: ({ email, password }) => signInWithEmailAndPassword(auth, email.trim(), password),
    signInGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
    resetPassword: email => sendPasswordResetEmail(auth, email.trim()),
    logout: () => signOut(auth),

    // Cria/atualiza users/{uid}
    saveProfile: data => setDoc(doc(db, 'users', auth.currentUser.uid), {
      ...data, email: auth.currentUser.email, updatedAt: serverTimestamp(),
      ...(profile ? {} : { createdAt: serverTimestamp() })
    }, { merge: true }),

    // Primeiro envio do cadastro de prestador: sempre entra "em análise", plano Free, sem selos
    createPro: data => setDoc(doc(db, 'pros', auth.currentUser.uid), {
      ...data, status: 'pendente', plan: 'free', badges: [], planRequested: data.planRequested || null,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    }),
    // Edições do próprio prestador (as regras impedem mudar status, plano e selos)
    updatePro: data => updateDoc(doc(db, 'pros', auth.currentUser.uid), { ...data, updatedAt: serverTimestamp() })
  }), [user, profile, pro, isAdmin, realPros, loadedFor])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
