# Como ligar a Kiwify na Lupa

O site já está pronto para a Kiwify. Você só cria os produtos lá, cria um webhook e cola os links e o token no Cloudflare. Dá para fazer tudo pelo celular.

Como funciona: a pessoa clica num plano na Lupa, o site avisa para ela usar o mesmo e-mail da conta, e ela paga na página da Kiwify. A Kiwify avisa o site, e as análises entram na conta que tem aquele e-mail. Se ainda não existir conta com esse e-mail, as análises ficam guardadas e entram quando a pessoa criar a conta.

Sobre o saque: a Kiwify guarda o dinheiro das vendas na sua conta de lá e só deixa sacar depois de verificar a identidade de quem é dono da conta. Leia os termos da Kiwify sobre idade e verificação antes de vender, para o dinheiro não ficar travado. O jeito mais seguro é a conta estar no nome de um adulto responsável.

---

## Passo 1: criar os 3 produtos

Na Kiwify, vá em **Produtos** e depois **Criar produto**. Crie um para cada plano. O nome importa: o site reconhece o plano pelo nome.

| Nome do produto (use exatamente assim) | Preço | Tipo de cobrança |
|---|---|---|
| Lupa - Análise avulsa | R$ 19,90 | Pagamento único |
| Lupa - Pacote com 5 análises | R$ 69,90 | Pagamento único |
| Lupa - Plano mensal | R$ 39,90 | Assinatura, cobrança mensal |

Em cada produto:
- **Tipo / entrega:** escolha a opção de entrega por **link externo** (ou "outro"), não área de membros. O link de acesso é `https://lupa.lupacontratos.workers.dev/conta/`.
- **Formas de pagamento:** deixe Pix e cartão ligados. Boleto pode ficar também.
- **Página de obrigado (se tiver a opção):** `https://lupa.lupacontratos.workers.dev/conta/?pagamento=aprovado`
- **Descrição curta:** "Análise de contrato pela Lupa: mostra as cláusulas que podem te prejudicar e o que pedir para mudar. As análises entram na sua conta da Lupa que usa o mesmo e-mail desta compra."

Não precisa criar os três de uma vez. Plano sem produto continua aparecendo como "em breve" no site.

---

## Passo 2: copiar o link de pagamento de cada produto

Em cada produto, abra **Checkout** (ou **Links**) e copie o link de pagamento. Ele é parecido com `https://pay.kiwify.com.br/AbC123`.

Anote qual link é de qual produto.

---

## Passo 3: criar o webhook

1. No menu da Kiwify, abra **Apps** e depois **Webhooks**.
2. Toque em **Criar webhook**.
3. Nome: `Lupa`.
4. URL:
   ```
   https://lupa.lupacontratos.workers.dev/api/webhooks/kiwify
   ```
5. Produtos: marque os 3 produtos da Lupa (ou "todos").
6. Eventos: marque **compra aprovada**, **compra reembolsada**, **chargeback**, **assinatura renovada** e **assinatura cancelada**. Se não souber, marque todos: o site ignora o que não usa.
7. Copie o **Token** que aparece e salve.

---

## Passo 4: colar no Cloudflare

1. Abra **dash.cloudflare.com**, depois **Workers & Pages**, depois **lupa**.
2. **Settings**, depois **Variables and Secrets**.
3. Toque em **Add**. Escolha o tipo **Secret** para todos (assim o deploy não apaga) e crie:

   | Nome | Valor |
   |---|---|
   | `KIWIFY_TOKEN` | o token do passo 3 |
   | `KIWIFY_LINK_AVULSA` | link de pagamento da análise avulsa |
   | `KIWIFY_LINK_PACOTE` | link de pagamento do pacote |
   | `KIWIFY_LINK_MENSAL` | link de pagamento do plano mensal |

4. Salve e faça **Deploy**.

Os nomes têm que estar exatamente assim, com letra maiúscula e sublinhado.

---

## Passo 5: testar

1. Abra o site, entre na sua conta e vá em **Preços**. O aviso de "pagamentos sendo configurados" deve ter sumido.
2. Toque em um plano. Deve aparecer o aviso "Use o mesmo e-mail no pagamento" e o botão **Ir para o pagamento**, que abre a Kiwify.
3. Na Kiwify, abra o webhook e use **Testar webhook** (se existir). Se aparecer resposta **200**, está tudo certo. Se aparecer **401**, o `KIWIFY_TOKEN` está errado: copie de novo, sem espaço no fim.
4. O teste de verdade: compre a análise avulsa por Pix com o mesmo e-mail da sua conta. Em alguns minutos ela aparece em **Minha conta**. Depois, se quiser, reembolse pela Kiwify: a análise some do saldo sozinha.

Se a compra foi aprovada e a análise não entrou:
- Confira se o e-mail usado na Kiwify é o mesmo da conta na Lupa.
- Confira se o nome do produto tem "avulsa", "pacote" ou "mensal".
- Veja na Kiwify, no histórico do webhook, se o aviso deu erro.

---

## Cancelamento do plano mensal

Quem assinou pela Kiwify cancela pelo link **Gerenciar assinatura** do e-mail da compra (o site explica isso se a pessoa tentar cancelar em Minha conta). Quando a Kiwify avisa o cancelamento, o plano some da conta.

---

## Consultas úteis (Cloudflare, D1, lupa, Console)

Compras:
```sql
SELECT c.criado_em, c.produto, c.creditos, c.valor_centavos, u.email FROM compras c LEFT JOIN usuarios u ON u.id = c.usuario_id ORDER BY c.id DESC;
```

Compras pagas com e-mail que ainda não tem conta (vale mandar mensagem para a pessoa criar a conta com esse e-mail):
```sql
SELECT quando, email_normal, produto FROM creditos_pendentes ORDER BY quando DESC;
```

Quem clicou num plano antes de o pagamento abrir:
```sql
SELECT i.quando, i.produto, u.email FROM interesse i LEFT JOIN usuarios u ON u.id = i.usuario_id ORDER BY i.id DESC;
```

---

## Para quem for mexer no código

- Código em `src/kiwify.js`. Ordem de escolha: Stripe (se `STRIPE_CHAVE` existir), depois Kiwify (se algum `KIWIFY_LINK_*` existir), depois Mercado Pago.
- O aviso é conferido com HMAC-SHA1 do corpo usando `KIWIFY_TOKEN`, enviado pela Kiwify em `?signature=`.
- O plano sai de `KIWIFY_PRODUTOS` ("id:avulsa,id:pacote,id:mensal"), se existir, ou do nome do produto.
- Os nomes dos campos do aviso (`order_id`, `order_status`, `webhook_event_type`, `Customer.email`, `Product`, `subscription_id`, `Commissions.charge_amount`) vieram de integrações conhecidas, não de um aviso real. Se algo não entrar, compare com um aviso real no histórico de webhooks da Kiwify.
