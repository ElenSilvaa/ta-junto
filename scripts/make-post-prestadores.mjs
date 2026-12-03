// Arte "Chamando prestadores" para Instagram (feed 4:5 e stories 9:16).
// Rode com:  node scripts/make-post-prestadores.mjs
// Saída: marketing/posts/chamada-prestadores-feed.png / -stories.png (+ .svg editáveis)
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'

const require = createRequire(import.meta.url)
const fontDir = p => require.resolve(p)
const FONTS = [
  fontDir('@expo-google-fonts/plus-jakarta-sans/PlusJakartaSans_800ExtraBold.ttf'),
  fontDir('@expo-google-fonts/dm-sans/DMSans_500Medium.ttf'),
  fontDir('@expo-google-fonts/dm-sans/DMSans_500Medium_Italic.ttf'),
  fontDir('@expo-google-fonts/dm-sans/DMSans_700Bold.ttf')
]

const C = { indigo: '#302B78', indigo2: '#463FA6', indigo3: '#221E5C', night: '#17143F', coral: '#FF633F', lima: '#C7F36B', creme: '#F7EBD8' }

// Estrela de n pontas (contorno)
function star(cx, cy, R, ratio, n, rot = 0) {
  const pts = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? R : R * ratio
    const a = (Math.PI * i) / n + rot
    pts.push(`${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

// Brilho de 4 pontas
const sparkle = (x, y, s, fill, rot = 0) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="${fill}" d="M0-50 C6-12 12-6 50 0 C12 6 6 12 0 50 C-6 12-12 6-50 0 C-12-6-6-12 0-50Z"/>`

function art(W, H, { cy, extra = '' }) {
  const cx = W / 2
  // faixas finas alternando dois tons de índigo, do maior para o menor (efeito de estrela em camadas)
  const M = Math.min(W * 1.25, Math.max(W, H)) // mesma escala de faixas no feed e no stories
  const layers = []
  for (let i = 0, R = M * 1.1; R > M * 0.4; i++, R -= M * 0.055) layers.push([R, i % 2 ? C.indigo3 : C.indigo2, i * 0.025])
  layers.push([M * 0.4, C.night, 0.3])
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${C.indigo}"/>
  ${layers.map(([R, fill, rot]) => `<polygon points="${star(cx, cy, R, 0.84, 16, rot)}" fill="${fill}"/>`).join('\n  ')}

  <!-- brilhos -->
  ${sparkle(150, cy - 470, 1.5, C.creme, 12)}
  ${sparkle(W - 130, cy - 300, 1.1, C.lima, -10)}
  ${sparkle(W - 170, cy + 430, 1.6, C.creme, 20)}
  ${sparkle(120, cy + 380, 0.9, C.lima, 0)}
  <circle cx="${W - 250}" cy="${cy - 420}" r="9" fill="${C.coral}"/>
  <circle cx="230" cy="${cy + 500}" r="7" fill="${C.creme}"/>

  <!-- título -->
  <g transform="rotate(-5 ${cx} ${cy})" font-family="Plus Jakarta Sans" font-weight="800" text-anchor="middle" fill="${C.creme}">
    <text x="${cx}" y="${cy - 40}" font-size="172" letter-spacing="-6">EI,</text>
    <text x="${cx}" y="${cy + 120}" font-size="150" letter-spacing="-5">PRESTADOR!</text>
  </g>

  <!-- adesivo da marca -->
  <g transform="translate(${cx + 230} ${cy - 160}) rotate(-12)">
    <rect x="-140" y="-48" width="280" height="96" rx="48" fill="${C.creme}"/>
    <rect x="-118" y="-32" width="92" height="64" rx="16" fill="${C.coral}"/>
    <text x="-72" y="20" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="52" fill="${C.creme}" letter-spacing="-2">tá</text>
    <text x="-14" y="20" font-family="Plus Jakarta Sans" font-weight="800" font-size="52" fill="${C.indigo}" letter-spacing="-2">junto</text>
  </g>

  <!-- selo lima -->
  <g transform="translate(${cx - 240} ${cy - 120})">
    <circle r="46" fill="${C.lima}"/>
    ${sparkle(0, 0, 0.5, C.indigo, 0)}
  </g>

  <!-- chamada -->
  <g transform="rotate(-5 ${cx} ${cy})" text-anchor="middle">
    <text x="${cx}" y="${cy + 210}" font-family="DM Sans" font-style="italic" font-weight="500" font-size="50" fill="${C.creme}">Cadastre seu serviço grátis</text>
    <path d="M${cx - 300} ${cy + 232} q 300 18 600 -6" stroke="${C.lima}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + 285}" font-family="DM Sans" font-weight="500" font-size="30" fill="${C.creme}" opacity=".8">e receba pedidos de clientes de Cajamar</text>
  </g>
  ${extra}
</svg>`
}

const out = 'marketing/posts'
mkdirSync(out, { recursive: true })

const render = (name, svg) => {
  writeFileSync(`${out}/${name}.svg`, svg)
  const png = new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'DM Sans' } }).render().asPng()
  writeFileSync(`${out}/${name}.png`, png)
  console.log(`${out}/${name}.png (${Math.round(png.length / 1024)} KB)`)
}

// Feed 4:5
render('chamada-prestadores-feed', art(1080, 1350, {
  cy: 640,
  extra: `<text x="540" y="1270" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="30" fill="${C.creme}" letter-spacing="1">link na bio · ta-junto.netlify.app</text>`
}))

// Stories 9:16
render('chamada-prestadores-stories', art(1080, 1920, {
  cy: 900,
  extra: `<g transform="translate(540 1640)">
    <rect x="-330" y="-58" width="660" height="116" rx="58" fill="${C.coral}"/>
    <text y="16" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="44" fill="#242424">Toque no link e cadastre-se</text>
  </g>
  <text x="540" y="1760" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="32" fill="${C.creme}">ta-junto.netlify.app</text>`
}))
