import { useState } from 'react'
import { X, Flag } from 'lucide-react'
import { createReport, REPORT_REASONS } from '../data/live'
import { errorText } from '../auth'

// Janela para denunciar um perfil ou uma conversa.
export function ReportDialog({ targetUid, targetType, convId, targetName, onClose }) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')

  const send = async e => {
    e.preventDefault()
    if (!reason) return setErr('Escolha um motivo.')
    setBusy(true); setErr('')
    try { await createReport({ targetUid, targetType, convId, reason, details }); setSent(true) }
    catch (e2) { setErr(errorText(e2)) } finally { setBusy(false) }
  }

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="rep-title" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Flag size={20} color="var(--coral)" />
          <h2 id="rep-title" style={{ flex: 1 }}>{sent ? 'Denúncia enviada' : `Denunciar ${targetType === 'conversa' ? 'conversa' : 'perfil'}`}</h2>
          <button className="icon-btn ghost" aria-label="Fechar" onClick={onClose}><X size={20} /></button>
        </div>
        {sent ? (
          <>
            <p style={{ fontSize: 15 }}>Obrigado por avisar. A equipe da TÁ JUNTO vai analisar{targetName ? ` o caso de ${targetName}` : ''} com cuidado. Quem foi denunciado não fica sabendo quem denunciou.</p>
            {targetType === 'conversa' && <p className="hint" style={{ marginTop: 8 }}>Se não quiser mais receber mensagens, use também <b>Bloquear conversa</b>.</p>}
            <button className="btn primary" style={{ marginTop: 16 }} onClick={onClose}>Fechar</button>
          </>
        ) : (
          <form onSubmit={send}>
            <p className="hint" style={{ marginBottom: 12 }}>A denúncia é anônima para a outra pessoa.</p>
            <div className="stack" style={{ gap: 8, marginBottom: 14 }}>
              {REPORT_REASONS.map(([k, l]) => (
                <label key={k} className={`plan-pick${reason === k ? ' on' : ''}`} style={{ minHeight: 52, padding: '10px 14px' }}>
                  <input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} style={{ position: 'absolute', opacity: 0 }} />
                  <span className="radio" /><span style={{ flex: 1 }}>{l}</span>
                </label>
              ))}
            </div>
            <div className="field">
              <label htmlFor="rep-d">Conte o que aconteceu <span className="hint">(opcional)</span></label>
              <textarea id="rep-d" value={details} onChange={e => setDetails(e.target.value)} maxLength={500} style={{ minHeight: 90 }} />
            </div>
            {err && <p className="form-msg err" role="alert">{err}</p>}
            <button className="btn primary" disabled={busy}>{busy ? 'Enviando…' : 'Enviar denúncia'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
