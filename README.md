# Lupa de contratos

Cole um contrato e a Lupa grifa as cláusulas que podem prejudicar quem assina, explicando em linguagem simples o que pedir para mudar.

## Como funciona

- **Páginas** (`public/`): início, ferramenta (`app/`), preços, entrar, criar conta, esqueci a senha, nova senha, confirmar e-mail, minha conta, contato, termos, privacidade e página de erro 404. Cabeçalho e rodapé vêm de `public/js/comum.js`; cores, letras e componentes, de `public/estilo.css`.
- **Contas** (`src/senha.js`, `src/sessao.js`): e-mail e senha (senha guardada com PBKDF2, nunca em texto) ou Google. A análise grátis só libera depois de confirmar o e-mail. Uma conta por e-mail (no Gmail, pontos e "+algo" não criam outra conta). Trocar a senha encerra as outras sessões. A pessoa exclui a própria conta em Minha conta.
- **E-mails** (`src/email.js`): confirmação e nova senha pelo Resend (grátis até 3.000 por mês).
- **Pagamento** (`src/pagamento.js`, preços em `src/produtos.js`): Mercado Pago. Avulsa e pacote por Pix, cartão ou boleto; plano mensal no cartão, cancelável em Minha conta. Os créditos só entram depois que o servidor confere o pagamento direto na API do Mercado Pago, e cada pagamento só conta uma vez.
- **Servidor** (`src/`, um Cloudflare Worker): faz o login, controla os créditos, confere o anti-robô e chama a IA. A chave da IA fica só aqui.
- **Leitura por partes** (`src/analise.js`): o contrato é cortado em partes de ~1 página, sempre entre cláusulas, e as partes são lidas ao mesmo tempo por um modelo pequeno. Uma checagem final lê o contrato inteiro procurando o que costuma escapar (foro, arbitragem, assinatura eletrônica, anexos, reajuste, vínculo de emprego, remissão errada). No fim, os resultados são juntados sem repetidos.
- **Cobrança**: a primeira análise de cada conta é grátis e mostra só os 3 pontos mais graves; os outros nunca saem do servidor. Se a análise falhar, o crédito volta.
- **LGPD**: o texto do contrato e a análise **não são salvos** nem escritos em log. O banco guarda só a conta (nome, e-mail, senha embaralhada, créditos), as compras e os registros de acesso (data, hora, IP), apagados sozinhos depois de 6 meses.

## Publicar no Cloudflare (grátis, funciona com repositório privado)

Dá para fazer tudo pelo navegador do celular.

1. **Crie uma conta** em dash.cloudflare.com.
2. **Crie o banco de dados**: menu *Storage & Databases* → *D1* → *Create* → nome `lupa`. Copie o **Database ID**.
3. **Cole o ID** no arquivo `wrangler.toml` do GitHub, no lugar de `COLE_AQUI_O_ID_DO_BANCO` (abra o arquivo no GitHub, toque no lápis, cole e salve).
4. **Conecte o GitHub**: *Workers & Pages* → *Create* → *Import a repository* → escolha este repositório. Em *Deploy command* coloque `npm run deploy`. Salve e espere publicar.
5. **Crie os segredos**: no Worker `lupa` → *Settings* → *Variables and Secrets* → *Add* → tipo **Secret**:
   - `SESSAO_SEGREDO`: um texto comprido e aleatório (uns 40 caracteres).
   - `ANTHROPIC_CHAVE` (API do Claude) e/ou `GEMINI_CHAVE` (API do Gemini **com faturamento ativado**: no plano grátis o Google usa os dados enviados). Escolha o principal em `IA_PROVEDOR` no `wrangler.toml` e, se quiser, o outro em `IA_RESERVA`, usado quando o principal falhar.
6. **Login com Google**: em console.cloud.google.com → *APIs e serviços* → *Credenciais* → *Criar ID do cliente OAuth* → tipo *Aplicativo da Web* → em *Origens JavaScript autorizadas* coloque o endereço do seu Worker (ex.: `https://lupa.SEU-USUARIO.workers.dev`). Copie o **ID do cliente** para `GOOGLE_CLIENT_ID` no `wrangler.toml`.
7. **Anti-robô (Turnstile)**: no painel da Cloudflare → *Turnstile* → *Add widget* → coloque o mesmo endereço. Copie a **Site Key** para `TURNSTILE_SITE_KEY` no `wrangler.toml` e crie o segredo `TURNSTILE_SEGREDO` com a **Secret Key**.

8. **E-mails (Resend)**: crie conta em resend.com, verifique seu domínio e crie uma API Key. Crie o segredo `RESEND_CHAVE` e preencha `EMAIL_REMETENTE` no `wrangler.toml` (ex.: `Lupa de contratos <nao-responda@seudominio.com.br>`). Sem isso, o site funciona, mas só quem entra com Google consegue usar a análise grátis.
9. **Pagamento (Mercado Pago)**: precisa de conta de pessoa maior de idade ou de CNPJ. Em mercadopago.com.br/developers → *Suas integrações* → *Criar aplicação*. **Primeiro use as credenciais de teste**: crie o segredo `MP_ACESSO` com o *Access Token* de teste e compre com os cartões de teste do Mercado Pago. Em *Webhooks*, coloque `https://SEU-ENDERECO/api/webhooks/mercadopago`, marque *Pagamentos* e *Planos e assinaturas*, e crie o segredo `MP_WEBHOOK_SEGREDO` com a *assinatura secreta*. Depois de testar tudo, troque para o Access Token de produção.

O ID do cliente do Google e a Site Key do Turnstile são públicos, por isso ficam no `wrangler.toml`. As chaves secretas ficam **só** no painel, nunca no código.

## Versão de teste dentro do Claude (sem custo de API)

Enquanto não há chave de API, os testes manuais rodam numa versão da Lupa publicada como artefato no Claude: a análise usa o Claude da conta de quem abre, sem servidor, login ou créditos.

```
node scripts/artefato.mjs   # gera dist/lupa-artefato.html
```

Antes de colar contratos de verdade, confira em claude.ai, nas configurações de privacidade, se o uso das conversas para melhorar os modelos está desligado, e peça para apagarem nomes, CPFs e endereços.

## Rodar no computador (para programar)

```
npm install
cp .dev.vars.example .dev.vars
npm run dev        # abre em http://localhost:8787, com login de teste e IA falsa
npm test           # testes da leitura por partes, senhas e pagamento
```

No computador, o e-mail não é enviado: o link de confirmação e o de nova senha aparecem na própria tela.

## Antes de lançar

Veja a lista "Antes de lançar" na nota *Termos e LGPD*: empresa aberta, provedor de IA que não treina com os dados, e-mail de privacidade, dados da empresa no rodapé (hoje entre colchetes) e revisão dos Termos e da Política por um advogado. Também: confirmar os preços em `src/produtos.js` (hoje provisórios) e testar o pagamento no modo de teste do Mercado Pago.
