import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  Zap, Droplet, HardHat, Paintbrush, Hammer, Sofa, KeyRound, Frame, Fence, AirVent, WashingMachine,
  Bug, Truck, Sparkles, Leaf, Waves, Baby, HeartHandshake, Stethoscope, Activity, Hand, Dumbbell,
  Apple, Brain, PawPrint, Dog, Bath, Bone, Gem, Scissors, Armchair, Brush, BookOpen, GraduationCap,
  Languages, Music, Camera, CakeSlice, PartyPopper, Speaker, UtensilsCrossed, Car, Wrench, Laptop,
  Smartphone, PenTool, Megaphone, Calculator, Scale, Shirt, LayoutGrid, ChevronRight, SearchX,
  Hourglass, Inbox, Radar, CheckCircle2, Circle, Check, Clapperboard, Printer, Gift, Building2
} from 'lucide-react'
import { ChevronLeft, Star, MapPin, BadgeCheck, Award, Home, Search, ClipboardList, MessageCircle, User, LayoutDashboard, Briefcase } from 'lucide-react'
import { CATEGORIES } from '../config/categories'
import { useConversations, isUnreadConv } from '../data/live'
import { useAuth } from '../auth'

import { useStore } from '../store'
import { photo } from '../photos'

export function Logo({ size = 22, light = false }) {
  return (
    <span className={`logo${light ? ' light' : ''}`} style={{ fontSize: size }} aria-label="tá junto">
      <span className="tag">tá</span>junto
    </span>
  )
}

// Só os ícones usados pelo app (importar a biblioteca inteira deixaria o app pesado)
const ICONS = {
  Clapperboard, Printer, Gift, Building2, Zap, Droplet, HardHat, Paintbrush, Hammer, Sofa, KeyRound, Frame, Fence, AirVent, WashingMachine, Bug, Truck, Sparkles, Leaf, Waves, Baby, HeartHandshake, Stethoscope, Activity, Hand, Dumbbell, Apple, Brain, PawPrint, Dog, Bath, Bone, Gem, Scissors, Armchair, Brush, BookOpen, GraduationCap, Languages, Music, Camera, CakeSlice, PartyPopper, Speaker, UtensilsCrossed, Car, Wrench, Laptop, Smartphone, PenTool, Megaphone, Calculator, Scale, Shirt, LayoutGrid, ChevronRight, SearchX, Hourglass, Inbox, Radar, CheckCircle2, Circle, Check, Briefcase, ClipboardList, MessageCircle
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
  if (pro.photoUrl) return <img className={`avatar${size ? ' ' + size : ''}`} src={photo(pro.photoUrl, size === 'lg' ? 'big' : 'avatar')} alt="" loading="lazy" />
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

// Prestadores da vitrine: aprovados e disponíveis (Premium vem primeiro nas listas)
export function useAllPros() {
  const { realPros } = useAuth()
  return realPros.filter(p => p.available !== 'Pausado')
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
  const { user } = useAuth()
  const convs = useConversations(user?.uid) || []
  const unread = convs.some(c => isUnreadConv(c, user.uid))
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
