# TÁ JUNTO — app (PWA)

Marketplace de serviços que conecta quem precisa de um serviço a profissionais autônomos. Começa em Cajamar (SP).

Versão **0.1 de demonstração**: roda inteira no navegador, com dados fictícios e sem servidor. Pode ser instalada no celular como app (PWA).

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 18 ou mais novo.

```powershell
npm install
npm run dev
```

Abra http://localhost:5173. Para ver como celular, use o modo de dispositivo do navegador (F12).

## Publicar no Netlify (grátis)

1. Suba esta pasta para um repositório no GitHub.
2. No Netlify: **Add new site → Import an existing project → GitHub** e escolha o repositório.
3. O `netlify.toml` já define tudo: build `npm run build`, pasta `dist`, e o redirecionamento das rotas.

## O que já tem

**Cliente**: boas-vindas e escolha de perfil · início com busca e categorias · busca por serviço/profissional · lista por categoria com filtros (perto, nota, preço, disponível hoje) · perfil do profissional com serviços, preços e avaliações · pedido de orçamento (direto ou aberto para a categoria) · meus pedidos com orçamentos recebidos e aceite · conversas · favoritos.

**Profissional**: painel de oportunidades (novas, enviadas, fechadas) · botão de disponibilidade · enviar/atualizar orçamento · área do profissional (serviços, perfil, avaliações).

**Demonstração ponta a ponta**: em *Conta → Usar como profissional* você troca de lado. Um pedido feito como cliente para o Rafael (ou aberto em Elétrica/Técnicos) aparece no painel dele; o orçamento que ele manda aparece para o cliente aceitar. Pedidos para outros profissionais recebem uma resposta automática de exemplo após alguns segundos. *Conta → Restaurar dados de exemplo* zera tudo.

## Contas, planos e backoffice (Firebase)

Login (e-mail/senha e Google), cadastro de cliente, cadastro de prestador em 5 etapas e backoffice usam o Firebase (projeto `app-ta-junto`, plano grátis Spark).

- **Regras de segurança**: o arquivo `firestore.rules` precisa ser colado em *Firebase → Firestore Database → Regras* e publicado. Sem isso, nada é gravado.
- **Quem é da equipe**: crie no Firestore a coleção `admins` com um documento cujo ID é o UID da sua conta (veja em *Authentication → Usuários*). O conteúdo pode ser `{ nome: "..." }`. Depois disso, `/admin` abre o backoffice.
- **Backoffice** (`/admin`): aprovar, pedir ajustes, suspender, dar os selos *Verificado* e *Top Prestador* e ativar o plano depois de confirmar o Pix.
- **Planos**: preços e regras ficam em `src/config/plans.js`. O pagamento ainda é manual (Pix), ativado pela equipe no backoffice.
- Pedidos de orçamento, orçamentos e conversas ficam no Firestore (`src/data/live.js`) e se atualizam em tempo real.

## Avisos no celular (push)

Quando chega pedido novo, orçamento, aceite ou mensagem, a outra pessoa recebe um aviso no celular, mesmo com o app fechado (no iPhone, só com o app adicionado à Tela de Início).

Como funciona: o app registra o aparelho em `pushTokens` e, depois de cada ação, chama a função `netlify/functions/notify.mjs`, que confere quem fez a ação e envia o aviso pelo Firebase Cloud Messaging (grátis).

Configuração (uma vez):
1. Firebase → Configurações do projeto → **Cloud Messaging** → Certificados push da Web → **Gerar par de chaves**. Copie a chave pública para `VAPID_KEY` em `src/push.js`.
2. Firebase → Configurações do projeto → **Contas de serviço** → **Gerar nova chave privada** (baixa um .json). **Não coloque esse arquivo no projeto.**
3. Netlify → o projeto → Configuração → **Environment variables** → adicione `FIREBASE_SERVICE_ACCOUNT` com o conteúdo inteiro do .json (marque como segredo).

## Termos e privacidade

Páginas em `/termos` e `/privacidade` (`src/pages/legal.jsx`). Dados da empresa, e-mail de contato e data ficam em `src/config/legal.js`. São modelos em linguagem simples: vale a revisão de um advogado quando o app crescer.

## Estrutura

```
src/
  data/mock.js         dados fictícios (categorias, profissionais, pedidos, conversas)
  store.jsx            estado do app (guardado no localStorage do aparelho)
  components/ui.jsx    logo, ícones, cartões, barra de abas
  pages/client.jsx     telas do cliente
  pages/pro.jsx        telas do profissional
  pages/shared.jsx     boas-vindas, conversas, conta
  styles.css           tokens da marca (cores, fontes) e estilos
public/icon.svg        ícone provisório do app (trocar pelo ícone final)
docs/identidade.html   apresentação da identidade visual
```

## Próximos passos sugeridos

- Trocar `public/icon.svg` pelo ícone final e gerar PNGs 192/512 para Android.
- Login e dados reais com um backend gratuito (ex.: Supabase, plano free), trocando `data/mock.js` e o `store.jsx`.
- Cadastro do profissional (onboarding), fotos de trabalhos e avaliações após o serviço.
- Landing page institucional.
