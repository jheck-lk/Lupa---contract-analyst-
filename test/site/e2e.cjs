// Teste de ponta a ponta do site com o Worker local (npm run dev aberto em http://127.0.0.1:8787, banco zerado).
// Uso: node test/site/e2e.cjs   (precisa do Playwright; no fim mostra FALHAS: 0 se deu tudo certo)
const { chromium } = require('playwright');
const B = 'http://127.0.0.1:8787';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('console', m => m.type() === 'error' && !m.text().includes('401') && erros.push(m.text()));
  const respostas = []; p.on('response', async r => { if (r.url().endsWith('/api/analisar')) respostas.push(await r.json().catch(() => null)); });
  let falhas = 0; const ok = (c, msg) => { if (!c) falhas++; console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); };
  let txt = "CONTRATO GRANDE DE TESTE\n\n";
  for (let i = 1; i <= 30; i++) txt += `${i}. Cláusula ${i}. ` + "Texto comum de contrato. ".repeat(10) + (i % 5 === 0 ? ` Em caso de atraso, multa de ${i}% ao dia.` : "") + "\n\n";
  txt += "31. Fica eleito o foro da comarca de Manaus/AM.";
  const email = 'Maria.Teste+lupa@gmail.com';

  await p.goto(B + '/'); ok(await p.isVisible('h1:has-text("Leia o contrato antes de assinar")'), 'página inicial abre');
  await p.waitForFunction(() => /R\$/.test(document.getElementById('precoTexto')?.textContent || '')); ok(true, 'página inicial mostra preço');
  await p.goto(B + '/precos/'); await p.waitForSelector('.plano'); ok((await p.locator('.plano').count()) === 3, 'preços mostra 3 planos'); await p.goto(B + '/');
  ok(await p.isVisible('#topo >> text=Criar conta grátis'), 'cabeçalho sem login: Criar conta grátis');
  await p.goto(B + '/pagina-que-nao-existe'); ok(await p.isVisible('text=Página não encontrada'), '404 aparece');
  await p.goto(B + '/termos.html'); await p.waitForURL(/\/termos\//); ok(await p.isVisible('h1:has-text("Termos de Uso")'), 'termos abrem (endereço antigo redireciona)');

  // app sem login
  await p.goto(B + '/app/'); await p.waitForSelector('.nota');
  ok((await p.locator('.nota').count()) === 6, 'exemplo aparece com 6 pontos');
  await p.click('#btTopo'); await p.fill('#campo', txt); await p.click('#btAnalisar');
  ok(await p.isVisible('#entrarAqui >> text=Criar conta grátis'), 'sem login, oferece criar conta');

  // cadastro
  await p.click('#entrarAqui >> text=Criar conta grátis'); await p.waitForURL(/criar-conta/);
  await p.fill('#nome', 'Maria'); await p.fill('#email', email); await p.fill('#senha', '1234'); await p.click('#bt');
  ok((await p.textContent('#aviso')).includes('8 caracteres'), 'senha curta recusada');
  await p.fill('#senha', 'cafe com pao 7'); await p.click('#bt');
  ok((await p.textContent('#aviso')).includes('aceite'), 'sem aceitar os termos, recusa');
  await p.check('#aceite'); await p.click('#bt'); await p.waitForSelector('#pronto');
  ok(true, 'conta criada, pede para confirmar e-mail');
  const link = await p.getAttribute('#avisoPronto a', 'href');
  ok(/confirmar-email\/#[0-9a-f]{64}$/.test(link), 'link de confirmação (modo teste)');

  // duplicado com outra grafia do mesmo gmail
  const dup = await p.evaluate(async () => (await fetch('/api/cadastrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mariateste@gmail.com', senha: 'outra senha 9', aceite: true }) })).status);
  ok(dup === 409, 'mesmo Gmail com pontos/+: conta duplicada recusada: ' + dup);

  // tentar analisar antes de confirmar
  await p.goto(B + '/app/'); await p.waitForSelector('#campo:not([hidden])');
  ok((await p.inputValue('#campo')).startsWith('CONTRATO GRANDE'), 'texto colado antes do cadastro volta ao campo');
  await p.click('#btAnalisar'); ok((await p.textContent('#status')).includes('Confirme seu e-mail'), 'sem confirmar e-mail, análise grátis bloqueada (navegador)');
  const semConf = await p.evaluate(async t => (await fetch('/api/analisar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: t }) })).status, txt);
  ok(semConf === 403, 'sem confirmar e-mail, bloqueada no servidor: ' + semConf);

  // confirmar
  await p.goto(link); await p.waitForSelector('text=E-mail confirmado'); ok(true, 'e-mail confirmado');
  await p.goto('about:blank'); await p.goto(link); await p.waitForSelector('text=Não deu para confirmar'); ok(true, 'link usado de novo é recusado');

  // análise grátis
  await p.goto(B + '/app/'); await p.waitForSelector('#campo:not([hidden])');
  await p.click('#btAnalisar'); await p.waitForSelector('#btDesbloquear', { timeout: 20000 });
  ok((await p.locator('.notas > .nota').count()) === 3, 'grátis mostra 3 pontos');
  ok((await p.textContent('.desbloquear p')).includes('Mais 4 pontos'), 'mostra "Mais 4 pontos encontrados"');
  const r1 = respostas[0]; ok(r1 && r1.pontos.length === 3 && !JSON.stringify(r1).includes('25%'), 'servidor não enviou os pontos escondidos');
  await p.click('#btTopo'); await p.fill('#campo', txt); await p.click('#btAnalisar');
  ok((await p.textContent('#status')).includes('já usou sua análise grátis'), 'segunda grátis bloqueada');

  // conta
  await p.goto(B + '/conta/'); await p.waitForSelector('main#conta');
  ok((await p.textContent('#saldoGratis')).includes('já foi usada'), 'conta mostra grátis usada');
  ok((await p.textContent('#dados')).includes('Maria') && (await p.textContent('#dados')).includes('e-mail e senha'), 'conta mostra dados e forma de entrar');
  ok((await p.textContent('#compras')).includes('Nenhuma compra'), 'histórico de compras vazio');

  // preços sem pagamento configurado
  await p.goto(B + '/precos/'); await p.waitForSelector('[data-comprar]');
  await p.click('[data-comprar="pacote"]'); await p.waitForSelector('#avisoPlanos:not([hidden])');
  ok((await p.textContent('#avisoPlanos')).includes('ainda'), 'sem Mercado Pago configurado: aviso claro');
  await p.waitForSelector('#modalEmBreve[open]'); ok(true, 'clique no plano abre o aviso de em breve');
  await p.click('#modalEmBreve .btn.cheio');

  // formulário de contato (logada: a resposta vai para o e-mail da conta)
  await p.goto(B + '/contato/'); await p.waitForSelector('#formContato');
  await p.click('#btContato'); await p.waitForSelector('#avisoContato:not([hidden])');
  ok((await p.textContent('#avisoContato')).includes('mensagem'), 'contato vazio recusado');
  await p.fill('#contatoTexto', 'Teste de mensagem pelo site.'); await p.click('#btContato');
  await p.waitForSelector('#contatoEnviado'); ok(true, 'mensagem de contato enviada');

  // trocar senha
  await p.goto(B + '/conta/'); await p.waitForSelector('main#conta');
  await p.fill('#atual', 'errada errada'); await p.fill('#nova', 'nova senha boa 1'); await p.click('#btSenha');
  await p.waitForSelector('#avisoSenha:not([hidden])'); ok((await p.textContent('#avisoSenha')).includes('incorreta'), 'senha atual errada recusada');
  await p.fill('#atual', 'cafe com pao 7'); await p.fill('#nova', 'nova senha boa 1'); await p.click('#btSenha');
  await p.waitForSelector('#avisoSenha.ok'); ok(true, 'senha trocada, continua logada');
  ok((await p.evaluate(async () => (await fetch('/api/eu')).status)) === 200, 'sessão atual segue válida');

  // sair e entrar
  await p.click('#btSair'); await p.waitForURL(B + '/');
  ok((await p.evaluate(async () => (await fetch('/api/eu')).status)) === 401, 'saiu da conta');
  await p.goto(B + '/entrar/'); await p.fill('#email', email); await p.fill('#senha', 'cafe com pao 7'); await p.click('#bt');
  await p.waitForSelector('#aviso:not([hidden])'); ok((await p.textContent('#aviso')).includes('incorretos'), 'senha antiga não entra');
  await p.fill('#email', 'mariateste@gmail.com'); await p.fill('#senha', 'nova senha boa 1'); await p.click('#bt');
  await p.waitForURL(/\/app\//); ok(true, 'entrou com a senha nova (e e-mail escrito de outro jeito)');

  // esqueci a senha (outra aba, sem login)
  const ctx3 = await b.newContext(); const q = await ctx3.newPage();
  await q.goto(B + '/recuperar-senha/'); await q.fill('#email', 'naoexiste@x.com'); await q.click('#bt');
  await q.waitForSelector('#aviso.ok'); ok(!(await q.isVisible('#aviso a')), 'e-mail inexistente: mesma resposta, sem link');
  await q.fill('#email', email); await q.click('#bt'); await q.waitForSelector('#aviso.ok a');
  const linkSenha = await q.getAttribute('#aviso a', 'href');
  await q.goto(linkSenha); await q.fill('#senha', 'terceira senha 3'); await q.fill('#repetir', 'terceira senha 3'); await q.click('#bt');
  await q.waitForSelector('text=Senha trocada'); ok(true, 'nova senha pelo link');
  ok((await p.evaluate(async () => (await fetch('/api/eu')).status)) === 401, 'nova senha derrubou a sessão antiga');
  await q.goto('about:blank'); await q.goto(linkSenha); await q.fill('#senha', 'quarta senha 44'); await q.fill('#repetir', 'quarta senha 44'); await q.click('#bt');
  await q.waitForSelector('#aviso:not([hidden])'); ok((await q.textContent('#aviso')).includes('já foi usado'), 'link de senha só vale uma vez');

  // dev google + crédito + análise completa
  await p.goto(B + '/app/'); await p.waitForSelector('#btDevEntrar'); await p.click('#btDevEntrar'); await p.waitForSelector('#btDevCredito');
  await p.click('#btDevCredito'); await p.waitForSelector('#conta:has-text("1 análise completa")');
  await p.click('#btTopo'); await p.fill('#campo', txt); await p.click('#btAnalisar'); await p.waitForSelector('#veredito:has-text("7 pontos")', { timeout: 20000 });
  ok((await p.locator('.nota').count()) === 7 && (await p.locator('#texto mark').count()) === 7, 'com crédito: análise completa, 7 pontos grifados');

  // excluir conta (a de senha)
  await q.goto(B + '/entrar/'); await q.fill('#email', email); await q.fill('#senha', 'terceira senha 3'); await q.click('#bt'); await q.waitForURL(u => new URL(u).pathname === '/app/', { waitUntil: 'load' }); await q.waitForTimeout(500);
  await q.goto(B + '/conta/'); await q.waitForSelector('main#conta');
  await q.fill('#confirmaExcluir', 'apagar'); await q.click('#btExcluir'); ok((await q.textContent('#avisoExcluir')).includes('EXCLUIR'), 'exclusão pede EXCLUIR');
  await q.fill('#confirmaExcluir', 'excluir'); await q.click('#btExcluir'); await q.waitForSelector('text=Conta excluída');
  ok((await q.evaluate(async () => (await fetch('/api/eu')).status)) === 401, 'conta excluída e sessão encerrada');
  const relogin = await q.evaluate(async () => (await fetch('/api/entrar/senha', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'maria.teste@gmail.com', senha: 'terceira senha 3' }) })).status);
  ok(relogin === 401, 'depois de excluir, não entra mais');

  // segurança
  const ctx2 = await b.newContext(); const p2 = await ctx2.newPage();
  ok((await p2.request.post(B + '/api/dev/entrar', { headers: { Origin: 'https://site-malicioso.com', 'Content-Type': 'application/json' }, data: {} })).status() === 403, 'pedido de outro site: 403');
  ok((await p2.request.get(B + '/api/eu', { headers: { Cookie: 'lupa_sessao=1.1.9999999999.assinaturafalsa' } })).status() === 401, 'cookie falsificado: 401');
  ok((await p2.request.post(B + '/api/webhooks/mercadopago', { data: { type: 'payment', data: { id: '1' } } })).status() === 200, 'webhook sem MP configurado responde 200 e não faz nada');

  console.log('ERROS NA PÁGINA:', erros, '\nFALHAS:', falhas);
  await b.close();
})();
