import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  Zap, Droplet, Sparkles, Scissors, BookOpen, Leaf, Camera, PenTool, Wrench, Calculator, LayoutGrid,
  PartyPopper, ChevronRight, SearchX, Hourglass, Inbox, Radar, CheckCircle2, Circle, Hand, Check
} from 'lucide-react'
import { ChevronLeft, Star, MapPin, BadgeCheck, Home, Search, ClipboardList, MessageCircle, User, LayoutDashboard, Briefcase } from 'lucide-react'
import { CATEGORIES, ME_PRO, ME_CLIENT } from '../data/mock'

// Conversas visíveis no papel atual: o cliente vê as dele; o profissional vê as do Rafael (perfil da demo)
export const myConversations = state =>
  state.conversations.filter(c => state.role === 'profissional' ? c.proId === ME_PRO : c.clientName === ME_CLIENT.name)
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
  return (
    <button className="card pro-card" onClick={onClick} style={{ border: 0, textAlign: 'left', width: '100%' }}>
      <Avatar pro={pro} />
      <div className="info">
        <b>{pro.name} {pro.verified && <BadgeCheck size={15} color="#302B78" aria-label="Verificado" style={{ verticalAlign: '-2px' }} />}</b>
        <div className="meta" style={{ marginBottom: 2 }}>{pro.headline}</div>
        <div className="meta">
          <Rating value={pro.rating} count={pro.reviews} />
          <span><MapPin size={13} aria-hidden="true" /> {pro.distanceKm.toString().replace('.', ',')} km</span>
        </div>
      </div>
      <span className={`badge ${pro.available === 'Hoje' ? 'lima' : 'indigo'}`}>{pro.available}</span>
    </button>
  )
}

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
  const unread = myConversations(state).some(c => isUnread(c, state.role))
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
