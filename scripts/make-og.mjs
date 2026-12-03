// Gera a imagem de prévia do link (WhatsApp, Instagram, Facebook): public/og-image.png (1200×630)
// Rode com:  node scripts/make-og.mjs
import sharp from 'sharp'

const W = 1200, H = 630
const SYMBOL = 'marketing/logo/simbolo-fundo-indigo.png'

// Cor de fundo igual à do símbolo, para a imagem dele "sumir" no fundo
const px = await sharp(SYMBOL).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer()
const BG = `rgb(${px[0]},${px[1]},${px[2]})`
const C = { coral: '#FF633F', lima: '#C7F36B', creme: '#F7EBD8' }
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif"

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <!-- formas da marca -->
  <path d="M ${W} 0 L ${W - 230} 0 A 230 230 0 0 0 ${W} 230 Z" fill="${C.coral}"/>
  <circle cx="${W - 70}" cy="${H + 10}" r="120" fill="${C.lima}"/>
  <!-- marca: "tá" na etiqueta coral + "junto" -->
  <rect x="520" y="150" width="148" height="112" rx="26" fill="${C.coral}"/>
  <text x="594" y="236" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="92" fill="${C.creme}" letter-spacing="-3">tá</text>
  <text x="686" y="236" font-family="${FONT}" font-weight="800" font-size="92" fill="${C.creme}" letter-spacing="-3">junto</text>
  <!-- slogan -->
  <text x="522" y="340" font-family="${FONT}" font-weight="800" font-size="52" fill="${C.lima}">Precisou? Tá junto.</text>
  <text x="522" y="404" font-family="${FONT}" font-weight="500" font-size="32" fill="${C.creme}">Profissionais de Cajamar, a um toque.</text>
  <text x="522" y="452" font-family="${FONT}" font-weight="500" font-size="28" fill="${C.creme}" opacity=".75">Peça orçamentos grátis · Cadastre seu serviço</text>
</svg>`

const symbol = await sharp(SYMBOL).resize(430, 430).png().toBuffer()
await sharp(Buffer.from(svg))
  .composite([{ input: symbol, left: 60, top: 100 }])
  .png({ compressionLevel: 9, palette: true, quality: 90 })
  .toFile('public/og-image.png')

const { size } = await import('node:fs').then(fs => fs.statSync('public/og-image.png'))
console.log(`public/og-image.png gerada (${Math.round(size / 1024)} KB)`)
