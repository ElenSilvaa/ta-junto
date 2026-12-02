// Dados de exemplo (fictícios) usados enquanto não há backend.
// Para ligar num banco de verdade depois, basta trocar a origem destes dados no store.

export const CATEGORIES = [
  { id: 'eletrica', name: 'Elétrica', icon: 'Zap' },
  { id: 'encanamento', name: 'Encanamento', icon: 'Droplet' },
  { id: 'limpeza', name: 'Limpeza', icon: 'Sparkles' },
  { id: 'beleza', name: 'Beleza', icon: 'Scissors' },
  { id: 'aulas', name: 'Aulas', icon: 'BookOpen' },
  { id: 'jardinagem', name: 'Jardinagem', icon: 'Leaf' },
  { id: 'fotografia', name: 'Fotografia', icon: 'Camera' },
  { id: 'design', name: 'Design', icon: 'PenTool' },
  { id: 'tecnicos', name: 'Técnicos', icon: 'Wrench' },
  { id: 'contabilidade', name: 'Contabilidade', icon: 'Calculator' },
  { id: 'consultoria', name: 'Consultoria', icon: 'Briefcase' },
  { id: 'outros', name: 'Outros', icon: 'LayoutGrid' }
]

const C = { in: '#302B78', co: '#FF633F', gr: '#3E7B5B', pu: '#6B4FA3', bl: '#2F6FB2' }

export const PROS = [
  {
    id: 'rafael', name: 'Rafael Moreira', initials: 'RM', color: C.in,
    categoryIds: ['eletrica', 'tecnicos'], headline: 'Eletricista residencial e predial',
    rating: 4.9, reviews: 87, distanceKm: 1.2, bairro: 'Jordanésia', priceFrom: 80,
    responseTime: 'Responde em ~15 min', verified: true, available: 'Hoje',
    bio: 'Há 12 anos fazendo instalações, trocas de disjuntor, chuveiro e quadros de energia. Atendo Cajamar e região com garantia de 90 dias no serviço.',
    services: [
      { name: 'Troca de chuveiro', price: 80 },
      { name: 'Instalação de tomada ou interruptor', price: 45 },
      { name: 'Troca de disjuntor', price: 90 },
      { name: 'Visita técnica e diagnóstico', price: 60 }
    ],
    reviewsList: [
      { author: 'Cláudia R.', rating: 5, text: 'Chegou no horário, resolveu rápido e deixou tudo limpo.' },
      { author: 'Paulo T.', rating: 5, text: 'Explicou o problema do quadro com calma. Recomendo.' }
    ]
  },
  {
    id: 'juliana', name: 'Juliana Souza', initials: 'JS', color: C.co, categoryIds: ['limpeza'],
    headline: 'Diarista e limpeza pós-obra', rating: 4.8, reviews: 132, distanceKm: 2.0,
    bairro: 'Polvilho', priceFrom: 150, responseTime: 'Responde em ~30 min', verified: true, available: 'Amanhã',
    bio: 'Limpeza completa de casas e apartamentos, passadoria e limpeza pós-obra. Levo meus próprios produtos se precisar.',
    services: [
      { name: 'Diária (até 8h)', price: 180 },
      { name: 'Meia diária (4h)', price: 110 },
      { name: 'Limpeza pós-obra', price: 350 }
    ],
    reviewsList: [
      { author: 'Fernanda L.', rating: 5, text: 'Caprichosa demais, minha casa nunca ficou tão limpa.' },
      { author: 'Marcos V.', rating: 4, text: 'Ótimo trabalho, só atrasou uns minutinhos.' }
    ]
  },
  {
    id: 'andre', name: 'André Lima', initials: 'AL', color: C.gr, categoryIds: ['encanamento'],
    headline: 'Encanador, vazamentos e desentupimento', rating: 4.7, reviews: 54, distanceKm: 3.4,
    bairro: 'Centro', priceFrom: 70, responseTime: 'Responde em ~1 h', verified: true, available: 'Hoje',
    bio: 'Caça-vazamento, troca de registro, instalação de pia e desentupimento sem quebrar parede quando possível.',
    services: [
      { name: 'Desentupimento de pia', price: 90 },
      { name: 'Troca de registro', price: 120 },
      { name: 'Detecção de vazamento', price: 150 }
    ],
    reviewsList: [{ author: 'Lúcia M.', rating: 5, text: 'Achou o vazamento em 20 minutos. Salvou meu mês!' }]
  },
  {
    id: 'bianca', name: 'Bianca Ferreira', initials: 'BF', color: C.pu, categoryIds: ['beleza'],
    headline: 'Manicure e designer de sobrancelha', rating: 5.0, reviews: 61, distanceKm: 1.8,
    bairro: 'Portais', priceFrom: 35, responseTime: 'Responde em ~20 min', verified: false, available: 'Hoje',
    bio: 'Atendimento a domicílio com material esterilizado. Pé e mão, alongamento em gel e design de sobrancelha.',
    services: [
      { name: 'Pé e mão', price: 55 },
      { name: 'Alongamento em gel', price: 120 },
      { name: 'Design de sobrancelha', price: 35 }
    ],
    reviewsList: [{ author: 'Tati S.', rating: 5, text: 'Super atenciosa, unhas perfeitas por semanas.' }]
  },
  {
    id: 'carlos', name: 'Carlos Henrique', initials: 'CH', color: C.bl, categoryIds: ['aulas'],
    headline: 'Professor de matemática e física', rating: 4.9, reviews: 38, distanceKm: 4.1,
    bairro: 'Panorama', priceFrom: 60, responseTime: 'Responde em ~2 h', verified: true, available: 'Esta semana',
    bio: 'Aulas particulares para ensino fundamental, médio e vestibular. Presencial ou online.',
    services: [
      { name: 'Aula individual (1h)', price: 60 },
      { name: 'Pacote 4 aulas', price: 220 }
    ],
    reviewsList: [{ author: 'Rita P.', rating: 5, text: 'Meu filho passou de 4 para 8 em física.' }]
  },
  {
    id: 'sergio', name: 'Sérgio Alves', initials: 'SA', color: C.gr, categoryIds: ['jardinagem'],
    headline: 'Jardinagem e paisagismo', rating: 4.6, reviews: 29, distanceKm: 5.0,
    bairro: 'Ponunduva', priceFrom: 90, responseTime: 'Responde em ~3 h', verified: false, available: 'Esta semana',
    bio: 'Corte de grama, poda, plantio e manutenção mensal de jardins.',
    services: [
      { name: 'Corte de grama (até 100 m²)', price: 90 },
      { name: 'Manutenção mensal', price: 250 }
    ],
    reviewsList: [{ author: 'Jorge A.', rating: 4, text: 'Jardim ficou lindo, preço justo.' }]
  },
  {
    id: 'larissa', name: 'Larissa Prado', initials: 'LP', color: C.co, categoryIds: ['fotografia', 'design'],
    headline: 'Fotógrafa de eventos e produtos', rating: 4.9, reviews: 47, distanceKm: 2.7,
    bairro: 'Jordanésia', priceFrom: 250, responseTime: 'Responde em ~1 h', verified: true, available: 'Esta semana',
    bio: 'Aniversários, ensaios e fotos de produto para lojas e redes sociais. Entrega em até 7 dias.',
    services: [
      { name: 'Ensaio (1h, 30 fotos)', price: 250 },
      { name: 'Evento (4h)', price: 800 },
      { name: 'Fotos de produto (10 itens)', price: 300 }
    ],
    reviewsList: [{ author: 'Débora C.', rating: 5, text: 'Fotos lindas do aniversário da minha filha.' }]
  },
  {
    id: 'vitor', name: 'Vitor Nunes', initials: 'VN', color: C.in, categoryIds: ['tecnicos'],
    headline: 'Técnico de celular e computador', rating: 4.7, reviews: 73, distanceKm: 1.5,
    bairro: 'Centro', priceFrom: 50, responseTime: 'Responde em ~40 min', verified: true, available: 'Hoje',
    bio: 'Formatação, troca de tela, limpeza e configuração de rede em casa.',
    services: [
      { name: 'Formatação com backup', price: 120 },
      { name: 'Configuração de Wi-Fi', price: 70 }
    ],
    reviewsList: [{ author: 'Ana B.', rating: 5, text: 'Notebook voltou voando.' }]
  },
  {
    id: 'renata', name: 'Renata Dias', initials: 'RD', color: C.pu, categoryIds: ['contabilidade', 'consultoria'],
    headline: 'Contadora para MEI e autônomos', rating: 4.8, reviews: 22, distanceKm: 3.0,
    bairro: 'Polvilho', priceFrom: 120, responseTime: 'Responde em ~2 h', verified: true, available: 'Esta semana',
    bio: 'Abertura de MEI, declaração anual, imposto de renda e organização financeira para quem trabalha por conta.',
    services: [
      { name: 'Abertura de MEI', price: 120 },
      { name: 'Declaração de IR', price: 180 }
    ],
    reviewsList: [{ author: 'Gustavo F.', rating: 5, text: 'Resolveu meu MEI em um dia.' }]
  }
]

// O profissional "logado" na demonstração do lado profissional
export const ME_PRO = 'rafael'
export const ME_CLIENT = { name: 'Marina Alves', initials: 'MA', bairro: 'Jordanésia' }

const minsAgo = m => Date.now() - m * 60000

// Pedidos já existentes: alguns da Marina (cliente da demo), outros de clientes que viram oportunidades para o Rafael
export const SEED_REQUESTS = [
  {
    id: 'r1', mine: true, clientName: 'Marina Alves', categoryId: 'limpeza', proId: 'juliana',
    title: 'Faxina completa no apartamento', description: 'Apartamento de 2 quartos, incluir janelas.',
    when: 'Sábado de manhã', bairro: 'Jordanésia', createdAt: minsAgo(60 * 26), status: 'orcado',
    quotes: [{ id: 'q1', proId: 'juliana', value: 180, message: 'Consigo sábado às 8h, levo os produtos.', createdAt: minsAgo(60 * 25) }]
  },
  {
    id: 'o1', mine: false, clientName: 'Pedro H.', categoryId: 'eletrica', proId: null,
    title: 'Troca de chuveiro', description: 'Chuveiro queimou, já comprei um novo de 220V.',
    when: 'Hoje à tarde', bairro: 'Jardim Bela Vista', createdAt: minsAgo(12), status: 'aberto', quotes: []
  },
  {
    id: 'o2', mine: false, clientName: 'Sônia R.', categoryId: 'eletrica', proId: null,
    title: 'Instalar 4 tomadas na cozinha', description: 'Cozinha reformada, fiação já passada.',
    when: 'Esta semana, flexível', bairro: 'Polvilho', createdAt: minsAgo(95), status: 'aberto', quotes: []
  },
  {
    id: 'o3', mine: false, clientName: 'Loja Bom Preço', categoryId: 'eletrica', proId: 'rafael',
    title: 'Revisão do quadro de energia', description: 'Disjuntor desarmando quando liga o ar-condicionado.',
    when: 'Amanhã', bairro: 'Centro', createdAt: minsAgo(240), status: 'aberto', quotes: []
  }
]

export const SEED_CONVERSATIONS = [
  {
    id: 'c1', proId: 'juliana', clientName: 'Marina Alves',
    messages: [
      { from: 'cliente', text: 'Oi Juliana! Você leva escada para limpar as janelas?', at: minsAgo(60 * 25) },
      { from: 'profissional', text: 'Oi Marina! Levo sim, sem custo extra 😊', at: minsAgo(60 * 24) }
    ]
  },
  {
    id: 'c2', proId: 'rafael', clientName: 'Loja Bom Preço',
    messages: [
      { from: 'cliente', text: 'Bom dia, consegue passar amanhã cedo?', at: minsAgo(230) }
    ]
  }
]
