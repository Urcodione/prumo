![PRUMO 4.0 — da planta ao canteiro](docs/imagens/capa-4.webp)

# PRUMO

**O caminhão de concreto chegou. A baia está cheia. Vale pagar para adiar a entrega ou acelerar a estrutura?**

PRUMO é um jogo de gestão de obras em tempo real para celular. Você começa com um terreno e um contrato. Escolhe a fundação, contrata a equipe, negocia com fornecedores e acompanha cada andar até a vistoria. O objetivo é entregar no prazo com dinheiro em caixa.

[Guia de jogo](docs/guia-de-jogo.md) · [Versão 4.0](docs/releases/4.0.md) · [Controles por toque](docs/imagens/controles-322.webp)

## Seis cidades

![Passo Fundo, Lisboa e Nova York acima. Manaus, Sapporo e Dubai abaixo. Cenas de teste da versão 4.0](docs/imagens/cidades-4.webp)

| Cidade | Obra | Andares | Prazo base | Desafio |
|---|---|---:|---:|---|
| Passo Fundo | Residencial Araucária | 3 | 8 dias | Sincronizar a primeira equipe com as entregas |
| Lisboa | Varandas do Tejo | 4 | 9 dias | Reservar a folha da segunda semana |
| Nova York | Hudson Lofts | 5 | 10 dias | Financiar a obra entre medições |
| Manaus | Jardins do Rio | 6 | 17 dias | Proteger o estoque da chuva |
| Sapporo | Casa das Neves | 7 | 16 dias | Compensar a perda de ritmo na neve |
| Dubai | Torre Miragem | 12 | 24 dias | Escalonar cargas e renovações por três semanas |

## Primeira partida

1. Escolha **Passo Fundo** e toque em **Planejar obra**. Experimente o **Plano rápido** e ajuste as entregas antes de começar.
2. Toque no estoque para comprar material ou no caixa para conferir as contas. Em **Ordens**, defina a rotina do turno.
3. Abra **Cartas** para acelerar uma etapa, antecipar um caminhão ou receber um bônus. Uma carta confirmada fica naquela casa.
4. Entregue as chaves e compare o saldo com seu recorde. Para jogar em sequência, ative **Campanha** no mapa.

Há uma vaga de salvamento local da obra; recordes, sementes por cidade, desafio semanal, campanha, equipe e qualidade gráfica ficam em chaves separadas do mesmo armazenamento. Ao voltar, use **Continuar** no mesmo aparelho e navegador. A partida reabre pausada. Limpar os dados do site apaga tudo isso.

## Testar no celular (APK)

Da 4.1 em diante, o workflow do repositório gera um APK WebView a cada
push na `main` (artifact) e publica na release das tags `v4.1*`. O
empacotador versionado fica em [`tools/android/`](tools/android/README.md).
A 4.0 saiu só como pacote web, sem APK.

## Rodar localmente

Com Python 3, na raiz do projeto, execute

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory prototype
```

Abra [o jogo](http://127.0.0.1:8000/) em uma janela vertical. A cena padrão é 3D (WebGL 2; `?3d` é ignorado). Para comparar os modos, abra a [versão ilustrada](http://127.0.0.1:8000/?arte) ou o [modo 2D](http://127.0.0.1:8000/?2d). Se o 3D falhar, o jogo cai para arte/2D com aviso na tela. No Windows, use `py` se necessário.

### Testes

Com Node.js 20 ou superior, execute

```sh
node --test prototype/board.test.cjs prototype/crew.test.cjs
```

O [guia](docs/guia-de-jogo.md#testes-e-balanceamento) explica as simulações de balanceamento. Para relatar um problema, inclua versão, aparelho, cidade, dia e última ação.

## Projeto e créditos

- [Regras e design](docs/design.md) · [Guia de arte](docs/guia-de-arte.md) · [Histórico dos testes](docs/historico-e-playtests.md)
- [Simulação e interface](prototype/index.html) · [Cena 3D](prototype/scene3d.js) · [Cena ilustrada](prototype/sceneArt.js)
- [Three.js r170 e utilitários](prototype/vendor/THREE-LICENSE.txt) sob licença MIT. Contornos do mapa de [Natural Earth](https://www.naturalearthdata.com/), em domínio público.
- Ícones [Lucide](https://lucide.dev/) e Feather com avisos de licença no [código da interface](prototype/index.html).
