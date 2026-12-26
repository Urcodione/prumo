![PRUMO 4.0 — da planta ao canteiro](docs/imagens/capa-4.webp)

# PRUMO

**O caminhão de concreto chegou. A baia está cheia. Vale pagar para adiar a entrega ou acelerar a estrutura?**

PRUMO é um jogo de gestão de obras em tempo real para celular. Você começa com um terreno e um contrato. Escolhe a fundação, contrata a equipe, negocia com fornecedores e acompanha cada andar até a vistoria. O objetivo é entregar no prazo com dinheiro em caixa.

[Guia de jogo](docs/guia-de-jogo.md) · [Versão 4.2](docs/releases/4.2.md) · [Controles por toque](docs/imagens/controles-322.webp) · [English](#english) · [Español](#español)

Desde a 4.2, o jogo fala **português, espanhol e inglês**: o idioma é detectado automaticamente na primeira abertura e pode ser trocado em **Configurações**. Saves da 4.1 continuam valendo.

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

---

## English

<!-- TODO (coordenador): screenshot/GIF para o fórum. Neste checkout não há
     imagem em docs/ nem assets/ (as referências docs/imagens/*.webp do topo
     não têm arquivo local); não inventei link. Inserir aqui a captura real
     da 4.2 quando existir. Também confirmar: link de build hospedada
     (itch.io/Pages) se houver, e o canal de contato preferido. -->

**The concrete truck just arrived. The unloading bay is full. Is it worth paying to delay the delivery, or do you speed up the structure instead?**

PRUMO is a real-time construction management game for mobile. You get a plot of land, a contract, a starting budget and a deadline — and one building to raise floor by floor, from the foundation to the final inspection. Deliver on time with money left in the bank.

### What you actually do

- **Plan before you build.** Pick your crew, compare suppliers and schedule every delivery against what the team will consume each day. The plan is yours to make — nothing comes pre-configured.
- **Named crew, exact bonuses.** Each professional is a card with a concrete, legible effect (more deadline, fewer hands needed, cheaper concrete…). No hidden quality numbers, no secret defects.
- **Materials are physical.** Concrete, steel and blocks arrive by truck, stock space is capped, deliveries can be late, and a full yard turns trucks away. Each load can be rescheduled, cancelled or replaced with an emergency order — if the cash allows it.
- **Cash is the game.** Payroll, materials, equipment rental, overtime. There is no hidden credit: if the money runs out mid-build, the job stops. The base budget is enough to deliver with a reasonable plan; bonuses are surplus, never a required complement.
- **A bonus-card board** (pace / cash / freight) opens as floors progress. It's optional and deferrable — ignoring it is a valid way to play.
- **Weather, safety and inspections are systems**, not decoration: daily rain in Manaus eats your block stock, snow slows Sapporo down, overtime raises incident risk, and every floor ends in a mandatory inspection.
- **Not an idle game.** A workday runs 7h–18h in about a minute, decisions pause the clock, and you are expected to be hands-on almost all the time. A medium job takes roughly 15 minutes and can be paused anytime.

### Six cities

Passo Fundo (3 floors, learn the delivery rhythm) · Lisboa (4) · Nova York (5, stage payments) · Manaus (6, rain) · Sapporo (7, snow) · Dubai (12 floors, three weeks of staggered loads and crew renewals). Optional sequential campaign, weekly challenge, records and star ratings are saved locally on the device.

### Play / test it in the browser

The current build is a **web prototype** (that is how the loop is being validated). With Python 3, from the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory prototype
```

Open http://127.0.0.1:8000/ in a tall, phone-shaped window. The default scene is 3D (WebGL 2); `?arte` forces the illustrated scene and `?2d` a code-drawn 2D mode. If 3D fails, the game falls back with an on-screen notice. Since 4.1 there is also an Android WebView APK built by the repository workflow (packager in `tools/android/`).

**Languages:** Portuguese, Spanish and English since 4.2 — auto-detected on first launch, switchable in Settings. Saves from 4.1 keep working.

**Controls:** fixed screen, no scrolling — menus open over the scene. Tap the stock piles to order material, the cash to check the books, **Orders** to set the shift routine, **Cards** for bonuses. Drag to move the camera, pinch (or mouse wheel) to zoom, two-finger drag to rotate in 3D (right-click or Shift+drag on desktop), double-tap to reset the view.

### Project status

Playable prototype, actively iterated in short rounds with simulation-backed balance (the base budget delivering without bonuses is checked by automated playthroughs, not vibes). Honest limits: **Godot is the intended definitive channel, but there is no Godot version yet** — today it's browser + WebView APK. Monetization is designed on paper only, not implemented. Art is functional and coherent in scale/animation, but still looking for its own distinctive style. One local save slot; clearing site data erases it.

### Looking for collaborators

I'm taking PRUMO to indie forums to find people who want to build it with me, especially:

- **Art** — a distinctive style of its own (site, crew, trucks, city skylines), coherent in scale and animation. No generic-AI look, no cut-out figures sliding over a static image.
- **Sound** — the site is currently silent: trucks, crane, concrete, rain, UI. A soundscape that sells the flow of resources would change the game.
- **Godot** — help planning and eventually porting the validated loop from the web prototype to Godot, the definitive channel.
- Also welcome: playtesters who try to break the economy, and native proofreading of the new English/Spanish texts.

No promises beyond the project itself: this is an indie prototype with no budget or revenue to offer at this stage — if that works for you and the game clicks, open an issue in this repository or reply where you found this post, and let's talk about what you'd like to own.

Bug reports help most with: version, device, city, day, floor and last action.

## Español

Desde la 4.2, PRUMO se puede jugar en **portugués, español e inglés** (detección automática al abrir por primera vez; el idioma se cambia en Configuración, y las partidas guardadas de la 4.1 siguen valiendo).

PRUMO es un juego de gestión de obras en tiempo real para móvil: un edificio que sube piso a piso, de la cimentación a la inspección final, con presupuesto, equipo con nombre y bonificaciones exactas, entregas de materiales y un tablero opcional de cartas de bonificación. Seis ciudades, de Passo Fundo (3 pisos) a Dubái (12). **No es un juego idle**: hay que planificar y decidir todo el tiempo.

La descripción completa —cómo probarlo en el navegador, controles, estado del proyecto y qué colaboradores busco (arte, sonido, Godot)— está en la [sección en inglés](#english) de arriba. Para probarlo ya: `python3 -m http.server 8000 --bind 127.0.0.1 --directory prototype` y abre http://127.0.0.1:8000/ en una ventana vertical.
