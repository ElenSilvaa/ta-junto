import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  Zap, Droplet, Sparkles, Scissors, BookOpen, Leaf, Camera, PenTool, Wrench, Calculator, LayoutGrid,
  PartyPopper, ChevronRight, SearchX, Hourglass, Inbox, Radar, CheckCircle2, Circle, Hand, Check
} from 'lucide-react'
import { ChevronLeft, Star, MapPin, BadgeCheck, Award, Home, Search, ClipboardList, MessageCircle, User, LayoutDashboard, Briefcase } from 'lucide-react'
import { CATEGORIES, PROS, ME_PRO, ME_CLIENT } from '../data/mock'
import { useAuth } from '../auth'

// Conversas visíveis no papel atual: o cliente vê as dele; o profissional vê as do Rafael (perfil da demo)
export const myConversations = (state, proId = ME_PRO) =>
  state.conversations.filter(c => state.role === 'profissional' ? c.proId === proId : c.clientName === ME_CLIENT.name)
import { useStore, isUnread } from '../store'

export function Logo({ size = 22, light = false }) {
  return (
    <span className={`logo${light ? ' light' : ''}`} style={{ fontSize: size }} aria-label="tá junto">
      <span className="tag">tá</span>junto
    </span>
  )
}

// Só os ícones usados pelo app (importar a biblioteca inteira deixaria o app pesado)
const ICONS = {
  Zap, Droplet, Sparkles, Scissors, BookOpen, Leaf, Camera, PenTool, Wrench, Calculator, Briefcase, LayoutGrid,
  PartyPopper, ChevronRight, SearchX, ClipboardList, Hourglass, Inbox, Radar, CheckCircle2, Circle, MessageCircle, Hand, Check
}

export function Icon({ name, size = 20, ...rest }) {
  const C = ICONS[name] || Circle
  return <C size={size} strokeWidth={2} aria-hidden="true" {...rest} />
}

export const catById = id => CATEGORIES.find(c => c.id === id)

export function TopBar({ title, back = true, right }) {
  const nav = useNavigate()
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="Voltar">
          <ChevronLeft size={22} />
        </button>
      )}
      <h1>{title}</h1>
      {right}
    </header>
  )
}

export function Avatar({ pro, size }) {
  return <span className={`avatar${size ? ' ' + size : ''}`} style={{ background: pro.color }}>{pro.initials}</span>
}

export function Rating({ value, count }) {
  return (
    <span><Star size={13} className="star" fill="currentColor" aria-hidden="true" /> {value.toFixed(1).replace('.', ',')}{count != null && <> ({count})</>}</span>
  )
}

export function ProCard({ pro, onClick }) {
  const featured = pro.plan === 'premium'
  return (
    <button className={`card pro-card${featured ? ' featured' : ''}`} onClick={onClick} style={{ border: 0, textAlign: 'left', width: '100%' }}>
      <Avatar pro={pro} />
      <div className="info">
        <b>{pro.name} {pro.verified && <BadgeCheck size={15} color="#302B78" aria-label="Verificado" style={{ verticalAlign: '-2px' }} />}</b>
        <div className="meta" style={{ marginBottom: 2 }}>{pro.headline}</div>
        <div className="meta">
          {pro.reviews > 0 ? <Rating value={pro.rating} count={pro.reviews} /> : <span className="badge lima">Novo</span>}
          {pro.distanceKm != null
            ? <span><MapPin size={13} aria-hidden="true" /> {pro.distanceKm.toString().replace('.', ',')} km</span>
            : <span><MapPin size={13} aria-hidden="true" /> {pro.bairro}</span>}
          {pro.top && <span className="badge coral"><Award size={12} /> Top</span>}
        </div>
      </div>
      {featured ? <span className="badge coral">Destaque</span>
        : <span className={`badge ${pro.available === 'Hoje' ? 'lima' : 'indigo'}`}>{pro.available}</span>}
    </button>
  )
}

// Todos os prestadores para a vitrine: reais aprovados + exemplos, Premium primeiro
export function useAllPros() {
  const { realPros } = useAuth()
  return [...realPros, ...PROS]
}
export const featuredFirst = list => [...list].sort((a, b) => (b.plan === 'premium') - (a.plan === 'premium'))

export function Empty({ icon = 'Inbox', title, text, action }) {
  return (
    <div className="empty">
      <span className="ico"><Icon name={icon} size={28} /></span>
      <h2 style={{ color: 'var(--carvao)' }}>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function Toast({ text, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600)
    return () => clearTimeout(t)
  }, [onDone])
  return <div className="toast" role="status"><Check size={16} /> {text}</div>
}

export function useToast() {
  const [msg, setMsg] = useState(null)
  return [msg ? <Toast text={msg} onDone={() => setMsg(null)} /> : null, setMsg]
}

export function TabBar() {
  const { state } = useStore()
  const pro = state.role === 'profissional'
  const { pro: realPro } = useAuth()
  const unread = myConversations(state, realPro?.id).some(c => isUnread(c, state.role))
  const tabs = pro
    ? [['/painel', 'Painel', LayoutDashboard], ['/conversas', 'Conversas', MessageCircle], ['/meu-perfil', 'Meu perfil', Briefcase], ['/conta', 'Conta', User]]
    : [['/inicio', 'Início', Home], ['/buscar', 'Buscar', Search], ['/pedidos', 'Pedidos', ClipboardList], ['/conversas', 'Conversas', MessageCircle], ['/conta', 'Conta', User]]
  return (
    <nav className="tabbar" aria-label="Navegação principal">
      {tabs.map(([to, label, I]) => (
        <NavLink key={to} to={to}>
          <I size={22} aria-hidden="true" />
          {label}
          {label === 'Conversas' && unread && <span className="dot" aria-label="Novas mensagens" />}
        </NavLink>
      ))}
    </nav>
  )
}
