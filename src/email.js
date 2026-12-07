// E-mails da Lupa (confirmar e-mail, nova senha) pelo Resend: grátis até 3.000 e-mails por mês.
// Precisa dos segredos/variáveis RESEND_CHAVE e EMAIL_REMETENTE (ex.: "Lupa <nao-responda@seudominio.com.br>"),
// com o domínio verificado no Resend.
const escapar = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const emailConfigurado = env => Boolean(env.RESEND_CHAVE && env.EMAIL_REMETENTE);

function modelo(titulo, texto, botao, link) {
  return `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;background:#f5f7fa;font-family:Arial,Helvetica,sans-serif;color:#101828">
  <div style="max-width:480px;margin:0 auto;padding:32px 20px">
    <p style="font-weight:800;font-size:18px;margin:0 0 24px">Lupa de contratos</p>
    <div style="background:#fff;border:1px solid #e4e7ec;border-radius:12px;padding:28px">
      <h1 style="font-size:20px;margin:0 0 12px">${escapar(titulo)}</h1>
      <p style="font-size:15px;line-height:1.6;color:#475467;margin:0 0 24px">${escapar(texto)}</p>
      <a href="${escapar(link)}" style="display:inline-block;background:#2340d3;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">${escapar(botao)}</a>
      <p style="font-size:13px;color:#667085;margin:24px 0 0">Se o botão não funcionar, copie este endereço no navegador:<br>${escapar(link)}</p>
    </div>
    <p style="font-size:12px;color:#667085;margin:20px 0 0">Você recebeu este e-mail porque alguém usou este endereço na Lupa de contratos. Se não foi você, é só ignorar.</p>
  </div></body></html>`;
}

async function enviar(env, para, assunto, html) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${env.RESEND_CHAVE}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_REMETENTE, to: [para], subject: assunto, html })
  });
  if (!r.ok) throw new Error("Não deu para enviar o e-mail agora.");
}

export const enviarConfirmacao = (env, para, link) => enviar(env, para, "Confirme seu e-mail na Lupa",
  modelo("Confirme seu e-mail", "Falta só um passo para liberar sua análise grátis. O link vale por 24 horas.", "Confirmar e-mail", link));

export const enviarNovaSenha = (env, para, link) => enviar(env, para, "Crie uma nova senha na Lupa",
  modelo("Crie uma nova senha", "Recebemos um pedido para trocar a senha da sua conta. O link vale por 1 hora.", "Criar nova senha", link));
