import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, MapPin, Send, Star, TrendingUp, Eye } from 'lucide-react'
import { ME_PRO } from '../data/mock'
import { useStore, meAsPro, money, timeAgo, greeting } from '../store'
import { Logo, Icon, TopBar, Avatar, Rating, Empty, catById, useToast } from '../components/ui'
import { useAuth, toCard } from '../auth'
import { planById, STATUS_PRO, BADGES } from '../config/plans'
import { PayButton } from './account'

// Prestador logado (cadastro real) ou o Rafael da demonstração
function useMePro() {
  const { pro } = useAuth()
  return pro ? toCard(pro.id, pro) : meAsPro()
}

const ym = () => new Date().toISOString().slice(0, 7)
export const quotesUsed = pro => (pro?.quotesMonth?.ym === ym() ? pro.quotesMonth.count : 0)

// Pedidos que chegam para mim: diretos para mim ou abertos numa categoria que eu atendo
const forMe = (r, me) => r.proId === me.id || (r.proId === null && me.categoryIds.includes(r.categoryId))

/* ---------------- Painel de oportunidades ---------------- */
export function ProDashboard() {
  const nav = useNavigate()
  const { state, toggleAvailable } = useStore()
  const me = useMePro()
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

      <ProStatus />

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
  const me = useMePro()
  const r = state.requests.find(x => x.id === id)
  const { pro: realPro, updatePro } = useAuth()
  const mine = r?.quotes.find(q => q.proId === me.id)
  const [value, setValue] = useState(mine ? String(mine.value) : '')
  const [msg, setMsg] = useState(mine?.message || '')
  if (!r) return <main className="screen"><TopBar title="Oportunidade" /><Empty title="Pedido não encontrado" /></main>
  const cat = catById(r.categoryId)
  const closed = r.status === 'fechado'
  const n = Number(value.replace(/\D/g, ''))

  const plan = planById(realPro?.plan)
  const used = quotesUsed(realPro)
  const blocked = realPro && (realPro.status !== 'aprovado' || (!mine && used >= plan.quotesPerMonth))

  const submit = async e => {
    e.preventDefault()
    if (!n || blocked) return
    if (realPro && !mine) await updatePro({ quotesMonth: { ym: ym(), count: used + 1 } }).catch(() => {})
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
            {realPro && realPro.status !== 'aprovado' && <p className="form-msg err">Você poderá mandar orçamentos assim que seu cadastro for aprovado.</p>}
            {realPro && realPro.status === 'aprovado' && plan.quotesPerMonth !== Infinity && (
              used >= plan.quotesPerMonth && !mine
                ? <p className="form-msg err">Você usou os {plan.quotesPerMonth} orçamentos do plano Free este mês. <button type="button" className="link" onClick={() => nav('/planos')}>Conhecer o Pro</button></p>
                : <p className="hint" style={{ marginBottom: 12 }}>Plano Free: {used} de {plan.quotesPerMonth} orçamentos usados este mês.</p>
            )}
            <div className="field">
              <label htmlFor="v">Valor (R$)</label>
              <input id="v" inputMode="numeric" value={value} onChange={e => setValue(e.target.value.replace(/[^\d]/g, ''))} placeholder="Ex.: 120" required />
              <span className="hint">Seu preço base para {cat.name.toLowerCase()}: a partir de {money(me.services.length ? Math.min(...me.services.map(s => Number(s.price))) : 0)}</span>
            </div>
            <div className="field">
              <label htmlFor="m">Mensagem para o cliente</label>
              <textarea id="m" value={msg} onChange={e => setMsg(e.target.value)} placeholder="Diga quando pode ir, o que está incluso e se dá garantia." maxLength={400} />
            </div>
            <div className="btn-row">
              <button type="button" className="btn soft" onClick={talk}>Tirar dúvida</button>
              <button className="btn primary" disabled={!n || blocked}><Send size={18} /> {mine ? 'Atualizar' : 'Enviar'}</button>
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
  const me = useMePro()
  const { pro } = useAuth()
  const plan = planById(pro?.plan)
  return (
    <main className="screen">
      <TopBar title="Meu perfil" back={false} right={<button className="btn soft sm" onClick={() => nav(`/profissional/${pro ? pro.id : ME_PRO}?preview=1`)}>Ver como cliente</button>} />
      <div className="card pro-card">
        <Avatar pro={me} size="lg" />
        <div className="info">
          <h2>{me.name}</h2>
          <div className="meta">{me.headline}</div>
          <div className="meta">{me.reviews > 0 ? <Rating value={me.rating} count={me.reviews} /> : <span className="badge lima">Novo</span>}</div>
        </div>
      </div>

      {pro && (
        <section className="section card" style={{ display: 'grid', gap: 10 }}>
          <div className="section-head" style={{ margin: 0 }}><h2>Plano {plan.name}</h2><button className="link" onClick={() => nav('/planos')}>Ver planos</button></div>
          {pro.planRequested && pro.planRequested !== pro.plan && <>
            <span className="badge coral" style={{ justifySelf: 'start' }}>Pedido do {planById(pro.planRequested).name} aguardando pagamento e ativação</span>
            <PayButton planId={pro.planRequested} />
          </>}
          {plan.quotesPerMonth !== Infinity && <p className="meta">{quotesUsed(pro)} de {plan.quotesPerMonth} orçamentos usados este mês</p>}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Object.entries(BADGES).map(([k, b]) => <span key={k} className={`badge ${(pro.badges || []).includes(k) ? 'ok' : 'indigo'}`}>{(pro.badges || []).includes(k) ? '✓ ' : ''}{b.label}{(pro.badges || []).includes(k) ? '' : ': ainda não'}</span>)}
          </div>
          <button className="btn soft sm" style={{ justifySelf: 'start' }} onClick={() => nav('/cadastro?perfil=profissional')}>Editar cadastro</button>
        </section>
      )}

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Últimos 30 dias</h2>
        <div className="stats">
          <div><b>214</b><small>visitas ao perfil</small></div>
          <div><b>18</b><small>orçamentos</small></div>
          <div><b>61%</b><small>fechados</small></div>
        </div>
        <p className="hint" style={{ marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' }}><TrendingUp size={14} /> Números de exemplo: as estatísticas reais chegam numa próxima versão.</p>
      </section>

      <section className="section card">
        <div className="section-head" style={{ marginBottom: 4 }}><h2>Meus serviços</h2>{pro && <button className="link" onClick={() => nav('/cadastro?perfil=profissional')}>Editar</button>}</div>
        {me.services.map(s => (
          <div className="service-row" key={s.name}><span>{s.name}</span><span className="price">{money(s.price)}</span></div>
        ))}
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 10 }}>Deixe seu perfil mais forte</h2>
        {[['Identidade verificada', pro ? (pro.badges || []).includes('verificado') : true], ['Foto de perfil', false], ['3 fotos de trabalhos feitos', false], ['Áreas de atendimento', true]].map(([t, done]) => (
          <div className="service-row" key={t}>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name={done ? 'CheckCircle2' : 'Circle'} color={done ? 'var(--ok)' : 'var(--muted)'} />{t}</span>
            {!done && <button className="link">Adicionar</button>}
          </div>
        ))}
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 10 }}>Avaliações recentes</h2>
        {me.reviewsList.length === 0 && <p className="hint">Suas avaliações aparecem aqui depois dos primeiros serviços fechados pelo app.</p>}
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

/* Aviso de status do cadastro real no topo do painel */
function ProStatus() {
  const nav = useNavigate()
  const { user, pro } = useAuth()
  if (!user) return null
  if (!pro) return (
    <div className="card status-card" style={{ marginTop: 16 }}>
      <b>Complete seu cadastro de prestador</b>
      <p className="meta">Leva uns 3 minutos. Depois a equipe analisa e libera seu perfil.</p>
      <button className="btn primary sm" onClick={() => nav('/cadastro?perfil=profissional')}>Fazer cadastro</button>
    </div>
  )
  if (pro.status === 'aprovado') return null
  const [label] = STATUS_PRO[pro.status] || ['']
  return (
    <div className={'card status-card ' + pro.status} style={{ marginTop: 16 }}>
      <span className="badge coral" style={{ justifySelf: 'start' }}>{label}</span>
      {pro.status === 'pendente' && <><b>Recebemos seu cadastro!</b><p className="meta">A equipe confere seus dados em até 48 h. Enquanto isso, veja como funciona o painel com os pedidos de exemplo abaixo.</p></>}
      {pro.status === 'rejeitado' && <><b>Precisamos de um ajuste no seu cadastro</b>{pro.reviewNote && <p className="meta">“{pro.reviewNote}”</p>}<button className="btn primary sm" onClick={() => nav('/cadastro?perfil=profissional')}>Ajustar e reenviar</button></>}
      {pro.status === 'suspenso' && <><b>Seu perfil está suspenso</b><p className="meta">Fale com a equipe da TÁ JUNTO para entender o motivo.</p></>}
    </div>
  )
}
