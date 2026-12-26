# Histórico e playtests

## 4.2 · Três idiomas (em preparação)

Internacionalização para apresentar o jogo em fóruns gringos de indie
games em busca de colaboradores: interface em português, espanhol e
inglês, detecção automática na primeira abertura, seletor de idioma nas
opções e save da 4.1 compatível. README ganhou seção em inglês e nota em
espanhol. Números de validação e veredito no aparelho pendentes — ver
[release 4.2](releases/4.2.md).

## 4.1 · Pacote pós-auditoria

Pacote único a partir da auditoria profunda da 4.0 (sem P0; base sólida:
caixa sem bônus entrega nas seis cidades), integrado das três frentes
(economia/motor, tabuleiro/ritmo/save, UI/performance/docs) com os
guardrails remedidos: caixa sem mini/cartas 120/120 nas seis cidades
(Lisboa no prazo 106/120), estratégia do Felipe em Dubai 120/120 no
dia 17, ritmo de Dubai dentro do teto. Economia: aditivo liquida na
entrega, vistoria sem teto escondido, hora extra mostra o retrabalho,
projeção honesta (~1%), agenda pelo consumo (Dubai dia 21→17; saldo
folgado pós-agenda é decisão de PAY do Felipe, não recalibrado),
fornecedor/fundação/interna sem resposta certa, mini-objetivo por
cidade. Tabuleiro desligável, 3ª estrela com gradiente, lote pagando
metade, save validado em profundidade com fuzz, guardas no motor.
UI/performance/docs:
piso de toque de 44px em todos os alvos, Cartas/Ordens/parados junto ao
dock (polegar), HUD medido de verdade para a câmera não nascer sob os
botões, chuva como gota com respingo nos três modos (3D, arte e 2D),
sem `backdrop-filter` sobre o canvas, pausado sem `JSON.stringify` por
quadro, fonte do sistema assumida (os nomes Barlow nunca carregavam),
contraste AA nos botões laranja/verde, gesto de câmera também no `?2d`,
decisão aberta congela a câmera, preview de Ritmo/Frete em dias, eco sem
antialias/sombra suave, sandbox com draws/triângulos, aviso ao cair para
arte/2D e caminho de teste no celular versionado (APK por workflow,
`tools/android/`). Toque, FPS e beleza seguem sendo veredito no aparelho.

## 4.0 · Seis cidades, da fundação à vistoria

Fundação como primeira decisão, frentes internas em paralelo, vistoria
final obrigatória com retrabalho em reais, seis cidades com climas e
bairros próprios (Passo Fundo a Dubai, 12 andares), tabuleiro adiável no
badge sem sobrepor compras e caixa base que entrega sem mini-objetivo nem
cartas. Saiu só como pacote web, sem APK — corrigido na 4.1.

## 3.22 · Controles de toque e menus de trabalho

Atalhos de caixa/cartas/estoque sobre a cena, menus de gestão em tela
única e alvos de toque revisados no aparelho.

## 3.21 · Caixa base entrega o prédio

Playtest no aparelho mostrou o caixa quebrando no fluxo mesmo com
tabuleiro e mini-objetivo rendendo. Correção: o caixa base entrega a obra
com plano razoável sem bônus (mini/tabuleiro são sobra no fim), cargas e
agenda dimensionadas pelo consumo da equipe, tabuleiro como badge adiável
com preview e reação visível ao ganho.

## 3.17–3.20 · Rodadas gráficas

Panoramas e neve de Sapporo, bairros e HUD integrados à cena, fachadas
integradas, frota com faróis e equipe animada. Validadas sem regressão de
economia/ritmo; animação, toque e FPS ficaram para o veredito no aparelho.

## Protótipo 3.16 · Ritmo sem dispensa obrigatória

`node prototype/choices.cjs 24 0,1,2,3,4,5 ignorar,gestao` usa o plano rápido, primeira carta disponível por tipo, lote a partir de Nova York, cobertura e renovação. A política ignorar recusa opcionais. Gestão aplica apoio automático e reserva por frente, com bomba apenas na reta final em Dubai. As ordens ficam salvas até serem desligadas ou até a obra terminar.

| Cidade | Vitórias sem ordens | Balões | Aberturas | Células | Pausas | Toques mínimos | Mediana (s) | Vitórias com ordens | Variação de saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Passo Fundo | 24 | 7,6 | 6,4 | 9 | 14 | 16,6 | 22,7 | 24 | +R$ 1.205 |
| Lisboa | 24 | 7,6 | 8,9 | 12 | 16,5 | 19,6 | 22,3 | 24 | +R$ 2.365 |
| Nova York | 24 | 9,6 | 11 | 15 | 20,6 | 24,6 | 24,8 | 24 | +R$ 806 |
| Manaus | 24 | 13,1 | 13 | 18 | 26,1 | 31,1 | 35,6 | 24 | +R$ 2.594 |
| Sapporo | 23 | 12 | 15 | 21 | 27 | 33 | 28 | 24 | +R$ 2.069 |
| Dubai | 24 | 15 | 25 | 36 | 40 | 51 | 37,3 | 24 | +R$ 3.328 |

As métricas de ritmo usam a política ignorar. As pausas somam balões e aberturas do quadro. A estimativa mínima de toques soma balões e células, sem navegação ou confirmação. A mediana é calculada por partida e depois promediada. Em Dubai, a média de repetições além da primeira ocorrência de cada tipo foi 5,8, máximo 6. O maior intervalo entre oportunidades foi 38 s nas seis cidades, contando também as mudanças no atalho acionável do turno, sem exigir interação. O motor roda a 1× em passos de 0,05 s, com decisões imediatas e sem custo de renderização.

Sapporo manteve 23/24 no simulador local sem ordens. Na semente de índice 17 faltaram R$ 537 na renovação do dia 15. O relatório externo com passos de 0,2 s registrou 24/24 na versão anterior. Nenhum ajuste de orçamento ou adiantamento foi aplicado.

## Protótipo 3.15 · Ritmo e liquidez

Cada linha usa as mesmas 24 sementes em `node prototype/choices.cjs 24 0,1,2,3,4,5 lote,sem,veteranos,janela`. A política lote usa plano rápido, lote a partir de Nova York, primeira carta disponível por tipo, cobertura, renovação, espera por atraso e recusa das demais opções. A coluna de decisões conta diálogos com pelo menos duas opções habilitadas. O intervalo inclui também aberturas do quadro, início e fim. Mede tempo do motor a 1× com respostas imediatas e sem renderização. Não inclui tempo de leitura ou toque. A meta de 60 s vale para a média dos maiores intervalos de cada partida.

| Cidade | Decisões | Intervalo máximo médio | Pior intervalo | Duração média | Vitórias sem efeitos | Com carreira máxima | Bomba na reta final, variação de caixa |
|---|---:|---:|---:|---:|---:|---:|---:|
| Passo Fundo | 17,2 | 53,4 s | 54 s | 393 s | 24 | 24 | +R$ 269 |
| Lisboa | 22,7 | 53,4 s | 54 s | 487 s | 24 | 24 | +R$ 25 |
| Nova York | 27,7 | 49,9 s | 53 s | 570 s | 24 | 24 | +R$ 790 |
| Manaus | 43,8 | 46,4 s | 55 s | 971 s | 20 | 21 | +R$ 3.077 |
| Sapporo | 39,8 | 54,3 s | 55 s | 910 s | 22 | 22 | +R$ 238 |
| Dubai | 72,2 | 54,2 s | 63 s | 1.493 s | 22 | 22 | +R$ 2.539 |

As colunas de vitórias comparam `sem` e `veteranos`, ambas sem bônus do quadro. A coluna da bomba compara `janela` com `lote` a partir da conclusão da penúltima estrutura. As três primeiras colunas numéricas e a duração usam `lote`. As médias de saldo incluem derrotas. A coluna de mínimos no simulador é a média do menor saldo observado em cada partida.

- `node prototype/choices.cjs 24 5 lote,mover` em Dubai. Remanejar sempre reduziu a ociosidade média de R$ 31.358 para R$ 25.717 (18%), mas o saldo médio caiu de R$ 5.557 para R$ 3.911 e as vitórias de 24 para 23. A equipe continua na folha e retorna no próximo turno.
- `node prototype/choices.cjs 24 2 lote,etapa,adiantar` em Nova York. Verba inicial venceu 24 vezes com R$ 3.781 em média. Por etapa, esperar a aprovação venceu 20 vezes com R$ 4.445. Antecipar todas venceu 23 com R$ 3.678. Contratos antigos conservam suas medições originais.
- `node prototype/choices.cjs 24 0 base,grua` em Passo Fundo. Com metas, o saldo médio passou de R$ 5.297 para R$ 7.804 com grua diária. A vantagem ainda é grande.
- Obras de seis andares ou mais alternam fiscalização, alteração e oferta de blocos a cada três dias a partir do dia 8–10. O recibo usa a cotação dos materiais e o tempo produtivo de armadores e pedreiros. As saídas e a ociosidade desde a medição anterior abrangem todas as frentes e não devem ser somadas ao custo direto.
- 62 testes automatizados. Retomada do planejamento e da medição em navegador de 360 × 700. Ainda falta observar em aparelho se a frequência de decisões cansa, especialmente em Dubai.

## Protótipo 3.14 · Custo das decisões

Execute `node prototype/choices.cjs 6` para comparar 150 partidas com plano rápido, cartas de meta, seis sementes por estratégia e cidade. O dia médio inclui falências. As estratégias de reta final alugam a partir da conclusão da penúltima estrutura. Resultados da amostra em reais, arredondados.

| Cidade e estratégia | Vitórias | Dia médio | Saldo médio | Mínimo médio |
|---|---:|---:|---:|---:|
| Dubai, base | 6/6 | 24 | 13.676 | 13.676 |
| Dubai, bomba diária | 6/6 | 23,5 | 14.172 | 14.172 |
| Dubai, bomba na reta final | 6/6 | 23,5 | 15.672 | 15.672 |
| Dubai, grua diária | 6/6 | 23,8 | 11.342 | 11.342 |
| Dubai, grua na reta final | 6/6 | 23,8 | 13.952 | 13.952 |
| Nova York, verba inicial | 6/6 | 9,7 | 4.410 | 4.410 |
| Nova York, por etapa | 5/6 | 9,5 | 4.878 | 2.267 |
| Passo Fundo, base | 6/6 | 7 | 5.285 | 4.236 |
| Passo Fundo, alteração do cliente | 4/6 | 7,3 | 4.109 | 3.203 |

O mínimo mede o menor saldo observado por partida. A previsão sem cartas considera que as despesas podem vencer antes das medições do dia. A fiscalização acontece mesmo após aluguel ou revisão. A derrota reserva espaço para a ociosidade e mostra o aluguel pago. Obras sem calendário recebem os eventos a partir da semente salva. Contratos por etapa em andamento preservam o pagamento anterior. Registrar a mesma entrega duas vezes não duplica a carreira.

## Protótipo 3.13 · Contratos, carreira e desafio semanal

O calendário usa a semente da obra. A fiscalização pode restringir aluguel e hora extra no turno sem revisão. Após hora extra, barreiras de R$ 240 permitem estender o turno apesar da reclamação. Aceitar a alteração do cliente custa R$ 450, reduz o ritmo da próxima inspeção em 25% e acrescenta R$ 850 ao pagamento. A carreira e os recordes semanais são locais.

- 52 testes automatizados. Os 672 cenários de `node prototype/balance.cjs 24` mantiveram os resultados agregados da 3.12 com contrato padrão, sem aluguel e recusando os novos custos.
- Nova York, 120 simulações adicionais com pagamento por etapa. Cartas aleatórias subiram de 17 para 21 vitórias em 24. Com metas, ambos os contratos venceram 24 de 24. Com lote e sem efeitos das cartas, o saldo médio passou de R$ 465 para R$ 1.965.
- Seis semanas a partir de 21/12/2026, plano rápido, metas e lote quando exigido. Cinco entregas no prazo com a equipe inicial. Em Sapporo, com Luiz e nove combinações dos outros dois profissionais, as três com Rita entregaram no dia 15. Resultado específico desse sorteio e estratégia.
- Navegador em tela estreita, retomada do desafio e do pedido do cliente, pagamento, aluguel e conquistas. Sem validação física no Android.

## Protótipo 3.12 · Horizonte 1

A primeira visita ao mapa sugere Passo Fundo e mantém todas as cidades disponíveis. Missão e planejamento apresentam o quadro antes da largada. O HUD discrimina custo acumulado no dia, ritmo de perda e equipes sem frente. A falência destaca compromissos e custos em reais.

A vitória mostra recorde anterior, metas pendentes e acesso ao próximo planejamento. A repetição ganha destaque com duas estrelas, sem empréstimo, se faltarem no máximo um dia, uma combinação e 10% da meta de pontos. Na última cidade, a repetição também aparece em destaque quando ainda faltam estrelas. Os critérios de pontuação permanecem iguais.

Os três primeiros atrasos pausam a partida. Os demais passam para o dia seguinte sem taxa e ficam agrupados na Agenda, com ações por carga. Em 12 partidas extras de Dubai seguindo as metas do quadro, ocorreram três pausas por atraso em cada partida e de zero a oito atrasos adicionais agrupados.

Passaram 46 testes automatizados. O Chrome em 360 × 640 validou os atalhos de vitória, o diagnóstico de falência com aditivo, o indicador de ociosidade, a sugestão inicial, as prévias do quadro e a retomada durante atraso. Em 360 × 750 também foram verificados reinício, migração, campanha e renderizadores. Sem validação em aparelho físico.

As 672 partidas de `node prototype/balance.cjs 24` reproduziram todas as colunas do simulador da 3.11. A tabela abaixo continua válida. O simulador já optava por aguardar entregas atrasadas.

## Protótipo 3.11 · 22 de dezembro de 2026

O simulador executou 672 partidas com 24 sementes por cenário. As colunas contam entregas no prazo com saldo positivo. Os controles sem efeitos mantêm a escolha de cartas para abrir frentes, com produção normal e sem pagamentos do quadro. A equipe é a sugestão inicial, sem revisão de segurança.

| Cidade | Metas | Por tipo | Sem efeitos | Aleatórias | Lote sem efeitos |
|---|---:|---:|---:|---:|---:|
| Passo Fundo | 24 | 24 | 24 | 24 | — |
| Lisboa | 24 | 24 | 21 | 24 | — |
| Nova York | 24 | 13 | 0 | 17 | 24 |
| Manaus | 24 | 21 | 1 | 23 | 20 |
| Sapporo | 24 | 19 | 0 | 22 | 22 |
| Dubai | 24 | 2 | 0 | 20 | 22 |

Lisboa subiu de 17 para 21 entregas sem efeitos, mantendo o orçamento de R$ 57.000. Manaus com lote foi de 18 para 20. O lote usa condições de pagamento por fornecedor e exige três cargas no total.

Passaram 41 testes do quadro e da equipe. No Chrome com tela de 360 × 750 verificamos troca de candidato, reinício, recarga, migração, decisão de chuva, afastamento e renovação da semente após a entrega. Falta medir FPS e persistência no Android físico.

## Protótipo 3.10 · 22 de dezembro de 2026

Vitórias no prazo com saldo positivo em 24 sementes por estratégia. O simulador usa o plano rápido e mantém os incidentes do turno normal sem comprar a revisão. Nos dois controles sem efeitos, as cartas liberam as etapas, mas não alteram a produção nem pagam prêmios. O lote está disponível a partir de Nova York.

| Cidade | Metas | Por tipo | Sem efeitos | Aleatórias | Lote sem efeitos |
|---|---:|---:|---:|---:|---:|
| Passo Fundo | 24 | 24 | 24 | 24 | — |
| Lisboa | 24 | 24 | 17 | 24 | — |
| Nova York | 24 | 13 | 0 | 17 | 24 |
| Manaus | 24 | 21 | 1 | 23 | 18 |
| Sapporo | 24 | 19 | 0 | 22 | 22 |
| Dubai | 24 | 2 | 0 | 20 | 22 |

Com incidentes normais, Lisboa caiu para 11 entregas sem efeitos no orçamento antigo. Com R$ 57.000, chegou a 17, abaixo das 22 na 3.9. Em Nova York, o lote sem efeitos terminou com saldo médio de R$ 465. Em Dubai, rendeu em média R$ 971 contra R$ 13.119 no contrato comum com a solução do quadro. Os resultados descrevem o simulador e dependem das sementes escolhidas.

Os 38 testes de quadro e equipe passaram. No Chrome em 360 × 750, conferimos a inicialização dos três renderizadores, a migração de uma partida no formato anterior, a retomada de uma decisão de chuva, o bloqueio da gestão e a campanha. Falta validar desempenho e persistência em Android físico.

## Android 3.9 · 22 de dezembro de 2026

A versão 3.8 introduziu a edição direta da agenda e a reserva dos pedreiros. A 3.9 ajusta os orçamentos, dimensiona equipes por prazo e clima, estima remarcações e permite continuar uma obra. O histórico abaixo também registra a numeração anterior dos protótipos web.

Resultados de `node prototype/balance.cjs 24` em entregas no prazo com saldo positivo. Cada coluna usa 24 sementes por cidade, plano rápido e as mesmas decisões automáticas de eventos.

| Cidade | Metas | Por tipo | Sem efeitos | Aleatórias |
|---|---:|---:|---:|---:|
| Passo Fundo | 24 | 24 | 24 | 24 |
| Lisboa | 24 | 24 | 22 | 24 |
| Nova York | 24 | 17 | 0 | 17 |
| Manaus | 24 | 20 | 1 | 24 |
| Sapporo | 24 | 19 | 0 | 22 |
| Dubai | 24 | 2 | 0 | 20 |

A estratégia de metas conhece a solução do tabuleiro. O controle sem efeitos desativa multiplicadores e pagamentos, mas ainda libera as frentes. As fases avançadas continuam dependentes de bônus ou intervenções no plano. As vitórias automáticas não medem a dificuldade para jogadores reais.

No Chrome offline, conferimos os modos 3D, ilustrado e 2D e a retomada com o quadro e uma decisão de chuva em aberto. Falta medir FPS e persistência após encerrar o aplicativo em Android físico.

## Linha do tempo

- **2026-12-16** — Ideia e decisões de design; exploração visual (conceitos em `assets/conceito/`). Base visual aprovada ("temos algo aqui"), com a ressalva de arte com cara de IA.
- **2026-12-17** — Código autorizado: protótipo no navegador para validar, Godot como canal definitivo. Nome **Prumo** criado em 2026-12-18.

## Versões do protótipo

### v1 — sandbox
Canteiro em canvas, prédio de 3 andares (estrutura → alvenaria → inspeção), relógio 7h–18h com pause/velocidade/noite, compras simultâneas virando caminhões, contratação sem trava, Jorge/Pedro/Luiz, mini-objetivo, vitória/derrota com nota concreta.
**Playtest:** entregou em 8 dias (prazo 10), 3 estrelas, ~R$ 27,5 mil de sobra — mas o jogo andava sozinho; só manter estoque, equipe parada sem consequência, engenheiro já contratado, gráfico "de Paint" no celular.
**Correção pedida:** fase antes da obra (desenho, cotação, compra, programação de entregas pelo consumo diário) e trazer as complexidades discutidas.

### v2 — planejamento pré-obra
Planejamento em 5 passos, ociosidade custando visível, caixa/prazo apertados, entregas programadas com remarcação, eventos que pausam, renovação semanal, cena isométrica mobile-first.
**Simulação (3.000 partidas/cenário, jogador passivo):** plano base termina dia 8 com ~R$ 1,9 mil (projeção prometia R$ 6.520 por ignorar renovação e chuva); Pedro e fornecedores quebravam o caixa por fluxo. Relatório em `docs/simulacao-v2.md`.

### v3 — balanceamento + gráfico da referência
Balanceamento refeito com simulação (1.500 partidas/cenário): plano base passivo termina 100%, dia mediano 7,8, ~R$ 3,9 mil de sobra, projeção batendo; frentes paralelas (estrutura do andar de cima junto com alvenaria/inspeção do de baixo).
**Playtest:** gráfico rejeitado — "parece uma planilha, não existe jogo com rolagem de tela, o jogo é tela fixa", arte longe das imagens geradas.

### v4 — tela fixa
Cena ocupando a tela inteira, zero rolagem, menus como folhas sobrepostas, planejamento em telas cheias visuais.
**Playtest:** piorou — planejamento pré-configurado e maçante; +1 caminhão aumentava todos os recursos; bonecos tipo Paint sobre imagem estática, caminhões enormes deslizando, guindaste só com corda em linha reta; chuva como chuvisco de TV antiga; caixa negativo sem crédito explicado; avisos sobrepostos, jogo sem pausar para decisões e derrota só após entregar toda a fila. Captura em `assets/playtests/v4-captura-felipe.png`.

### v5 — redesenho dos seis pontos
Planejamento do zero em 3 decisões (Equipe/Fornecedores/Agenda) com consequência imediata; pedidos e agenda individuais por material com cancelar/remarcar por entrega; caminhões proporcionais com sombra e trajeto, trabalhadores pequenos com capacete/colete, guindaste com carrinho na lança e cabo vertical; chuva com gotas, respingo e poças; compra sem caixa bloqueada e caixa zerando parando o jogo na hora com fila congelada e oferta de empréstimo de teste; eventos pausando de verdade, um por vez, sem sobrepor o dock. Tela fixa e zero rolagem mantidos.

**Verificação:** jogado em viewport de celular (+1 betoneira mexe só no concreto; caixa zerando congela a fila em R$ 0 sem novas cobranças; evento congela o relógio; chuva sem chuvisco).
**Pendências conhecidas:**
- Projeção do plano básico mostra ~R$ 2,4 mil de sobra, mas a simulação completa fecha ~R$ 2,1 mil: a projeção perde um boleto de R$ 282 cobrado no fechamento. Correção adiada para depois do playtest da v5.
- Veredito do playtest da v5 pendente (planejamento gostoso de decidir? cena parou de parecer colagem?).

### v6 — cena desenhada em código e fluxo de celular (2026-12-19)
**Problema encontrado na v5 do repositório:** a cena da obra carregava `assets/cena.webp` e os caminhões por caminho montado em código (`"assets/"+n`), que nunca foi embutido no HTML. Fora do Muse, a obra aparecia como um céu azul vazio, sem prédio, guindaste, depósito nem caminhões. Em celular de 360×640, as telas sem rolagem cortavam o fornecedor de blocos (sem ele não dá pra avançar), o terceiro pedido de material e a agenda.

**O que mudou:**
- Cena inteira desenhada em canvas, num traço só (2,5D com sombreamento chapado): prédio que sobe pilar por pilar, laje de madeira virando concreto, alvenaria fechando os vãos, janelas que aparecem na inspeção e acendem à noite; guindaste de torre que gira, com carrinho e cabo vertical, sobe junto com o prédio; depósito onde o estoque é visível (nível do silo, camadas de vergalhão, paletes de bloco); caminhões montados em 3D que viram nas curvas, betoneira com balão girando, descarga com mangote/peças voando; andaime com tela, área reservada onde a área gourmet do aditivo sobe, céu com hora do dia, noite com luz de poste e chuva com poças.
- Ícones de caminhão e retratos dos personagens gerados pelo mesmo desenho: sai a arte com cara de IA, o HTML cai de 4,4 MB para ~210 KB e abre rápido no celular.
- Abertura com o nome do jogo sobre a cena viva; aviso para girar o celular quando ele está deitado.
- Celular: folhas e planejamento rolam quando não cabem (nada mais fica cortado), dock com personagens compactos, avisos sobem para o céu e deixam rua e depósito à vista, etiquetas de estoque tocáveis abrem os pedidos, chips de andar compactos com a cor da etapa.
- Regras, simulação e balanceamento intocados.

**Ajustes do primeiro playtest da v6 (2026-12-19):** caminhões redesenhados com mais detalhe (cabine com para-brisa inclinado, rodas redondas com cubo, grade e faróis, balão listrado girando, ferragem amarrada, munck com coluna, lança e paletes embalados); agora nascem fora da tela e chegam pela rua, fazem fila com folga (sem encostar) e fazem a curva com eixo traseiro arrastado, passando pelos portões alargados sem atravessar a cerca. Toda pessoa contratada aparece: quem trabalha está na frente dela (até 9 por função) e quem está parado espera no ponto de espera da obra, com a contagem em cima. À noite a equipe vai embora.

**Ajustes do segundo playtest da v6 (2026-12-19):**
- Depósito cheio barra a descarga: na baia o depósito decide quanto cabe; o caminhão descarrega só isso e o resto volta nele, remarcado pra amanhã com taxa de R$ 350 (o caminhão mostra "CHEIO · volta N"). Antes, o consumo da obra abria espaço aos pouquinhos e o caminhão ficava descarregando de gota em gota, travando a baia.
- Todo aviso que pede escolha pausa o relógio como decisão: acabou material (emergencial, programar entregas ou esperar), caixa apertado (vender sobra, rever entregas ou seguir), frente sem gente ou sem engenheiro e hora extra (uma vez por dia, às 16h). Os avisos do topo ficam só como lembrete.
- Mais desenho: sombras do sol que mudam com a hora (prédio, guindaste e lança, silo, paletes, postes), sombra de contato na base do prédio, fachada pronta com reboco, caixilhos, peitoril, sacada com guarda-corpo de vidro, porta e toldo na entrada; banheiro químico, gerador, tábuas, monte de areia, carrinho de mão e cones nos portões; pedrisco no lote, tufos de grama, árvores com luz e sombra, bonecos com contorno e volume.

**Verificação:** jogado em 390×844, 360×640 e 1280×800 (abertura, 3 passos do planejamento, obra a 4×, decisões, noite, chuva, caixa zerando e obra entregue), sem erro de JavaScript. Capturas em `assets/playtests/v6/`.


**Ajustes do terceiro playtest (2026-12-19):**
- Falta de material com caminhão daquele material já na fila (ou com entrega marcada para mais tarde no dia) não abre mais a decisão de emergencial: vira lembrete "a caminho", sem pausar.
- Entregas chegam na ordem agendada: na agenda do planejamento, a ordem dos toques num dia é a ordem de chegada (as bolinhas do dia mostram a fila). Sobra devolvida por depósito cheio chega primeiro no dia seguinte.
- Caminhão mais ágil no canteiro: entrar, descarregar e sair levava ~2,4 h de jogo; agora ~0,8 h (não freia em cada curva, descarrega em ~25 min).

### v7 — cena em 3D e cartões novos (2026-12-19)
**Pedido do playtest:** "caminhões parecem caixas de fósforo, guindaste palitos, árvores são bolas, cards feios".

**O que mudou:**
- Cena do canteiro refeita em 3D com three.js (`prototype/scene3d.js`), com luz do sol que anda com a hora, sombras projetadas, neblina de distância, noite com postes e janelas acesas, chuva. Todos os modelos são feitos em código: caminhões com cabine arredondada, para-brisa e janelas de vidro, grade cromada, faróis, retrovisores, rodas com aro e porcas, giroflex, tanque e escapamento; betoneira com balão torneado e listrado girando, funil, bica, caixa d'água e escada; carreta de ferro com feixes de vergalhão cintados; munck com guindauto dobrado e paletes de bloco embalados. Guindaste de torre treliçado de verdade (mastro, lança triangular, contra-lança com contrapesos, tirantes, cabine, carrinho, cabo, moitão com gancho e carga). Prédio com pilares e gaiola de ferro, escoras, fôrma e malha da laje, blocos cerâmicos com textura, caixilhos, sacadas de vidro, porta com toldo e cobertura com caixa d'água. Árvores baixo-poli com copa irregular, pinheiros, casas vizinhas com telhado, rua de trás.
- Equipe em 3D (capacete, colete refletivo, braços e pernas animados carregando bloco ou vergalhão), parados no ponto de espera.
- Pinça (ou roda do mouse) aproxima, arrastar move, dois toques voltam ao enquadramento.
- Miniaturas dos caminhões e rostos dos personagens renderizados em 3D para os cartões.
- Cartões e painéis redesenhados: vidro com desfoque, botões "de jogo" com peso, retratos com aro na cor do personagem, folhas com alça, decisão em cartão claro com faixa laranja e botões grandes.
- Sem WebGL (ou com `?2d`), o jogo segue com a cena 2D da v6.

**Verificação:** 390×844, 360×640 e 1280×800, dia, chuva, noite, obra entregue, planejamento, folhas e decisões, sem erro de JavaScript. Capturas em `assets/playtests/v7/`.


### v8 — arte ilustrada embarcada (2026-12-19)
**Ajustes antes da arte:** a obra começa sem pedreiro (só armador e servente são obrigatórios; sem pedreiro o planejamento avisa que a alvenaria espera a contratação). Cena 3D com menos brilho e resolução cheia da tela.

**Arte recebida** (gerada a partir de `docs/guia-de-arte.md`): 180 peças no formato pedido, mais modelos GLB dos caminhões. Originais em `assets/arte/`; versão para celular em `prototype/arte/` (WebP, metade da resolução nos sprites, cenário a 1440 px): de 14,6 MB para ~2,5 MB.

**O que mudou:**
- Cena padrão passa a ser a ilustrada (`prototype/sceneArt.js`): cenário de dia e de noite com transição, prédio em camadas por etapa (pilares de ferro, pilares de concreto, fôrma, laje, alvenaria 25 a 100%, andar pronto e aceso à noite, cobertura), andaime e tela no andar em obra, guindaste com mastro que cresce, topo em 8 direções, cabo, moitão e carga, caminhões em 8 direções cheios e vazios, equipe animada pelas folhas de sprite (andando, carregando, trabalhando, parado, de frente e de costas), depósito com silo, cavaletes de 0 a 6 camadas e paletes cheios ou vazios, objetos do canteiro e área gourmet em 3 estágios. Pinça, arrasto e dois toques continuam.
- Caminho dos caminhões ajustado ao cenário: entram pelo portão da esquerda, descarregam na baia no meio do lote e saem pelo da direita (`ROAD` guarda a cabeça da fila e o ponto de entrar).
- Interface: retratos ilustrados, caminhões dos cartões com a arte, ícones SVG no dock, no topo e na equipe, abertura ilustrada com o logo.
- Ainda não usados: modelos GLB (servem para a cena 3D ou para o Godot), retratos feliz e preocupado, balão girando em vista lateral, árvores, arbustos e postes avulsos (o cenário já os traz).

**Verificação:** 390×844, 360×640 e 1280×800, dia, chuva, noite, obra entregue com área gourmet, planejamento e folhas, sem erro de JavaScript.

## Em aberto

- Nível de detalhe dos recursos (equipes, materiais, equipamentos).
- Desenho de fases e tipos de contrato; campanha.
- Eventos em profundidade; segurança como sistema detalhado.
- Monetização além do empréstimo ao zerar o caixa.
- Acabamento e instalações (elétrica/hidráulica) como etapas.
- Traço de arte definitivo; transição para Godot.
