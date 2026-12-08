# Lupa de contratos

Cole um contrato e a Lupa marca as cláusulas que podem prejudicar quem assina, explica cada uma em português simples e diz o que pedir para mudar. Feita para MEIs e pequenas empresas que assinam contrato sem ter advogado.

**Situação:** código pronto e testado; ainda não publicado. Falta configurar as contas (Cloudflare, Google, Resend, Mercado Pago) e revisar os textos legais. Veja [Antes de lançar](#antes-de-lançar).

## O que tem

| Parte | Onde | O que faz |
|---|---|---|
| Site | `site/` | Feito em React. Início com a lupa-lanterna, análise, preços, contas, quem somos, contato, termos, privacidade e página não encontrada |
| Contas | `src/senha.js`, `src/sessao.js` | E-mail e senha ou Google, confirmação de e-mail, esqueci a senha, trocar senha, excluir conta |
| Análise | `src/analise.js`, `src/ia.js` | Lê o contrato em partes ao mesmo tempo, faz uma checagem final no texto inteiro e junta sem repetir |
| Cobrança | `src/worker.js` | Créditos, análise grátis e devolução quando a análise falha, tudo no servidor |
| Pagamento | `src/pagamento.js`, `src/produtos.js` | Mercado Pago: avulsa, pacote e plano mensal |
| E-mails | `src/email.js` | Confirmação e nova senha pelo Resend |
| Banco | `migrations/` | Contas, compras, links de e-mail e registros de acesso |
| Visual | `site/src/estilo.css`, `site/src/icones.jsx`, `site/src/ui.jsx` | Cores, letras, ícones próprios, cabeçalho e rodapé |

### Regras que o código garante

- **O contrato nunca é salvo** nem escrito em log. É lido, analisado e descartado.
- **Créditos só no servidor.** Na análise grátis, os pontos escondidos nem chegam ao navegador.
- **Pagamento conferido na fonte.** Cada aviso do Mercado Pago é checado direto na API dele, e cada pagamento só conta uma vez.
- **Uma análise grátis por pessoa.** Precisa confirmar o e-mail, e no Gmail pontos e "+algo" não criam outra conta.
- **LGPD.** A pessoa exclui a própria conta. Registros de acesso são apagados sozinhos depois de 6 meses. Compras ficam pelo prazo fiscal, sem ligação com quem comprou.

### Preços

Ficam em `src/produtos.js`; o site todo acompanha. Hoje: análise avulsa R$ 19,90, pacote com 5 por R$ 69,90 e plano mensal de R$ 39,90 com 5 análises. São um chute inicial: ajuste depois das primeiras vendas.

## Rodar no computador

```
npm install
cp .dev.vars.example .dev.vars
npm run dev        # monta o site e abre http://localhost:8787, com login de teste e IA de mentira (não gasta nada)
npm run dev:site   # opcional, com o anterior aberto: o site com recarga automática ao mexer no código
npm test           # testes da análise, das senhas e do pagamento
```

No computador, nenhum e-mail é enviado: os links de confirmação e de nova senha aparecem na própria tela.

## Versão de teste dentro do Claude

Para testar com contratos reais sem pagar API, há uma versão da página de análise que roda como artefato no Claude, usando o Claude da conta de quem abre.

```
npm run artefato   # gera dist/lupa-artefato.html
```

Antes de colar contratos de verdade, desligue em claude.ai, nas configurações de privacidade, o uso das conversas para melhorar os modelos, e peça para apagarem nomes, CPFs e endereços.

## Publicar (Cloudflare, plano grátis)

Dá para fazer tudo pelo navegador do celular. As chaves secretas vão **só** no painel da Cloudflare, nunca no código.

1. **Conta:** crie em dash.cloudflare.com.
2. **Banco:** *Storage & Databases* → *D1* → *Create*, nome `lupa`. Copie o **Database ID** para `database_id` no `wrangler.toml`.
3. **GitHub:** *Workers & Pages* → *Create* → *Import a repository* → este repositório. Em *Deploy command*, `npm run deploy`.
4. **Segredos:** no Worker `lupa` → *Settings* → *Variables and Secrets* → *Add* → tipo **Secret**:
   - `SESSAO_SEGREDO`: texto aleatório com uns 40 caracteres.
   - `ANTHROPIC_CHAVE` e/ou `GEMINI_CHAVE`. O Gemini só **com faturamento ativado**: no plano grátis o Google usa os dados enviados. Escolha o principal em `IA_PROVEDOR` e, se quiser, o reserva em `IA_RESERVA`.
   - Ou um serviço no formato da OpenAI (por exemplo, um intermediário que cobra em real): `IA_PROVEDOR = "compativel"`, `IA_URL` e `IA_MODELO` no `wrangler.toml` e a chave no segredo `IA_CHAVE`. Confirme antes que o serviço não guarda os contratos.
5. **Login com Google:** console.cloud.google.com → *APIs e serviços* → *Credenciais* → *ID do cliente OAuth* → *Aplicativo da Web*. Em *Origens JavaScript autorizadas*, o endereço do site. Copie o ID para `GOOGLE_CLIENT_ID` no `wrangler.toml`.
6. **Anti-robô:** painel da Cloudflare → *Turnstile* → *Add widget* com o endereço do site. **Site Key** em `TURNSTILE_SITE_KEY` no `wrangler.toml`; **Secret Key** no segredo `TURNSTILE_SEGREDO`.
7. **E-mails:** conta em resend.com (grátis até 3.000 por mês), domínio verificado e API Key no segredo `RESEND_CHAVE`. Preencha `EMAIL_REMETENTE` no `wrangler.toml`. Sem isso, só quem entra com Google consegue usar a análise grátis.
8. **Pagamento:** mercadopago.com.br/developers → *Suas integrações* → *Criar aplicação*. Precisa de conta de pessoa maior de idade ou de CNPJ.
   - Comece com o **Access Token de teste** no segredo `MP_ACESSO` e compre com os cartões de teste.
   - Em *Webhooks*: `https://SEU-ENDERECO/api/webhooks/mercadopago`, marcando *Pagamentos* e *Planos e assinaturas*. A assinatura secreta vai no segredo `MP_WEBHOOK_SEGREDO`.
   - Depois de testar, troque para o Access Token de produção.

## Antes de lançar

- [ ] Empresa aberta (ou responsável maior de idade) para receber pelo Mercado Pago.
- [ ] Dados da empresa no lugar dos colchetes: rodapé, Termos, Privacidade, Contato e Quem somos.
- [ ] Texto "Quem está por trás" em `site/src/paginas/Textos.jsx`.
- [ ] Termos de Uso e Política de Privacidade revisados por um advogado.
- [ ] Chave de IA de um plano que não treina com os dados enviados.
- [ ] Pagamento testado de ponta a ponta no modo de teste do Mercado Pago, incluindo o plano mensal e o cancelamento.
- [ ] Preços confirmados em `src/produtos.js`.
