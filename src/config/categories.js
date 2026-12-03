// Categorias de serviço da TÁ JUNTO, organizadas em grupos.
// Para criar uma categoria: adicione aqui (id sem acento, nome, ícone do Lucide e grupo).
// Coloque também  novaDesde: 'AAAA-MM-DD'  (o dia em que entrou): a categoria ganha a bolinha
// coral de "nova" por 30 dias e depois ela some sozinha.
// Não mude o "id" de uma categoria que já tem prestadores: é ele que fica gravado no banco.
// Depois rode `node scripts/export-icons.mjs` para gerar os ícones de marketing.

export const GROUPS = [
  { id: 'casa', name: 'Casa e reformas' },
  { id: 'limpeza', name: 'Limpeza e jardim' },
  { id: 'cuidados', name: 'Cuidado e saúde' },
  { id: 'pets', name: 'Pets' },
  { id: 'beleza', name: 'Beleza' },
  { id: 'aulas', name: 'Aulas' },
  { id: 'eventos', name: 'Festas e eventos' },
  { id: 'veiculos', name: 'Veículos' },
  { id: 'tecnologia', name: 'Tecnologia' },
  { id: 'profissionais', name: 'Serviços profissionais' }
]

export const CATEGORIES = [
  // Casa e reformas
  { id: 'eletrica', name: 'Eletricista', icon: 'Zap', group: 'casa' },
  { id: 'encanamento', name: 'Encanador', icon: 'Droplet', group: 'casa' },
  { id: 'pedreiro', name: 'Pedreiro', icon: 'HardHat', group: 'casa' },
  { id: 'pintor', name: 'Pintor', icon: 'Paintbrush', group: 'casa' },
  { id: 'marceneiro', name: 'Marceneiro', icon: 'Hammer', group: 'casa' },
  { id: 'montador', name: 'Montador de móveis', icon: 'Sofa', group: 'casa' },
  { id: 'chaveiro', name: 'Chaveiro', icon: 'KeyRound', group: 'casa' },
  { id: 'vidraceiro', name: 'Vidraceiro', icon: 'Frame', group: 'casa' },
  { id: 'serralheiro', name: 'Serralheiro', icon: 'Fence', group: 'casa' },
  { id: 'ar-condicionado', name: 'Ar-condicionado', icon: 'AirVent', group: 'casa' },
  { id: 'eletrodomesticos', name: 'Eletrodomésticos', icon: 'WashingMachine', group: 'casa' },
  { id: 'dedetizacao', name: 'Dedetizador', icon: 'Bug', group: 'casa' },
  { id: 'mudancas', name: 'Mudanças e fretes', icon: 'Truck', group: 'casa' },

  // Limpeza e jardim
  { id: 'limpeza', name: 'Diarista e limpeza', icon: 'Sparkles', group: 'limpeza' },
  { id: 'jardinagem', name: 'Jardineiro', icon: 'Leaf', group: 'limpeza' },
  { id: 'piscina', name: 'Piscineiro', icon: 'Waves', group: 'limpeza' },

  // Cuidado e saúde
  { id: 'baba', name: 'Babá', icon: 'Baby', group: 'cuidados' },
  { id: 'cuidador-idosos', name: 'Cuidador de idosos', icon: 'HeartHandshake', group: 'cuidados' },
  { id: 'enfermagem', name: 'Enfermagem', icon: 'Stethoscope', group: 'cuidados' },
  { id: 'fisioterapia', name: 'Fisioterapia', icon: 'Activity', group: 'cuidados' },
  { id: 'massagem', name: 'Massagista', icon: 'Hand', group: 'cuidados' },
  { id: 'personal', name: 'Personal trainer', icon: 'Dumbbell', group: 'cuidados' },
  { id: 'nutricao', name: 'Nutricionista', icon: 'Apple', group: 'cuidados' },
  { id: 'psicologia', name: 'Psicólogo', icon: 'Brain', group: 'cuidados' },

  // Pets
  { id: 'petsitter', name: 'Pet sitter', icon: 'PawPrint', group: 'pets' },
  { id: 'passeador', name: 'Passeador de cães', icon: 'Dog', group: 'pets' },
  { id: 'banho-tosa', name: 'Banho e tosa', icon: 'Bath', group: 'pets' },
  { id: 'adestrador', name: 'Adestrador', icon: 'Bone', group: 'pets' },

  // Beleza
  { id: 'beleza', name: 'Manicure e estética', icon: 'Gem', group: 'beleza' },
  { id: 'cabeleireiro', name: 'Cabeleireiro', icon: 'Scissors', group: 'beleza' },
  { id: 'barbeiro', name: 'Barbeiro', icon: 'Armchair', group: 'beleza' },
  { id: 'maquiagem', name: 'Maquiagem', icon: 'Brush', group: 'beleza' },

  // Aulas
  { id: 'aulas', name: 'Aulas particulares', icon: 'BookOpen', group: 'aulas' },
  { id: 'reforco', name: 'Reforço escolar', icon: 'GraduationCap', group: 'aulas' },
  { id: 'idiomas', name: 'Aulas de idiomas', icon: 'Languages', group: 'aulas' },
  { id: 'musica', name: 'Aulas de música', icon: 'Music', group: 'aulas' },

  // Festas e eventos
  { id: 'fotografia', name: 'Fotógrafo', icon: 'Camera', group: 'eventos' },
  { id: 'videomaker', name: 'Videomaker', icon: 'Clapperboard', group: 'eventos' },
  { id: 'buffet', name: 'Buffet e doces', icon: 'CakeSlice', group: 'eventos' },
  { id: 'decoracao', name: 'Decoração de festas', icon: 'PartyPopper', group: 'eventos' },
  { id: 'dj', name: 'DJ e som', icon: 'Speaker', group: 'eventos' },
  { id: 'garcom', name: 'Garçom e copeiro', icon: 'UtensilsCrossed', group: 'eventos' },

  // Veículos
  { id: 'lavagem', name: 'Lava rápido', icon: 'Car', group: 'veiculos' },
  { id: 'mecanico', name: 'Mecânico', icon: 'Wrench', group: 'veiculos' },

  // Tecnologia
  { id: 'tecnicos', name: 'Informática', icon: 'Laptop', group: 'tecnologia' },
  { id: 'eletronicos', name: 'Celular e eletrônicos', icon: 'Smartphone', group: 'tecnologia' },

  // Serviços profissionais
  { id: 'design', name: 'Design', icon: 'PenTool', group: 'profissionais' },
  { id: 'impressao', name: 'Impressão e gráfica', icon: 'Printer', group: 'profissionais' },
  { id: 'papelaria', name: 'Papelaria personalizada', icon: 'Gift', group: 'profissionais' },
  { id: 'marketing', name: 'Marketing digital', icon: 'Megaphone', group: 'profissionais' },
  { id: 'contabilidade', name: 'Contabilidade', icon: 'Calculator', group: 'profissionais' },
  { id: 'consultoria', name: 'Consultoria', icon: 'Briefcase', group: 'profissionais' },
  { id: 'imoveis', name: 'Imobiliária e corretor', icon: 'Building2', group: 'profissionais' },
  { id: 'advocacia', name: 'Advocacia', icon: 'Scale', group: 'profissionais' },
  { id: 'costura', name: 'Costureira', icon: 'Shirt', group: 'profissionais' },

  { id: 'outros', name: 'Outros', icon: 'LayoutGrid', group: 'outros' }
]

// Categoria nova = adicionada há menos de 30 dias (campo novaDesde)
const NEW_DAYS = 30
export const isNewCategory = c => {
  if (!c?.novaDesde) return false
  const since = new Date(c.novaDesde + 'T00:00:00')
  return Date.now() - since.getTime() < NEW_DAYS * 864e5
}
export const catClass = c => `cat${isNewCategory(c) ? ' is-new' : ''}`

// As 8 que aparecem na tela inicial
export const POPULAR = ['eletrica', 'encanamento', 'limpeza', 'pedreiro', 'baba', 'petsitter', 'beleza', 'aulas']

// Categorias agrupadas, na ordem dos grupos (o "Outros" vai no fim)
export const byGroup = list => [
  ...GROUPS.map(g => ({ ...g, items: list.filter(c => c.group === g.id) })).filter(g => g.items.length),
  ...(list.some(c => c.group === 'outros') ? [{ id: 'outros', name: 'Outros', items: list.filter(c => c.group === 'outros') }] : [])
]
