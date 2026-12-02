import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { pushStatus, enablePush, disablePush } from '../push'

// Cartão para ativar os avisos no celular.
// variant="card": convite (some quando já está ativo). variant="setting": linha de configuração na Conta.
export function PushCard({ text, variant = 'card' }) {
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { pushStatus().then(setSt) }, [])

  if (!st || st === 'indisponivel') return null
  if (variant === 'card' && st === 'ativo') return null

  const on = async () => {
    setBusy(true); setMsg('')
    try { await enablePush(); setSt('ativo'); setMsg('Pronto! Você vai receber os avisos neste aparelho.') }
    catch (e) { setSt(await pushStatus()); setMsg(e.code === 'push/denied' ? 'Você não permitiu os avisos. Dá para liberar depois nas configurações do navegador.' : 'Não deu para ativar agora. Tente de novo.') }
    finally { setBusy(false) }
  }
  const off = async () => { setBusy(true); await disablePush(); setSt('desligado'); setBusy(false); setMsg('Avisos desligados neste aparelho.') }

  if (variant === 'setting') {
    return (
      <div className="card" style={{ display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {st === 'ativo' ? <Bell size={20} color="var(--ok)" /> : <BellOff size={20} color="var(--muted)" />}
          <b style={{ flex: 1 }}>Avisos neste aparelho</b>
          {st === 'ativo' && <button className="btn soft sm" disabled={busy} onClick={off}>Desligar</button>}
          {st === 'desligado' && <button className="btn primary sm" disabled={busy} onClick={on}>Ativar</button>}
        </div>
        <Hint st={st} />
        {msg && <p className="hint">{msg}</p>}
      </div>
    )
  }

  return (
    <div className="card push-card">
      <Bell size={22} style={{ flex: 'none' }} />
      <div style={{ flex: 1, display: 'grid', gap: 6 }}>
        <b>{st === 'instalar' ? 'Receba avisos no iPhone' : 'Ative os avisos'}</b>
        {st === 'desligado' && <p style={{ fontSize: 14 }}>{text}</p>}
        <Hint st={st} />
        {msg && <p style={{ fontSize: 14 }}>{msg}</p>}
        {st === 'desligado' && <button className="btn primary sm" style={{ justifySelf: 'start' }} disabled={busy} onClick={on}>{busy ? 'Ativando…' : 'Ativar avisos'}</button>}
      </div>
    </div>
  )
}

function Hint({ st }) {
  if (st === 'instalar') return <p style={{ fontSize: 14 }}>No iPhone, os avisos só funcionam com o app instalado: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>. Abra pelo ícone e ative aqui.</p>
  if (st === 'bloqueado') return <p style={{ fontSize: 14 }}>Os avisos estão bloqueados neste navegador. Libere em <b>Configurações do site → Notificações</b> e volte aqui.</p>
  return null
}
