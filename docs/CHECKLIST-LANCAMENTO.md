# Checklist de lançamento — TÁ JUNTO

Legenda: ✅ pronto · 🔴 obrigatório antes de abrir ao público · 🟡 importante, pode vir logo depois · ⚪ depois

Custo de tudo marcado como 🔴: **R$ 0** (exceto domínio próprio, que é opcional).

## Já pronto
- ✅ Identidade visual (cores, tipografia, lettering) e ícones para marketing
- ✅ App instalável no celular (PWA), publicado no Netlify
- ✅ Login com Google ou e-mail/senha, recuperação de senha
- ✅ Cadastro de cliente e de prestador (5 etapas, documento protegido)
- ✅ Planos Free / Pro / Premium com pagamento por link da InfinitePay
- ✅ Backoffice: aprovar, pedir ajustes, suspender, selos e ativação de plano
- ✅ Pedido de orçamento, orçamento, aceite e conversa em tempo real
- ✅ Avisos no celular, termos, privacidade, exclusão de conta e ícone final
- ✅ Regras de segurança com 29 testes automáticos (`npm run test:rules`)

## 🔴 Obrigatório antes de abrir ao público
1. ✅ **Termos de uso e Política de privacidade (LGPD)** — páginas prontas em `/termos` e `/privacidade`, com link no cadastro e na Conta. E-mail de contato: elensilvadesign@gmail.com. Vale revisão de um advogado quando crescer.
2. ✅ **Excluir minha conta** — em Conta → Excluir minha conta: pede a senha de novo, apaga perfil, documento e avisos, cancela pedidos abertos e tira o nome das conversas.
3. 🟠 **Avisos de pedido novo, orçamento, aceite e mensagem** — código pronto (push pelo Firebase + função no Netlify). **Falta configurar** a chave Web Push e a conta de serviço (passo a passo no README).
4. ✅ **Ícone final do app** — símbolo do aperto de mão em `marketing/logo`; ícones do app gerados com `node scripts/make-icons.mjs`.
5. **Tirar os perfis de exemplo** — antes disso, aprovar os primeiros prestadores reais (meta: 10 a 20 em Cajamar, em categorias diferentes).
6. ✅ **Denunciar e bloquear** — botão para o cliente ou o prestador denunciar uma conversa ou perfil, e a denúncia aparecer no backoffice.
7. **Teste fechado (beta)** — 5 prestadores e 5 clientes reais usando por 1 a 2 semanas, com um grupo de WhatsApp para coletar problemas.

## 🟡 Logo depois do lançamento
8. **Avaliações** — o cliente avalia o prestador depois do serviço fechado (nota + comentário). É o que gera confiança.
9. ✅ **Fotos** — foto de perfil e portfólio do prestador (Cloudinary, plano grátis), com limite por plano.
10. **Prévia ao compartilhar** — imagem e texto que aparecem quando o link é enviado no WhatsApp/Instagram.
11. **Página institucional (landing page)** — apresentação, como funciona, categorias, cadastro de interessados.
12. **Avisos de erro** — registrar erros que acontecem no celular dos usuários para corrigirmos rápido.
13. **Backup** — exportação periódica do banco (manual no plano grátis).

## ⚪ Mais para frente
14. Domínio próprio (ex.: tajunto.com.br, cerca de R$ 40 por ano) — **comprar depois de vender os 5 primeiros planos**, junto com a mudança da hospedagem para o Firebase Hosting (grátis e sem o selo do Netlify)
15. MEI/CNPJ e atualização dos termos com os dados da empresa
16. Pagamento com ativação automática do plano
17. Busca por distância real (localização do cliente)
18. Publicação na Play Store
19. **Cadastrar categorias pelo backoffice** — criar, renomear, escolher ícone e grupo, ativar/desativar, sem precisar mexer no código (as categorias passam a ficar no banco; a bolinha de "nova" e os ícones de marketing continuam automáticos).
