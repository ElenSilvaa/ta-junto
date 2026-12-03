# Marketing TÁ JUNTO

Tudo o que for exportado para divulgação (posts, stories, apresentações) fica nesta pasta.

## Logo (`logo/`)

- `simbolo-fundo-indigo.png` — símbolo (aperto de mão) no quadrado índigo. É o ícone do app.
- `simbolo-fundo-branco.png` — símbolo em índigo e coral, sem fundo.
- `previa-do-link.png` — imagem que aparece quando o link do app é compartilhado (1200×630). Gerada por `node scripts/make-og.mjs`.
- Trocou o símbolo? Substitua os arquivos e rode `node scripts/make-icons.mjs` para gerar de novo os ícones do app (favicon, Android, iPhone e notificações).

## Ícones (`icones/`)

Todos em SVG: aumentam sem perder qualidade e abrem no Figma, Illustrator, Canva (Uploads) e no navegador.

| Pasta | Como é | Quando usar |
|---|---|---|
| `azul/` | traço índigo | sobre fundo creme ou branco |
| `coral/` | traço coral | destaques sobre creme ou índigo |
| `creme/` | traço creme | sobre índigo, coral ou foto |
| `com-ponto/` | traço índigo + ponto coral | o mesmo estilo dos ícones dentro do app |
| `selo/` | ícone num quadrado creme arredondado | pronto para colar no post |

- `categorias/` tem todas as categorias do app (52); `interface/` tem ícones de tela (busca, sino, mensagem…).
- O nome de cada arquivo é o código da categoria (ex.: `cuidador-idosos.svg`). A **`folha-categorias.svg`** mostra todas, por grupo, com o nome e o arquivo de cada uma.
- `folha-azul/coral/creme.svg` são as folhas antigas, só com as 12 primeiras categorias e os ícones de interface.
- Criou uma categoria nova em `src/config/categories.js`? Rode `node scripts/export-icons.mjs`: ele cria os ícones que faltam em azul/coral/creme (sem mexer nos existentes) e atualiza `com-ponto/`, `selo/` e a folha.
- Atenção: azul, coral e creme usam tons levemente diferentes da paleta oficial (`#2f2d75`, `#ec6345`, `#f5eedc` em vez de `#302B78`, `#FF633F`, `#F7EBD8`). Os ícones novos seguem esses tons para combinar com os antigos.
- Desenhos base: [Lucide Icons](https://lucide.dev), licença ISC, uso livre inclusive comercial.

## Posts (`posts/`)

- `chamada-prestadores-feed.png` (1080×1350, feed do Instagram) e `chamada-prestadores-stories.png` (1080×1920, stories) — “Ei, prestador! Cadastre seu serviço grátis”.
- `chamada-clientes-feed.png` e `chamada-clientes-stories.png` — “Precisou? Tá junto!”, faixas coral, para clientes.
- `novidade-no-ar-feed.png` e `novidade-no-ar-stories.png` — “Tá sabendo da novidade? O Tá Junto está no ar!”, faixas lima, anúncio geral.
- Os `.svg` ao lado são a versão editável (abre no Figma/Illustrator). Para mudar textos ou criar outra campanha, edite a lista `CAMPANHAS` em `scripts/make-posts.mjs` e rode `node scripts/make-posts.mjs`.

## Outros arquivos

- `instagram-lancamento.html`: rascunho dos posts de lançamento.
