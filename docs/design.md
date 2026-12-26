# Prumo — design e regras

## Campanha e tabuleiro (3.11, vigente na 4.1; 4.2 em preparação)

Cada cidade tem um orçamento, prazo, clima e demanda de materiais. A [tabela de contratos](guia-de-jogo.md#contratos) reúne os valores atuais. A campanha sequencial é opcional. Os recordes guardam separadamente estrelas e saldo de partidas sem sandbox ou empréstimo.

Cada andar tem estrutura, alvenaria e inspeção. Aberturas de frente pausam o relógio para escolha de Ritmo, Caixa ou Frete. Um trio horizontal ou vertical com três cartas distintas e cada alvo cumprido pagam na conclusão. A agenda compara uma base sem bônus a um exemplo explícito. O jogador continua responsável por estoque, equipe e caixa.

O trio é sorteado na primeira visita a cada cidade e salvo no dispositivo. O jogador pode substituir os candidatos de cada função durante o planejamento. A semente da cidade só muda após uma entrega válida fora do sandbox e sem empréstimo. A retomada mantém o estado do gerador e a semente do turno. As decisões bloqueiam a gestão até a resposta. A revisão custa R$ 60 por turno. Faça antes das 12h e antes de autorizar hora extra. O risco de afastamento no turno normal cai de 1,5% para 0,5% em Passo Fundo e Lisboa, e de 6% para 1% nas outras cidades. O afastamento aparece no canteiro e em Equipe até o retorno do servente. Com hora extra o risco de incidente cai de 12% para 4%. Só um dos riscos se aplica por turno.

A compra em lote nas quatro obras avançadas troca os prêmios de alvos e trios por desconto sobre os materiais iniciais. Em Nova York o desconto é de 6%, nas demais obras elegíveis é de 4%. O lote exige pelo menos três cargas na agenda inicial, somando os materiais. Plano rápido e Limpar tudo mantêm essa preferência. As condições variam por fornecedor.

| Oferta | Entrada | Por entrega | Quatro dias depois |
|---|---:|---:|---:|
| Econômica | 60% | 25% | 15% |
| Intermediária | 50% | 20% | 30% |
| Expressa | 40% | 20% | 40% |

Resíduos de arredondamento ficam na entrada. Os trios contam para a terceira estrela e a carta Caixa continua pagando.

O save usa `prumo.run` com versão interna. A migração só remove `prumo.run.39` depois de gravar a cópia válida. Os recordes migram para `prumo.records` e os trios para `prumo.city.<cidade>`, com versão interna e semente por cidade. O jogo agrupa mudanças até o próximo segundo de simulação ou pausa, salva nas transições do quadro e de decisões e verifica alterações ao sair.

A simulação divide intervalos de até um segundo em passos de no máximo 50 ms, desenha uma vez por quadro e pausa quando a página fica oculta.

## Conceito

> **Estado deste documento (4.1, 4.2 em preparação):** as seções acima
> descrevem o jogo implementado. Daqui para baixo é o conceito original:
> itens marcados como *(aspiracional)* ainda não existem no protótipo —
> monetização com dinheiro real, pacotes pagos e a versão Godot são
> intenções, não regras vigentes. Não implemente a partir deles sem
> confirmar com o Felipe.

- Jogo para celular, tipo city builder focado em **um prédio** que cresce andar por andar.
- O jogador começa com um caixa e precisa comprar horas-máquina, pedreiros, engenheiro, fundação, ferro, concreto, guindastes e fechar contratos de fornecimento de material. Construir e administrar: **o dinheiro precisa dar certo**.
- Cada "mapa" é um prédio diferente, com recursos, caixa inicial e prazos diferentes.
- Monetização pensada desde o início *(aspiracional, não implementada)*: pacotes para alavancar ou não perder a fase (ex.: empréstimo ao zerar o caixa; hoje o empréstimo é ferramenta de teste/sandbox, sem dinheiro real).

## Decisões centrais

- **Não é idle.** Fase mediana de ~15 minutos (maiores depois), pausável. A obra opera enquanto o jogador olha, decide e lida com eventos.
- **Mão na massa:** o jogador controla quase tudo.
- **Caixa depende do contrato da fase:** verba toda upfront ou pagamento por etapa. Em fase de verba fechada, mini-objetivos com bônus permitem aumentar a verba sem dinheiro real.
- **Caixa zerou no meio da obra = perde a fase**, com oferta de empréstimo para continuar *(por dinheiro real é aspiracional; hoje é resgate de teste)*; se não aceitar, a fase finaliza. Sem crédito escondido: compra sem caixa não acontece e a derrota é imediata, com a fila de entregas congelada.
- **Dia de obra 7h–18h** (~1 minuto no 1x). Sem hora extra autorizada, às 18h uma animação encerra o dia, passa a noite e amanhece. Hora extra gera % de evento aleatório no dia seguinte (acidente, perda de material).
- **Segurança do trabalho** é sistema do jogo, não enfeite.
- **Estoque com limite** por material, para existirem entrega, atraso, eventos e a animação dos caminhões. Numerozinho sutil sobre cada pilha, baixando na retirada e subindo na descarga.
- **Promoções de material por quantidade**, ocupando espaço do estoque e reduzindo o espaço dos outros itens.
- **Layout da fase é desenhado pela equipe do jogo**, não montado pelo jogador. Canteiro aberto, com respiro: rotas de ida e volta, fila de entregas, betoneira entrando e saindo, baia de descarga, depósito organizado.
- **O foco é o fluxo de recursos** entrando e saindo do canteiro — é isso que dá imersão. O zoom afasta conforme os andares sobem.
- **Personagens nomeados com bônus exatos e legíveis**, contrato com renovação semanal: Jorge (+2 dias de prazo), Pedro (−2 serventes necessários), Luiz (−3% no concreto). Nada de qualidade abstrata ou defeito escondido.
- **Nota final concreta:** tempo, dinheiro que sobrou, horas extras usadas, estoque que sobrou.
- **Consequências imediatas e visíveis** na escala do dia de ~1 minuto. Inspeção é obrigatória, não dá para pular. Mudança do cliente precisa de espaço físico real no design da fase.
- **Tela fixa, sem rolagem:** cena inteira com HUD, menus, botões e áreas sobre ela. Nada de planilha.
- **Planejamento pré-obra** faz parte do jogo: desenho do prédio como precisa ficar, cotação, compra e programação de entregas a partir do consumo diário da equipe — mas sem vir pré-configurado; as decisões precisam ser gostosas de fazer, e cada material/caminhão tem controle individual.
- **Evento de decisão pausa o relógio**, um por vez, sem botões sobrepostos. Chuva é gota com respingo, nunca riscos na tela.

## Regra de ouro

Toda tarefa exige equipe certa, material, transporte/equipamento e etapa anterior liberada. O jogador remove gargalos em vez de clicar para construir.

## Arte

- Referência visual: `assets/conceito/06-tela-referencia.webp` (prédio à esquerda com andares em etapas diferentes, guindaste içando, canteiro amplo à direita, HUD em pílulas, cartões de personagem embaixo).
- A arte gerada inicial tem cara de IA; a direção definitiva busca traço próprio, na linha Canva/Tripo.
- Arte precisa ser coerente em escala e animação: nada de figuras em escala errada deslizando sobre imagem estática.

## Tecnologia

- Protótipo nasce no navegador para validar o loop; **Godot é o canal definitivo** *(aspiracional: ainda não há versão Godot; o canal de teste atual é navegador/APK WebView, ver `tools/android/`)*.
- Protótipo como sandbox de validação, sem limites artificiais: comprar várias coisas ao mesmo tempo, testar travas (ex.: contratar 2 engenheiros) e tentar quebrar a base como usuário.
