import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useStore } from './store'
import { TabBar } from './components/ui'
import { ClientHome, ClientSearch, CategoryList, ProProfile, QuoteRequest, Requests, RequestDetail } from './pages/client'
import { ProDashboard, Opportunity, ProArea } from './pages/pro'
import { Welcome, Chats, Chat, Account } from './pages/shared'

// Telas principais mostram a barra de abas; telas de detalhe não.
const WITH_TABS = ['/inicio', '/buscar', '/pedidos', '/conversas', '/conta', '/painel', '/meu-perfil']

export default function App() {
  const { state } = useStore()
  const { pathname } = useLocation()
  const home = state.role === 'profissional' ? '/painel' : '/inicio'

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  if (!state.role) {
    return (
      <div className="app">
        <Routes>
          <Route path="*" element={<Welcome />} />
        </Routes>
      </div>
    )
  }

  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Navigate to={home} replace />} />
        {/* Cliente */}
        <Route path="/inicio" element={<ClientHome />} />
        <Route path="/buscar" element={<ClientSearch />} />
        <Route path="/categoria/:id" element={<CategoryList />} />
        <Route path="/profissional/:id" element={<ProProfile />} />
        <Route path="/pedir" element={<QuoteRequest />} />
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
      {WITH_TABS.includes(pathname) && <TabBar />}
    </div>
  )
}
