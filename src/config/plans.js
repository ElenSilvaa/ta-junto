// Planos para prestadores. Valores e regras ficam só aqui: mude neste arquivo
// e o app inteiro (tela de planos, limites, backoffice) acompanha.
export const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    tagline: 'Para começar a aparecer na TÁ JUNTO',
    quotesPerMonth: 3,
    photos: 5,
    features: [
      ['Perfil básico no app', true],
      ['Até 3 orçamentos por mês', true],
      ['Portfólio com até 5 fotos', true],
      ['Conversa com clientes', true],
      ['Destaque na busca', false],
      ['Selo de verificado', false]
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29.9,
    tagline: 'Para quem quer mais clientes',
    popular: true,
    payLink: 'https://link.infinitepay.io/elensilvadesign/VC1D-FVyuT3pMDm-29,90',
    quotesPerMonth: Infinity,
    photos: 10,
    features: [
      ['Orçamentos ilimitados', true],
      ['Pode receber o selo de verificado', true],
      ['Portfólio com até 10 fotos', true],
      ['Conversa com clientes', true],
      ['Estatísticas básicas', true]
    ]
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 79.9,
    tagline: 'Para quem quer ser referência na região',
    quotesPerMonth: Infinity,
    photos: 20,
    highlight: true,
    payLink: 'https://link.infinitepay.io/elensilvadesign/VC1D-t3jaX8AQPY-79,90',
    features: [
      ['Tudo do Pro', true],
      ['Destaque no topo das buscas', true],
      ['Pode receber o selo Top Prestador', true],
      ['Estatísticas completas', true],
      ['Aviso na hora de pedidos novos', true]
    ]
  }
]

// Pagamento: link da InfinitePay (Pix ou cartão). A equipe confere o pagamento e ativa o plano no backoffice.
export const planById = id => PLANS.find(p => p.id === id) || PLANS[0]

// Selos que o backoffice pode conceder
export const BADGES = {
  verificado: { label: 'Verificado', desc: 'Documento e dados conferidos pela equipe' },
  top: { label: 'Top Prestador', desc: 'Atendimento e avaliações acima da média' }
}

export const STATUS_PRO = {
  pendente: ['Em análise', 'coral'],
  aprovado: ['Aprovado', 'ok'],
  rejeitado: ['Precisa de ajustes', 'coral'],
  suspenso: ['Suspenso', 'indigo']
}

export const priceLabel = v => v === 0 ? 'Grátis' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
