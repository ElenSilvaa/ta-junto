import { useRef, useState } from 'react'
import { Camera, Plus, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { uploadPhoto, photo, PhotoError } from '../photos'

// Botão para escolher/trocar a foto de perfil. onChange(url) recebe a nova foto já enviada.
export function ProfilePhotoPicker({ url, initials, color = 'var(--indigo)', onChange }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setErr('')
    try { const r = await uploadPhoto(file); await onChange(r.url) } catch (e2) { setErr(e2 instanceof PhotoError ? e2.message : 'Não deu para salvar a foto. Tente de novo.') } finally { setBusy(false) }
  }
  return (
    <div className="photo-picker">
      <button type="button" className="photo-picker-btn" onClick={() => input.current?.click()} disabled={busy} aria-label={url ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}>
        {url ? <img src={photo(url, 'big')} alt="" /> : <span className="avatar lg" style={{ background: color }}>{initials}</span>}
        <span className="photo-picker-cam">{busy ? '…' : <Camera size={16} />}</span>
      </button>
      <div>
        <b>{url ? 'Foto de perfil' : 'Adicione uma foto'}</b>
        <p className="hint">{busy ? 'Enviando…' : 'Perfis com foto recebem mais pedidos. Use uma foto do seu rosto, com boa luz.'}</p>
        {url && !busy && <button type="button" className="link" onClick={() => onChange(null)}>Remover foto</button>}
        {err && <p className="form-msg err" style={{ marginTop: 6 }}>{err}</p>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
    </div>
  )
}

// Editor do portfólio (fotos de trabalhos). onChange(lista) salva a lista nova.
export function PortfolioEditor({ items = [], max, onChange, onUpgrade }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(0)
  const [err, setErr] = useState('')
  const left = max - items.length

  const pick = async e => {
    const files = [...(e.target.files || [])].slice(0, Math.max(0, left))
    e.target.value = ''
    if (!files.length) return
    setErr(''); setBusy(files.length)
    const added = []
    for (const f of files) {
      try { const r = await uploadPhoto(f); added.push({ url: r.url }) } catch (e2) { setErr(e2 instanceof PhotoError ? e2.message : 'Algumas fotos não foram enviadas.') }
      setBusy(b => b - 1)
    }
    if (added.length) await onChange([...items, ...added]).catch(() => setErr('Não deu para salvar. Tente de novo.'))
  }

  return (
    <div>
      <div className="portfolio-grid">
        {items.map((p, i) => (
          <div key={p.url} className="portfolio-item">
            <img src={photo(p.url, 'thumb')} alt={`Trabalho ${i + 1}`} loading="lazy" />
            <button type="button" className="portfolio-del" aria-label="Remover foto" onClick={() => onChange(items.filter((_, j) => j !== i))}><X size={14} /></button>
          </div>
        ))}
        {left > 0 && (
          <button type="button" className="portfolio-add" onClick={() => input.current?.click()} disabled={busy > 0}>
            {busy > 0 ? <span>Enviando {busy}…</span> : <><Plus size={22} /><span>Adicionar</span></>}
          </button>
        )}
      </div>
      <p className="hint" style={{ marginTop: 8 }}>
        {items.length} de {max} fotos.{left <= 0 && onUpgrade && <> Quer mostrar mais? <button type="button" className="link" onClick={onUpgrade}>Ver planos</button></>}
      </p>
      {err && <p className="form-msg err">{err}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} />
    </div>
  )
}

// Galeria do perfil público, com foto ampliada ao tocar
export function PortfolioGallery({ items = [] }) {
  const [open, setOpen] = useState(-1)
  if (!items.length) return null
  const go = d => setOpen(i => (i + d + items.length) % items.length)
  return (
    <>
      <div className="gallery" role="list">
        {items.map((p, i) => (
          <button key={p.url} role="listitem" className="gallery-item" onClick={() => setOpen(i)} aria-label={`Ver foto ${i + 1} de ${items.length}`}>
            <img src={photo(p.url, 'thumb')} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {open >= 0 && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Foto do portfólio" onClick={() => setOpen(-1)}>
          <img src={photo(items[open].url, 'full')} alt="" onClick={e => e.stopPropagation()} />
          <button className="lb-close" aria-label="Fechar" onClick={() => setOpen(-1)}><X size={22} /></button>
          {items.length > 1 && <>
            <button className="lb-nav prev" aria-label="Anterior" onClick={e => { e.stopPropagation(); go(-1) }}><ChevronLeft size={26} /></button>
            <button className="lb-nav next" aria-label="Próxima" onClick={e => { e.stopPropagation(); go(1) }}><ChevronRight size={26} /></button>
          </>}
          <span className="lb-count">{open + 1} / {items.length}</span>
        </div>
      )}
    </>
  )
}
