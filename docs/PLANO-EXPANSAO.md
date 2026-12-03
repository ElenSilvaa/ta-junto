# Plano de expansão — TÁ JUNTO

Hoje: Cajamar. Próximo: região Oeste da Grande SP. Depois: estado de São Paulo.

A ideia é **crescer por bairro/cidade com densidade**: só divulgar para clientes de uma cidade quando ela já tiver prestadores suficientes. Marketplace vazio afasta os dois lados.

---

## Fases e gatilhos

| Fase | Onde | Quando avançar (gatilho) |
|---|---|---|
| **0 — Validação** | Cajamar | — |
| **1 — Região Oeste** | Cajamar + cidades vizinhas (sugestão: Santana de Parnaíba, Pirapora do Bom Jesus, Barueri, Jandira, Itapevi, Carapicuíba, Osasco; ajustar à sua estratégia) | Em Cajamar: **30+ prestadores aprovados**, **pedidos toda semana**, **5+ planos pagos** e MEI aberto |
| **2 — Grande SP** | Demais regiões da capital e Grande SP | Região Oeste com o mesmo nível de Cajamar e pagamento de planos automatizado |
| **3 — Estado de SP** | Interior, por polo (Campinas, Sorocaba, Jundiaí…) | Operação com equipe de aprovação e suporte além de você |

Em cada nova cidade, repetir: **prestadores primeiro (1–2 semanas) → clientes depois.**

---

## O que muda no app

### Fase 1 (Região Oeste) — essencial
1. **Cidade em vez de "Cajamar" fixo.** Hoje há 14 menções a Cajamar espalhadas no app. Passa a existir uma lista de cidades atendidas (como as categorias), e o texto vira "Profissionais da sua região".
2. **Cliente escolhe a cidade** (e o bairro) no cadastro e no pedido. **Prestador marca as cidades que atende.**
3. **Pedidos só para quem atende aquela cidade.** Hoje o painel do prestador carrega todos os pedidos abertos e filtra no celular — funciona com poucos pedidos, mas não escala. Passa a buscar só *cidade + categoria*.
4. **Vitrine por cidade e categoria.** Hoje o app carrega todos os prestadores aprovados para cada visitante. Com centenas de prestadores, isso estoura o limite gratuito do Firebase (50 mil leituras por dia). Passa a carregar só os da cidade/categoria escolhida, aos poucos.
5. **Avisos por cidade.** A função de avisos passa a notificar só prestadores daquela cidade/categoria.
6. **Cidade "em breve".** Cidades novas podem abrir só para cadastro de prestadores, com a vitrine liberada depois (lista de espera de clientes).
7. **Backoffice com filtro por cidade** e mais de um administrador (já suportado: é só criar outro documento em `admins`).

### Fase 2/3 (Grande SP e estado) — quando chegar lá
8. **Distância real**: localização por CEP (gratuito) e busca por raio em km, em vez de só cidade.
9. **Pagamento automático dos planos** (ativação sem você conferir o Pix à mão).
10. **Avaliações** (precisa existir bem antes disso — é o que dá confiança em cidades onde ninguém conhece a marca).
11. **Domínio próprio** e hospedagem no Firebase Hosting (já planejado para depois dos 5 primeiros planos vendidos).
12. **App nas lojas** (Play Store) se fizer diferença na divulgação.

---

## Custos (hoje tudo grátis)

| Serviço | Plano grátis aguenta | Quando vira custo |
|---|---|---|
| Firebase (banco + login) | ~50 mil leituras/dia, 1 GB | Fase 1–2, com milhares de usuários por dia → plano Blaze (paga só o que usar; com os ajustes 3 e 4 acima, deve ficar barato) |
| Netlify (site + avisos) | créditos mensais limitados | Ao mudar para Firebase Hosting, sai do Netlify o site; os avisos podem ir junto |
| Cloudinary (fotos) | ~25 GB de armazenamento/tráfego | Fase 2–3, com muitos portfólios |
| Domínio | — | ~R$ 40/ano (depois dos 5 primeiros planos) |

**Regra:** só pagar quando a receita dos planos cobrir. Os ajustes de código da Fase 1 servem justamente para atrasar ao máximo esses custos.

---

## Operação e negócio
- **MEI/CNPJ** antes da Fase 1 (receita entrando) e atualizar os Termos de uso com os dados da empresa.
- **Aprovação de prestadores**: em várias cidades, o volume cresce; considerar convidar alguém de confiança como segundo administrador.
- **Embaixadores locais**: um prestador conhecido em cada cidade que ajuda a trazer os outros.
- **Preço por região**: talvez Pro/Premium com valores diferentes conforme a cidade (decidir com dados da Fase 1).
- **Suporte**: canal de WhatsApp ou e-mail dedicado quando passar de uma cidade.

---

## Próximo passo sugerido
Não mexer no código agora. Primeiro validar Cajamar. Quando o gatilho da Fase 1 estiver perto, fazemos os itens 1 a 7 numa etapa só (cidades, filtros, avisos e backoffice).
