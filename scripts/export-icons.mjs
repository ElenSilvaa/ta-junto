// Exporta os ícones das categorias em SVG para o marketing (posts, apresentações etc.)
// Rode com:  node scripts/export-icons.mjs
//
// marketing/icones/
//   azul|coral|creme/categorias/  só cria os que faltam (não mexe nos que já existem)
//   com-ponto/categorias/         traço índigo + ponto coral (estilo do app) — todos
//   selo/categorias/              ícone num quadrado creme — todos
//   folha-categorias.svg          todas as categorias numa folha só, com os nomes
// O nome de cada arquivo é o id da categoria (src/config/categories.js).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as L from 'lucide-react'
import { CATEGORIES, GROUPS, byGroup } from '../src/config/categories.js'

const BRAND = { indigo: '#302B78', coral: '#FF633F', creme: '#F7EBD8' }
// Tons usados nas pastas azul/coral/creme que já existiam (mantidos para combinar)
const SETS = { azul: '#2f2d75', coral: '#ec6345', creme: '#f5eedc' }

const out = 'marketing/icones'

// Só o "desenho" do ícone do Lucide (os <path>, <circle>…)
const inner = name => renderToStaticMarkup(createElement(L[name], { size: 24 }))
  .replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')

const plain = (body, stroke) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>
`
const withDot = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240"><g fill="none" stroke="${BRAND.indigo}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g><circle cx="20.5" cy="20.5" r="2.4" fill="${BRAND.coral}"/></svg>
`
const seal = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="480" height="480"><rect width="48" height="48" rx="14" fill="${BRAND.creme}"/><g transform="translate(12 12)"><g fill="none" stroke="${BRAND.indigo}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g><circle cx="20.5" cy="20.5" r="2.4" fill="${BRAND.coral}"/></g></svg>
`

let created = 0
for (const c of CATEGORIES) {
  const body = inner(c.icon)
  for (const [set, color] of Object.entries(SETS)) {
    const dir = `${out}/${set}/categorias`; mkdirSync(dir, { recursive: true })
    const file = `${dir}/${c.id}.svg`
    if (!existsSync(file)) { writeFileSync(file, plain(body, color)); created++ }
  }
  for (const [v, fn] of [['com-ponto', withDot], ['selo', seal]]) {
    mkdirSync(`${out}/${v}/categorias`, { recursive: true })
    writeFileSync(`${out}/${v}/categorias/${c.id}.svg`, fn(body))
  }
}

// Folha com todas as categorias, por grupo
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const COLS = 6, CW = 170, RH = 96, PAD = 40
let y = PAD + 50, parts = []
for (const g of byGroup(CATEGORIES)) {
  parts.push(`<text x="${PAD}" y="${y}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="18" fill="${BRAND.indigo}">${esc(g.name)}</text>`)
  y += 20
  g.items.forEach((c, i) => {
    const x = PAD + (i % COLS) * CW, yy = y + Math.floor(i / COLS) * RH
    parts.push(`<g transform="translate(${x} ${yy})"><rect width="48" height="48" rx="14" fill="${BRAND.creme}"/><g transform="translate(12 12)" fill="none" stroke="${BRAND.indigo}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner(c.icon)}</g><circle cx="44" cy="44" r="3" fill="${BRAND.coral}"/><text x="0" y="68" font-family="DM Sans, Arial, sans-serif" font-size="13" fill="#242424">${esc(c.name)}</text><text x="0" y="84" font-family="monospace" font-size="10" fill="#8a8494">${c.id}.svg</text></g>`)
  })
  y += Math.ceil(g.items.length / COLS) * RH + 24
}
const W = PAD * 2 + COLS * CW
writeFileSync(`${out}/folha-categorias.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + PAD}" viewBox="0 0 ${W} ${y + PAD}"><rect width="100%" height="100%" fill="#ffffff"/><text x="${PAD}" y="${PAD + 10}" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="26" fill="${BRAND.indigo}">TÁ JUNTO · ${CATEGORIES.length} categorias</text>${parts.join('')}</svg>
`)

console.log(`${CATEGORIES.length} categorias · ${created} ícones novos em azul/coral/creme · com-ponto e selo atualizados · folha-categorias.svg`)
