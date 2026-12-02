import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, doc, getDoc, onSnapshot, orderBy, query, updateDoc, where, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore'
import { ShieldCheck, Award, Check, X, Pause, Play, Search, ArrowLeft, Phone, MapPin, FileText, LogOut } from 'lucide-react'
import { db } from '../firebase'
import { useAuth, errorText, initialsOf } from '../auth'
import { PLANS, planById, priceLabel, BADGES, STATUS_PRO } from '../config/plans'
import { Logo, catById } from '../components/ui'
import { money } from '../store'
import { photo } from '../photos'

// Plano pago vale 30 dias a partir da ativação (ver Termos de uso)
const planEnd = p => p.plan !== 'free' && p.planSince?.toDate ? new Date(p.planSince.toDate().getTime() + 30 * 864e5) : null
const fmtDate = ts => ts?.toDate ? ts.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const fmtDoc = (t, n = '') => t === 'CPF'
  ? n.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
  : n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')

const TABS = [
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
  const [tab, setTab] = useState('pendente')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!isAdmin) return
    const offs = [
      onSnapshot(query(collection(db, 'pros'), orderBy('createdAt', 'desc')), s => setPros(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => setErr(errorText(e))),
      onSnapshot(query(collection(db, 'users'), where('role', '==', 'cliente')), s => setClients(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => setErr(errorText(e)))
    ]
    return () => offs.forEach(f => f())
  }, [isAdmin])

  const counts = useMemo(() => ({
    pendente: pros.filter(p => p.status === 'pendente').length,
    plano: pros.filter(p => p.planRequested && p.planRequested !== p.plan).length,
    aprovado: pros.filter(p => p.status === 'aprovado').length,
    rejeitado: pros.filter(p => p.status === 'rejeitado').length,
    suspenso: pros.filter(p => p.status === 'suspenso').length,
    clientes: clients.length
  }), [pros, clients])

  const mrr = pros.filter(p => p.status === 'aprovado').reduce((s, p) => s + planById(p.plan).price, 0)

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
  const list = tab === 'clientes' ? clients.filter(match)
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
          <div><b>{counts.pendente}</b><small>esperando análise</small></div>
          <div><b>{counts.plano}</b><small>pedidos de plano</small></div>
          <div><b>{counts.aprovado}</b><small>prestadores ativos</small></div>
          <div><b>{priceLabel(mrr)}</b><small>receita mensal dos planos</small></div>
        </div>

        {err && <p className="form-msg err">{err} Confira se as regras do Firestore foram publicadas.</p>}

        <div className="admin-tools">
          <div className="chips" role="tablist" style={{ margin: 0, padding: 0, flexWrap: 'wrap' }}>
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" className="chip" aria-pressed={tab === k} onClick={() => { setTab(k); setOpenId(null) }}>{l} ({counts[k]})</button>
            ))}
          </div>
          <label className="search" style={{ minHeight: 44, boxShadow: 'none', border: '1.5px solid var(--line)' }}>
            <Search size={18} aria-hidden="true" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nome, e-mail ou bairro" aria-label="Buscar" />
          </label>
        </div>

        <div className={`admin-grid${open ? ' has-detail' : ''}`}>
          <div className="admin-list">
            {list.length === 0 && <p className="hint" style={{ padding: 24, textAlign: 'center' }}>Nada por aqui.</p>}
            {tab === 'clientes'
              ? list.map(c => (
                <div key={c.id} className="admin-row">
                  <span className="avatar" style={{ background: 'var(--coral)' }}>{initialsOf(c.name)}</span>
                  <div style={{ flex: 1 }}><b>{c.name}</b><div className="meta">{c.email} · {c.bairro || 'sem bairro'}</div></div>
                  <span className="meta">{fmtDate(c.createdAt)}</span>
                </div>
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
          {open && <ProDetail key={open.id} p={open} onClose={() => setOpenId(null)} />}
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
      </div>

      {msg && <p className="form-msg ok" role="status">{msg}</p>}
    </aside>
  )
}
