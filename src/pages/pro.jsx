import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, MapPin, Send, Star, TrendingUp, Eye } from 'lucide-react'
import { ME_PRO } from '../data/mock'
import { useStore, meAsPro, money, timeAgo, greeting } from '../store'
import { Logo, Icon, TopBar, Avatar, Rating, Empty, catById, useToast } from '../components/ui'

// Pedidos que chegam para mim: diretos para mim ou abertos numa categoria que eu atendo
const forMe = (r, me) => r.proId === me.id || (r.proId === null && me.categoryIds.includes(r.categoryId))

/* ---------------- Painel de oportunidades ---------------- */
export function ProDashboard() {
  const nav = useNavigate()
  const { state, toggleAvailable } = useStore()
  const me = meAsPro()
  const [tab, setTab] = useState('novas')
  const all = state.requests.filter(r => forMe(r, me)).sort((a, b) => b.createdAt - a.createdAt)
  const quoted = r => r.quotes.some(q => q.proId === me.id)
  const won = r => r.status === 'fechado' && r.quotes.find(q => q.id === r.acceptedQuote)?.proId === me.id
  const lists = {
    novas: all.filter(r => r.status !== 'fechado' && !quoted(r)),
    enviadas: all.filter(r => quoted(r) && !won(r)),
    fechadas: all.filter(won)
  }
  const earned = lists.fechadas.reduce((s, r) => s + (r.quotes.find(q => q.id === r.acceptedQuote)?.value || 0), 0)

  return (
    <main className="screen">
      <div className="hero-band">
        <div className="row">
          <Logo size={22} light />
          <Avatar pro={me} />
        </div>
        <h1>{greeting()}, {me.name.split(' ')[0]}! {lists.novas.length > 0 ? `${lists.novas.length} pedido${lists.novas.length > 1 ? 's' : ''} perto de você.` : 'Tudo em dia por aqui.'}</h1>
        <button onClick={toggleAvailable} className="card" style={{ border: 0, width: '100%', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,.1)', color: 'var(--creme)', boxShadow: 'none' }} aria-pressed={state.proAvailable}>
          <span style={{ width: 46, height: 28, borderRadius: 20, background: state.proAvailable ? 'var(--lima)' : 'rgba(255,255,255,.3)', position: 'relative', flex: 'none' }}>
            <span style={{ position: 'absolute', top: 3, left: state.proAvailable ? 21 : 3, width: 22, height: 22, borderRadius: 20, background: 'var(--indigo)', transition: 'left .2s' }} />
          </span>
          <span style={{ textAlign: 'left' }}><b>{state.proAvailable ? 'Disponível para novos pedidos' : 'Pausado'}</b><br /><small style={{ opacity: .8 }}>{state.proAvailable ? 'Clientes da região veem seu perfil' : 'Seu perfil não aparece nas buscas'}</small></span>
        </button>
      </div>

      <div className="stats" style={{ marginTop: 16 }}>
        <div><b>{lists.novas.length}</b><small>novos</small></div>
        <div><b>{lists.enviadas.length}</b><small>em negociação</small></div>
        <div><b>{money(earned)}</b><small>fechado</small></div>
      </div>

      <section className="section">
        <div className="chips" role="tablist" style={{ marginBottom: 12 }}>
          {[['novas', 'Oportunidades'], ['enviadas', 'Orçamentos enviados'], ['fechadas', 'Fechados']].map(([k, l]) => (
            <button key={k} role="tab" className="chip" aria-pressed={tab === k} aria-selected={tab === k} onClick={() => setTab(k)}>{l} ({lists[k].length})</button>
          ))}
        </div>
        {lists[tab].length === 0
          ? <Empty icon={tab === 'novas' ? 'Radar' : 'Inbox'} title={tab === 'novas' ? 'Sem pedidos novos agora' : 'Nada aqui ainda'} text={tab === 'novas' ? 'Assim que alguém da região pedir um serviço seu, aparece aqui.' : undefined} />
          : <div className="stack">{lists[tab].map(r => <OppCard key={r.id} r={r} me={me} onClick={() => nav(`/oportunidade/${r.id}`)} />)}</div>}
      </section>
    </main>
  )
}

function OppCard({ r, me, onClick }) {
  const cat = catById(r.categoryId)
  const mine = r.quotes.find(q => q.proId === me.id)
  return (
    <button className="card" onClick={onClick} style={{ border: 0, textAlign: 'left', width: '100%', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span className="meta"><Icon name={cat.icon} size={14} /> {cat.name} · {timeAgo(r.createdAt)}</span>
        {r.proId === me.id ? <span className="badge coral">Pedido direto</span> : <span className="badge indigo">Aberto</span>}
      </div>
      <h3>{r.title}</h3>
      <div className="meta"><span><MapPin size={13} /> {r.bairro}</span><span><Clock size={13} /> {r.when}</span>{mine && <span className="price">Você: {money(mine.value)}</span>}</div>
    </button>
  )
}

/* ---------------- Detalhe da oportunidade + enviar orçamento ---------------- */
export function Opportunity() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, sendQuote, sendMessage } = useStore()
  const [toast, setToast] = useToast()
  const me = meAsPro()
  const r = state.requests.find(x => x.id === id)
  const mine = r?.quotes.find(q => q.proId === me.id)
  const [value, setValue] = useState(mine ? String(mine.value) : '')
  const [msg, setMsg] = useState(mine?.message || '')
  if (!r) return <main className="screen"><TopBar title="Oportunidade" /><Empty title="Pedido não encontrado" /></main>
  const cat = catById(r.categoryId)
  const closed = r.status === 'fechado'
  const n = Number(value.replace(/\D/g, ''))

  const submit = e => {
    e.preventDefault()
    if (!n) return
    sendQuote(r.id, me.id, n, msg.trim() || 'Olá! Posso fazer esse serviço. Qualquer dúvida, me chama por aqui.')
    setToast(mine ? 'Orçamento atualizado' : 'Orçamento enviado!')
  }
  const talk = () => {
    const c = state.conversations.find(c => c.proId === me.id && c.clientName === r.clientName)
    if (c) return nav(`/conversas/${c.id}`)
    sendMessage({ proId: me.id, clientName: r.clientName, from: 'profissional', text: `Oi ${r.clientName.split(' ')[0]}! Vi seu pedido "${r.title}". Posso tirar uma dúvida?` })
    nav('/conversas')
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Oportunidade" />
      <div className="card" style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span className="meta"><Icon name={cat.icon} size={14} /> {cat.name} · {timeAgo(r.createdAt)}</span>
          {r.proId === me.id && <span className="badge coral">Pedido direto para você</span>}
        </div>
        <h2>{r.title}</h2>
        {r.description && <p style={{ fontSize: 15 }}>{r.description}</p>}
        <div className="meta"><span><Clock size={13} /> {r.when}</span><span><MapPin size={13} /> {r.bairro}</span></div>
        <div className="meta" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>Cliente: <b style={{ color: 'var(--carvao)' }}>{r.clientName}</b></div>
      </div>

      <p className="meta" style={{ marginTop: 12 }}><Eye size={13} /> {r.quotes.length} profissiona{r.quotes.length === 1 ? 'l já mandou' : 'is já mandaram'} orçamento</p>

      {closed
        ? <Empty icon="CheckCircle2" title={r.quotes.find(q => q.id === r.acceptedQuote)?.proId === me.id ? 'Você fechou este serviço!' : 'Este pedido já foi fechado'} />
        : (
          <form className="section" onSubmit={submit}>
            <h2 style={{ marginBottom: 12 }}>{mine ? 'Seu orçamento' : 'Enviar orçamento'}</h2>
            <div className="field">
              <label htmlFor="v">Valor (R$)</label>
              <input id="v" inputMode="numeric" value={value} onChange={e => setValue(e.target.value.replace(/[^\d]/g, ''))} placeholder="Ex.: 120" required />
              <span className="hint">Seu preço base para {cat.name.toLowerCase()}: a partir de {money(Math.min(...me.services.map(s => s.price)))}</span>
            </div>
            <div className="field">
              <label htmlFor="m">Mensagem para o cliente</label>
              <textarea id="m" value={msg} onChange={e => setMsg(e.target.value)} placeholder="Diga quando pode ir, o que está incluso e se dá garantia." maxLength={400} />
            </div>
            <div className="btn-row">
              <button type="button" className="btn soft" onClick={talk}>Tirar dúvida</button>
              <button className="btn primary" disabled={!n}><Send size={18} /> {mine ? 'Atualizar' : 'Enviar'}</button>
            </div>
          </form>
        )}
      {toast}
    </main>
  )
}

/* ---------------- Área do profissional (perfil público + desempenho) ---------------- */
export function ProArea() {
  const nav = useNavigate()
  const me = meAsPro()
  return (
    <main className="screen">
      <TopBar title="Meu perfil" back={false} right={<button className="btn soft sm" onClick={() => nav(`/profissional/${ME_PRO}?preview=1`)}>Ver como cliente</button>} />
      <div className="card pro-card">
        <Avatar pro={me} size="lg" />
        <div className="info">
          <h2>{me.name}</h2>
          <div className="meta">{me.headline}</div>
          <div className="meta"><Rating value={me.rating} count={me.reviews} /></div>
        </div>
      </div>

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Últimos 30 dias</h2>
        <div className="stats">
          <div><b>214</b><small>visitas ao perfil</small></div>
          <div><b>18</b><small>orçamentos</small></div>
          <div><b>61%</b><small>fechados</small></div>
        </div>
        <p className="hint" style={{ marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' }}><TrendingUp size={14} /> Números de exemplo da demonstração.</p>
      </section>

      <section className="section card">
        <div className="section-head" style={{ marginBottom: 4 }}><h2>Meus serviços</h2><button className="link">Editar</button></div>
        {me.services.map(s => (
          <div className="service-row" key={s.name}><span>{s.name}</span><span className="price">{money(s.price)}</span></div>
        ))}
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 10 }}>Deixe seu perfil mais forte</h2>
        {[['Identidade verificada', true], ['Foto de perfil', false], ['3 fotos de trabalhos feitos', false], ['Áreas de atendimento', true]].map(([t, done]) => (
          <div className="service-row" key={t}>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name={done ? 'CheckCircle2' : 'Circle'} color={done ? 'var(--ok)' : 'var(--muted)'} />{t}</span>
            {!done && <button className="link">Adicionar</button>}
          </div>
        ))}
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 10 }}>Avaliações recentes</h2>
        {me.reviewsList.map((r, i) => (
          <div key={i} className="service-row" style={{ display: 'block' }}>
            <div className="meta" style={{ justifyContent: 'space-between' }}><b style={{ color: 'var(--carvao)' }}>{r.author}</b><span><Star size={13} className="star" fill="currentColor" /> {r.rating}</span></div>
            <p style={{ fontSize: 15, marginTop: 4 }}>{r.text}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
