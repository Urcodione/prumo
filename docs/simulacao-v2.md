# Jogo de construção v2 — simulação de partidas completas

Feita em 17/12/2026 de manhã, replicando as regras do protótipo (ritmo das etapas,
consumo, contratos do plano sugerido, diárias + guindaste, medição de R$ 5.000/andar,
mini-objetivo de R$ 2.500, chuva do dia 5, renovação semanal no dia 8 e confiabilidade
dos fornecedores). 3.000 partidas por cenário, jogador passivo: segue o plano sugerido
(6 contratos, 20 caminhões), equipe 4 serventes / 3 pedreiros / 3 armadores, sem compra
emergencial, sem dispensar ninguém e sem vender sobra. É o comportamento de quem só
executa o plano — serve para enxergar onde o plano quebra sozinho.

## Resultados

| Cenário | Termina a obra | Dia mediano | Caixa final mediano |
|---|---|---|---|
| Base: Jorge, fornecedores do meio, cobre a chuva, recusa aditivo | 98,9% | 8,3 | R$ 1.870 |
| Luiz no lugar do Jorge | 98,9% | 8,3 | R$ 3.432 |
| Jorge + Pedro, com 2 serventes | 98,9% | 8,3 | −R$ 810 |
| Fornecedores baratos (todos) | 0% | — (quebra no dia 8) | — |
| Fornecedores caros/pontuais (todos) | 0% | — (quebra no dia 7) | — |
| Base + aceita o aditivo | 62,7% | 8,3 | R$ 5.370 |
| Base sem cobrir a chuva | 0% | — (quebra no dia 8) | — |

## O que isso mostra

1. **A projeção da tela de planejamento é otimista.** Ela promete sobra de ~R$ 6.520,
   mas não conta a renovação semanal do dia 8 (a obra termina no dia 8 à tarde, então
   o salário do engenheiro é cobrado de novo de manhã) nem a cobertura da chuva.
   Na simulação, a sobra real do plano base fica em ~R$ 1.900.

2. **Luiz domina o Jorge neste tamanho de fase.** Mesmo dia de entrega, mesmo risco,
   R$ 1.562 a mais de caixa (salário menor + 3% no concreto). Os +2 dias do Jorge não
   são usados porque a obra acaba no dia 8 de qualquer jeito — e passar do dia 8 já
   custa renovação + diária, então prazo extra sem fôlego de caixa é ilusão.

3. **Pedro é armadilha do jeito que está.** Economizar 2 serventes poupa R$ 360/dia,
   ~R$ 2.500 na obra inteira, contra R$ 2.600 de salário — e na renovação ele cobra
   de novo. Caixa final negativo na mediana.

4. **Fornecedor barato e fornecedor caro quebram o caixa por motivos opostos.**
   O barato economiza ~R$ 3.440 no papel, mas a primeira entrega só vem no dia 2
   (lead de 2 dias) e a confiabilidade de 75–78% gera ~5 atrasos por partida: a obra
   trava, a diária queima e o caixa zera no dia 8. O caro é pontual, mas cobra tudo
   na entrega e concentra o gasto nos dias 1–5, antes das medições entrarem: quebra
   no dia 7 mesmo sem nenhum atraso. O problema não é o preço total, é o fluxo de
   caixa no tempo — e a tela de planejamento só mostra o total.

5. **O aditivo é uma armadilha de fluxo, não de lucro.** Lucra R$ 3.500 no papel, mas
   pede R$ 4.500 no dia 5, justamente o vale do caixa. Aceitar derruba a chance de
   terminar de 98,9% para 62,7% (quem perde, perde na noite do dia 5, antes do
   pagamento de R$ 8.000 do dia seguinte).

6. **Não cobrir a chuva custa a partida** para quem não reage: os blocos perdidos
   (8% do estoque) fazem falta no último andar, a obra trava e o caixa não aguenta
   a renovação. Cobrir por R$ 700 é a decisão certa — ou comprar emergencial depois,
   pagando mais caro. A decisão funciona.

7. **A ociosidade é estrutural, não escolha do jogador.** ~R$ 9.000 de diária parada
   por partida (42% das diárias): pedreiro espera a estrutura, armador espera a
   alvenaria, todo mundo espera a inspeção. Dispensar e recontratar existe, mas o
   reforço só chega no dia seguinte e cada andar dura 2,3 dias — a ferramenta não
   acompanha o ritmo. Numa obra de verdade, a estrutura do andar de cima anda junto
   com a alvenaria do de baixo. Frentes paralelas resolveriam a ociosidade e dariam
   a decisão que falta: quantas frentes abrir com o caixa que tem.

## Ressalvas

Jogador passivo, sem emergencial, dispensa ou venda de sobra — um jogador reagindo
salva vários desses cenários (é justamente aí que o jogo acontece). Os números de
balanceamento continuam sendo proposta; isto aqui só mostra onde eles apertam.
