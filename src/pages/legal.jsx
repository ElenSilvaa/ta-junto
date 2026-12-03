import { Link } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { LEGAL } from '../config/legal'

// Modelos de Termos de uso e Política de privacidade (LGPD) em linguagem simples.
// Recomendado: revisão por um advogado antes de crescer.

const contato = () => LEGAL.email
  ? <a className="link" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
  : <b>pelo e-mail de contato que será informado aqui</b>
const quem = () => [LEGAL.empresa || LEGAL.responsavel, LEGAL.documento].filter(Boolean).join(', ')

function Doc({ title, children }) {
  return (
    <main className="screen no-tabs legal">
      <TopBar title={title} />
      <p className="hint">Última atualização: {LEGAL.atualizadoEm}</p>
      {children}
      <p className="hint" style={{ marginTop: 28 }}>Dúvidas? Fale com a gente {contato()}.</p>
    </main>
  )
}

export function Terms() {
  return (
    <Doc title="Termos de uso">
      <p>Estes termos explicam as regras para usar a {LEGAL.marca}, plataforma que conecta pessoas que precisam de um serviço (<b>clientes</b>) a profissionais autônomos (<b>prestadores</b>). A {LEGAL.marca} é operada por {quem()}, em {LEGAL.cidade}. Ao criar uma conta, você concorda com estes termos e com a <Link className="link" to="/privacidade">Política de privacidade</Link>.</p>

      <h2>1. O que a {LEGAL.marca} faz</h2>
      <p>Somos uma vitrine e um canal de conversa. Ajudamos clientes a encontrar prestadores, pedir orçamentos e combinar o serviço. <b>A {LEGAL.marca} não presta os serviços</b> anunciados, não é empregadora dos prestadores e não participa do pagamento do serviço, que é combinado diretamente entre cliente e prestador.</p>

      <h2>2. Sua conta</h2>
      <ul>
        <li>Você precisa ter 18 anos ou mais.</li>
        <li>As informações do cadastro devem ser verdadeiras e atualizadas.</li>
        <li>A conta é pessoal. Cuide da sua senha; o que for feito com ela é de sua responsabilidade.</li>
        <li>Você pode excluir sua conta quando quiser, em <b>Conta → Excluir minha conta</b>.</li>
      </ul>

      <h2>3. Para clientes</h2>
      <ul>
        <li>Usar a {LEGAL.marca} é gratuito para clientes.</li>
        <li>Descreva o pedido com honestidade e trate os prestadores com respeito.</li>
        <li>Antes de fechar, confira valor, prazo e o que está incluído. O acordo é entre você e o prestador.</li>
      </ul>

      <h2>4. Para prestadores</h2>
      <ul>
        <li>O perfil só aparece para clientes depois da análise da equipe. Podemos pedir ajustes, recusar ou suspender cadastros que descumpram estes termos.</li>
        <li>Você é responsável pelo serviço que presta, pelas licenças e registros exigidos para a sua profissão (por exemplo, conselhos profissionais), pelos impostos e pela qualidade do trabalho.</li>
        <li>Os selos (<i>Verificado</i>, <i>Top Prestador</i>) são concedidos pela equipe a seu critério e podem ser retirados.</li>
        <li>Os orçamentos enviados devem ser reais e cumpridos como combinado.</li>
      </ul>

      <h2>5. Planos dos prestadores</h2>
      <ul>
        <li>O plano Free é gratuito, com limite mensal de orçamentos. Os planos Pro e Premium são mensais e pagos por link de pagamento (Pix ou cartão).</li>
        <li>O plano pago é ativado pela equipe após a confirmação do pagamento e vale por 30 dias. Sem renovação, a conta volta para o Free.</li>
        <li>Você pode cancelar quando quiser, sem multa. Valores já pagos não são devolvidos de forma proporcional, salvo quando a lei exigir.</li>
        <li>Preços e benefícios podem mudar, com aviso prévio no app.</li>
      </ul>

      <h2>6. O que não é permitido</h2>
      <ul>
        <li>Enganar, ofender, ameaçar ou discriminar outras pessoas.</li>
        <li>Anunciar serviços ilegais ou que exijam habilitação que você não tem.</li>
        <li>Usar dados de outras pessoas fora do combinado do serviço.</li>
        <li>Criar contas falsas, enviar spam ou tentar burlar as regras e limites do app.</li>
      </ul>
      <p>Quem descumprir pode ter a conta suspensa ou excluída.</p>

      <h2>7. Responsabilidades</h2>
      <p>A {LEGAL.marca} se esforça para manter o app funcionando e seguro, mas não garante que ele estará sempre disponível nem se responsabiliza pela execução, qualidade, prazo ou pagamento dos serviços combinados entre usuários. Problemas com um serviço devem ser resolvidos entre as partes; você pode nos avisar para que a equipe avalie o perfil envolvido.</p>

      <h2>8. Mudanças nestes termos</h2>
      <p>Podemos atualizar estes termos. Quando a mudança for importante, avisaremos no app. Continuar usando depois do aviso significa que você concorda com a nova versão.</p>

      <h2>9. Lei e foro</h2>
      <p>Estes termos seguem as leis do Brasil, incluindo o Código de Defesa do Consumidor e a Lei Geral de Proteção de Dados (LGPD). Fica eleito o foro do domicílio do consumidor.</p>
    </Doc>
  )
}

export function Privacy() {
  return (
    <Doc title="Política de privacidade">
      <p>Esta política explica quais dados pessoais a {LEGAL.marca} coleta, por que coleta e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). O controlador dos dados é {quem()}, em {LEGAL.cidade}.</p>

      <h2>1. Dados que coletamos</h2>
      <ul>
        <li><b>Conta:</b> nome, e-mail e, se você entrar com o Google, a foto e o nome públicos da sua conta Google.</li>
        <li><b>Perfil de cliente:</b> bairro e, se você informar, celular/WhatsApp.</li>
        <li><b>Perfil de prestador:</b> nome, WhatsApp, bairro, raio de atendimento, categorias, descrição, serviços e preços, plano e selos.</li>
        <li><b>Documento do prestador:</b> CPF ou CNPJ, usado só para verificação.</li>
        <li><b>Uso do app:</b> pedidos de orçamento, orçamentos, mensagens trocadas, denúncias, bloqueios, favoritos e, se você ativar, o código do aparelho para receber avisos.</li>
      </ul>

      <h2>2. Para que usamos</h2>
      <ul>
        <li>Criar e manter sua conta e mostrar seu perfil (prestadores aprovados aparecem publicamente).</li>
        <li>Encaminhar pedidos aos prestadores da categoria e permitir orçamentos e conversas.</li>
        <li>Verificar a identidade dos prestadores e prevenir fraudes.</li>
        <li>Enviar avisos do app (pedido novo, orçamento, mensagem), se você permitir.</li>
        <li>Cumprir obrigações legais e atender pedidos de autoridades.</li>
      </ul>
      <p>Base legal: execução do contrato (para o app funcionar), legítimo interesse (segurança e prevenção a fraudes), consentimento (avisos no celular) e cumprimento de obrigação legal.</p>

      <h2>3. Quem vê seus dados</h2>
      <ul>
        <li><b>Outros usuários:</b> veem só o necessário. O prestador vê o primeiro nome e a inicial do cliente, o bairro e o pedido. O cliente vê o perfil público do prestador. Telefone, e-mail e documento não aparecem no app.</li>
        <li><b>Equipe {LEGAL.marca}:</b> acessa os cadastros para análise, suporte e segurança e, quando há denúncia, lê a conversa denunciada para tomar providências.</li>
        <li><b>Fornecedores:</b> usamos o Google Firebase (contas, banco de dados e avisos), o Netlify (hospedagem do app) e a InfinitePay (pagamento dos planos). Eles tratam os dados seguindo nossas instruções e podem armazená-los fora do Brasil, com proteções adequadas.</li>
        <li>Não vendemos seus dados.</li>
      </ul>

      <h2>4. Por quanto tempo guardamos</h2>
      <p>Enquanto sua conta existir. Ao excluir a conta, apagamos o perfil, o documento e os códigos de aviso, e seu nome é removido das conversas. Pedidos e mensagens já trocados podem continuar visíveis para a outra parte, sem seus dados de contato, e alguns registros podem ser mantidos pelo prazo exigido em lei.</p>

      <h2>5. Seus direitos</h2>
      <p>Você pode pedir confirmação de que tratamos seus dados, acesso, correção, anonimização, portabilidade, informação sobre compartilhamento, revogação do consentimento e exclusão. Muitas dessas ações você faz direto no app (editar dados, desativar avisos, <b>Conta → Excluir minha conta</b>). Para o resto, fale com a gente {contato()}. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>

      <h2>6. Segurança</h2>
      <p>Usamos conexão criptografada, login protegido e regras de acesso que impedem um usuário de ver os dados de outro. Nenhum sistema é 100% seguro; se houver um incidente relevante, avisaremos você e a ANPD.</p>

      <h2>7. Crianças</h2>
      <p>A {LEGAL.marca} é para maiores de 18 anos. Serviços para crianças (como babá e reforço escolar) são contratados pelos responsáveis.</p>

      <h2>8. Mudanças</h2>
      <p>Esta política pode ser atualizada. A data no topo mostra a versão em vigor, e mudanças importantes serão avisadas no app.</p>
    </Doc>
  )
}
