# Como ligar o Stripe na Lupa

Guia para fazer sozinho, pelo celular, sem precisar mexer em código. O site já está pronto para o Stripe: falta só criar a conta e colar duas chaves no Cloudflare.

Tempo: uns 30 minutos, mais o tempo que o Stripe levar para aprovar a conta.

---

## Antes de começar

- **Quem abre a conta.** O Stripe só aceita menor de 18 anos com um adulto responsável. O mais simples é a conta ficar no nome do adulto (pai, mãe ou responsável), com o CPF e a conta bancária dele. O dinheiro das vendas cai nessa conta.
- **Tipo de conta.** Escolha **Pessoa física** (Individual). Não precisa de CNPJ.
- **O que ter em mãos:** CPF, data de nascimento, endereço, celular e os dados da conta bancária do adulto (banco, agência e conta, no nome e no CPF dele).
- **Use o navegador do celular**, não o app. Abra **dashboard.stripe.com** no Chrome. O app do Stripe serve para ver as vendas, mas as chaves e os webhooks aparecem melhor no site. Se ficar apertado, no menu do Chrome marque **Versão para computador**.

---

## Passo 1: criar a conta

1. Entre em **dashboard.stripe.com/register** e crie a conta com o e-mail do adulto, ou com o seu se ele deixar.
2. País: **Brasil**.
3. Quando pedir para **ativar pagamentos**, preencha:
   - Tipo de empresa: **Pessoa física**.
   - Ramo: software ou serviços online.
   - Site: `https://lupa.lupacontratos.workers.dev`
   - Descrição: "Site que lê contratos e aponta cláusulas de risco. Vende análises avulsas, pacotes e um plano mensal."
   - Nome que aparece na fatura do cartão: **LUPA CONTRATOS**
   - Dados pessoais e bancários do adulto.
4. Envie e espere a aprovação. Dá para fazer os passos 2 a 5 em **modo de teste** enquanto isso.

---

## Passo 2: ativar Pix e boleto

1. Vá em **Configurações** (engrenagem), depois **Pagamentos**, depois **Formas de pagamento**.
2. Ative **Cartões**, **Boleto** e **Pix**.
   - O Pix no Stripe Brasil pode estar disponível só por convite. Se não aparecer, siga só com cartão e boleto. O site funciona igual, e o Pix aparece sozinho quando for liberado.
3. Não precisa mudar nada no site: a página de pagamento mostra as formas que estiverem ligadas aqui.

---

## Passo 3: pegar a chave secreta

1. Ligue o **Modo de teste** (botão no topo). Faça tudo em teste primeiro.
2. Abra **Desenvolvedores** (ou **Workbench**), aba **Chaves de API**.
3. Copie a **Chave secreta**. Em teste ela começa com `sk_test_`. A real começa com `sk_live_`.
   - Não mande essa chave para ninguém, nem em print. Quem tem ela pode mexer no seu dinheiro.

---

## Passo 4: criar o webhook

O webhook é o aviso que o Stripe manda para o site quando alguém paga. Sem ele, a pessoa paga e as análises não entram na conta dela.

1. Em **Desenvolvedores** (ou **Workbench**), abra a aba **Webhooks**.
2. Toque em **Adicionar destino** (ou **Criar destino** / **Adicionar endpoint**).
3. Escolha eventos **da sua conta** (não de contas conectadas).
4. Se perguntar o formato do evento, escolha **Snapshot** (o completo), não "thin".
5. Marque estes 5 eventos (dá para buscar pelo nome):
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `invoice.paid`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
6. Tipo de destino: **Endpoint de webhook**. Endereço:
   ```
   https://lupa.lupacontratos.workers.dev/api/webhooks/stripe
   ```
7. Crie. Na página do destino, toque em **Revelar** no **Segredo de assinatura** e copie. Ele começa com `whsec_`.

---

## Passo 5: colar as chaves no Cloudflare

1. Abra **dash.cloudflare.com**, depois **Workers & Pages**, depois **lupa**.
2. Aba **Settings** (Configurações), depois **Variables and Secrets**.
3. Toque em **Add**, escolha o tipo **Secret** e crie as duas:

   | Nome | Valor |
   |---|---|
   | `STRIPE_CHAVE` | a chave do passo 3 (`sk_test_...`) |
   | `STRIPE_WEBHOOK_SEGREDO` | o segredo do passo 4 (`whsec_...`) |

4. Toque em **Deploy** (ou **Save and deploy**).

Os nomes têm que estar escritos exatamente assim, com letra maiúscula e sublinhado.

---

## Passo 6: testar

1. Abra o site, entre na sua conta e vá em **Preços**.
2. O aviso "Os pagamentos ainda estão sendo configurados" deve ter sumido.
3. Toque em **comprar a análise avulsa**. Deve abrir a página do Stripe.
4. Pague com o cartão de teste:
   - Número: `4242 4242 4242 4242`
   - Validade: qualquer data futura (ex.: 12/30)
   - CVC: qualquer 3 números (ex.: 123)
5. Depois de pagar, você volta para **Minha conta**. Em alguns segundos o saldo deve mostrar a análise comprada, e a compra aparece em **Compras**.
6. Teste também o **plano mensal** e depois **cancele** em Minha conta, para ver se cancela certo.

Se o saldo não mudar:
- No Stripe, abra o webhook do passo 4 e veja as **entregas**. Se tiver erro **401**, o `STRIPE_WEBHOOK_SEGREDO` está errado (copie de novo, sem espaço no fim).
- Se tiver erro **500**, confira se a `STRIPE_CHAVE` é do mesmo modo (teste ou real) do webhook.
- Se nem aparecer entrega, confira o endereço do webhook e os 5 eventos.

---

## Passo 7: ligar de verdade

Só quando o teste funcionar e a conta estiver aprovada:

1. No Stripe, **desligue o Modo de teste**.
2. Repita o **passo 3** e copie a chave **real** (`sk_live_...`).
3. Repita o **passo 4** no modo real: o webhook de teste não vale para o real. Copie o novo `whsec_...`.
4. No Cloudflare, edite as duas secrets com os valores reais e faça deploy de novo.
5. Faça uma compra real da análise avulsa (R$ 19,90) com o seu cartão ou Pix e confira se entrou. Se quiser, devolva o valor depois pelo Stripe, em **Pagamentos**, **Reembolsar**.

---

## Depois que estiver funcionando

- **Avisar quem quis comprar.** No Cloudflare, em **D1**, **lupa**, **Console**, rode:
  ```sql
  SELECT i.quando, i.produto, u.email FROM interesse i LEFT JOIN usuarios u ON u.id = i.usuario_id ORDER BY i.id DESC;
  ```
  São as pessoas que clicaram num plano enquanto o pagamento estava fechado. Mande uma mensagem curta para cada uma avisando que abriu.
- **Ver as vendas:** pelo app do Stripe.
- **Mensagens do formulário de contato:**
  ```sql
  SELECT quando, assunto, email, texto FROM mensagens ORDER BY id DESC;
  ```
- **Opiniões de quem testou:**
  ```sql
  SELECT quando, ajudou, comentario FROM opinioes ORDER BY id DESC;
  ```
- **Imposto.** O dinheiro entra no CPF do adulto. Quando as vendas crescerem, vale ver com um contador a melhor forma de declarar.

---

## Como o site usa o Stripe (para quem for mexer no código)

- O código fica em `src/stripe.js`. Se `STRIPE_CHAVE` existir, o site usa o Stripe. Se não existir, mas `MP_ACESSO` (Mercado Pago) existir, usa o Mercado Pago. Sem nenhum dos dois, os pagamentos ficam desligados e os cliques nos planos são guardados na tabela `interesse`.
- Cada aviso do Stripe é conferido pela assinatura (`STRIPE_WEBHOOK_SEGREDO`), e o evento é buscado de novo na API do Stripe antes de liberar análises. Um pagamento nunca libera créditos duas vezes.
- Cancelar o plano mensal cancela no fim do mês já pago, sem nova cobrança.
