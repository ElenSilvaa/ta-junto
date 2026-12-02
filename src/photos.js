// Fotos (perfil e portfólio) guardadas no Cloudinary, plano grátis.
// O envio usa um "upload preset" sem assinatura (unsigned), então não há senha no app.
// No Cloudinary o preset "tajunto" só aceita jpg/png/webp, guarda na pasta "tajunto"
// e reduz fotos grandes para no máximo 1600 px.
export const CLOUD_NAME = 'ck2jjogb'
export const UPLOAD_PRESET = 'tajunto'
export const PHOTO_PREFIX = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/`

const MAX_BYTES = 40 * 1024 * 1024 // arquivo original aceito (o app reduz antes de enviar)

// Reduz a foto no próprio celular antes de enviar (mais rápido e economiza cota)
async function shrink(file, max = 1600, quality = 0.85) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    const w = Math.round(img.width * scale), h = Math.round(img.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(img, 0, 0, w, h)
    return await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality))
  } finally { URL.revokeObjectURL(url) }
}

export class PhotoError extends Error {}

export async function uploadPhoto(file) {
  if (!file || !file.type.startsWith('image/')) throw new PhotoError('Escolha uma imagem (JPG, PNG ou WebP).')
  if (file.size > MAX_BYTES) throw new PhotoError('Essa imagem é grande demais (mais de 40 MB). Escolha outra foto.')
  let blob
  try { blob = await shrink(file) } catch { throw new PhotoError('Não conseguimos abrir essa imagem. Tente uma foto em JPG ou PNG.') }
  const form = new FormData()
  form.append('file', blob, 'foto.jpg')
  form.append('upload_preset', UPLOAD_PRESET)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form })
  if (!res.ok) throw new PhotoError('Não deu para enviar a foto agora. Tente de novo.')
  const data = await res.json()
  return { url: data.secure_url, id: data.public_id }
}

// Versão no tamanho certo para cada lugar (o Cloudinary gera na hora)
export const photo = (url, size = 'card') => {
  if (!url || !url.startsWith(PHOTO_PREFIX)) return url
  const t = {
    avatar: 'c_fill,g_auto,w_160,h_160,f_auto,q_auto',
    big: 'c_fill,g_auto,w_320,h_320,f_auto,q_auto',
    thumb: 'c_fill,g_auto,w_360,h_360,f_auto,q_auto',
    full: 'c_limit,w_1400,h_1400,f_auto,q_auto'
  }[size] || 'f_auto,q_auto'
  return url.replace(PHOTO_PREFIX, `${PHOTO_PREFIX}${t}/`)
}
