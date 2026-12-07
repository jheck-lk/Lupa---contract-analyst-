# Lupa de contratos

Cole um contrato e a Lupa grifa as cláusulas que podem prejudicar quem assina, explicando em linguagem simples o que pedir para mudar.

## Como funciona

- **Página de venda** (`public/index.html`), **ferramenta** (`public/app/`) e **Termos/Privacidade** (`public/termos.html`, `public/privacidade.html`).
- **Servidor** (`src/`, um Cloudflare Worker): faz o login, controla os créditos, confere o anti-robô e chama a IA. A chave da IA fica só aqui.
- **Leitura por partes** (`src/analise.js`): o contrato é cortado em partes de ~1 página, sempre entre cláusulas, e as partes são lidas ao mesmo tempo por um modelo pequeno. Uma checagem final lê o contrato inteiro procurando o que costuma escapar (foro, arbitragem, assinatura eletrônica, anexos, reajuste, vínculo de emprego, remissão errada). No fim, os resultados são juntados sem repetidos.
- **Cobrança**: a primeira análise de cada conta Google é grátis e mostra só os 3 pontos mais graves; os outros nunca saem do servidor. Depois, análise avulsa (a compra ainda não está pronta).
- **LGPD**: o texto do contrato e a análise **não são salvos** nem escritos em log. O banco guarda só a conta (nome, e-mail, créditos) e os registros de acesso (data, hora, IP), apagados sozinhos depois de 6 meses.

## Publicar no Cloudflare (grátis, funciona com repositório privado)

Dá para fazer tudo pelo navegador do celular.

1. **Crie uma conta** em dash.cloudflare.com.
2. **Crie o banco de dados**: menu *Storage & Databases* → *D1* → *Create* → nome `lupa`. Copie o **Database ID**.
3. **Cole o ID** no arquivo `wrangler.toml` do GitHub, no lugar de `COLE_AQUI_O_ID_DO_BANCO` (abra o arquivo no GitHub, toque no lápis, cole e salve).
4. **Conecte o GitHub**: *Workers & Pages* → *Create* → *Import a repository* → escolha este repositório. Em *Deploy command* coloque `npm run deploy`. Salve e espere publicar.
5. **Crie os segredos**: no Worker `lupa` → *Settings* → *Variables and Secrets* → *Add* → tipo **Secret**:
   - `SESSAO_SEGREDO`: um texto comprido e aleatório (uns 40 caracteres).
   - `GEMINI_CHAVE`: sua chave do Gemini (**só para testes com contratos inventados**: o plano grátis do Gemini usa os dados enviados).
   - Com clientes de verdade: troque `IA_PROVEDOR` para `"claude"` no `wrangler.toml` e crie o segredo `ANTHROPIC_CHAVE`.
6. **Login com Google**: em console.cloud.google.com → *APIs e serviços* → *Credenciais* → *Criar ID do cliente OAuth* → tipo *Aplicativo da Web* → em *Origens JavaScript autorizadas* coloque o endereço do seu Worker (ex.: `https://lupa.SEU-USUARIO.workers.dev`). Copie o **ID do cliente** para `GOOGLE_CLIENT_ID` no `wrangler.toml`.
7. **Anti-robô (Turnstile)**: no painel da Cloudflare → *Turnstile* → *Add widget* → coloque o mesmo endereço. Copie a **Site Key** para `TURNSTILE_SITE_KEY` no `wrangler.toml` e crie o segredo `TURNSTILE_SEGREDO` com a **Secret Key**.

O ID do cliente do Google e a Site Key do Turnstile são públicos, por isso ficam no `wrangler.toml`. As chaves secretas ficam **só** no painel, nunca no código.

## Rodar no computador (para programar)

```
npm install
cp .dev.vars.example .dev.vars
npm run dev        # abre em http://localhost:8787, com login de teste e IA falsa
npm test           # testes da leitura por partes
```

## Antes de lançar

Veja a lista "Antes de lançar" na nota *Termos e LGPD*: empresa aberta, provedor de IA que não treina com os dados, e-mail de privacidade, dados da empresa no rodapé (hoje entre colchetes) e revisão dos Termos e da Política por um advogado.
