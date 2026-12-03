import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { Check, X, Plus, Trash2, ShieldCheck, Sparkles } from 'lucide-react'
import { db } from '../firebase'
import { GoogleAuthProvider, EmailAuthProvider, reauthenticateWithPopup, reauthenticateWithCredential, deleteUser } from 'firebase/auth'
import { deleteMyData } from '../data/live'
import { ProfilePhotoPicker } from '../components/Photos'
import { initialsOf } from '../auth'
import { useAuth, errorText } from '../auth'
import { useStore } from '../store'
import { CATEGORIES } from '../config/categories'
import { byGroup, catClass } from '../config/categories'
import { PLANS, planById, priceLabel } from '../config/plans'
import { Logo, Icon, TopBar } from '../components/ui'

// Login com Google desligado por enquanto. Para religar: true (e confirme o domínio em
// Firebase → Authentication → Configurações → Domínios autorizados).
const GOOGLE_LOGIN = false

const GoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
)

/* ---------------- Entrar / criar conta ---------------- */
export function SignIn() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const perfil = params.get('perfil') === 'profissional' ? 'profissional' : 'cliente'
  const volta = params.get('volta')
  const { user, profile, loading, signIn, signUp, signInGoogle, resetPassword } = useAuth()
  const [mode, setMode] = useState(params.get('modo') === 'entrar' ? 'entrar' : 'criar')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  // Depois de logar: sem perfil vai completar o cadastro; com perfil volta para onde estava
  useEffect(() => {
    if (loading || !user) return
    if (!profile) nav(`/cadastro?perfil=${perfil}${volta ? `&volta=${encodeURIComponent(volta)}` : ''}`, { replace: true })
    else nav(volta || (profile.role === 'profissional' ? '/painel' : '/inicio'), { replace: true })
  }, [user, profile, loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async fn => {
    setErr(''); setInfo(''); setBusy(true)
    try { await fn() } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }
  const submit = e => {
    e.preventDefault()
    if (mode === 'criar' && f.name.trim().length < 2) return setErr('Digite seu nome.')
    run(() => mode === 'criar' ? signUp(f) : signIn(f))
  }
  const forgot = () => {
    if (!f.email.includes('@')) return setErr('Digite seu e-mail acima para receber o link.')
    run(async () => { await resetPassword(f.email); setInfo('Enviamos um link para redefinir sua senha.') })
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="" right={<Logo size={20} />} />
      <h1 style={{ marginBottom: 6 }}>{perfil === 'profissional' ? 'Seu trabalho merece ser encontrado.' : mode === 'criar' ? 'Crie sua conta' : 'Que bom te ver de novo'}</h1>
      <p className="hint" style={{ marginBottom: 20, fontSize: 15 }}>
        {perfil === 'profissional' ? 'Crie sua conta de prestador. O cadastro leva uns 3 minutos e é grátis.' : 'Para pedir orçamentos e conversar com profissionais.'}
      </p>

      <div className="chips" role="tablist" style={{ margin: '0 0 18px', padding: 0 }}>
        <button role="tab" className="chip" aria-pressed={mode === 'criar'} onClick={() => { setMode('criar'); setErr('') }}>Criar conta</button>
        <button role="tab" className="chip" aria-pressed={mode === 'entrar'} onClick={() => { setMode('entrar'); setErr('') }}>Já tenho conta</button>
      </div>

      {GOOGLE_LOGIN && <>
        <button className="btn soft" disabled={busy} onClick={() => run(signInGoogle)}><GoogleG /> Continuar com Google</button>
        <div className="divider"><span>ou com e-mail</span></div>
      </>}

      <form onSubmit={submit}>
        {mode === 'criar' && (
          <div className="field">
            <label htmlFor="n">Nome completo</label>
            <input id="n" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
          </div>
        )}
        <div className="field">
          <label htmlFor="e">E-mail</label>
          <input id="e" type="email" autoComplete="email" inputMode="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} required />
        </div>
        <div className="field">
          <label htmlFor="p">Senha</label>
          <input id="p" type="password" autoComplete={mode === 'criar' ? 'new-password' : 'current-password'} minLength={6} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required />
          {mode === 'criar' ? <span className="hint">Pelo menos 6 caracteres.</span>
            : <button type="button" className="link" style={{ justifySelf: 'start' }} onClick={forgot}>Esqueci minha senha</button>}
        </div>
        {err && <p className="form-msg err" role="alert">{err}</p>}
        {info && <p className="form-msg ok" role="status">{info}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Aguarde…' : mode === 'criar' ? 'Criar conta' : 'Entrar'}</button>
      </form>
      <p className="hint" style={{ textAlign: 'center', marginTop: 16 }}>
        Ao continuar você concorda com os <Link className="link" to="/termos">Termos de uso</Link> e a <Link className="link" to="/privacidade">Política de privacidade</Link> da TÁ JUNTO.
      </p>
      {perfil === 'cliente'
        ? <p style={{ textAlign: 'center', marginTop: 10 }}><Link className="link" to="/entrar?perfil=profissional">Sou prestador de serviço</Link></p>
        : <p style={{ textAlign: 'center', marginTop: 10 }}><Link className="link" to="/planos">Ver os planos para prestadores</Link></p>}
    </main>
  )
}

/* ---------------- Completar cadastro (cliente ou prestador) ---------------- */
export function Register() {
  const [params] = useSearchParams()
  const { user, loading } = useAuth()
  const nav = useNavigate()
  useEffect(() => { if (!loading && !user) nav(`/entrar?${params.toString()}`, { replace: true }) }, [loading, user]) // eslint-disable-line react-hooks/exhaustive-deps
  if (loading || !user) return <Loading />
  return params.get('perfil') === 'profissional' ? <ProOnboarding /> : <ClientForm />
}

export function Loading() {
  return <main className="screen no-tabs" style={{ display: 'grid', placeItems: 'center' }}><div className="spinner" aria-label="Carregando" /></main>
}

function ClientForm() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const { user, profile, saveProfile } = useAuth()
  const { setRole } = useStore()
  const [f, setF] = useState({ name: profile?.name || user.displayName || '', phone: profile?.phone || '', bairro: profile?.bairro || '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const submit = async e => {
    e.preventDefault()
    if (f.name.trim().length < 2) return setErr('Digite seu nome.')
    setBusy(true); setErr('')
    try {
      await saveProfile({ role: profile?.role || 'cliente', name: f.name.trim(), phone: f.phone.trim(), bairro: f.bairro.trim(), city: 'Cajamar' })
      setRole(profile?.role || 'cliente')
      nav(params.get('volta') || '/inicio', { replace: true })
    } catch (e2) { setErr(errorText(e2)) } finally { setBusy(false) }
  }
  return (
    <main className="screen no-tabs">
      <TopBar title={profile ? 'Meus dados' : 'Quase lá!'} back={!!profile} />
      {!profile && <p className="hint" style={{ marginBottom: 18, fontSize: 15 }}>Só mais alguns dados para os profissionais saberem com quem estão falando.</p>}
      <form onSubmit={submit}>
        <div className="field"><label htmlFor="cn">Nome</label><input id="cn" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} required /></div>
        <div className="field"><label htmlFor="cp">Celular / WhatsApp <span className="hint">(opcional)</span></label><input id="cp" type="tel" autoComplete="tel" inputMode="tel" value={f.phone} onChange={e => setF({ ...f, phone: maskPhone(e.target.value) })} placeholder="(11) 90000-0000" /></div>
        <div className="field"><label htmlFor="cb">Bairro</label><input id="cb" value={f.bairro} onChange={e => setF({ ...f, bairro: e.target.value })} placeholder="Seu bairro em Cajamar" /></div>
        {err && <p className="form-msg err" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Salvando…' : profile ? 'Salvar' : 'Começar'}</button>
      </form>
    </main>
  )
}

export const maskPhone = v => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
}
const maskDoc = v => {
  const d = v.replace(/\D/g, '').slice(0, 14)
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2')
}

/* ---------------- Cadastro do prestador (5 etapas) ---------------- */
const STEPS = ['Sobre você', 'O que você faz', 'Serviços e preços', 'Verificação', 'Plano']

function ProOnboarding() {
  const nav = useNavigate()
  const { user, profile, pro, saveProfile, createPro, updatePro } = useAuth()
  const { setRole } = useStore()
  const editing = !!pro
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [f, setF] = useState({
    name: pro?.name || profile?.name || user.displayName || '',
    whatsapp: pro?.whatsapp || profile?.phone || '',
    bairro: pro?.bairro || profile?.bairro || '',
    radiusKm: pro?.radiusKm || 10,
    categoryIds: pro?.categoryIds || [],
    headline: pro?.headline || '',
    bio: pro?.bio || '',
    services: pro?.services?.length ? pro.services : [{ name: '', price: '' }],
    docType: 'CPF', docNumber: '', consent: false,
    planRequested: pro?.planRequested || pro?.plan || 'free',
    photoUrl: pro?.photoUrl || null
  })
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))

  // Dados privados (documento) ficam em prosPrivate/{uid}, que só o dono e a equipe leem
  useEffect(() => {
    if (!editing) return
    getDoc(doc(db, 'prosPrivate', user.uid)).then(s => {
      if (s.exists()) setF(x => ({ ...x, docType: s.data().docType || 'CPF', docNumber: s.data().docNumber || '', consent: true }))
    }).catch(() => {})
  }, [editing, user.uid])

  const digits = f.docNumber.replace(/\D/g, '')
  const valid = [
    f.name.trim().length >= 2 && f.whatsapp.replace(/\D/g, '').length >= 10 && f.bairro.trim(),
    f.categoryIds.length > 0 && f.headline.trim().length >= 5,
    f.services.some(s => s.name.trim() && Number(s.price) > 0),
    (f.docType === 'CPF' ? digits.length === 11 : digits.length === 14) && f.consent,
    true
  ]
  const msgs = [
    'Preencha nome, WhatsApp com DDD e bairro.',
    'Escolha pelo menos uma categoria e escreva um título com 5 letras ou mais.',
    'Adicione pelo menos um serviço com preço.',
    `Digite um ${f.docType} válido e marque a autorização.`,
    ''
  ]

  const next = () => {
    if (!valid[step]) return setErr(msgs[step])
    setErr('')
    if (step < STEPS.length - 1) { setStep(step + 1); window.scrollTo(0, 0) } else finish()
  }

  const finish = async () => {
    setBusy(true); setErr('')
    const services = f.services.filter(s => s.name.trim() && Number(s.price) > 0).map(s => ({ name: s.name.trim(), price: Number(s.price) }))
    const data = {
      name: f.name.trim(), whatsapp: f.whatsapp, bairro: f.bairro.trim(), city: 'Cajamar', radiusKm: f.radiusKm,
      categoryIds: f.categoryIds, headline: f.headline.trim(), bio: f.bio.trim(), services, photoUrl: f.photoUrl || null,
      planRequested: f.planRequested === (pro?.plan || 'free') ? null : f.planRequested
    }
    try {
      await saveProfile({ role: 'profissional', name: data.name, phone: f.whatsapp, bairro: data.bairro, city: 'Cajamar' })
      await setDoc(doc(db, 'prosPrivate', user.uid), { docType: f.docType, docNumber: digits, consentAt: serverTimestamp() })
      if (editing) await updatePro({ ...data, ...(pro.status === 'rejeitado' ? { status: 'pendente', reviewNote: null } : {}) })
      else await createPro(data)
      setRole('profissional')
      nav('/painel', { replace: true })
    } catch (e) { setErr(errorText(e)) } finally { setBusy(false) }
  }

  const toggleCat = id => set('categoryIds', f.categoryIds.includes(id) ? f.categoryIds.filter(c => c !== id) : f.categoryIds.length < 3 ? [...f.categoryIds, id] : f.categoryIds)
  const setSvc = (i, k, v) => set('services', f.services.map((s, j) => j === i ? { ...s, [k]: v } : s))

  return (
    <main className="screen no-tabs">
      <TopBar title={editing ? 'Editar cadastro' : 'Cadastro de prestador'} back={step === 0 ? editing : false}
        right={step > 0 && <button className="btn soft sm" onClick={() => { setStep(step - 1); setErr('') }}>Voltar</button>} />
      <div className="steps" aria-label={`Etapa ${step + 1} de ${STEPS.length}`}>
        {STEPS.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}
      </div>
      <p className="hint" style={{ margin: '8px 0 4px' }}>Etapa {step + 1} de {STEPS.length}</p>
      <h1 style={{ marginBottom: 18 }}>{STEPS[step]}</h1>

      {step === 0 && <>
        <ProfilePhotoPicker url={f.photoUrl} initials={initialsOf(f.name)} onChange={url => set('photoUrl', url)} />
        <div className="field"><label htmlFor="pn">Nome que aparece no perfil</label><input id="pn" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Ex.: Rafael Moreira" /></div>
        <div className="field"><label htmlFor="pw">WhatsApp</label><input id="pw" type="tel" inputMode="tel" value={f.whatsapp} onChange={e => set('whatsapp', maskPhone(e.target.value))} placeholder="(11) 90000-0000" /><span className="hint">Usado pela equipe para falar com você. Não aparece para clientes.</span></div>
        <div className="field"><label htmlFor="pb">Bairro onde você fica</label><input id="pb" value={f.bairro} onChange={e => set('bairro', e.target.value)} placeholder="Ex.: Jordanésia" /></div>
        <div className="field"><label>Até onde você atende?</label>
          <div className="chips" style={{ margin: 0, padding: 0, flexWrap: 'wrap' }}>
            {[5, 10, 20, 30].map(km => <button type="button" key={km} className="chip" aria-pressed={f.radiusKm === km} onClick={() => set('radiusKm', km)}>{km} km</button>)}
          </div>
        </div>
      </>}

      {step === 1 && <>
        <div className="field"><label>Categorias <span className="hint">(até 3)</span></label>
          {f.categoryIds.length > 0 && <p className="hint" style={{ marginBottom: 8 }}>Escolhidas: {f.categoryIds.map(id => CATEGORIES.find(c => c.id === id)?.name).join(', ')}</p>}
          {byGroup(CATEGORIES).map(g => (
            <div key={g.id} style={{ marginBottom: 14 }}>
              <h3 className="group-title">{g.name}</h3>
              <div className="cats list">
                {g.items.map(c => (
                  <button type="button" key={c.id} className={catClass(c)} aria-pressed={f.categoryIds.includes(c.id)} onClick={() => toggleCat(c.id)}
                    style={f.categoryIds.includes(c.id) ? { boxShadow: 'inset 0 0 0 2px var(--indigo)' } : undefined}>
                    <span className="ico"><Icon name={c.icon} /></span>{c.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="field"><label htmlFor="ph">Título do seu perfil</label><input id="ph" maxLength={60} value={f.headline} onChange={e => set('headline', e.target.value)} placeholder="Ex.: Eletricista residencial e predial" /></div>
        <div className="field"><label htmlFor="pbio">Conte sobre você <span className="hint">(opcional)</span></label><textarea id="pbio" maxLength={500} value={f.bio} onChange={e => set('bio', e.target.value)} placeholder="Experiência, o que você faz melhor, se dá garantia…" /></div>
      </>}

      {step === 2 && <>
        <p className="hint" style={{ marginBottom: 14 }}>Coloque o preço “a partir de”. O valor final você combina no orçamento.</p>
        {f.services.map((s, i) => (
          <div className="svc-row" key={i}>
            <input aria-label={`Serviço ${i + 1}`} value={s.name} onChange={e => setSvc(i, 'name', e.target.value)} placeholder="Ex.: Troca de chuveiro" maxLength={60} />
            <input aria-label={`Preço do serviço ${i + 1}`} inputMode="numeric" value={s.price} onChange={e => setSvc(i, 'price', e.target.value.replace(/\D/g, ''))} placeholder="R$" />
            {f.services.length > 1 && <button type="button" className="icon-btn ghost" aria-label="Remover serviço" onClick={() => set('services', f.services.filter((_, j) => j !== i))}><Trash2 size={18} /></button>}
          </div>
        ))}
        {f.services.length < 10 && <button type="button" className="btn soft sm" onClick={() => set('services', [...f.services, { name: '', price: '' }])}><Plus size={16} /> Adicionar serviço</button>}
      </>}

      {step === 3 && <>
        <div className="card" style={{ display: 'flex', gap: 12, marginBottom: 18, background: 'var(--indigo-soft)', boxShadow: 'none' }}>
          <ShieldCheck size={22} color="var(--indigo)" style={{ flex: 'none' }} />
          <p style={{ fontSize: 14 }}>A equipe da TÁ JUNTO confere seus dados antes de liberar o perfil. Seu documento <b>nunca aparece para clientes</b>.</p>
        </div>
        <div className="field"><label>Tipo de documento</label>
          <div className="chips" style={{ margin: 0, padding: 0 }}>
            {['CPF', 'CNPJ'].map(t => <button type="button" key={t} className="chip" aria-pressed={f.docType === t} onClick={() => { set('docType', t); set('docNumber', '') }}>{t === 'CNPJ' ? 'CNPJ / MEI' : 'CPF'}</button>)}
          </div>
        </div>
        <div className="field"><label htmlFor="pd">Número do {f.docType}</label><input id="pd" inputMode="numeric" value={f.docNumber} onChange={e => set('docNumber', maskDoc(e.target.value))} placeholder={f.docType === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'} /></div>
        <label className="check">
          <input type="checkbox" checked={f.consent} onChange={e => set('consent', e.target.checked)} />
          <span>Autorizo a TÁ JUNTO a usar estes dados só para verificar meu cadastro, conforme a LGPD.</span>
        </label>
      </>}

      {step === 4 && <>
        <p className="hint" style={{ marginBottom: 14 }}>Você pode começar no Free e mudar quando quiser.</p>
        <div className="stack">
          {PLANS.map(p => (
            <button type="button" key={p.id} className={`plan-pick${f.planRequested === p.id ? ' on' : ''}`} aria-pressed={f.planRequested === p.id} onClick={() => set('planRequested', p.id)}>
              <span className="radio" />
              <span style={{ flex: 1 }}><b>{p.name}</b>{p.popular && <span className="badge coral" style={{ marginLeft: 6 }}>Mais escolhido</span>}<br /><small>{p.tagline}</small></span>
              <span className="price">{priceLabel(p.price)}{p.price > 0 && <small>/mês</small>}</span>
            </button>
          ))}
        </div>
        {f.planRequested !== 'free' && <p className="hint" style={{ marginTop: 12 }}>Depois de enviar o cadastro, você paga o {planById(f.planRequested).name} pelo link (Pix ou cartão) em Meu perfil. A equipe ativa o plano após aprovar seu cadastro. Até lá você usa o Free.</p>}
      </>}

      {err && <p className="form-msg err" role="alert" style={{ marginTop: 16 }}>{err}</p>}
      <div className="sticky-cta">
        <button className="btn primary" disabled={busy} onClick={next}>
          {busy ? 'Enviando…' : step < STEPS.length - 1 ? 'Continuar' : editing ? 'Salvar alterações' : 'Enviar para análise'}
        </button>
      </div>
    </main>
  )
}

/* Botão de pagamento do plano (link da InfinitePay, abre fora do app) */
export function PayButton({ planId, light }) {
  const p = planById(planId)
  if (!p.payLink) return null
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <a className="btn primary" href={p.payLink} target="_blank" rel="noopener noreferrer">
        Pagar {priceLabel(p.price)} com Pix ou cartão
      </a>
      <span className="hint" style={{ textAlign: 'center', color: light ? 'rgba(247,235,216,.8)' : undefined }}>
        Pagamento seguro pela InfinitePay. Depois de pagar, a equipe ativa seu plano em até 24 h.
      </span>
    </div>
  )
}

/* ---------------- Planos ---------------- */
export function Plans() {
  const nav = useNavigate()
  const { user, pro, updatePro } = useAuth()
  const [msg, setMsg] = useState('')
  const current = pro?.plan || null

  const choose = async id => {
    if (!user) return nav('/entrar?perfil=profissional')
    if (!pro) return nav('/cadastro?perfil=profissional')
    if (id === current) return
    try {
      await updatePro({ planRequested: id === 'free' ? null : id })
      setMsg(id === 'free' ? 'Pedido cancelado. Você continua no plano atual.' : `Pedido do ${planById(id).name} registrado! Agora é só pagar pelo botão no plano.`)
    } catch (e) { setMsg(errorText(e)) }
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Planos para prestadores" />
      <p style={{ fontSize: 16, marginBottom: 4 }}>Comece grátis. Cresça com o Pro. Seja referência com o Premium.</p>
      <p className="hint" style={{ marginBottom: 18 }}>Para clientes a TÁ JUNTO é sempre gratuita.</p>
      <div className="stack" style={{ gap: 14 }}>
        {PLANS.map(p => {
          const isCurrent = current === p.id
          const requested = pro?.planRequested === p.id
          return (
            <section key={p.id} className={`plan${p.popular ? ' popular' : ''}`}>
              {p.popular && <span className="plan-flag"><Sparkles size={13} /> Mais escolhido</span>}
              <h2>{p.name}</h2>
              <p className="plan-tag">{p.tagline}</p>
              <p className="plan-price">{priceLabel(p.price)}{p.price > 0 && <small> /mês</small>}</p>
              <ul>
                {p.features.map(([t, ok]) => (
                  <li key={t} className={ok ? '' : 'off'}>{ok ? <Check size={16} /> : <X size={16} />}{t}</li>
                ))}
              </ul>
              {requested && !isCurrent
                ? <>
                  <PayButton planId={p.id} light={p.popular} />
                  <button className="link" style={{ marginTop: 8, color: p.popular ? 'var(--lima)' : undefined }} onClick={() => choose('free')}>Desistir deste plano</button>
                </>
                : <button className={`btn ${p.popular ? 'primary' : 'dark'}`} disabled={isCurrent} onClick={() => choose(p.id)}>
                  {isCurrent ? 'Seu plano atual' : p.price === 0 ? 'Começar grátis' : `Quero o ${p.name}`}
                </button>}
            </section>
          )
        })}
      </div>
      {msg && <p className="form-msg ok" role="status" style={{ marginTop: 16 }}>{msg}</p>}
      <p className="hint" style={{ marginTop: 16, textAlign: 'center' }}>Pagamento mensal por Pix ou cartão, pela InfinitePay. A ativação é feita pela equipe. Cancele quando quiser.</p>
    </main>
  )
}


/* ---------------- Excluir conta ---------------- */
export function DeleteAccount() {
  const nav = useNavigate()
  const { user } = useAuth()
  const { setRole } = useStore()
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!user) return <main className="screen no-tabs"><TopBar title="Excluir conta" /><p className="hint">Entre na sua conta para continuar.</p></main>
  const google = user.providerData.some(p => p.providerId === 'google.com')
  const ok = confirm.trim().toUpperCase() === 'EXCLUIR' && (google || password.length >= 6)

  const run = async () => {
    setBusy(true); setErr('')
    try {
      // 1. Confirma que é você (o Firebase exige login recente para excluir a conta)
      if (google) await reauthenticateWithPopup(user, new GoogleAuthProvider())
      else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
      // 2. Apaga os dados e 3. a conta de login
      await deleteMyData()
      await deleteUser(user)
      setRole(null)
      nav('/', { replace: true })
    } catch (e) { setErr(errorText(e)); setBusy(false) }
  }

  return (
    <main className="screen no-tabs">
      <TopBar title="Excluir minha conta" />
      <div className="card" style={{ display: 'grid', gap: 10, background: 'var(--coral-soft)', boxShadow: 'none' }}>
        <b>Isso não pode ser desfeito.</b>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 15, display: 'grid', gap: 4 }}>
          <li>Seu perfil, cadastro de prestador e documento são apagados.</li>
          <li>Pedidos em aberto são cancelados.</li>
          <li>Seu nome some das conversas. As mensagens já enviadas continuam visíveis para a outra pessoa, sem seus contatos.</li>
          <li>Planos pagos não são reembolsados de forma proporcional.</li>
        </ul>
      </div>
      <div className="field" style={{ marginTop: 18 }}>
        <label htmlFor="cf">Para confirmar, digite <b>EXCLUIR</b></label>
        <input id="cf" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="off" />
      </div>
      {!google && (
        <div className="field">
          <label htmlFor="pw">Sua senha</label>
          <input id="pw" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
      )}
      {google && <p className="hint" style={{ marginBottom: 16 }}>Vamos pedir para você entrar com o Google mais uma vez, por segurança.</p>}
      {err && <p className="form-msg err" role="alert">{err}</p>}
      <button className="btn dark" disabled={!ok || busy} onClick={run}>{busy ? 'Excluindo…' : 'Excluir minha conta para sempre'}</button>
      <button className="btn soft" style={{ marginTop: 10 }} onClick={() => nav(-1)}>Cancelar</button>
    </main>
  )
}
