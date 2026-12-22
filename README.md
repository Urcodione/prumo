# Prumo

Jogo mobile de gerenciamento de obra: um prédio que sobe andar por andar, com caixa, equipes, materiais, guindastes, contratos de fornecimento e prazo para fechar. Cada fase é um prédio diferente, com recursos, caixa inicial e prazo próprios.

> **Estado atual:** protótipo web jogável (cena 3D com WebGL e alternativa ilustrada) para validar o loop. O canal definitivo do jogo é **Godot**; o protótipo no navegador existe para testar regras, decisões e tela antes da produção.

## Como rodar o protótipo

Sirva a pasta `prototype/` e abra no navegador (por exemplo `cd prototype && python3 -m http.server`, depois `http://localhost:8000`). A cena 3D abre por padrão. Se o WebGL não iniciar, o jogo tenta a cena ilustrada. Para escolher manualmente, use `?arte` para sprites ou `?2d` para a cena desenhada em código. O endereço com `?3d` continua disponível. Abrir o index.html do repositório por duplo clique pode bloquear os módulos e deixar apenas a versão 2D.

Arraste para deslocar a câmera e use a pinça ou a roda do mouse para o zoom. Em 3D, gire dois dedos ou arraste com o botão direito ou Shift pressionado para mudar o ângulo. Dois toques no canteiro restauram a vista inicial. A tela é pensada para celular, em retrato, tela fixa e sem rolagem. `?3d` no endereço abre a cena 3D e `?2d` a 2D desenhada em código.

## Tabuleiro da obra

**Entrar no jogo** abre um mapa navegável. Escolha uma cidade para ver o edifício e toque em **Planejar obra**. Nada é contratado ou pago ao navegar. O plano rápido é opcional dentro do planejamento. A previsão inicial usa o ritmo base, sem os bônus do tabuleiro.

Em **Configurações**, o modo sandbox começa desligado. Ativá-lo libera ferramentas de teste, resgate após falência e jogo livre após entrega. A preferência fica salva no aparelho quando o armazenamento local está disponível.

A prévia da missão foi renderizada com o modelo 3D do jogo. O mapa usa os contornos de terra do [Natural Earth, 1:110m](https://www.naturalearthdata.com/), de domínio público.

Quando uma frente abre, o relógio para. Toque na casa disponível, escolha uma carta e confirme. Se duas frentes abrirem juntas, distribua as cartas antes de retomar. A escolha é definitiva e há uma carta de cada tipo por andar no baralho compartilhado.

- **Ritmo** acelera a produção em 22%.
- **Caixa** paga R$ 400 ao concluir a etapa.
- **Frete** acelera a produção em 5% e permite antecipar uma carga futura para hoje. Verifique o espaço no estoque e o pagamento na entrega.

Cada trio consecutivo horizontal ou vertical com três cartas diferentes rende R$ 300 quando as etapas terminam. Cada alvo ★ cumprido rende R$ 250. O mesmo trio paga apenas uma vez. Para as três estrelas, entregue no prazo, sem resgate e com as metas de combinações e pontuação abaixo.

| Obra | Andares | Caixa | Prazo base | Concreto / ferro / blocos | Trios | Pontos |
|---|---:|---:|---:|---|---:|---:|
| Passo Fundo · Residencial Araucária | 3 | R$ 38.000 | 8 dias | 90 / 120 / 900 | 4 | 4.500 |
| Lisboa · Varandas do Tejo | 4 | R$ 50.700 | 9 dias | 128 / 168 / 1.260 | 7 | 5.000 |
| Nova York · Hudson Lofts | 5 | R$ 69.800 | 10 dias | 170 / 230 / 1.700 | 10 | 5.500 |

As fachadas específicas usam o motor 3D. As quantidades representam o consumo total antes do estoque inicial. Os boletos pendentes são quitados antes da vitória.

Para comparar estratégias, rode `node prototype/balance.cjs 24`. O simulador usa as mesmas sementes para cada estratégia com plano rápido, cobertura de chuva, espera por atrasos e renovação da equipe. Não aceita o aditivo. A estratégia de metas usa a solução perfeita como limite superior e o controle sem efeitos desativa bônus e velocidade. Os resultados não estimam a taxa de vitória de jogadores reais.

Execute `node --test prototype/crew.test.cjs prototype/board.test.cjs` para verificar a equipe e o tabuleiro.

## Planejamento e equipe

A cada nova obra, inclusive ao repetir a fase, o jogo sorteia três profissionais entre nove. Há duas opções de engenharia e uma de mestre de obras. A escolha fica estável durante o planejamento. O jogo evita repetir o trio da partida anterior quando o armazenamento local está disponível.

O **Plano rápido** ajusta o número de serventes ao bônus da equipe e monta uma agenda inicial. Confira as entradas, as diárias e as entregas antes de começar. A previsão de chuva aparece em dias variáveis. A cobertura protege os blocos, mas a chuva ainda reduz em 35% o ritmo da estrutura e da alvenaria.

## O que tem neste repositório

- `prototype/index.html` — protótipo jogável (abertura, planejamento pré-obra, obra em tempo real, eventos, vitória/derrota) e cena 2D de reserva.
- `prototype/sceneArt.js` — seleção da cena, interface e alternativa com a arte ilustrada (sprites) de `prototype/arte/`.
- `prototype/arte/` — arte otimizada para celular (WebP, ~2,5 MB), gerada de `assets/arte/` por `tools/otimizar-arte.py`.
- `prototype/scene3d.js` — cena padrão em Three.js com veículos, equipe articulada, grua e depósito.
- `prototype/vendor/` — three.js r170 e dois utilitários dele (licença MIT em `THREE-LICENSE.txt`).
- `docs/design.md` — decisões de design e regras do jogo.
- `docs/historico-e-playtests.md` — evolução v1 → v5, vereditos de playtest e pendências conhecidas.
- `docs/simulacao-v2.md` — relatório da simulação de balanceamento da v2.
- `assets/arte/` — arte original recebida (PNG, WebP, SVG e modelos GLB dos caminhões), com `integracao.txt` e a prancha de referência.
- `docs/guia-de-arte.md` — guia usado para pedir a arte.
- `assets/conceito/` — imagens e GIFs de conceito gerados na exploração visual.
- `assets/playtests/` — capturas de playtest (v6 em `assets/playtests/v6/`, cena 3D em `assets/playtests/v7/`).

## A ideia em uma frase

Não é jogo idle: a obra opera enquanto o jogador decide — contrata, cota, programa entregas, reage a eventos e faz o dinheiro dar certo até entregar o prédio.
