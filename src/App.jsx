import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useStore } from './store'
import { useAuth } from './auth'
import { TabBar } from './components/ui'
import { ClientHome, ClientSearch, CategoryList, ProProfile, QuoteRequest, Requests, RequestDetail } from './pages/client'
import { ProDashboard, Opportunity, ProArea } from './pages/pro'
import { Welcome, Chats, Chat, Account, Suspended } from './pages/shared'
import { SignIn, Register, Plans, Loading, DeleteAccount } from './pages/account'
import { Terms, Privacy } from './pages/legal'
import { Admin } from './pages/admin'

// Telas principais mostram a barra de abas; telas de detalhe não.
const WITH_TABS = ['/inicio', '/buscar', '/pedidos', '/conversas', '/conta', '/painel', '/meu-perfil']

export default function App() {
  const { state, setRole } = useStore()
  const { user, profile, loading } = useAuth()
  const { pathname } = useLocation()

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  // Conta logada manda no papel: cliente ou profissional
  useEffect(() => {
    if (profile?.role && profile.role !== state.role) setRole(profile.role)
  }, [profile?.role]) // eslint-disable-line react-hooks/exhaustive-deps

  // Backoffice tem layout próprio, largo
  if (pathname.startsWith('/admin')) return <Admin />

  if (loading) return <div className="app"><Loading /></div>

  // Logou mas ainda não completou o cadastro
  const mustRegister = user && !profile && !['/cadastro', '/entrar', '/planos', '/termos', '/privacidade', '/conta/excluir'].includes(pathname)

  const home = state.role === 'profissional' ? '/painel' : '/inicio'
  const open = ['/entrar', '/cadastro', '/planos', '/termos', '/privacidade']

  // Cliente suspenso pela equipe: só vê o aviso (e pode ler os termos ou excluir a conta)
  if (profile?.suspended && !['/termos', '/privacidade', '/conta/excluir'].includes(pathname)) {
    return <div className="app"><Suspended /></div>
  }

  if (!state.role && !user && !open.includes(pathname)) {
    return <div className="app"><Welcome /></div>
  }

  return (
    <div className="app">
      {mustRegister ? <Navigate to="/cadastro?perfil=cliente" replace /> : (
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          {/* Conta */}
          <Route path="/entrar" element={<SignIn />} />
          <Route path="/cadastro" element={<Register />} />
          <Route path="/planos" element={<Plans />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/conta/excluir" element={<DeleteAccount />} />
          {/* Cliente */}
          <Route path="/inicio" element={<ClientHome />} />
          <Route path="/buscar" element={<ClientSearch />} />
          <Route path="/categoria/:id" element={<CategoryList />} />
          <Route path="/profissional/:id" element={<ProProfile />} />
          <Route path="/pedir" element={<RequireUser><QuoteRequest /></RequireUser>} />
          <Route path="/pedidos" element={<Requests />} />
          <Route path="/pedidos/:id" element={<RequestDetail />} />
          {/* Profissional */}
          <Route path="/painel" element={<ProDashboard />} />
          <Route path="/oportunidade/:id" element={<Opportunity />} />
          <Route path="/meu-perfil" element={<ProArea />} />
          {/* Compartilhadas */}
          <Route path="/conversas" element={<Chats />} />
          <Route path="/conversas/:id" element={<Chat />} />
          <Route path="/conta" element={<Account />} />
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      )}
      {WITH_TABS.includes(pathname) && <TabBar />}
    </div>
  )
}

// Pedir orçamento exige conta; volta para a mesma tela depois do login
function RequireUser({ children }) {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  if (!user) return <Navigate to={`/entrar?perfil=cliente&volta=${encodeURIComponent(pathname + search)}`} replace />
  return children
}
