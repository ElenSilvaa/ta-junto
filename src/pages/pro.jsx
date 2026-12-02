import { useMemo, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { Clock, MapPin, Send, Star, Eye } from 'lucide-react'
import { money, timeAgo, greeting } from '../store'
import { Logo, Icon, TopBar, Avatar, Rating, Empty, catById, useToast } from '../components/ui'
import { useAuth, toCard, errorText } from '../auth'
import { planById, STATUS_PRO, BADGES } from '../config/plans'
import { useOpportunities, useMyQuotes, useRequest, sendQuote, sendMessage, convId, quotesUsedThisMonth } from '../data/live'
import { PayButton } from './account'
import { PushCard } from '../components/PushCard'
import { ProfilePhotoPicker, PortfolioEditor } from '../components/Photos'

export const quotesUsed = quotesUsedThisMonth

// O painel do prestador exige conta de prestador
function useProGate() {
  const { user, pro, loading } = useAuth()
  if (loading) return { wait: true }
  if (!user) return { redirect: '/entrar?perfil=profissional' }
  return { pro, me: pro ? toCard(pro.id, pro) : null }
}

/* ---------------- Painel de oportunidades ---------------- */
export function ProDashboard() {
  const nav = useNavigate()
  const gate = useProGate()
  const { updatePro } = useAuth()
  const [tab, setTab] = useState('novas')
  const opps = useOpportunities(gate.pro)
  const ids = useMemo(() => (opps || []).map(r => r.id), [opps])
  const myQuotes = useMyQuotes(gate.pro?.id, ids)

  if (gate.wait) return <main className="screen"><div className="spinner" style={{ margin: '80px auto' }} /></main>
  if (gate.redirect) return <Navigate to={gate.redirect} replace />
  const { pro, me } = gate
  const uid = pro?.id
  const all = opps || []
  const won = r => r.status === 'fechado' && r.acceptedProId === uid
  const lists = {
    novas: all.filter(r => r.status !== 'fechado' && !myQuotes[r.id]),
    enviadas: all.filter(r => myQuotes[r.id] && !won(r)),
    fechadas: all.filter(won)
  }
  const earned = lists.fechadas.reduce((s, r) => s + (myQuotes[r.id]?.value || 0), 0)
  const available = pro?.available !== false

  return (
    <main className="screen">
      <div className="hero-band">
        <div className="row">
          <Logo size={22} light />
          {me && <Avatar pro={me} />}
        </div>
        <h1>{greeting()}{me ? `, ${me.name.split(' ')[0]}` : ''}! {pro?.status === 'aprovado' ? (lists.novas.length > 0 ? `${lists.novas.length} pedido${lists.novas.length > 1 ? 's' : ''} esperando você.` : 'Tudo em dia por aqui.') : ''}</h1>
        {pro?.status === 'aprovado' && (
          <button onClick={() => updatePro({ available: !available }).catch(() => {})} className="card" aria-pressed={available}
            style={{ border: 0, width: '100%', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,.1)', color: 'var(--creme)', boxShadow: 'none' }}>
            <span style={{ width: 46, height: 28, borderRadius: 20, background: available ? 'var(--lima)' : 'rgba(255,255,255,.3)', position: 'relative', flex: 'none' }}>
              <span style={{ position: 'absolute', top: 3, left: available ? 21 : 3, width: 22, height: 22, borderRadius: 20, background: 'var(--indigo)', transition: 'left .2s' }} />
            </span>
            <span style={{ textAlign: 'left' }}><b>{available ? 'Disponível para novos pedidos' : 'Pausado'}</b><br /><small style={{ opacity: .8 }}>{available ? 'Clientes da região veem seu perfil' : 'Seu perfil não aparece nas buscas'}</small></span>
          </button>
        )}
      </div>

      <ProStatus />

      {pro?.status === 'aprovado' && <>
        <div style={{ marginTop: 16 }}><PushCard text="Seja avisado na hora quando chegar um pedido da sua categoria ou uma mensagem de cliente, mesmo com o app fechado." /></div>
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
          {opps === null ? <div className="spinner" style={{ margin: '30px auto' }} />
            : lists[tab].length === 0
              ? <Empty icon={tab === 'novas' ? 'Radar' : 'Inbox'} title={tab === 'novas' ? 'Sem pedidos novos agora' : 'Nada aqui ainda'}
                text={tab === 'novas' ? `Quando alguém de Cajamar pedir ${(pro.categoryIds || []).map(c => catById(c)?.name.toLowerCase()).join(', ')}, aparece aqui na hora.` : undefined} />
              : <div className="stack">{lists[tab].map(r => <OppCard key={r.id} r={r} uid={uid} mine={myQuotes[r.id]} onClick={() => nav(`/oportunidade/${r.id}`)} />)}</div>}
        </section>
      </>}
    </main>
  )
}

function OppCard({ r, uid, mine, onClick }) {
  const cat = catById(r.categoryId)
  return (
    <button className="card" onClick={onClick} style={{ border: 0, textAlign: 'left', width: '100%', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span className="meta"><Icon name={cat?.icon} size={14} /> {cat?.name} · {timeAgo(r.createdAt)}</span>
        {r.status === 'fechado' ? <span className="badge ok">Fechado com você</span>
          : r.proId === uid ? <span className="badge coral">Pedido direto</span> : <span className="badge indigo">Aberto</span>}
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
  const gate = useProGate()
  const [toast, setToast] = useToast()
  const r = useRequest(id)
  const myQuotes = useMyQuotes(gate.pro?.id, r ? [r.id] : [])
  const mine = r ? myQuotes[r.id] : undefined
  const [value, setValue] = useState('')
  const [msg, setMsg] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)

  if (gate.wait || r === undefined) return <main className="screen no-tabs"><TopBar title="Oportunidade" /><div className="spinner" style={{ margin: '40px auto' }} /></main>
  if (gate.redirect) return <Navigate to={gate.redirect} replace />
  if (!r || !gate.pro) return <main className="screen no-tabs"><TopBar title="Oportunidade" /><Empty title="Pedido não encontrado" /></main>
  const { pro, me } = gate

  // Preenche com o orçamento já enviado (uma vez)
  if (mine && !touched && value === '') { setValue(String(mine.value)); setMsg(mine.message || ''); setTouched(true) }

  const cat = catById(r.categoryId)
  const closed = r.status === 'fechado' || r.status === 'cancelado'
  const plan = planById(pro.plan)
  const used = quotesUsed(pro)
  const overLimit = !mine && used >= plan.quotesPerMonth
  const blocked = pro.status !== 'aprovado' || overLimit
  const n = Number(value.replace(/\D/g, ''))

  const submit = async e => {
    e.preventDefault()
    if (!n || blocked || busy) return
    setBusy(true)
    try {
      await sendQuote({ request: r, pro, value: n, message: msg || 'Olá! Posso fazer esse serviço. Qualquer dúvida, me chama por aqui.', isNew: !mine })
      setToast(mine ? 'Orçamento atualizado' : 'Orçamento enviado! O cliente já pode ver.')
    } catch (e2) { setToast(errorText(e2)) } finally { setBusy(false) }
  }
  const talk = async () => {
    const cid = convId(r.clientId, pro.id)
    try {
      await sendMessage({ conv: null, clientId: r.clientId, clientName: r.clientName, proId: pro.id, proName: pro.name,
        text: `Oi ${r.clientName.split(' ')[0]}! Vi seu pedido "${r.title}". Posso tirar uma dúvida?` })
      nav(`/conversas/${cid}`)
    } catch (e2) { setToast(errorText(e2)) }
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Oportunidade" />
      <div className="card" style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span className="meta"><Icon name={cat?.icon} size={14} /> {cat?.name} · {timeAgo(r.createdAt)}</span>
          {r.proId === pro.id && <span className="badge coral">Pedido direto para você</span>}
        </div>
        <h2>{r.title}</h2>
        {r.description && <p style={{ fontSize: 15 }}>{r.description}</p>}
        <div className="meta"><span><Clock size={13} /> {r.when}</span><span><MapPin size={13} /> {r.bairro}, {r.city || 'Cajamar'}</span></div>
        <div className="meta" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>Cliente: <b style={{ color: 'var(--carvao)' }}>{r.clientName}</b></div>
      </div>

      <p className="meta" style={{ marginTop: 12 }}><Eye size={13} /> {r.quoteCount || 0} profissiona{r.quoteCount === 1 ? 'l já mandou' : 'is já mandaram'} orçamento</p>

      {closed
        ? <Empty icon="CheckCircle2" title={r.acceptedProId === pro.id ? 'Você fechou este serviço!' : r.status === 'cancelado' ? 'O cliente cancelou este pedido' : 'Este pedido já foi fechado'}
          action={r.acceptedProId === pro.id && <button className="btn primary sm" onClick={() => nav(`/conversas/${convId(r.clientId, pro.id)}`)}>Abrir conversa</button>} />
        : (
          <form className="section" onSubmit={submit}>
            <h2 style={{ marginBottom: 12 }}>{mine ? 'Seu orçamento' : 'Enviar orçamento'}</h2>
            {plan.quotesPerMonth !== Infinity && (
              overLimit
                ? <p className="form-msg err">Você usou os {plan.quotesPerMonth} orçamentos do plano Free este mês. <button type="button" className="link" onClick={() => nav('/planos')}>Conhecer o Pro</button></p>
                : <p className="hint" style={{ marginBottom: 12 }}>Plano Free: {used} de {plan.quotesPerMonth} orçamentos usados este mês.</p>
            )}
            <div className="field">
              <label htmlFor="v">Valor (R$)</label>
              <input id="v" inputMode="numeric" value={value} onChange={e => { setTouched(true); setValue(e.target.value.replace(/[^\d]/g, '')) }} placeholder="Ex.: 120" required />
              {me.services.length > 0 && <span className="hint">Seu preço base: a partir de {money(Math.min(...me.services.map(s => Number(s.price))))}</span>}
            </div>
            <div className="field">
              <label htmlFor="m">Mensagem para o cliente</label>
              <textarea id="m" value={msg} onChange={e => { setTouched(true); setMsg(e.target.value) }} placeholder="Diga quando pode ir, o que está incluso e se dá garantia." maxLength={400} />
            </div>
            <div className="btn-row">
              <button type="button" className="btn soft" onClick={talk}>Tirar dúvida</button>
              <button className="btn primary" disabled={!n || blocked || busy}><Send size={18} /> {busy ? 'Enviando…' : mine ? 'Atualizar' : 'Enviar'}</button>
            </div>
          </form>
        )}
      {toast}
    </main>
  )
}

/* ---------------- Área do profissional ---------------- */
export function ProArea() {
  const nav = useNavigate()
  const gate = useProGate()
  const { updatePro } = useAuth()
  const opps = useOpportunities(gate.pro)
  if (gate.wait) return <main className="screen"><div className="spinner" style={{ margin: '80px auto' }} /></main>
  if (gate.redirect) return <Navigate to={gate.redirect} replace />
  const { pro, me } = gate
  if (!pro) return <main className="screen"><TopBar title="Meu perfil" back={false} /><ProStatus /></main>
  const plan = planById(pro.plan)
  const closedCount = (opps || []).filter(r => r.status === 'fechado' && r.acceptedProId === pro.id).length

  return (
    <main className="screen">
      <TopBar title="Meu perfil" back={false} right={<button className="btn soft sm" onClick={() => nav(`/profissional/${pro.id}`)}>Ver como cliente</button>} />
      <div className="card pro-card">
        <Avatar pro={me} size="lg" />
        <div className="info">
          <h2>{me.name}</h2>
          <div className="meta">{me.headline}</div>
          <div className="meta">{me.reviews > 0 ? <Rating value={me.rating} count={me.reviews} /> : <span className="badge lima">Novo</span>}</div>
        </div>
      </div>

      <section className="section card" style={{ display: 'grid', gap: 10 }}>
        <div className="section-head" style={{ margin: 0 }}><h2>Plano {plan.name}</h2><button className="link" onClick={() => nav('/planos')}>Ver planos</button></div>
        {pro.planRequested && pro.planRequested !== pro.plan && <>
          <span className="badge coral" style={{ justifySelf: 'start' }}>Pedido do {planById(pro.planRequested).name} aguardando pagamento e ativação</span>
          <PayButton planId={pro.planRequested} />
        </>}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {Object.entries(BADGES).map(([k, b]) => <span key={k} className={`badge ${(pro.badges || []).includes(k) ? 'ok' : 'indigo'}`}>{(pro.badges || []).includes(k) ? '✓ ' : ''}{b.label}{(pro.badges || []).includes(k) ? '' : ': ainda não'}</span>)}
        </div>
        <button className="btn soft sm" style={{ justifySelf: 'start' }} onClick={() => nav('/cadastro?perfil=profissional')}>Editar cadastro</button>
      </section>

      <section className="section card">
        <ProfilePhotoPicker url={pro.photoUrl} initials={me.initials} color={me.color} onChange={url => updatePro({ photoUrl: url || null })} />
        <h2 style={{ marginBottom: 4 }}>Fotos dos seus trabalhos</h2>
        <p className="hint" style={{ marginBottom: 12 }}>Mostre serviços que você já fez. Clientes escolhem muito pelas fotos.</p>
        <PortfolioEditor items={pro.portfolio || []} max={plan.photos} onChange={list => updatePro({ portfolio: list })} onUpgrade={() => nav('/planos')} />
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Este mês</h2>
        <div className="stats">
          <div><b>{quotesUsed(pro)}{plan.quotesPerMonth !== Infinity ? `/${plan.quotesPerMonth}` : ''}</b><small>orçamentos enviados</small></div>
          <div><b>{closedCount}</b><small>serviços fechados</small></div>
          <div><b>{me.reviews > 0 ? me.rating.toFixed(1).replace('.', ',') : '–'}</b><small>nota média</small></div>
        </div>
      </section>

      <section className="section card">
        <div className="section-head" style={{ marginBottom: 4 }}><h2>Meus serviços</h2><button className="link" onClick={() => nav('/cadastro?perfil=profissional')}>Editar</button></div>
        {me.services.map(s => (
          <div className="service-row" key={s.name}><span>{s.name}</span><span className="price">{money(s.price)}</span></div>
        ))}
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 10 }}>Deixe seu perfil mais forte</h2>
        {[['Identidade verificada', (pro.badges || []).includes('verificado')], ['Foto de perfil', !!pro.photoUrl], ['3 fotos de trabalhos feitos', (pro.portfolio || []).length >= 3], ['Áreas de atendimento', true]].map(([t, done]) => (
          <div className="service-row" key={t}>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name={done ? 'CheckCircle2' : 'Circle'} color={done ? 'var(--ok)' : 'var(--muted)'} />{t}</span>
            {!done && <span className="hint">{t === 'Identidade verificada' ? 'feito pela equipe' : 'acima'}</span>}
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

/* Aviso de status do cadastro no topo do painel */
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
      {pro.status === 'pendente' && <><b>Recebemos seu cadastro!</b><p className="meta">A equipe confere seus dados em até 48 h. Assim que aprovar, os pedidos da sua categoria começam a aparecer aqui.</p></>}
      {pro.status === 'rejeitado' && <><b>Precisamos de um ajuste no seu cadastro</b>{pro.reviewNote && <p className="meta">“{pro.reviewNote}”</p>}<button className="btn primary sm" onClick={() => nav('/cadastro?perfil=profissional')}>Ajustar e reenviar</button></>}
      {pro.status === 'suspenso' && <><b>Seu perfil está suspenso</b><p className="meta">Fale com a equipe da TÁ JUNTO para entender o motivo.</p></>}
    </div>
  )
}
