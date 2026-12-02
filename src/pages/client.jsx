import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { Bell, Search as SearchIcon, Heart, MessageCircle, Clock, MapPin, ShieldCheck, Check, X } from 'lucide-react'
import { CATEGORIES, PROS, ME_CLIENT } from '../data/mock'
import { useStore, proById, money, timeAgo } from '../store'
import { Logo, Icon, TopBar, Avatar, Rating, ProCard, Empty, catById, useToast, useAllPros, featuredFirst } from '../components/ui'
import { useAuth } from '../auth'

const STATUS = {
  aberto: ['Aguardando orçamentos', 'coral'],
  orcado: ['Orçamento recebido', 'lima'],
  fechado: ['Combinado', 'ok']
}

/* ---------------- Início ---------------- */
export function ClientHome() {
  const nav = useNavigate()
  const { state } = useStore()
  const [q, setQ] = useState('')
  const { profile } = useAuth()
  const all = useAllPros()
  const near = featuredFirst([...all].sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))).slice(0, 5)
  const pending = state.requests.filter(r => r.mine && r.status === 'orcado').length

  return (
    <main className="screen">
      <div className="hero-band">
        <div className="row">
          <Logo size={22} light />
          <button className="icon-btn" aria-label="Notificações" onClick={() => nav('/pedidos')} style={{ position: 'relative' }}>
            <Bell size={20} />
            {pending > 0 && <span className="dot" style={{ position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 9, background: 'var(--coral)' }} />}
          </button>
        </div>
        <h1>{profile?.name ? `Oi, ${profile.name.split(' ')[0]}! ` : ''}Do que você precisa hoje?</h1>
        <form className="search" onSubmit={e => { e.preventDefault(); nav(`/buscar?q=${encodeURIComponent(q)}`) }} role="search">
          <SearchIcon size={20} aria-hidden="true" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Ex.: eletricista, faxina, aula..." aria-label="Buscar serviço ou profissional" />
        </form>
      </div>

      {pending > 0 && (
        <Link to="/pedidos" className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 16, background: 'var(--lima)' }}>
          <Icon name="PartyPopper" size={22} />
          <span style={{ flex: 1, fontWeight: 700, color: 'var(--indigo)' }}>Você tem {pending} orçamento{pending > 1 ? 's' : ''} esperando resposta</span>
          <Icon name="ChevronRight" />
        </Link>
      )}

      <section className="section">
        <div className="section-head"><h2>Categorias</h2><Link to="/buscar">Ver todas</Link></div>
        <div className="cats">
          {CATEGORIES.slice(0, 8).map(c => (
            <button key={c.id} className="cat" onClick={() => nav(`/categoria/${c.id}`)}>
              <span className="ico"><Icon name={c.icon} /></span>{c.name}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Perto de você em Cajamar</h2><Link to="/buscar">Ver todos</Link></div>
        <div className="stack">
          {near.map(p => <ProCard key={p.id} pro={p} onClick={() => nav(`/profissional/${p.id}`)} />)}
        </div>
      </section>

      <section className="section card" style={{ background: 'var(--indigo)', color: 'var(--creme)', display: 'flex', gap: 14, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <h2 style={{ color: 'var(--white)' }}>Não achou quem procura?</h2>
          <p style={{ fontSize: 14, opacity: .85, marginTop: 4 }}>Descreva o serviço e receba orçamentos de profissionais da região.</p>
        </div>
        <button className="btn primary sm" onClick={() => nav('/pedir')}>Pedir</button>
      </section>
    </main>
  )
}

/* ---------------- Busca ---------------- */
export function ClientSearch() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const all = useAllPros()
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const results = useMemo(() => {
    if (!q.trim()) return []
    const n = norm(q)
    return featuredFirst(all.filter(p => norm(`${p.name} ${p.headline} ${p.categoryIds.map(id => catById(id).name).join(' ')} ${p.services.map(s => s.name).join(' ')}`).includes(n)))
  }, [q, all])
  const cats = q.trim() ? CATEGORIES.filter(c => norm(c.name).includes(norm(q))) : CATEGORIES

  return (
    <main className="screen">
      <TopBar title="Buscar" back={false} />
      <div className="search" role="search">
        <SearchIcon size={20} aria-hidden="true" />
        <input autoFocus value={q} onChange={e => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} placeholder="Serviço ou profissional" aria-label="Buscar" />
        {q && <button className="icon-btn ghost" aria-label="Limpar busca" onClick={() => setParams({})}><X size={18} /></button>}
      </div>

      {q.trim() && (
        <section className="section">
          <div className="section-head"><h2>{results.length} profissiona{results.length === 1 ? 'l' : 'is'}</h2></div>
          {results.length
            ? <div className="stack">{results.map(p => <ProCard key={p.id} pro={p} onClick={() => nav(`/profissional/${p.id}`)} />)}</div>
            : <Empty icon="SearchX" title="Ninguém com esse termo ainda" text="Faça um pedido aberto: profissionais da região recebem e mandam orçamento." action={<button className="btn primary sm" onClick={() => nav('/pedir')}>Fazer pedido aberto</button>} />}
        </section>
      )}

      {cats.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>{q.trim() ? 'Categorias' : 'Todas as categorias'}</h2></div>
          <div className="cats list">
            {cats.map(c => (
              <button key={c.id} className="cat" onClick={() => nav(`/categoria/${c.id}`)}>
                <span className="ico"><Icon name={c.icon} /></span>{c.name}
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

/* ---------------- Lista de profissionais da categoria ---------------- */
export function CategoryList() {
  const { id } = useParams()
  const nav = useNavigate()
  const cat = catById(id)
  const [sort, setSort] = useState('perto')
  const [today, setToday] = useState(false)
  const all = useAllPros()
  if (!cat) return <main className="screen"><TopBar title="Categoria" /><Empty title="Categoria não encontrada" /></main>

  let list = all.filter(p => p.categoryIds.includes(id))
  if (today) list = list.filter(p => p.available === 'Hoje')
  list = featuredFirst([...list].sort((a, b) => sort === 'perto' ? (a.distanceKm ?? 0) - (b.distanceKm ?? 0) : sort === 'nota' ? b.rating - a.rating : a.priceFrom - b.priceFrom))

  return (
    <main className="screen">
      <TopBar title={cat.name} />
      <div className="chips" role="group" aria-label="Ordenar e filtrar">
        {[['perto', 'Mais perto'], ['nota', 'Melhor nota'], ['preco', 'Menor preço']].map(([k, l]) => (
          <button key={k} className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>
        ))}
        <button className="chip" aria-pressed={today} onClick={() => setToday(!today)}><Clock size={14} /> Disponível hoje</button>
      </div>
      <div className="stack" style={{ marginTop: 14 }}>
        {list.map(p => <ProCard key={p.id} pro={p} onClick={() => nav(`/profissional/${p.id}`)} />)}
      </div>
      {list.length === 0 && (
        <Empty icon={cat.icon} title="Ninguém por aqui ainda" text="Faça um pedido aberto e avisamos os profissionais da categoria."
          action={<button className="btn primary sm" onClick={() => nav(`/pedir?cat=${id}`)}>Fazer pedido</button>} />
      )}
      {list.length > 0 && (
        <button className="btn soft" style={{ marginTop: 16 }} onClick={() => nav(`/pedir?cat=${id}`)}>Pedir orçamento para vários de uma vez</button>
      )}
    </main>
  )
}

/* ---------------- Perfil do profissional ---------------- */
export function ProProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, toggleFav } = useStore()
  const pro = proById(id)
  if (!pro) return <main className="screen"><TopBar title="Profissional" /><Empty title="Profissional não encontrado" /></main>
  const fav = state.favorites.includes(pro.id)
  const conv = state.conversations.find(c => c.proId === pro.id && c.clientName === ME_CLIENT.name)

  return (
    <main className="screen no-tabs">
      <TopBar title="" right={
        <button className="icon-btn" aria-label={fav ? 'Remover dos favoritos' : 'Salvar nos favoritos'} aria-pressed={fav} onClick={() => toggleFav(pro.id)}>
          <Heart size={20} fill={fav ? 'var(--coral)' : 'none'} color={fav ? 'var(--coral)' : 'currentColor'} />
        </button>} />

      <div className="profile-head">
        <Avatar pro={pro} size="lg" />
        <h1>{pro.name}</h1>
        <p className="meta" style={{ justifyContent: 'center' }}>{pro.headline}</p>
        <div className="meta" style={{ justifyContent: 'center' }}>
          {pro.reviews > 0 ? <Rating value={pro.rating} count={pro.reviews} /> : <span className="badge lima">Novo na TÁ JUNTO</span>}
          <span><MapPin size={13} /> {pro.bairro}{pro.distanceKm != null ? `, ${pro.distanceKm.toString().replace('.', ',')} km` : ''}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {pro.verified && <span className="badge indigo"><ShieldCheck size={13} /> Identidade verificada</span>}
          {pro.top && <span className="badge coral">Top Prestador</span>}
          <span className="badge lima">Disponível: {pro.available}</span>
        </div>
      </div>

      <div className="stats" style={{ marginTop: 18 }}>
        <div><b>{pro.reviews}</b><small>serviços</small></div>
        <div><b>{pro.reviews > 0 ? pro.rating.toFixed(1).replace('.', ',') : '–'}</b><small>nota média</small></div>
        <div><b>{pro.responseTime.replace('Responde em ', '')}</b><small>p/ responder</small></div>
      </div>

      <section className="section">
        <h2 style={{ marginBottom: 8 }}>Sobre</h2>
        <p>{pro.bio || 'Este profissional ainda não escreveu sobre ele.'}</p>
      </section>

      <section className="section card">
        <h2 style={{ marginBottom: 4 }}>Serviços e preços</h2>
        {pro.services.map(s => (
          <div className="service-row" key={s.name}><span>{s.name}</span><span className="price">{money(s.price)}</span></div>
        ))}
        <p className="hint" style={{ marginTop: 8 }}>Preços a partir de. O valor final é combinado no orçamento.</p>
      </section>

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Avaliações</h2>
        <div className="stack">
          {pro.reviewsList.length === 0 && <p className="hint">Ainda sem avaliações. Seja o primeiro a contratar!</p>}
          {pro.reviewsList.map((r, i) => (
            <div className="card" key={i}>
              <div className="meta" style={{ justifyContent: 'space-between' }}><b style={{ color: 'var(--carvao)' }}>{r.author}</b><Rating value={r.rating} /></div>
              <p style={{ marginTop: 6, fontSize: 15 }}>{r.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="sticky-cta btn-row">
        <button className="btn soft" style={{ flex: '0 0 auto', width: 54, padding: 0 }} aria-label="Conversar" onClick={() => nav(conv ? `/conversas/${conv.id}` : `/conversas/novo?pro=${pro.id}`)}>
          <MessageCircle size={20} />
        </button>
        <button className="btn primary" onClick={() => nav(`/pedir?pro=${pro.id}`)}>Pedir orçamento</button>
      </div>
    </main>
  )
}

/* ---------------- Solicitar orçamento ---------------- */
export function QuoteRequest() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const { createRequest, sendQuote } = useStore()
  const pro = proById(params.get('pro'))
  const [form, setForm] = useState({
    categoryId: params.get('cat') || pro?.categoryIds[0] || '',
    title: '', description: '', when: 'Esta semana', bairro: ME_CLIENT.bairro
  })
  const set = k => e => setForm({ ...form, [k]: e.target.value })
  const ok = form.categoryId && form.title.trim().length >= 3

  const submit = e => {
    e.preventDefault()
    if (!ok) return
    const r = createRequest({ ...form, title: form.title.trim(), description: form.description.trim(), proId: pro?.id || null })
    // Demonstração: um profissional de exemplo responde sozinho alguns segundos depois,
    // a menos que o pedido seja para o Rafael (o profissional da demo responde pelo painel).
    const auto = pro && !pro.real && pro.id !== 'rafael' ? pro : (!pro ? PROS.find(p => p.categoryIds.includes(form.categoryId) && p.id !== 'rafael') : null)
    if (auto) setTimeout(() => sendQuote(r.id, auto.id, auto.priceFrom + 20, 'Oi! Consigo atender no prazo que você pediu. Podemos combinar os detalhes por aqui.'), 6000)
    nav(`/pedidos/${r.id}?novo=1`, { replace: true })
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Pedir orçamento" />
      {pro && (
        <div className="card pro-card" style={{ marginBottom: 18 }}>
          <Avatar pro={pro} /><div className="info"><b>{pro.name}</b><div className="meta">{pro.headline}</div></div>
        </div>
      )}
      {!pro && <p className="hint" style={{ marginBottom: 16 }}>Pedido aberto: todos os profissionais da categoria na sua região podem mandar orçamento.</p>}
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="cat">Categoria</label>
          <select id="cat" value={form.categoryId} onChange={set('categoryId')} required>
            <option value="" disabled>Escolha uma categoria</option>
            {(pro ? CATEGORIES.filter(c => pro.categoryIds.includes(c.id)) : CATEGORIES).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="title">O que você precisa?</label>
          <input id="title" value={form.title} onChange={set('title')} placeholder="Ex.: Trocar chuveiro queimado" maxLength={80} required />
        </div>
        <div className="field">
          <label htmlFor="desc">Detalhes <span className="hint">(opcional)</span></label>
          <textarea id="desc" value={form.description} onChange={set('description')} placeholder="Quanto mais detalhes, mais certeiro o orçamento." maxLength={500} />
        </div>
        <div className="field">
          <label>Quando?</label>
          <div className="chips" style={{ margin: 0, padding: 0, flexWrap: 'wrap' }}>
            {['Hoje', 'Amanhã', 'Esta semana', 'Sem pressa'].map(w => (
              <button type="button" key={w} className="chip" aria-pressed={form.when === w} onClick={() => setForm({ ...form, when: w })}>{w}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="bairro">Bairro</label>
          <input id="bairro" value={form.bairro} onChange={set('bairro')} placeholder="Seu bairro em Cajamar" />
          <span className="hint">O endereço completo só é compartilhado depois que você fechar com alguém.</span>
        </div>
        <div className="sticky-cta">
          <button className="btn primary" disabled={!ok}>Enviar pedido</button>
        </div>
      </form>
    </main>
  )
}

/* ---------------- Meus pedidos ---------------- */
export function Requests() {
  const nav = useNavigate()
  const { state } = useStore()
  const mine = state.requests.filter(r => r.mine).sort((a, b) => b.createdAt - a.createdAt)
  return (
    <main className="screen">
      <TopBar title="Meus pedidos" back={false} right={<button className="btn primary sm" onClick={() => nav('/pedir')}>Novo</button>} />
      {mine.length === 0
        ? <Empty icon="ClipboardList" title="Nenhum pedido ainda" text="Peça um orçamento e acompanhe tudo por aqui." action={<button className="btn primary sm" onClick={() => nav('/pedir')}>Fazer pedido</button>} />
        : <div className="stack">{mine.map(r => <RequestCard key={r.id} r={r} onClick={() => nav(`/pedidos/${r.id}`)} />)}</div>}
    </main>
  )
}

function RequestCard({ r, onClick }) {
  const cat = catById(r.categoryId)
  const [label, tone] = STATUS[r.status]
  return (
    <button className="card" onClick={onClick} style={{ border: 0, textAlign: 'left', width: '100%', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span className="meta"><Icon name={cat.icon} size={14} /> {cat.name} · {timeAgo(r.createdAt)}</span>
        <span className={`badge ${tone}`}>{label}</span>
      </div>
      <h3>{r.title}</h3>
      <span className="meta">{r.quotes.length} orçamento{r.quotes.length === 1 ? '' : 's'} · {r.when}</span>
    </button>
  )
}

export function RequestDetail() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { state, acceptQuote, sendMessage } = useStore()
  const [toast, setToast] = useToast()
  const r = state.requests.find(x => x.id === id)
  if (!r) return <main className="screen"><TopBar title="Pedido" /><Empty title="Pedido não encontrado" /></main>
  const cat = catById(r.categoryId)
  const [label, tone] = STATUS[r.status]

  const talk = pro => {
    const c = state.conversations.find(c => c.proId === pro.id && c.clientName === ME_CLIENT.name)
    nav(c ? `/conversas/${c.id}` : `/conversas/novo?pro=${pro.id}`)
  }
  const accept = q => {
    acceptQuote(r.id, q.id)
    const pro = proById(q.proId)
    const c = state.conversations.find(c => c.proId === pro.id && c.clientName === ME_CLIENT.name)
    sendMessage({ convId: c?.id, proId: pro.id, clientName: ME_CLIENT.name, from: 'cliente', text: `Fechado! Aceitei seu orçamento de ${money(q.value)} para "${r.title}".` })
    setToast(`Combinado com ${pro.name.split(' ')[0]}!`)
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Pedido" />
      {params.get('novo') && r.status === 'aberto' && (
        <div className="card" style={{ background: 'var(--lima)', color: 'var(--indigo)', display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
          <Check size={22} /><b>Pedido enviado! Avisamos os profissionais.</b>
        </div>
      )}
      <div className="card" style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span className="meta"><Icon name={cat.icon} size={14} /> {cat.name}</span>
          <span className={`badge ${tone}`}>{label}</span>
        </div>
        <h2>{r.title}</h2>
        {r.description && <p style={{ fontSize: 15 }}>{r.description}</p>}
        <div className="meta"><span><Clock size={13} /> {r.when}</span><span><MapPin size={13} /> {r.bairro}</span></div>
      </div>

      <section className="section">
        <h2 style={{ marginBottom: 10 }}>Orçamentos</h2>
        {r.quotes.length === 0 && <Empty icon="Hourglass" title="Esperando respostas" text="Os profissionais costumam responder em menos de 1 hora. Avisamos quando chegar." />}
        <div className="stack">
          {r.quotes.map(q => {
            const pro = proById(q.proId)
            const accepted = r.acceptedQuote === q.id
            return (
              <div className="card" key={q.id} style={{ display: 'grid', gap: 10, boxShadow: accepted ? '0 0 0 2px var(--ok)' : undefined }}>
                <div className="pro-card">
                  <Avatar pro={pro} />
                  <div className="info"><b>{pro.name}</b><div className="meta"><Rating value={pro.rating} count={pro.reviews} /><span>{timeAgo(q.createdAt)}</span></div></div>
                  <span className="price" style={{ fontSize: 20 }}>{money(q.value)}</span>
                </div>
                <p style={{ fontSize: 15 }}>{q.message}</p>
                {accepted
                  ? <span className="badge ok" style={{ justifySelf: 'start' }}><Check size={13} /> Você fechou com {pro.name.split(' ')[0]}</span>
                  : r.status !== 'fechado' && (
                    <div className="btn-row">
                      <button className="btn soft sm" onClick={() => talk(pro)}>Conversar</button>
                      <button className="btn primary sm" onClick={() => accept(q)}>Aceitar</button>
                    </div>
                  )}
              </div>
            )
          })}
        </div>
      </section>
      {toast}
    </main>
  )
}
