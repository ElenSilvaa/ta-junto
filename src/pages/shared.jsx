import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { Send, Search, Briefcase, ShieldCheck, Heart, MoreVertical, Flag, Ban, Instagram } from 'lucide-react'
import { ReportDialog } from '../components/Report'
import { useStore, proById } from '../store'
import { Logo, TopBar, Avatar, Empty, ProCard } from '../components/ui'
import { useAuth, toCard, initialsOf, errorText } from '../auth'
import { planById } from '../config/plans'
import { PushCard } from '../components/PushCard'
import { LEGAL, SOCIAL } from '../config/legal'
import { timeAgo } from '../store'
import { useConversations, useConversation, useMessages, sendMessage, markRead, isUnreadConv, setConversationBlocked } from '../data/live'

const personAvatar = (name, color = '#FF633F') => ({ name, initials: initialsOf(name), color })

/* ---------------- Boas-vindas / escolha de perfil ---------------- */
export function Welcome() {
  const nav = useNavigate()
  const { setRole } = useStore()
  return (
    <main className="welcome">
      <Logo size={30} light />
      <div className="art" aria-hidden="true"><span className="shape1" /><span className="shape2" /><span className="shape3" /></div>
      <div className="bottom">
        <h1>Precisou? Tá junto.</h1>
        <p className="lead">Quem precisa encontra. Quem faz acontece. Profissionais de Cajamar, a um toque.</p>
        <button className="role-btn" style={{ background: 'var(--coral)', color: 'var(--carvao)' }} onClick={() => { setRole('cliente'); nav('/inicio', { replace: true }) }}>
          <span className="ico" style={{ background: 'var(--creme)', color: 'var(--indigo)' }}><Search size={22} /></span>
          <span><b>Preciso de um serviço</b><small>Encontre e peça orçamentos grátis</small></span>
        </button>
        <button className="role-btn" style={{ background: 'var(--creme)', color: 'var(--indigo)' }} onClick={() => nav('/entrar?perfil=profissional')}>
          <span className="ico" style={{ background: 'var(--indigo)', color: 'var(--lima)' }}><Briefcase size={22} /></span>
          <span><b>Sou prestador de serviço</b><small>Cadastre-se grátis e receba pedidos</small></span>
        </button>
        <button className="link" style={{ color: 'var(--lima)', textAlign: 'center', fontSize: 15, minHeight: 44 }} onClick={() => nav('/entrar?modo=entrar')}>Já tenho conta · Entrar</button>
        <a className="link" href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer"
          style={{ color: 'var(--creme)', opacity: 0.8, fontSize: 14, display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 40 }}>
          <Instagram size={16} /> Siga {SOCIAL.instagramUser}
        </a>
      </div>
    </main>
  )
}

/* ---------------- Lista de conversas ---------------- */
export function Chats() {
  const nav = useNavigate()
  const { user } = useAuth()
  const list = useConversations(user?.uid)
  if (!user) {
    return (
      <main className="screen">
        <TopBar title="Conversas" back={false} />
        <Empty icon="MessageCircle" title="Suas conversas ficam aqui" text="Entre na sua conta para falar com profissionais."
          action={<button className="btn primary sm" onClick={() => nav('/entrar?perfil=cliente&volta=/conversas')}>Entrar ou criar conta</button>} />
      </main>
    )
  }
  return (
    <main className="screen">
      <TopBar title="Conversas" back={false} />
      {list === null ? <div className="spinner" style={{ margin: '40px auto' }} />
        : list.length === 0
          ? <Empty icon="MessageCircle" title="Nenhuma conversa ainda" text="Quando você falar com alguém pelo app, a conversa aparece aqui." />
          : (
            <div className="stack">
              {list.map(c => {
                const iAmPro = c.proId === user.uid
                const otherName = iAmPro ? c.clientName : c.proName
                const other = iAmPro ? personAvatar(otherName) : (proById(c.proId) || personAvatar(otherName, '#302B78'))
                const unread = isUnreadConv(c, user.uid)
                return (
                  <button key={c.id} className="card pro-card" style={{ border: 0, textAlign: 'left', width: '100%' }} onClick={() => nav(`/conversas/${c.id}`)}>
                    <Avatar pro={other} />
                    <div className="info">
                      <b>{otherName}</b>
                      <div className="meta" style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: unread ? 700 : 400, color: unread ? 'var(--carvao)' : undefined }}>
                        {c.lastFrom === user.uid ? 'Você: ' : ''}{c.lastText}
                      </div>
                    </div>
                    <span style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>
                      <small className="meta">{timeAgo(c.lastAt)}</small>
                      {unread && <span style={{ width: 10, height: 10, borderRadius: 10, background: 'var(--coral)' }} aria-label="Não lida" />}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
    </main>
  )
}

/* ---------------- Conversa ---------------- */
// O id da conversa é "clienteUid_prestadorUid". Se ainda não existe, ?pro= diz com quem é.
export function Chat() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { user, profile } = useAuth()
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const [menu, setMenu] = useState(false)
  const [report, setReport] = useState(false)
  const end = useRef(null)
  const conv = useConversation(id)
  const isMember = !!conv && conv.members?.includes(user?.uid)
  const msgs = useMessages(id, isMember)

  const [clientIdFromId, proIdFromId] = (id || '').split('_')
  const proId = conv?.proId || params.get('pro') || proIdFromId
  const iAmPro = user?.uid === proId
  const pro = proById(proId)

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs?.length])
  useEffect(() => { if (isMember && conv.lastFrom !== user.uid) markRead(conv) }, [isMember, conv?.lastAt?.seconds]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) {
    return (
      <main className="screen no-tabs">
        <TopBar title="Conversa" />
        <Empty icon="MessageCircle" title="Entre para conversar" action={<button className="btn primary sm" onClick={() => nav(`/entrar?perfil=cliente&volta=${encodeURIComponent(location.pathname + location.search)}`)}>Entrar ou criar conta</button>} />
      </main>
    )
  }
  if (conv === undefined) return <main className="screen no-tabs"><TopBar title="Conversa" /><div className="spinner" style={{ margin: '40px auto' }} /></main>
  // Conversa nova só pode ser aberta pelo próprio cliente, com um prestador real
  const canStart = !conv && clientIdFromId === user.uid && !!pro
  if (!conv && !canStart) return <main className="screen no-tabs"><TopBar title="Conversa" /><Empty title="Conversa não encontrada" /></main>

  const otherName = iAmPro ? conv?.clientName : (conv?.proName || pro?.name)
  const blockedByMe = !!conv?.blockedBy?.includes(user.uid)
  const blockedByOther = !!conv?.blockedBy?.some(u => u !== user.uid)
  const other = iAmPro ? personAvatar(otherName) : (pro || personAvatar(otherName, '#302B78'))

  const send = async e => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setText(''); setErr('')
    try {
      await sendMessage({
        conv: conv || null,
        clientId: conv?.clientId || user.uid, clientName: conv?.clientName || profile?.name || user.displayName,
        proId, proName: conv?.proName || pro?.name, text: t
      })
    } catch (e2) { setErr(errorText(e2)); setText(t) }
  }

  return (
    <main className="screen no-tabs">
      <TopBar title={otherName || 'Conversa'} right={<>
        {!iAmPro && pro && <button className="icon-btn ghost" aria-label="Ver perfil" onClick={() => nav(`/profissional/${proId}`)}><Avatar pro={other} /></button>}
        {conv && <button className="icon-btn ghost" aria-label="Mais opções" onClick={() => setMenu(true)}><MoreVertical size={20} /></button>}
      </>} />
      <p className="hint" style={{ textAlign: 'center', display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center', margin: '4px 0 14px' }}>
        <ShieldCheck size={14} /> Combine tudo por aqui para ficar registrado.
      </p>
      <div className="thread">
        {(msgs || []).map(m => {
          const me = m.from === user.uid
          return (
            <div key={m.id} className={`bubble ${me ? 'me' : 'them'}`}>
              {m.text}
              <small>{new Date(m.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small>
            </div>
          )
        })}
        {!conv && <Empty icon="Hand" title={`Diga oi para ${(otherName || '').split(' ')[0]}`} text="Conte o que você precisa e tire suas dúvidas antes de fechar." />}
        {err && <p className="form-msg err">{err}</p>}
        <div ref={end} />
      </div>
      {blockedByMe
        ? <div className="blocked-note">Você bloqueou esta conversa. <button className="link" onClick={() => setConversationBlocked(conv.id, false)}>Desbloquear</button></div>
        : blockedByOther
          ? <div className="blocked-note">Esta conversa foi encerrada pela outra pessoa.</div>
          : (
            <form className="composer" onSubmit={send}>
              <input value={text} onChange={e => setText(e.target.value)} placeholder="Escreva uma mensagem" aria-label="Mensagem" maxLength={1000} />
              <button aria-label="Enviar" disabled={!text.trim()}><Send size={20} /></button>
            </form>
          )}
      {menu && (
        <div className="sheet-backdrop" onClick={() => setMenu(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Opções da conversa">
            <div className="menu-list">
              <button onClick={() => { setMenu(false); setReport(true) }}><Flag size={18} color="var(--coral)" /> Denunciar conversa</button>
              <button className={blockedByMe ? '' : 'danger'} onClick={async () => { setMenu(false); await setConversationBlocked(conv.id, !blockedByMe).catch(e2 => setErr(errorText(e2))) }}>
                <Ban size={18} /> {blockedByMe ? 'Desbloquear conversa' : 'Bloquear conversa'}
              </button>
              <button onClick={() => setMenu(false)}>Cancelar</button>
            </div>
            {!blockedByMe && <p className="hint" style={{ marginTop: 10 }}>Ao bloquear, ninguém consegue mandar mensagem nesta conversa até você desbloquear.</p>}
          </div>
        </div>
      )}
      {report && <ReportDialog targetUid={iAmPro ? conv.clientId : conv.proId} targetType="conversa" convId={conv.id} targetName={otherName} onClose={() => setReport(false)} />}
    </main>
  )
}

/* ---------------- Conta ---------------- */
export function Account() {
  const nav = useNavigate()
  const { state, setRole } = useStore()
  const { user, profile, pro: realPro, isAdmin, logout } = useAuth()
  const me = realPro ? toCard(realPro.id, realPro)
    : profile ? personAvatar(profile.name)
      : { name: 'Visitante', initials: 'TJ', color: '#FF633F' }
  const favs = state.favorites.map(proById).filter(Boolean)

  return (
    <main className="screen">
      <TopBar title="Conta" back={false} />
      <div className="card pro-card">
        <Avatar pro={me} />
        <div className="info">
          <b>{me.name}</b>
          <div className="meta">
            {!user ? 'Você está navegando sem conta'
              : realPro ? `Prestador · plano ${planById(realPro.plan).name}`
                : `Cliente${profile?.bairro ? ` · ${profile.bairro}` : ''}`}
          </div>
          {user && <div className="meta">{user.email}</div>}
        </div>
      </div>

      {!user && (
        <section className="section stack">
          <button className="btn primary" onClick={() => nav('/entrar?perfil=cliente')}>Entrar ou criar conta</button>
          <button className="btn soft" onClick={() => nav('/entrar?perfil=profissional')}>Sou prestador de serviço</button>
        </section>
      )}

      {user && (
        <section className="section stack">
          {realPro
            ? <button className="btn soft" onClick={() => nav('/cadastro?perfil=profissional')}>Editar cadastro de prestador</button>
            : <button className="btn soft" onClick={() => nav('/cadastro?perfil=cliente')}>Meus dados</button>}
          {realPro && <button className="btn soft" onClick={() => nav('/planos')}>Planos</button>}
          {isAdmin && <button className="btn dark" onClick={() => nav('/admin')}><ShieldCheck size={18} /> Backoffice da equipe</button>}
          <PushCard variant="setting" />
        </section>
      )}

      {!realPro && (
        <section className="section">
          <h2 style={{ marginBottom: 10, display: 'flex', gap: 8, alignItems: 'center' }}><Heart size={18} color="var(--coral)" /> Favoritos</h2>
          {favs.length ? <div className="stack">{favs.map(p => <ProCard key={p.id} pro={p} onClick={() => nav(`/profissional/${p.id}`)} />)}</div>
            : <p className="hint">Toque no coração no perfil de um profissional para salvar aqui.</p>}
        </section>
      )}

      <section className="section stack">
        <a className="btn soft" href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer">
          <Instagram size={18} /> Siga o TÁ JUNTO no Instagram
        </a>
        {user
          ? <button className="btn soft" onClick={async () => { await logout(); setRole(null); nav('/', { replace: true }) }}>Sair da conta</button>
          : <button className="btn soft" onClick={() => { setRole(null); nav('/', { replace: true }) }}>Voltar para a tela inicial</button>}
      </section>
      <p className="demo-note" style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link className="link" to="/termos">Termos de uso</Link>
        <Link className="link" to="/privacidade">Privacidade</Link>
        {user && <Link className="link" style={{ color: 'var(--muted)' }} to="/conta/excluir">Excluir minha conta</Link>}
      </p>
      <p className="demo-note">TÁ JUNTO · versão 0.4</p>
    </main>
  )
}

/* ---------------- Conta suspensa ---------------- */
export function Suspended() {
  const nav = useNavigate()
  const { profile, logout } = useAuth()
  const { setRole } = useStore()
  return (
    <main className="screen no-tabs" style={{ display: 'grid', alignContent: 'center', gap: 14, textAlign: 'center' }}>
      <Logo size={24} />
      <h1>Sua conta está suspensa</h1>
      <p style={{ fontSize: 15 }}>Enquanto a conta estiver suspensa, não é possível fazer pedidos nem mandar mensagens.</p>
      {profile?.suspendedNote && <p className="card" style={{ fontSize: 15 }}>Motivo: {profile.suspendedNote}</p>}
      <p className="hint">Se achar que foi um engano, fale com a equipe: <a className="link" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></p>
      <button className="btn soft" onClick={async () => { await logout(); setRole(null); nav('/', { replace: true }) }}>Sair da conta</button>
      <p className="demo-note" style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
        <Link className="link" to="/termos">Termos de uso</Link>
        <Link className="link" style={{ color: 'var(--muted)' }} to="/conta/excluir">Excluir minha conta</Link>
      </p>
    </main>
  )
}
