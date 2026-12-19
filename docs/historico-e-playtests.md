# Histórico e playtests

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

## Em aberto

- Nível de detalhe dos recursos (equipes, materiais, equipamentos).
- Desenho de fases e tipos de contrato; campanha.
- Eventos em profundidade; segurança como sistema detalhado.
- Monetização além do empréstimo ao zerar o caixa.
- Acabamento e instalações (elétrica/hidráulica) como etapas.
- Traço de arte definitivo; transição para Godot.
