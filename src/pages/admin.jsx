import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, updateDoc, where, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore'
import { REPORT_REASONS } from '../data/live'
import { ShieldCheck, Award, Check, X, Pause, Play, Search, ArrowLeft, Phone, MapPin, FileText, LogOut } from 'lucide-react'
import { db } from '../firebase'
import { useAuth, errorText, initialsOf } from '../auth'
import { PLANS, planById, priceLabel, BADGES, STATUS_PRO } from '../config/plans'
import { Logo, catById } from '../components/ui'
import { money } from '../store'
import { photo } from '../photos'

// Plano pago vale 30 dias a partir da ativação (ver Termos de uso)
// Plano sem vencimento (ex.: perfil da própria equipe) nunca vence nem conta na receita
const planEnd = p => p.plan !== 'free' && !p.planLifetime && p.planSince?.toDate ? new Date(p.planSince.toDate().getTime() + 30 * 864e5) : null
const fmtDate = ts => ts?.toDate ? ts.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const fmtDoc = (t, n = '') => t === 'CPF'
  ? n.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
  : n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')

const TABS = [
  ['denuncias', 'Denúncias'],
  ['pendente', 'Em análise'],
  ['plano', 'Pedidos de plano'],
  ['aprovado', 'Aprovados'],
  ['rejeitado', 'Com ajustes'],
  ['suspenso', 'Suspensos'],
  ['clientes', 'Clientes']
]

export function Admin() {
  const nav = useNavigate()
  const { user, isAdmin, adminChecked, loading, logout } = useAuth()
  const [pros, setPros] = useState([])
  const [clients, setClients] = useState([])
  const [reports, setReports] = useState([])
  const [openReport, setOpenReport] = useState(null)
  const [tab, setTab] = useState('pendente')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [openClient, setOpenClient] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!isAdmin) return
    const offs = [
      onSnapshot(query(collection(db, 'pros'), orderBy('createdAt', 'desc')), s => setPros(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => setErr(errorText(e))),
      onSnapshot(query(collection(db, 'users'), where('role', '==', 'cliente')), s => setClients(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => setErr(errorText(e))),
      onSnapshot(query(collection(db, 'reports'), orderBy('createdAt', 'desc')), s => setReports(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => {})
    ]
    return () => offs.forEach(f => f())
  }, [isAdmin])

  const counts = useMemo(() => ({
    denuncias: reports.filter(r => r.status !== 'resolvida').length,
    pendente: pros.filter(p => p.status === 'pendente').length,
    plano: pros.filter(p => p.planRequested && p.planRequested !== p.plan).length,
    aprovado: pros.filter(p => p.status === 'aprovado').length,
    rejeitado: pros.filter(p => p.status === 'rejeitado').length,
    suspenso: pros.filter(p => p.status === 'suspenso').length,
    clientes: clients.length
  }), [pros, clients, reports])

  const mrr = pros.filter(p => p.status === 'aprovado' && !p.planLifetime).reduce((s, p) => s + planById(p.plan).price, 0)

  if (loading || (user && !adminChecked)) return <div className="admin" style={{ display: 'grid', placeItems: 'center' }}><div className="spinner" aria-label="Carregando" /></div>
  if (!user || !isAdmin) {
    return (
      <div className="admin" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh', textAlign: 'center', padding: 24 }}>
        <div>
          <Logo size={28} />
          <h1 style={{ margin: '18px 0 8px' }}>Backoffice</h1>
          <p className="hint" style={{ marginBottom: 18 }}>{user ? 'Sua conta não tem acesso à área da equipe.' : 'Entre com a conta da equipe para continuar.'}</p>
          <button className="btn dark" style={{ width: 'auto' }} onClick={() => nav(user ? '/' : '/entrar?modo=entrar&volta=/admin')}>{user ? 'Voltar ao app' : 'Entrar'}</button>
        </div>
      </div>
    )
  }

  const term = q.trim().toLowerCase()
  const match = x => !term || `${x.name} ${x.email || ''} ${x.bairro || ''} ${x.headline || ''}`.toLowerCase().includes(term)
  const nameOf = uid => pros.find(p => p.id === uid)?.name || clients.find(c => c.id === uid)?.name || 'Conta excluída ou sem perfil'
  const list = tab === 'denuncias' ? reports : tab === 'clientes' ? clients.filter(match)
    : tab === 'plano' ? pros.filter(p => p.planRequested && p.planRequested !== p.plan).filter(match)
      : pros.filter(p => p.status === tab).filter(match)
  const open = pros.find(p => p.id === openId)

  return (
    <div className="admin">
      <header className="admin-top">
        <Logo size={22} light />
        <span className="admin-title">Backoffice</span>
        <span style={{ flex: 1 }} />
        <button className="btn soft sm" onClick={() => nav('/')}>Ver app</button>
        <button className="icon-btn" aria-label="Sair" onClick={logout}><LogOut size={18} /></button>
      </header>

      <div className="admin-body">
        <div className="kpis">
          {counts.denuncias > 0 && <div style={{ background: 'var(--coral-soft)' }}><b style={{ color: '#b8391b' }}>{counts.denuncias}</b><small>denúncias abertas</small></div>}
          <div><b>{counts.pendente}</b><small>esperando análise</small></div>
          <div><b>{counts.plano}</b><small>pedidos de plano</small></div>
          <div><b>{counts.aprovado}</b><small>prestadores ativos</small></div>
          <div><b>{priceLabel(mrr)}</b><small>receita mensal dos planos</small></div>
        </div>

        {err && <p className="form-msg err">{err} Confira se as regras do Firestore foram publicadas.</p>}

        <div className="admin-tools">
          <div className="chips" role="tablist" style={{ margin: 0, padding: 0, flexWrap: 'wrap' }}>
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" className="chip" aria-pressed={tab === k} onClick={() => { setTab(k); setOpenId(null); setOpenReport(null); setOpenClient(null) }}>{l} ({counts[k]})</button>
            ))}
          </div>
          <label className="search" style={{ minHeight: 44, boxShadow: 'none', border: '1.5px solid var(--line)' }}>
            <Search size={18} aria-hidden="true" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nome, e-mail ou bairro" aria-label="Buscar" />
          </label>
        </div>

        <div className={`admin-grid${open || (tab === 'denuncias' && openReport) || (tab === 'clientes' && openClient) ? ' has-detail' : ''}`}>
          <div className="admin-list">
            {list.length === 0 && <p className="hint" style={{ padding: 24, textAlign: 'center' }}>Nada por aqui.</p>}
            {tab === 'denuncias'
              ? list.map(r => (
                <button key={r.id} className={`admin-row${openReport === r.id ? ' on' : ''}`} onClick={() => setOpenReport(r.id)}>
                  <span className="avatar" style={{ background: r.status === 'resolvida' ? 'var(--muted)' : 'var(--coral)' }}>!</span>
                  <div style={{ flex: 1, textAlign: 'left' }}>
                    <b>{nameOf(r.targetUid)}</b>
                    <div className="meta">{(REPORT_REASONS.find(([k]) => k === r.reason) || [, r.reason])[1]} · {r.targetType === 'conversa' ? 'conversa' : 'perfil'} · {fmtDate(r.createdAt)}</div>
                  </div>
                  <span className={`badge ${r.status === 'resolvida' ? 'ok' : 'coral'}`}>{r.status === 'resolvida' ? 'Resolvida' : 'Aberta'}</span>
                </button>
              ))
              : tab === 'clientes'
              ? list.map(c => (
                <button key={c.id} className={`admin-row${openClient === c.id ? ' on' : ''}`} onClick={() => setOpenClient(c.id)}>
                  <span className="avatar" style={{ background: c.suspended ? 'var(--muted)' : 'var(--coral)' }}>{initialsOf(c.name)}</span>
                  <div style={{ flex: 1, textAlign: 'left' }}><b>{c.name}</b><div className="meta">{c.email} · {c.bairro || 'sem bairro'}</div></div>
                  <span style={{ display: 'grid', gap: 4, justifyItems: 'end' }}>
                    {c.suspended ? <span className="badge indigo">Suspenso</span> : <span className="badge ok">Ativo</span>}
                    <span className="meta">{fmtDate(c.createdAt)}</span>
                  </span>
                </button>
              ))
              : list.map(p => {
                const [label, tone] = STATUS_PRO[p.status] || ['—', 'indigo']
                return (
                  <button key={p.id} className={`admin-row${openId === p.id ? ' on' : ''}`} onClick={() => setOpenId(p.id)}>
                    {p.photoUrl ? <img className="avatar" src={photo(p.photoUrl, 'avatar')} alt="" /> : <span className="avatar" style={{ background: 'var(--indigo)' }}>{initialsOf(p.name)}</span>}
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <b>{p.name}</b>
                      <div className="meta">{(p.categoryIds || []).map(c => catById(c)?.name).join(', ')} · {p.bairro}</div>
                    </div>
                    <span style={{ display: 'grid', gap: 4, justifyItems: 'end' }}>
                      <span className={`badge ${tone}`}>{label}</span>
                      <span className="meta">{planById(p.plan).name}{p.planRequested && p.planRequested !== p.plan ? ` → ${planById(p.planRequested).name}` : ''}{planEnd(p) && planEnd(p) < new Date() ? ' · vencido' : ''}</span>
                    </span>
                  </button>
                )
              })}
          </div>
          {tab !== 'denuncias' && tab !== 'clientes' && open && <ProDetail key={open.id} p={open} onClose={() => setOpenId(null)} />}
          {tab === 'clientes' && openClient && clients.find(c => c.id === openClient) && (
            <ClientDetail key={openClient} c={clients.find(c => c.id === openClient)} reports={reports} nameOf={nameOf} onClose={() => setOpenClient(null)}
              onOpenReport={id => { setTab('denuncias'); setOpenClient(null); setOpenReport(id) }} />
          )}
          {tab === 'denuncias' && openReport && reports.find(r => r.id === openReport) && (
            <ReportDetail key={openReport} r={reports.find(r => r.id === openReport)} nameOf={nameOf} pro={pros.find(p => p.id === reports.find(r => r.id === openReport).targetUid)}
              onClose={() => setOpenReport(null)} onOpenPro={p => { setTab(p.status); setOpenReport(null); setOpenId(p.id) }}
              client={clients.find(c => c.id === reports.find(r => r.id === openReport).targetUid)}
              onOpenClient={c => { setTab('clientes'); setOpenReport(null); setOpenClient(c.id) }} />
          )}
        </div>
      </div>
    </div>
  )
}

function ProDetail({ p, onClose }) {
  const [priv, setPriv] = useState(null)
  const [note, setNote] = useState(p.reviewNote || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const ref = doc(db, 'pros', p.id)

  useEffect(() => { getDoc(doc(db, 'prosPrivate', p.id)).then(s => setPriv(s.exists() ? s.data() : {})).catch(() => setPriv({})) }, [p.id])

  const act = async (data, ok) => {
    setBusy(true); setMsg('')
    try { await updateDoc(ref, { ...data, reviewedAt: serverTimestamp() }); setMsg(ok) } catch (e) { setMsg(errorText(e)) } finally { setBusy(false) }
  }
  const badges = p.badges || []
  const toggleBadge = b => act({ badges: badges.includes(b) ? arrayRemove(b) : arrayUnion(b) }, badges.includes(b) ? 'Selo removido' : 'Selo concedido')
  const wa = (p.whatsapp || '').replace(/\D/g, '')

  return (
    <aside className="admin-detail" aria-label={`Cadastro de ${p.name}`}>
      <button className="link" onClick={onClose} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 12 }}><ArrowLeft size={16} /> Voltar para a lista</button>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {p.photoUrl
          ? <img className="avatar lg" src={photo(p.photoUrl, 'big')} alt="" style={{ width: 64, height: 64 }} />
          : <span className="avatar lg" style={{ background: 'var(--indigo)', width: 64, height: 64, fontSize: 22 }}>{initialsOf(p.name)}</span>}
        <div>
          <h2>{p.name}</h2>
          <p className="meta">{p.headline}</p>
          <p className="meta">Cadastro em {fmtDate(p.createdAt)}</p>
        </div>
      </div>

      <div className="detail-sec">
        <h3>Contato e documento</h3>
        <p className="meta"><Phone size={14} /> {p.whatsapp || '—'} {wa && <a className="link" href={`https://wa.me/55${wa}`} target="_blank" rel="noreferrer">abrir WhatsApp</a>}</p>
        <p className="meta"><MapPin size={14} /> {p.bairro}, {p.city || 'Cajamar'} · atende até {p.radiusKm || 10} km</p>
        <p className="meta"><FileText size={14} /> {priv === null ? 'carregando…' : priv.docNumber ? `${priv.docType}: ${fmtDoc(priv.docType, priv.docNumber)}` : 'não informado'}</p>
      </div>

      <div className="detail-sec">
        <h3>Perfil</h3>
        <p className="meta">Categorias: {(p.categoryIds || []).map(c => catById(c)?.name).join(', ')}</p>
        {p.bio && <p style={{ fontSize: 14, marginTop: 6 }}>{p.bio}</p>}
        <div style={{ marginTop: 8 }}>
          {(p.services || []).map(s => <div key={s.name} className="service-row" style={{ padding: '6px 0' }}><span>{s.name}</span><span className="price">{money(s.price)}</span></div>)}
        </div>
      </div>

      <div className="detail-sec">
        <h3>Fotos</h3>
        {!p.photoUrl && !(p.portfolio || []).length && <p className="meta">Sem fotos ainda.</p>}
        {p.photoUrl && <p className="meta">Foto de perfil <button className="link" disabled={busy} onClick={() => act({ photoUrl: null }, 'Foto de perfil removida')}>remover</button></p>}
        {(p.portfolio || []).length > 0 && (
          <div className="portfolio-grid">
            {p.portfolio.map((ph, i) => (
              <div key={ph.url} className="portfolio-item">
                <a href={photo(ph.url, 'full')} target="_blank" rel="noreferrer"><img src={photo(ph.url, 'thumb')} alt={`Trabalho ${i + 1}`} /></a>
                <button className="portfolio-del" aria-label="Remover foto" disabled={busy} onClick={() => act({ portfolio: p.portfolio.filter((_, j) => j !== i) }, 'Foto removida do portfólio')}>×</button>
              </div>
            ))}
          </div>
        )}
        <p className="hint">Remover aqui tira a foto do app. O arquivo continua no Cloudinary (Media Library → pasta tajunto), onde dá para apagar de vez.</p>
      </div>

      <div className="detail-sec">
        <h3>Aprovação</h3>
        <p className="meta" style={{ marginBottom: 8 }}>Status atual: <b>{(STATUS_PRO[p.status] || [p.status])[0]}</b></p>
        <label className="field" style={{ marginBottom: 10 }}>
          <span style={{ fontWeight: 700, fontSize: 14 }}>Observação para o prestador <span className="hint">(aparece para ele se pedir ajustes)</span></span>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ex.: a foto do documento está ilegível" style={{ minHeight: 70 }} />
        </label>
        <div className="btn-row" style={{ flexWrap: 'wrap' }}>
          {p.status !== 'aprovado' && <button className="btn primary sm" disabled={busy} onClick={() => act({ status: 'aprovado', reviewNote: null, approvedAt: serverTimestamp() }, 'Prestador aprovado e visível no app')}><Check size={16} /> Aprovar</button>}
          {p.status !== 'rejeitado' && <button className="btn soft sm" disabled={busy || !note.trim()} title={!note.trim() ? 'Escreva o que precisa ajustar' : ''} onClick={() => act({ status: 'rejeitado', reviewNote: note.trim() }, 'Pedido de ajustes enviado')}><X size={16} /> Pedir ajustes</button>}
          {p.status === 'aprovado' && <button className="btn soft sm" disabled={busy} onClick={() => act({ status: 'suspenso' }, 'Perfil suspenso')}><Pause size={16} /> Suspender</button>}
          {p.status === 'suspenso' && <button className="btn soft sm" disabled={busy} onClick={() => act({ status: 'aprovado' }, 'Perfil reativado')}><Play size={16} /> Reativar</button>}
        </div>
      </div>

      <div className="detail-sec">
        <h3>Selos</h3>
        {Object.entries(BADGES).map(([k, b]) => (
          <label key={k} className="check" style={{ marginBottom: 8 }}>
            <input type="checkbox" checked={badges.includes(k)} disabled={busy} onChange={() => toggleBadge(k)} />
            <span>{k === 'verificado' ? <ShieldCheck size={15} /> : <Award size={15} />} <b>{b.label}</b><br /><small className="hint">{b.desc}</small></span>
          </label>
        ))}
      </div>

      <div className="detail-sec">
        <h3>Plano</h3>
        {planEnd(p) && <p className="meta">{planById(p.plan).name} desde {fmtDate(p.planSince)} · {planEnd(p) < new Date() ? <b style={{ color: '#b8391b' }}>venceu em {planEnd(p).toLocaleDateString('pt-BR')}</b> : <>vence em {planEnd(p).toLocaleDateString('pt-BR')}</>}</p>}
        {p.planRequested && p.planRequested !== p.plan && (
          <div className="card" style={{ background: 'var(--lima)', boxShadow: 'none', marginBottom: 10 }}>
            <b>Pediu o {planById(p.planRequested).name}</b> ({priceLabel(planById(p.planRequested).price)}/mês). Confira o pagamento no app da InfinitePay antes de ativar.
            <button className="btn dark sm" style={{ marginTop: 8 }} disabled={busy} onClick={() => act({ plan: p.planRequested, planRequested: null, planSince: serverTimestamp() }, 'Plano ativado')}>Pagamento confirmado: ativar por 30 dias</button>
          </div>
        )}
        <div className="chips" style={{ margin: 0, padding: 0 }}>
          {PLANS.map(pl => <button key={pl.id} className="chip" aria-pressed={p.plan === pl.id} disabled={busy} onClick={() => act({ plan: pl.id, planRequested: null, planSince: serverTimestamp() }, `Plano alterado para ${pl.name}`)}>{pl.name}</button>)}
        </div>
        <label className="check" style={{ marginTop: 10 }}>
          <input type="checkbox" checked={!!p.planLifetime} disabled={busy} onChange={e => act({ planLifetime: e.target.checked }, e.target.checked ? 'Plano agora não vence' : 'Plano volta a vencer em 30 dias')} />
          <span><b>Plano sem vencimento</b><br /><small className="hint">Para o perfil da equipe ou parceiros. Não vence e não entra na receita mensal.</small></span>
        </label>
        {p.planLifetime && <p className="meta">{planById(p.plan).name} sem vencimento</p>}
      </div>

      {msg && <p className="form-msg ok" role="status">{msg}</p>}
    </aside>
  )
}

function ReportDetail({ r, nameOf, pro, client, onClose, onOpenPro, onOpenClient }) {
  const [msgs, setMsgs] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!r.convId) return
    getDocs(query(collection(db, 'conversations', r.convId, 'messages'), orderBy('at', 'desc'), limit(60)))
      .then(s => setMsgs(s.docs.map(d => ({ id: d.id, ...d.data() })).reverse()))
      .catch(() => setMsgs([]))
  }, [r.convId])
  const act = async (fn, ok) => { setBusy(true); setMsg(''); try { await fn(); setMsg(ok) } catch (e) { setMsg(errorText(e)) } finally { setBusy(false) } }
  const reason = (REPORT_REASONS.find(([k]) => k === r.reason) || [, r.reason])[1]

  return (
    <aside className="admin-detail" aria-label="Denúncia">
      <button className="link" onClick={onClose} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 12 }}><ArrowLeft size={16} /> Voltar para a lista</button>
      <h2>{reason}</h2>
      <p className="meta">{fmtDate(r.createdAt)} · {r.status === 'resolvida' ? 'resolvida' : 'aberta'}</p>
      <div className="detail-sec">
        <h3>Quem foi denunciado</h3>
        <p><b>{nameOf(r.targetUid)}</b> {pro ? '(prestador)' : '(cliente)'} · denúncia de {r.targetType}</p>
        {!pro && client?.suspended && <p className="meta">Cliente suspenso</p>}
        {pro && <p className="meta">Status do prestador: {(STATUS_PRO[pro.status] || [pro.status])[0]}</p>}
        <h3 style={{ marginTop: 8 }}>Quem denunciou</h3>
        <p>{nameOf(r.reporterId)}</p>
        {r.details && <><h3 style={{ marginTop: 8 }}>Relato</h3><p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{r.details}</p></>}
      </div>
      {r.convId && (
        <div className="detail-sec">
          <h3>Mensagens da conversa</h3>
          {msgs === null ? <p className="meta">Carregando…</p> : msgs.length === 0 ? <p className="meta">Sem mensagens.</p> : (
            <div style={{ display: 'grid', gap: 6, maxHeight: 320, overflow: 'auto' }}>
              {msgs.map(m => (
                <div key={m.id} style={{ fontSize: 13, background: m.from === r.targetUid ? 'var(--coral-soft)' : 'var(--indigo-soft)', borderRadius: 10, padding: '6px 10px' }}>
                  <b>{nameOf(m.from)}:</b> {m.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="detail-sec">
        <h3>Ações</h3>
        <div className="btn-row" style={{ flexWrap: 'wrap' }}>
          {r.status !== 'resolvida'
            ? <button className="btn primary sm" disabled={busy} onClick={() => act(() => updateDoc(doc(db, 'reports', r.id), { status: 'resolvida', resolvedAt: serverTimestamp() }), 'Denúncia marcada como resolvida')}><Check size={16} /> Marcar como resolvida</button>
            : <button className="btn soft sm" disabled={busy} onClick={() => act(() => updateDoc(doc(db, 'reports', r.id), { status: 'aberta' }), 'Denúncia reaberta')}>Reabrir</button>}
          {pro && pro.status !== 'suspenso' && <button className="btn soft sm" disabled={busy} onClick={() => act(() => updateDoc(doc(db, 'pros', pro.id), { status: 'suspenso', reviewedAt: serverTimestamp() }), 'Prestador suspenso')}><Pause size={16} /> Suspender prestador</button>}
          {pro && <button className="btn soft sm" onClick={() => onOpenPro(pro)}>Abrir cadastro</button>}
          {!pro && client && <button className="btn soft sm" onClick={() => onOpenClient(client)}>Abrir ficha do cliente</button>}
        </div>
        {msg && <p className="form-msg ok" role="status" style={{ marginTop: 10 }}>{msg}</p>}
      </div>
    </aside>
  )
}

const REQ_STATUS = { aberto: 'Aguardando orçamentos', orcado: 'Com orçamento', fechado: 'Fechado', cancelado: 'Cancelado' }

function ClientDetail({ c, reports, nameOf, onClose, onOpenReport }) {
  const [reqs, setReqs] = useState(null)
  const [note, setNote] = useState(c.suspendedNote || '')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    return onSnapshot(query(collection(db, 'requests'), where('clientId', '==', c.id)),
      s => setReqs(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))),
      () => setReqs([]))
  }, [c.id])
  const against = reports.filter(r => r.targetUid === c.id)
  const made = reports.filter(r => r.reporterId === c.id)
  const phone = (c.phone || '').replace(/\D/g, '')
  const open = (reqs || []).filter(r => r.status === 'aberto' || r.status === 'orcado')

  const act = async (fn, ok) => { setBusy(true); setMsg(''); try { await fn(); setMsg(ok) } catch (e) { setMsg(errorText(e)) } finally { setBusy(false) } }
  const suspend = () => act(async () => {
    await updateDoc(doc(db, 'users', c.id), { suspended: true, suspendedNote: note.trim() || null, suspendedAt: serverTimestamp() })
    // pedidos em aberto do cliente suspenso são cancelados
    await Promise.all(open.map(r => updateDoc(doc(db, 'requests', r.id), { status: 'cancelado', updatedAt: serverTimestamp() }).catch(() => {})))
  }, 'Cliente suspenso' + (open.length ? ` e ${open.length} pedido(s) em aberto cancelado(s)` : ''))
  const reactivate = () => act(() => updateDoc(doc(db, 'users', c.id), { suspended: false, suspendedNote: null, suspendedAt: null }), 'Cliente reativado')

  return (
    <aside className="admin-detail" aria-label={`Ficha de ${c.name}`}>
      <button className="link" onClick={onClose} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 12 }}><ArrowLeft size={16} /> Voltar para a lista</button>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <span className="avatar lg" style={{ background: c.suspended ? 'var(--muted)' : 'var(--coral)', width: 64, height: 64, fontSize: 22 }}>{initialsOf(c.name)}</span>
        <div>
          <h2>{c.name}</h2>
          <p className="meta">Cliente desde {fmtDate(c.createdAt)}</p>
          {c.suspended ? <span className="badge indigo">Suspenso</span> : <span className="badge ok">Ativo</span>}
        </div>
      </div>

      <div className="detail-sec">
        <h3>Contato</h3>
        <p className="meta">E-mail: {c.email || '—'}</p>
        <p className="meta"><Phone size={14} /> {c.phone || 'sem telefone'} {phone && <a className="link" href={`https://wa.me/55${phone}`} target="_blank" rel="noreferrer">abrir WhatsApp</a>}</p>
        <p className="meta"><MapPin size={14} /> {c.bairro || 'sem bairro'}, {c.city || 'Cajamar'}</p>
      </div>

      <div className="detail-sec">
        <h3>Pedidos ({reqs === null ? '…' : reqs.length})</h3>
        {reqs === null ? <p className="meta">Carregando…</p> : reqs.length === 0 ? <p className="meta">Nenhum pedido ainda.</p> : (
          <div style={{ display: 'grid', gap: 6 }}>
            {reqs.slice(0, 20).map(r => (
              <div key={r.id} className="service-row" style={{ padding: '6px 0' }}>
                <span><b style={{ fontSize: 14 }}>{r.title}</b><br /><small className="meta">{catById(r.categoryId)?.name} · {fmtDate(r.createdAt)} · {r.quoteCount || 0} orçamento(s)</small></span>
                <span className="meta">{REQ_STATUS[r.status] || r.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="detail-sec">
        <h3>Denúncias</h3>
        {against.length === 0 && made.length === 0 && <p className="meta">Nenhuma denúncia envolvendo este cliente.</p>}
        {against.map(r => (
          <button key={r.id} className="link" style={{ textAlign: 'left' }} onClick={() => onOpenReport(r.id)}>
            Recebeu: {(REPORT_REASONS.find(([k]) => k === r.reason) || [, r.reason])[1]} ({fmtDate(r.createdAt)}){r.status === 'resolvida' ? ' · resolvida' : ''}
          </button>
        ))}
        {made.map(r => (
          <button key={r.id} className="link" style={{ textAlign: 'left', color: 'var(--muted)' }} onClick={() => onOpenReport(r.id)}>
            Fez: contra {nameOf(r.targetUid)} ({fmtDate(r.createdAt)})
          </button>
        ))}
      </div>

      <div className="detail-sec">
        <h3>Conta</h3>
        {c.suspended ? (
          <>
            <p className="meta">Suspenso em {fmtDate(c.suspendedAt)}{c.suspendedNote ? ` · motivo: ${c.suspendedNote}` : ''}</p>
            <p className="hint">Enquanto suspenso, o cliente não faz pedidos nem manda mensagens.</p>
            <button className="btn primary sm" style={{ justifySelf: 'start' }} disabled={busy} onClick={reactivate}><Play size={16} /> Reativar cliente</button>
          </>
        ) : (
          <>
            <label className="field" style={{ marginBottom: 10 }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Motivo <span className="hint">(o cliente vê esse texto)</span></span>
              <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ex.: mensagens ofensivas a prestadores" style={{ minHeight: 70 }} />
            </label>
            <p className="hint" style={{ marginBottom: 8 }}>Suspender impede novos pedidos e mensagens{open.length ? ` e cancela ${open.length} pedido(s) em aberto` : ''}. Dá para reativar depois.</p>
            <button className="btn soft sm" style={{ justifySelf: 'start' }} disabled={busy} onClick={suspend}><Pause size={16} /> Suspender cliente</button>
          </>
        )}
        {msg && <p className="form-msg ok" role="status">{msg}</p>}
      </div>
    </aside>
  )
}
