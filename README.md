# PRUMO

**Seis cidades, uma grua e um prazo para entregar as chaves.** Em PRUMO, você administra uma obra em tempo real. Vale antecipar a carreta de aço se a baia está ocupada? Pagar a cobertura antes da próxima chuva ou usar o dinheiro para contratar mais pedreiros?

<p align="center">
  <img src="docs/imagens/mapa.webp" width="23%" alt="Mapa de contratos nas seis cidades">
  <img src="docs/imagens/cidades-319.webp" width="23%" alt="As seis cidades com bairros próprios">
  <img src="docs/imagens/quadro.webp" width="23%" alt="Cartas de produção, caixa e frete no plano de obra">
  <img src="docs/imagens/cidades-318.webp" width="23%" alt="Bairros, canteiro e controles de obra">
</p>

Protótipo jogável para celular em modo retrato. A cena usa Three.js e WebGL 2, com uma alternativa em 2D. As fachadas próprias de cada contrato aparecem em 3D. A versão em Godot está planejada.

## As seis cidades na 3.19

![Passo Fundo, Lisboa e Nova York na primeira linha. Manaus, Sapporo e Dubai na segunda.](docs/imagens/cidades-319.webp)

As capturas de teste mostram a obra em andamento. Cada contrato tem sua própria disposição de ruas, lotes e vegetação. Compare as araucárias de Passo Fundo com a calçada de Lisboa, os píeres de Nova York, os trapiches de Manaus, o passeio nevado de Sapporo e o canal de Dubai.

A cada vistoria, os andaimes sobem e revelam a fachada. Os vidros usam uma amostra do panorama ilustrado com o Higgsfield quando a plataforma permite. Se a imagem falhar, a cena preserva a paisagem em 3D e o reflexo padrão.

## Frota e equipe na 3.20

## Economia e etapas na 3.21

O caixa base entrega o prédio com um plano razoável: mini-objetivo e tabuleiro são bônus de sobra, nunca complemento. Caminhões maiores (concreto 15 m³) e agenda dimensionada pelo consumo da equipe — sem falta no dia 1. Fundação é a primeira decisão (radier/sapata/estaca: custo, prazo, risco); instalações e acabamento andam em frentes paralelas por ordem permanente; a vistoria final é obrigatória e o retrabalho acumula em R$ visível durante a obra. O tabuleiro nunca sobrepõe compra ou menu: vira badge pulsante e cada carta mostra o ganho antes de confirmar.

Os caminhões refletem a paisagem no para-brisa e iluminam o chão à noite e na chuva. A roda inteira gira como uma peça só. A equipe ajusta a postura ao carregar material e desacelera o passo ao parar.

## Como jogar a 3.21

- No mapa, **Desafio semanal** troca de cidade na segunda-feira à meia-noite de Brasília. Entregue no prazo sem empréstimo. Passo Fundo e Lisboa exigem evitar hora extra. Nas demais cidades, use a compra em lote. O melhor saldo fica no aparelho, com desempate por dia de entrega. O desafio usa a mesma vaga de salvamento e não libera cidades.
- **Minha construtora** mostra oito conquistas e as entregas dos nove profissionais. A participação em 1, 3 e 5 entregas rende selos visuais. Cada entrega reduz a renovação do profissional em 2%, até 10%. Treino e desafio semanal ficam fora desse benefício.
- Toque no atalho do turno para abrir **Equipe**. As ordens permanentes ficam salvas nesta obra. Reserve uma máquina por manhã, peça revisão em dias de fiscalização ou ative apoio automático. A reserva protege uma diária em caixa. A opção de reta final pode antecipar o concreto e sua cobrança.
- O fechamento das 17h reúne as ações do dia sem parar o relógio. No painel, escolha a prioridade, confira promoções e planeje amanhã. Uma reserva avulsa de equipamento tem preferência sobre a automática.
- O remanejamento é gratuito. Quem está ocioso pode dar até 30% de ritmo à outra frente e volta assim que o material chega. O valor exibido representa tempo ocioso reaproveitado, sem redução da folha.
- A medição só pede uma decisão com menos de duas diárias em caixa ou contrato por etapa. Receba 97% agora ou 100% na aprovação. Nos demais casos, o valor integral entra automaticamente na aprovação. O recibo separa preço de tabela, mão de obra estimada, saídas reais e ociosidade.
- Em Nova York, o contrato por etapa reduz o caixa inicial em R$ 13.500 e paga mais R$ 2.900 por inspeção. Concluir os cinco andares rende R$ 1.000 a mais, se o caixa aguentar até lá.
- Em **Equipe**, a bomba custa R$ 75 (+60% na estrutura). A segunda grua custa R$ 145 (+25% na estrutura, +110% na alvenaria e descarga mais rápida de aço e blocos). Em Passo Fundo, os bônus são +10% e +30%, respectivamente. Exige dois pedreiros e permite abrir outra alvenaria com carta e estoque próprios da obra. O aluguel vale pelo turno, sem estorno. Antes das 15h o botão avisa se inclui antecipação de uma carga de amanhã. A bomba antecipa concreto a partir do segundo dia e a grua antecipa blocos.
- A fiscalização verifica a revisão mesmo com aluguel ativo. Sem regularizar, há uma taxa de R$ 35, o ritmo de estrutura e alvenaria cai 10% no turno e ficam bloqueados novos aluguéis e pedidos de hora extra.
- O cliente oferece de R$ 350 a R$ 1.950 na próxima aprovação. A alteração custa R$ 450, ocupa espaço para 100 blocos, desloca um pedreiro de apoio e reduz o ritmo da próxima vistoria em 65%.
- Fiscalização, ruído após hora extra e mudança de planta trazem novas escolhas. Cada inspeção aprovada mostra quanto entrou no caixa.

## Continuar uma obra

A partir da versão 3.9, **Continuar** recupera a última obra iniciada no aparelho. A partida volta pausada, com os mesmos profissionais, cartas, estoque e compromissos. Há uma vaga de salvamento automático. Na 3.11, cada cidade conserva a previsão inicial e os alvos do quadro até uma entrega válida. Reiniciar ou trocar os profissionais mantém esses sorteios. O sandbox não libera uma nova sequência. A retomada conserva a sequência de sorteios da partida. Uma obra da 3.9 migra automaticamente no mesmo armazenamento local. Se o save for incompatível, um aviso aparece e a substituição exige confirmação. Limpar os dados locais apaga os saves.

O mapa mostra a melhor classificação e o maior saldo por cidade. No mapa ou em **Configurações**, ative **Campanha em sequência** para liberar a próxima cidade após uma entrega. O padrão mantém as seis cidades disponíveis. O sandbox libera o mapa e não registra recordes.

## Primeira obra

1. Toque em **Entrar no jogo** e escolha uma cidade no mapa ou na lista. Comece por Passo Fundo para aprender o ritmo das entregas.
2. Abra **Planejar obra**. Escolha a equipe, compare fornecedores e distribua as cargas pela agenda. O **Plano rápido** monta uma proposta que você pode editar antes de gastar.
3. Quando uma frente abrir, o relógio para. Escolha uma carta para cada casa disponível e confirme. Uma equipe pode começar o próximo piso enquanto outra fecha o anterior.
4. Acompanhe estoque, contratações a caminho e previsão do tempo. O jogo quita os boletos pendentes antes de conferir o saldo final.

### Durante e depois da obra

**Parados hoje** mostra quanto das diárias já foi perdido e o custo diário da equipe que está sem frente agora. Toque no indicador para abrir Equipe. Dispensar alguém reduz o ritmo de perda sem devolver o custo acumulado. Pedreiros reservados só contam quando entram na obra.

Os três primeiros atrasos de fornecedor abrem decisões individuais. Depois, as cargas atrasadas passam para o dia seguinte sem taxa. Em **Agenda**, cada carga pode ser adiada, cancelada ou substituída por uma compra emergencial com adicional de 18%. A troca só ocorre se houver caixa.

Na entrega, compare o resultado com o recorde anterior. **Próxima obra** abre o planejamento em branco da cidade seguinte. Se faltou pouco para a terceira estrela, veja o que melhorar e toque para repetir. Na falência, confira os valores que pesaram no caixa. Estoque e ociosidade ajudam a explicar gastos já registrados e não são cobranças adicionais.

### Montar um plano manual

Compare os três candidatos de cada função nos seletores abaixo dos retratos. A escolha fica salva por cidade. Toque no retrato para incluir o profissional no contrato.

**Dimensionar equipe** sugere quantidades de acordo com os profissionais escolhidos. Pedreiros reservados só entram e passam a receber quando a primeira estrutura fica pronta. Até lá, a reserva pode ser reduzida sem custo em **Equipe**. Use **Gestão** para ver os profissionais disponíveis.

A partir de Nova York, experimente **Comprar em lote** na agenda ou nos fornecedores. As cargas do plano inicial ficam 6% mais baratas em Nova York e 4% nas demais cidades avançadas. O lote exige pelo menos três cargas na agenda inicial, somando os materiais. Plano rápido e Limpar tudo mantêm essa preferência. As condições variam por fornecedor.

| Oferta | Entrada | Por entrega | Quatro dias depois |
|---|---:|---:|---:|
| Econômica | 60% | 25% | 15% |
| Intermediária | 50% | 20% | 30% |
| Expressa | 40% | 20% | 40% |

A carta Caixa ainda paga R$ 400. Alvos e trios deixam de render dinheiro, mas as combinações continuam valendo para a terceira estrela. Pedidos durante a execução seguem o preço normal.

Compare o preço total, a entrada e o risco de atraso por carga. O valor após quatro dias é cobrado por entrega. A projeção reserva o custo de todos os contratos, incluindo boletos que venceriam depois da obra. Atrasos, remarcações e cartas podem mudar o saldo.

Na agenda, **Distribuir cargas** preenche apenas materiais sem agendamento. Para editar um material, escolha **1×**, **2×** ou **Apagar** e toque nos dias desejados. **Redistribuir** refaz apenas a programação do material selecionado.

Arraste para mover a câmera e use a pinça ou a roda do mouse para aproximar. Em 3D, gire com dois dedos, botão direito ou Shift e arraste. Dois toques restauram a vista.

## Contratos

Os materiais indicam o consumo total antes de descontar o estoque inicial. A última coluna traz as metas para três estrelas, além de entregar no prazo, sem empréstimo de resgate.

| Cidade e obra | Andares | Caixa inicial | Prazo | Concreto / ferro / blocos | Trios / pontos |
|---|---:|---:|---:|---:|---:|
| Passo Fundo · Residencial Araucária | 3 | R$ 39.700 | 8 dias | 90 / 120 / 900 | 4 / 4.500 |
| Lisboa · Varandas do Tejo | 4 | R$ 58.500 | 9 dias | 128 / 168 / 1.260 | 7 / 5.000 |
| Nova York · Hudson Lofts | 5 | R$ 74.600 | 10 dias | 170 / 230 / 1.700 | 10 / 5.500 |
| Manaus · Jardins do Rio | 6 | R$ 111.000 | 17 dias | 192 / 270 / 1.980 | 12 / 6.000 |
| Sapporo · Casa das Neves | 7 | R$ 118.000 | 16 dias | 252 / 336 / 2.240 | 15 / 6.500 |
| Dubai · Torre Miragem | 12 | R$ 222.000 | 24 dias | 456 / 624 / 4.320 | 28 / 9.000 |

Em **Manaus**, chove todos os dias. A cobertura de R$ 2.100 protege o estoque até o fim da obra. Sem ela, a cada manhã a partir do segundo dia você perde 12% dos blocos, com mínimo de 30 e limite do estoque. A chuva reduz em 35% a produção de estrutura e alvenaria, mesmo com cobertura.

Em **Sapporo**, a neve reduz em 25% a velocidade da estrutura e em 15% a da alvenaria. Em **Dubai**, as 36 etapas exigem reservas para as renovações de equipe e atenção à ordem das descargas.

## Antes de começar

Na agenda, **Sem cartas** estima o saldo sem efeitos do tabuleiro. **Com boas cartas** considera apenas Caixa no lote. No contrato comum, soma os pagamentos de Caixa, metade dos alvos arredondada para baixo e a meta de trios da fase. Essa simulação não antecipa dinheiro e não inclui ganho de velocidade. A estimativa de descarga considera a fila e o limite do depósito. Atrasos, cartas, clima e decisões durante a obra podem alterar o resultado.

A revisão custa R$ 60 por turno. Faça antes das 12h e antes de autorizar hora extra. O risco de afastamento no turno normal cai de 1,5% para 0,5% em Passo Fundo e Lisboa, e de 6% para 1% nas outras cidades. O afastamento aparece no canteiro e em Equipe até o retorno do servente. Com hora extra, vale um único sorteio de incidente com risco de 12% ou 4% após a revisão. Durante uma decisão, apenas as respostas ficam disponíveis. Você pode silenciar a pergunta sobre hora extra e continuar autorizando manualmente.

## Como usar as cartas

O baralho tem uma carta de cada tipo por andar. Todos os pisos compartilham esse baralho. Uma escolha confirmada é definitiva.

| Carta | Efeito |
|---|---|
| Ritmo | Acelera a etapa em 22%. O material acaba mais cedo. |
| Caixa | Paga R$ 400 ao concluir a etapa. |
| Frete | Acelera a etapa em 5% e permite antecipar uma carga futura para hoje. |

No contrato comum, cada sequência horizontal ou vertical de três cartas diferentes rende R$ 300 quando as etapas terminam. Cada alvo ★ atendido rende R$ 250. Cada combinação paga uma vez.

## Como testar no celular

O sandbox exibe FPS e o renderizador em uso durante a obra. A resolução interna é limitada a duas vezes a dimensão em pixels CSS por eixo.

Deixe **Configurações → Sandbox** desligado para avaliar a dificuldade normal. O sandbox libera ferramentas de teste, resgate após falência e jogo livre. A preferência fica salva no aparelho quando o armazenamento local está disponível.

Experimente uma partida com o plano rápido e outra com a sua agenda. Ao relatar um problema, inclua a versão, o aparelho, a cidade, o dia, o andar e a última ação. Uma captura com o estoque e o relógio ajuda a reproduzir uma parada. Oculte notificações e dados pessoais.

## Rodar no computador

Na raiz do repositório, com Python 3 instalado, execute

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory prototype
```

Abra [o jogo local](http://127.0.0.1:8000/). Para comparar os renderizadores, use [3D](http://127.0.0.1:8000/?3d), [arte ilustrada](http://127.0.0.1:8000/?arte) ou [2D](http://127.0.0.1:8000/?2d).

### Testes e balanceamento

Com Node.js 20 ou superior, execute na raiz

```sh
node --test prototype/crew.test.cjs prototype/board.test.cjs
node prototype/balance.cjs 24
node prototype/choices.cjs 24 0,1,2,3,4,5 ignorar,gestao
node prototype/choices.cjs 24 2 etapa,adiantar
node prototype/choices.cjs 24 5 livre
```

O simulador `balance.cjs` compara quatro estratégias nas seis obras, com as mesmas 24 sementes por estratégia. Nas quatro cidades avançadas, também testa compra em lote sem efeitos das cartas. Usa plano rápido, cobertura, espera por atrasos, renovação da equipe e recusa do aditivo. A estratégia de metas conhece a solução do quadro. Ela serve como referência de desempenho máximo. O controle sem efeitos desliga os bônus e os multiplicadores das cartas. Os resultados não estimam as chances de vitória de pessoas jogando.

## Projeto e créditos

- [Regras e design](docs/design.md) · [Guia de arte](docs/guia-de-arte.md) · [Histórico dos testes](docs/historico-e-playtests.md)
- [Simulação e interface](prototype/index.html) · [Cena 3D](prototype/scene3d.js) · [Cena ilustrada](prototype/sceneArt.js)
- [Three.js r170 e utilitários](prototype/vendor/THREE-LICENSE.txt) sob licença MIT. Contornos do mapa de [Natural Earth](https://www.naturalearthdata.com/), em domínio público.
