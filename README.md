# Prumo

Jogo mobile de gerenciamento de obra: um prédio que sobe andar por andar, com caixa, equipes, materiais, guindastes, contratos de fornecimento e prazo para fechar. Cada fase é um prédio diferente, com recursos, caixa inicial e prazo próprios.

> **Estado atual:** protótipo web jogável (v7, cena em 3D) para validar o loop. O canal definitivo do jogo é **Godot**; o protótipo no navegador existe para testar regras, decisões e tela antes da produção.

## Como rodar o protótipo

Sirva a pasta `prototype/` e abra no navegador (por exemplo `cd prototype && python3 -m http.server`, depois `http://localhost:8000`). A cena 3D usa módulos JavaScript, que o navegador não carrega direto de um arquivo local: aberto com duplo clique, o jogo funciona com a cena 2D antiga. A tela é pensada para celular, em retrato, tela fixa e sem rolagem. `?2d` no endereço força a cena 2D.

## O que tem neste repositório

- `prototype/index.html` — protótipo jogável (abertura, planejamento pré-obra, obra em tempo real, eventos, vitória/derrota) e cena 2D de reserva.
- `prototype/scene3d.js` — cena 3D do canteiro (three.js): todos os modelos são feitos em código, sem arquivos de arte.
- `prototype/vendor/` — three.js r170 e dois utilitários dele (licença MIT em `THREE-LICENSE.txt`).
- `docs/design.md` — decisões de design e regras do jogo.
- `docs/historico-e-playtests.md` — evolução v1 → v5, vereditos de playtest e pendências conhecidas.
- `docs/simulacao-v2.md` — relatório da simulação de balanceamento da v2.
- `assets/conceito/` — imagens e GIFs de conceito gerados na exploração visual.
- `assets/playtests/` — capturas de playtest (v6 em `assets/playtests/v6/`, cena 3D em `assets/playtests/v7/`).

## A ideia em uma frase

Não é jogo idle: a obra opera enquanto o jogador decide — contrata, cota, programa entregas, reage a eventos e faz o dinheiro dar certo até entregar o prédio.
