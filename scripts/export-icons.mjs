// Exporta os ícones das categorias em SVG para o marketing (posts, apresentações etc.)
// Rode com:  node scripts/export-icons.mjs
// Saída em marketing/icones/com-ponto/ e marketing/icones/selo/ (as pastas azul, coral e creme
// já existentes em marketing/icones não são tocadas).
import { mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as L from 'lucide-react'
import { CATEGORIES } from '../src/data/mock.js'

const C = { indigo: '#302B78', coral: '#FF633F', lima: '#C7F36B', creme: '#F7EBD8', branco: '#FFFFFF' }

const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')

// Pega só o "desenho" do ícone do Lucide (os <path>, <circle>…)
const inner = name => {
  const svg = renderToStaticMarkup(createElement(L[name], { size: 24 }))
  return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
}

const svg = (body, { stroke, dot, bg }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bg ? 48 : 24} ${bg ? 48 : 24}" width="${bg ? 480 : 240}" height="${bg ? 480 : 240}">
${bg ? `<rect width="48" height="48" rx="14" fill="${bg}"/>\n<g transform="translate(12 12)">` : ''}<g fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>${dot ? `<circle cx="20.5" cy="20.5" r="2.4" fill="${dot}"/>` : ''}${bg ? '</g>' : ''}
</svg>
`

const out = 'marketing/icones'
const variants = {
  'com-ponto': { stroke: C.indigo, dot: C.coral },          // traço índigo + ponto coral (o estilo usado no app)
  'selo': { stroke: C.indigo, dot: C.coral, bg: C.creme }   // ícone pronto dentro de um quadrado creme
}
for (const v of Object.keys(variants)) mkdirSync(`${out}/${v}/categorias`, { recursive: true })

for (const c of CATEGORIES) {
  const body = inner(c.icon).replace(/stroke="currentColor"/g, '')
  for (const [v, opt] of Object.entries(variants)) writeFileSync(`${out}/${v}/categorias/${slug(c.name)}.svg`, svg(body, opt))
}

console.log(`${CATEGORIES.length} ícones × ${Object.keys(variants).length} versões em ${out}/`)
