# Contributing to PRUMO / Contribuindo com o PRUMO

**English** · [Português](#português)

PRUMO is a real-time construction-management game prototype for mobile, built
in the browser to validate the loop (Godot is the planned definitive channel).
It is developed in the open to find collaborators — there is **no budget**:
contributions are for the project itself, under the MIT license.

## Where help is most wanted
- **Art** — a distinctive look of its own (the prototype art is placeholder-ish).
- **Sound** — site ambience, trucks, crane, UI feedback.
- **Godot port** — the definitive version is planned in Godot and does not exist yet.
- **Translation review** — native-speaker review of the Spanish/English strings.
- **Playtesting & balance** — especially on real phones (touch, FPS).

## Run it
Open `prototype/index.html` in a browser (or serve the folder statically).
No build step. Language: Settings (gear) → Português / Español / English.

## Tests
```bash
node prototype/board.test.cjs
node prototype/crew.test.cjs
node prototype/economia.test.cjs
node prototype/save.test.cjs
node tools/audit-i18n.mjs --strict
node tools/audit-ui.mjs
```

## Ground rules (design decisions, please don't regress)
Fixed screen, no page scrolling; planning starts from zero; every
material/truck individually controlled; no hidden credit — cash at zero ends
the run; decision events pause the clock, one at a time; rain is drops, never
streaks; standing orders ship switched off; the base budget must deliver the
building without mini-objectives/board bonuses (bonuses are surplus).
New UI text goes through `prototype/i18n.js` in all three languages.

Open an issue before large changes so we can align. Small fixes: PR directly.

---

## Português

PRUMO é um protótipo de jogo de gestão de obras em tempo real para celular,
feito no navegador para validar o loop (Godot é o canal definitivo planejado).
Está aberto para achar colaboradores — **sem orçamento**: contribuição pelo
projeto, sob licença MIT.

### Onde ajuda é mais bem-vinda
Arte com traço próprio, som, port para Godot, revisão de tradução ES/EN,
playtest e balanceamento em aparelho real.

### Rodar e testar
Abra `prototype/index.html` no navegador; sem build. Testes: os comandos
acima. Texto novo de UI entra em `prototype/i18n.js` nos três idiomas.
Abra uma issue antes de mudanças grandes; correções pequenas, PR direto.
