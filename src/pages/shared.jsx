import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { Send, Search, Briefcase, ArrowLeftRight, RotateCcw, ShieldCheck, Heart } from 'lucide-react'
import { ME_CLIENT } from '../data/mock'
import { useStore, proById, meAsPro, timeAgo, isUnread } from '../store'
import { Logo, TopBar, Avatar, Empty, ProCard, myConversations } from '../components/ui'
import { useAuth, toCard, initialsOf } from '../auth'
import { planById } from '../config/plans'

const clientAvatar = name => ({ name, initials: name.split(' ').map(p => p[0]).slice(0, 2).join(''), color: '#FF633F' })

/* ---------------- Boas-vindas / escolha de perfil ---------------- */
export function Welcome() {
  const nav = useNavigate()
  const { setRole } = useStore()
  const go = (role, to) => { setRole(role); nav(to, { replace: true }) }
  return (
    <main className="welcome">
      <span className="shape1" aria-hidden="true" /><span className="shape2" aria-hidden="true" />
      <Logo size={30} light />
      <div className="bottom">
        <h1>Precisou? Tá junto.</h1>
        <p style={{ fontSize: 17, opacity: .9, marginBottom: 10 }}>Quem precisa encontra. Quem faz acontece. Profissionais de Cajamar, a um toque.</p>
        <button className="role-btn" style={{ background: 'var(--coral)', color: 'var(--carvao)' }} onClick={() => go('cliente', '/inicio')}>
          <span className="ico" style={{ background: 'var(--creme)', color: 'var(--indigo)' }}><Search size={22} /></span>
          <span><b>Preciso de um serviço</b><small>Encontre e peça orçamentos grátis</small></span>
        </button>
        <button className="role-btn" style={{ background: 'var(--creme)', color: 'var(--indigo)' }} onClick={() => nav('/entrar?perfil=profissional')}>
          <span className="ico" style={{ background: 'var(--indigo)', color: 'var(--lima)' }}><Briefcase size={22} /></span>
          <span><b>Sou prestador de serviço</b><small>Cadastre-se grátis e receba pedidos</small></span>
        </button>
        <button className="link" style={{ color: 'var(--lima)', textAlign: 'center', fontSize: 15, minHeight: 44 }} onClick={() => nav('/entrar?modo=entrar')}>Já tenho conta · Entrar</button>
        <p style={{ fontSize: 12, opacity: .7, textAlign: 'center' }}>Versão de demonstração: alguns profissionais e pedidos são fictícios.</p>
      </div>
    </main>
  )
}

/* ---------------- Lista de conversas ---------------- */
export function Chats() {
  const nav = useNavigate()
  const { state } = useStore()
  const pro = state.role === 'profissional'
  const { pro: realPro } = useAuth()
  const list = myConversations(state, realPro?.id).sort((a, b) => b.messages.at(-1).at - a.messages.at(-1).at)
  return (
    <main className="screen">
      <TopBar title="Conversas" back={false} />
      {list.length === 0
        ? <Empty icon="MessageCircle" title="Nenhuma conversa ainda" text={pro ? 'Quando você falar com um cliente, a conversa aparece aqui.' : 'Fale com um profissional pelo perfil dele.'} />
        : (
          <div className="stack">
            {list.map(c => {
              const other = pro ? clientAvatar(c.clientName) : proById(c.proId)
              const last = c.messages.at(-1)
              const unread = isUnread(c, state.role)
              return (
                <button key={c.id} className="card pro-card" style={{ border: 0, textAlign: 'left', width: '100%' }} onClick={() => nav(`/conversas/${c.id}`)}>
                  <Avatar pro={other} />
                  <div className="info">
                    <b>{pro ? c.clientName : other.name}</b>
                    <div className="meta" style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: unread ? 700 : 400, color: unread ? 'var(--carvao)' : undefined }}>
                      {last.from === (pro ? 'profissional' : 'cliente') ? 'Você: ' : ''}{last.text}
                    </div>
                  </div>
                  <span style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>
                    <small className="meta">{timeAgo(last.at)}</small>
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
export function Chat() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { state, sendMessage, markRead } = useStore()
  const { user } = useAuth()
  const [text, setText] = useState('')
  const end = useRef(null)
  const pro = state.role === 'profissional'

  // "novo" = primeira mensagem para um profissional que ainda não tem conversa
  const isNew = id === 'novo'
  const conv = isNew ? null : state.conversations.find(c => c.id === id)
  const proId = conv?.proId || params.get('pro')
  const clientName = conv?.clientName || ME_CLIENT.name
  const other = pro ? clientAvatar(clientName) : proById(proId)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
    if (conv) markRead(conv.id)
  }, [conv?.messages.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // quando a conversa nova é criada, troca a rota para o id real
  useEffect(() => {
    if (isNew) {
      const c = state.conversations.find(c => c.proId === proId && c.clientName === clientName)
      if (c) nav(`/conversas/${c.id}`, { replace: true })
    }
  }, [isNew, state.conversations, proId, clientName, nav])

  if (!other) return <main className="screen"><TopBar title="Conversa" /><Empty title="Conversa não encontrada" /></main>

  const send = e => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    sendMessage({ convId: conv?.id, proId, clientName, from: pro ? 'profissional' : 'cliente', text: t })
    setText('')
  }

  return (
    <main className="screen no-tabs">
      <TopBar title={pro ? clientName : other.name} right={!pro && <Link to={`/profissional/${proId}`}><Avatar pro={other} /></Link>} />
      <p className="hint" style={{ textAlign: 'center', display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center', margin: '4px 0 14px' }}>
        <ShieldCheck size={14} /> Combine tudo por aqui para ficar registrado.
      </p>
      <div className="thread">
        {(conv?.messages || []).map((m, i) => {
          const me = m.from === (pro ? 'profissional' : 'cliente')
          return (
            <div key={i} className={`bubble ${me ? 'me' : 'them'}`}>
              {m.text}
              <small>{new Date(m.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small>
            </div>
          )
        })}
        {!conv && <Empty icon="Hand" title={`Diga oi para ${other.name.split(' ')[0]}`} text="Conte o que você precisa e tire suas dúvidas antes de fechar." />}
        <div ref={end} />
      </div>
      {user ? (
        <form className="composer" onSubmit={send}>
          <input value={text} onChange={e => setText(e.target.value)} placeholder="Escreva uma mensagem" aria-label="Mensagem" />
          <button aria-label="Enviar" disabled={!text.trim()}><Send size={20} /></button>
        </form>
      ) : (
        <div className="composer">
          <button className="btn primary" style={{ width: '100%', borderRadius: 999, height: 48 }} onClick={() => nav(`/entrar?perfil=cliente&volta=${encodeURIComponent(location.pathname + location.search)}`)}>Entre para conversar</button>
        </div>
      )}
    </main>
  )
}

/* ---------------- Conta ---------------- */
export function Account() {
  const nav = useNavigate()
  const { state, setRole, reset } = useStore()
  const { user, profile, pro: realPro, isAdmin, logout } = useAuth()
  const pro = state.role === 'profissional'
  const me = realPro ? toCard(realPro.id, realPro)
    : profile ? { name: profile.name, initials: initialsOf(profile.name), color: '#FF633F' }
      : pro ? meAsPro() : { ...ME_CLIENT, name: 'Visitante', initials: 'TJ', color: '#FF633F' }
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
        </section>
      )}

      {!pro && (
        <section className="section">
          <h2 style={{ marginBottom: 10, display: 'flex', gap: 8, alignItems: 'center' }}><Heart size={18} color="var(--coral)" /> Favoritos</h2>
          {favs.length ? <div className="stack">{favs.map(p => <ProCard key={p.id} pro={p} onClick={() => nav(`/profissional/${p.id}`)} />)}</div>
            : <p className="hint">Toque no coração no perfil de um profissional para salvar aqui.</p>}
        </section>
      )}

      {!user && (
        <section className="section stack">
          <h2>Demonstração</h2>
          <button className="btn soft" onClick={() => { const r = pro ? 'cliente' : 'profissional'; setRole(r); nav(pro ? '/inicio' : '/painel') }}>
            <ArrowLeftRight size={18} /> Ver o app como {pro ? 'cliente' : 'profissional'}
          </button>
          <button className="btn soft" onClick={reset}><RotateCcw size={18} /> Restaurar dados de exemplo</button>
        </section>
      )}

      <section className="section stack">
        {user
          ? <button className="btn soft" onClick={async () => { await logout(); setRole(null); nav('/', { replace: true }) }}>Sair da conta</button>
          : <button className="btn soft" onClick={() => { setRole(null); nav('/', { replace: true }) }}>Voltar para a tela inicial</button>}
      </section>
      <p className="demo-note">TÁ JUNTO · versão 0.2 · pedidos e conversas ainda são de demonstração</p>
    </main>
  )
}
