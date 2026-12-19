# Prumo

Jogo mobile de gerenciamento de obra: um prédio que sobe andar por andar, com caixa, equipes, materiais, guindastes, contratos de fornecimento e prazo para fechar. Cada fase é um prédio diferente, com recursos, caixa inicial e prazo próprios.

> **Estado atual:** protótipo web jogável (v8, cena com arte ilustrada) para validar o loop. O canal definitivo do jogo é **Godot**; o protótipo no navegador existe para testar regras, decisões e tela antes da produção.

## Como rodar o protótipo

Sirva a pasta `prototype/` e abra no navegador (por exemplo `cd prototype && python3 -m http.server`, depois `http://localhost:8000`). A cena ilustrada (padrão) e a 3D usam módulos JavaScript, que o navegador não carrega direto de um arquivo local: aberto com duplo clique, o jogo funciona com a cena 2D desenhada em código. A tela é pensada para celular, em retrato, tela fixa e sem rolagem. `?3d` no endereço abre a cena 3D e `?2d` a 2D desenhada em código.

## O que tem neste repositório

- `prototype/index.html` — protótipo jogável (abertura, planejamento pré-obra, obra em tempo real, eventos, vitória/derrota) e cena 2D de reserva.
- `prototype/sceneArt.js` — cena padrão, com a arte ilustrada (sprites) de `prototype/arte/`.
- `prototype/arte/` — arte otimizada para celular (WebP, ~2,5 MB), gerada de `assets/arte/` por `tools/otimizar-arte.py`.
- `prototype/scene3d.js` — cena 3D do canteiro (three.js), com `?3d`.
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
