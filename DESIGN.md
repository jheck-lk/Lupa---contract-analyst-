# DESIGN.md: Lupa de contratos

O guia do visual da Lupa. Toda página nova ou alterada segue isto. As cores e medidas de verdade ficam em `site/src/estilo.css` (o bloco `:root`); este arquivo explica o porquê.

## A ideia

**Papel sob a luz.** O site é um quarto escuro com um contrato em cima da mesa. A lupa é a única lanterna: por onde passa, o texto acende e as cláusulas perigosas aparecem. Tudo o mais fica quieto para a luz chamar a atenção.

Daí saem três regras:

1. **Uma luz só.** O amarelo aparece só no que importa: o botão principal da tela, o anel da lupa, o plano recomendado e o "o que pedir". Nada de brilho, gradiente ou mancha de luz decorativa no fundo.
2. **O contrato é o herói.** Na página inicial a lupa aparece na primeira tela, também no celular. Não precisa de ícone, ilustração nem cartão para explicar o que um exemplo já mostra.
3. **Escrita de documento.** Títulos e contratos em letra serifada, como papel de verdade. Texto de interface numa letra simples e legível.

## Referências

| De onde | O que pegamos | O que deixamos |
|---|---|---|
| Linear (site e preços) | Fundo escuro quase preto, uma cor de destaque, o produto real como imagem principal | O excesso de efeitos de luz |
| Stripe e Mercury (preços) | Preço de cada coisa em número grande, total e condições em letra menor | Tabelas comparativas enormes |
| Raycast (preços) | Dizer para quem cada plano serve, em uma frase | Cartões iguais lado a lado |
| Contratos impressos e jornais | Serifa nos títulos, linhas finas separando as partes | Enfeites de papel envelhecido |

Comparações feitas com o que se conhece desses produtos, não com prints novos (a busca de referências pagas ficou de fora para não gastar).

## Cores

| Nome no CSS | Valor | Uso |
|---|---|---|
| `--tinta` | `#0d0f14` | Fundo da página |
| `--tinta2` | `#111319` | Fundo do rodapé e faixas |
| `--placa` | `#161922` | Caixas (formulários, avisos, notas da análise) |
| `--placa2` | `#1c202b` | Caixa com o mouse em cima, botão neutro |
| `--papel` | `#12141b` | A folha do contrato |
| `--campo` | `#0b0d12` | Campos de texto |
| `--linha` / `--linha2` | branco 9% / 17% | Linhas e bordas |
| `--texto` | `#eceae4` | Texto principal (um branco quente, de papel) |
| `--suave` | `#b1b3bb` | Texto de apoio |
| `--fraco` | `#8a8d98` | Rótulos e letra miúda (contraste 5,8:1 no fundo) |
| `--luz` | `#f2c14e` | A luz. Botão principal, anel da lupa, destaque |
| `--alto` | `#ff7a6b` | Risco alto |
| `--atencao` | `#f0a94a` | Atenção |
| `--ok` | `#5fd08a` | Tudo certo |

Texto sobre o amarelo é sempre `#1a1405` (contraste 11:1).

## Letras

- **Títulos e contrato:** Source Serif 4, peso 600 nos títulos, 400 no contrato. Espaçamento normal: nada de letras espremidas.
- **Interface:** Figtree, 16px no corpo. Nada abaixo de 13px.
- Tamanhos de título: página inicial `clamp(38px, 5.6vw, 66px)`; título de página `clamp(34px, 4.6vw, 52px)`; seção `clamp(28px, 3.6vw, 40px)`.
- Títulos curtos, frase com ponto final quando é afirmação. Nunca destacar uma palavra do título com cor.

## Forma

- **Cantos:** botões e campos 10px; caixas 14px. Nada em formato de pílula, exceto os selos de risco.
- **Separação por linhas, não por cartões.** Listas (o que a Lupa encontra, planos, dúvidas, conta) são linhas separadas por um fio. Caixa com fundo só quando ela é uma coisa que se usa: formulário, contrato, nota da análise.
- **Sombra:** só em caixa que flutua (formulário). Nada de sombra colorida.
- **Largura:** conteúdo até 1120px; texto corrido até 68 caracteres.
- **Espaço:** seções separadas por 64 a 112px; dentro delas, múltiplos de 4.

## Botões

| Tipo | Classe | Quando |
|---|---|---|
| Luz | `.btn.destaque` | A ação principal da tela. Um por tela visível |
| Claro | `.btn.primario` | Ação principal do cabeçalho |
| Contorno | `.btn.contorno` | Ações secundárias |
| Texto | `.btn.texto` | Links com cara de botão (Entrar, Minha conta) |
| Perigo | `.btn.perigo` | Excluir, cancelar |

Texto do botão diz o que acontece ("Comprar pacote", "Analisar um contrato grátis"). Sem setas nem ícones decorativos.

## Ícones

Desenhados para a Lupa, em `site/src/icones.jsx`. Grade de 24px, traço fino (1.75) na cor do texto e **um único detalhe amarelo**, como se a luz da lupa batesse num ponto do desenho.

- Usar onde o ícone ajuda a reconhecer algo rápido: os passos de "Como funciona", cada opção de preço e as garantias da página de preços.
- Não usar em toda lista nem como enfeite de título.
- Ícone novo segue o mesmo jeito: formas simples, cantos arredondados, só um detalhe de luz.

## Preços

O número grande é **o que a pessoa paga** (R$ 39,90/mês, R$ 69,90). Logo abaixo, quantas análises vêm e quanto sai cada uma, e em amarelo quanto economiza em relação à avulsa. Plano que cobra todo mês sempre mostra "/mês" e diz que pode cancelar.

## Movimento

- A lupa passeia sozinha pelas cláusulas; com o mouse, segue o ponteiro; no celular, vai até o trecho tocado.
- Com "reduzir movimento" ligado, a lupa fica parada no primeiro ponto e nada anima. Os pontos podem ser escolhidos pelos botões abaixo do contrato.
- Transições de 150 a 250ms, só em cor e borda.

## Acessibilidade

- Foco visível em tudo: contorno amarelo de 2px, afastado 3px.
- Alvos de toque com pelo menos 44px de altura.
- O contrato apagado é decoração; o conteúdo do ponto aceso é anunciado (`aria-live`).
- Celular primeiro: tudo é pensado em 390px e depois alargado.

## O que não fazer

Para não parecer feito por IA nem modelo pronto:

- Rótulo pequeno em MAIÚSCULAS acima do título.
- Uma palavra do título em outra cor.
- Três cartões iguais com ícone, título e texto.
- Gradientes ou manchas de luz de enfeite.
- Setas (→) em botões.
- Etiqueta "Mais popular" em cima de plano.
- Ícone em todo item de lista ou ícone de banco de ícones genérico.
