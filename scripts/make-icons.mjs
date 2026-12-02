// Gera os ícones do app a partir do símbolo em marketing/logo.
// Rode com:  node scripts/make-icons.mjs
import sharp from 'sharp'

const SRC = 'marketing/logo/simbolo-fundo-indigo.png'   // ícone do app (fundo índigo)
const MONO = 'marketing/logo/simbolo-fundo-branco.png'  // usado para o ícone pequeno das notificações
const OUT = 'public'

// Ícones do app (tela inicial, aba do navegador, iPhone)
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['favicon-48.png', 48], ['favicon-32.png', 32]]) {
  await sharp(SRC).resize(size, size).png().toFile(`${OUT}/${name}`)
}

// Ícone "maskable": o Android pode cortar em círculo; damos uma margem extra de índigo
// cor exata do canto da imagem, para a margem não aparecer
const px = await sharp(SRC).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer()
const bg = { r: px[0], g: px[1], b: px[2], alpha: 1 }
await sharp(SRC).resize(410, 410)
  .extend({ top: 51, bottom: 51, left: 51, right: 51, background: bg })
  .png().toFile(`${OUT}/icon-maskable-512.png`)

// Ícone das notificações (Android): silhueta branca com fundo transparente
const { data, info } = await sharp(MONO).flatten({ background: '#ffffff' }).resize(96, 96).greyscale().raw().toBuffer({ resolveWithObject: true })
const rgba = Buffer.alloc(info.width * info.height * 4)
for (let i = 0; i < info.width * info.height; i++) {
  const a = 255 - data[i]            // quanto mais escuro o pixel, mais opaco
  rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 255
  rgba[i * 4 + 3] = a < 40 ? 0 : 255 // sólido: o Android só usa a forma
}
await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile(`${OUT}/badge-96.png`)

console.log('ícones gerados em public/')
