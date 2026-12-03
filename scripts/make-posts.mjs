// Artes de divulgação no estilo "estrela em camadas" (feed 4:5 e stories 9:16).
// Rode com:  node scripts/make-posts.mjs
// Saída em marketing/posts/: <campanha>-feed.png, <campanha>-stories.png (+ .svg editáveis)
// Para criar outra campanha, copie um item de CAMPANHAS e troque os textos/cores.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Resvg } from '@resvg/resvg-js'

const require = createRequire(import.meta.url)
const FONTS = [
  '@expo-google-fonts/plus-jakarta-sans/PlusJakartaSans_800ExtraBold.ttf',
  '@expo-google-fonts/dm-sans/DMSans_500Medium.ttf',
  '@expo-google-fonts/dm-sans/DMSans_500Medium_Italic.ttf',
  '@expo-google-fonts/dm-sans/DMSans_700Bold.ttf'
].map(f => require.resolve(f))

const C = {
  indigo: '#302B78', indigo2: '#463FA6', indigo3: '#221E5C', night: '#17143F',
  coral: '#FF633F', coral2: '#E24E2C', lima: '#C7F36B', creme: '#F7EBD8', carvao: '#242424'
}
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const CAMPANHAS = [
  {
    nome: 'chamada-prestadores',
    fundo: [C.indigo2, C.indigo3], centro: C.night,
    linha1: ['EI,', 172], linha2: ['PRESTADOR!', 150],
    adesivo: { tipo: 'marca', x: 230, y: -160 },
    selo: { x: -240, y: -120 },
    chamada: 'Cadastre seu serviço grátis',
    apoio: 'e receba pedidos de clientes de Cajamar',
    botao: { texto: 'Toque no link e cadastre-se', bg: C.coral, fg: C.carvao }
  },
  {
    nome: 'chamada-clientes',
    fundo: [C.coral, C.coral2], centro: C.indigo, fundoBase: C.coral,
    linha1: ['PRECISOU?', 140], linha2: ['TÁ JUNTO!', 168],
    l1y: -75, l2y: 105,
    adesivo: { tipo: 'texto', texto: 'orçamento grátis', bg: C.lima, fg: C.indigo, x: 190, y: -290, w: 330 },
    selo: { x: -370, y: -250 },
    chamada: 'Profissionais de Cajamar, a um toque',
    apoio: 'eletricista, diarista, babá, manicure e +50 serviços',
    botao: { texto: 'Toque no link e peça seu orçamento', bg: C.lima, fg: C.indigo }
  },
  {
    nome: 'novidade-no-ar',
    fundo: [C.lima, '#A8DB45'], centro: C.indigo, fundoBase: C.lima, tinta: C.indigo,
    brilhos: [C.indigo, C.coral],
    linha1: ['TÁ SABENDO', 128], linha2: ['DA NOVIDADE?', 112],
    l1y: -75, l2y: 75,
    adesivo: { tipo: 'marca', x: 200, y: -265 },
    selo: { x: -370, y: -250, bg: C.coral, fg: C.creme },
    chamada: 'O Tá Junto está no ar!',
    apoio: 'o app de serviços de Cajamar', chamadaTam: 60,
    botao: { texto: 'Toque no link e conheça', bg: C.coral, fg: C.carvao }
  }
]

// Estrela de n pontas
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

function adesivo(cx, cy, a) {
  if (a.tipo === 'marca') {
    return `<g transform="translate(${cx + a.x} ${cy + a.y}) rotate(-12)">
    <rect x="-140" y="-48" width="280" height="96" rx="48" fill="${C.creme}"/>
    <rect x="-118" y="-32" width="92" height="64" rx="16" fill="${C.coral}"/>
    <text x="-72" y="20" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="52" fill="${C.creme}" letter-spacing="-2">tá</text>
    <text x="-14" y="20" font-family="Plus Jakarta Sans" font-weight="800" font-size="52" fill="${C.indigo}" letter-spacing="-2">junto</text>
  </g>`
  }
  const w = a.w || 300
  return `<g transform="translate(${cx + a.x} ${cy + a.y}) rotate(-10)">
    <rect x="${-w / 2}" y="-44" width="${w}" height="88" rx="44" fill="${a.bg}"/>
    <text y="15" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="40" fill="${a.fg}" letter-spacing="-1">${esc(a.texto)}</text>
  </g>`
}

function art(W, H, k, { cy, stories }) {
  const cx = W / 2
  const tinta = k.tinta || C.creme
  const [b1, b2] = k.brilhos || [C.creme, C.lima]
  const l1y = k.l1y ?? -40, l2y = k.l2y ?? 120
  const M = Math.min(W * 1.25, Math.max(W, H)) // mesma escala de faixas no feed e no stories
  const layers = []
  for (let i = 0, R = M * 1.1; R > M * 0.4; i++, R -= M * 0.055) layers.push([R, k.fundo[i % 2], i * 0.025])
  layers.push([M * 0.4, k.centro, 0.3])
  const rodape = stories
    ? `<g transform="translate(${cx} ${H - 280})">
    <rect x="-380" y="-58" width="760" height="116" rx="58" fill="${k.botao.bg}"/>
    <text y="16" text-anchor="middle" font-family="Plus Jakarta Sans" font-weight="800" font-size="42" fill="${k.botao.fg}">${esc(k.botao.texto)}</text>
  </g>
  <text x="${cx}" y="${H - 160}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="32" fill="${tinta}">ta-junto.netlify.app</text>`
    : `<text x="${cx}" y="${H - 80}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="30" fill="${tinta}" letter-spacing="1">link na bio · ta-junto.netlify.app</text>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${k.fundoBase || C.indigo}"/>
  ${layers.map(([R, fill, rot]) => `<polygon points="${star(cx, cy, R, 0.84, 16, rot)}" fill="${fill}"/>`).join('\n  ')}

  ${sparkle(150, cy - 470, 1.5, b1, 12)}
  ${sparkle(W - 130, cy - 300, 1.1, b2, -10)}
  ${sparkle(W - 170, cy + 430, 1.6, b1, 20)}
  ${sparkle(120, cy + 380, 0.9, b2, 0)}
  <circle cx="${W - 250}" cy="${cy - 420}" r="9" fill="${b1}"/>
  <circle cx="230" cy="${cy + 500}" r="7" fill="${b1}"/>

  <g transform="rotate(-5 ${cx} ${cy})" font-family="Plus Jakarta Sans" font-weight="800" text-anchor="middle" fill="${C.creme}">
    <text x="${cx}" y="${cy + l1y}" font-size="${k.linha1[1]}" letter-spacing="-5">${esc(k.linha1[0])}</text>
    <text x="${cx}" y="${cy + l2y}" font-size="${k.linha2[1]}" letter-spacing="-5">${esc(k.linha2[0])}</text>
  </g>

  ${adesivo(cx, cy, k.adesivo)}

  <g transform="translate(${cx + k.selo.x} ${cy + k.selo.y})">
    <circle r="46" fill="${k.selo.bg || C.lima}"/>
    ${sparkle(0, 0, 0.5, k.selo.fg || C.indigo, 0)}
  </g>

  <g transform="rotate(-5 ${cx} ${cy})" text-anchor="middle">
    <text x="${cx}" y="${cy + 210}" font-family="DM Sans" font-style="italic" font-weight="500" font-size="${k.chamadaTam || 48}" fill="${C.creme}">${esc(k.chamada)}</text>
    <path d="M${cx - 330} ${cy + 232} q 330 18 660 -6" stroke="${C.lima}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + 285}" font-family="DM Sans" font-weight="500" font-size="30" fill="${C.creme}" opacity=".85">${esc(k.apoio)}</text>
  </g>
  ${rodape}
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

for (const k of CAMPANHAS) {
  render(`${k.nome}-feed`, art(1080, 1350, k, { cy: 640 }))
  render(`${k.nome}-stories`, art(1080, 1920, k, { cy: 900, stories: true }))
}
