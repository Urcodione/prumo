# Prumo

Jogo mobile de gerenciamento de obra: um prédio que sobe andar por andar, com caixa, equipes, materiais, guindastes, contratos de fornecimento e prazo para fechar. Cada fase é um prédio diferente, com recursos, caixa inicial e prazo próprios.

> **Estado atual:** protótipo web jogável (v6) para validar o loop. O canal definitivo do jogo é **Godot**; o protótipo no navegador existe para testar regras, decisões e tela antes da produção.

## Como rodar o protótipo

Abra `prototype/index.html` no navegador (arquivo único, sem build e sem servidor). A tela é pensada para celular, em retrato, tela fixa e sem rolagem.

## O que tem neste repositório

- `prototype/index.html` — protótipo jogável v6 (abertura, planejamento pré-obra, obra em tempo real com cena desenhada em código, eventos, vitória/derrota). Arquivo único de ~210 KB, sem imagens externas.
- `docs/design.md` — decisões de design e regras do jogo.
- `docs/historico-e-playtests.md` — evolução v1 → v5, vereditos de playtest e pendências conhecidas.
- `docs/simulacao-v2.md` — relatório da simulação de balanceamento da v2.
- `assets/conceito/` — imagens e GIFs de conceito gerados na exploração visual.
- `assets/playtests/` — capturas de playtest (v6: antes/depois em `assets/playtests/v6/`).

## A ideia em uma frase

Não é jogo idle: a obra opera enquanto o jogador decide — contrata, cota, programa entregas, reage a eventos e faz o dinheiro dar certo até entregar o prédio.
