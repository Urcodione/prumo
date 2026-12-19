# Prumo · guia de arte para geração por IA

Este guia serve para pedir a arte do Prumo a uma IA de imagem (ou de modelos 3D) e me devolver os arquivos para eu encaixar no jogo. Ele diz o que é o jogo, qual o visual, qual o ângulo de câmera, a lista de peças e o formato de cada arquivo.

---

## 1. O jogo em poucas linhas

- **Gênero:** gerenciamento de obra para celular, em retrato (tela em pé). Parecido com jogos "tycoon" de construção, mas sem ser idle: o jogador decide e a obra anda em tempo real.
- **Cena principal:** um canteiro de obras visto de cima e de lado. Um prédio de 3 andares sobe aos poucos (fundação, estrutura de concreto com ferro, alvenaria de bloco, acabamento). Um guindaste de torre levanta o material. Caminhões chegam pela rua, fazem fila, entram pelo portão, descarregam na baia e saem. O depósito mostra o estoque (silo de concreto, cavaletes de ferro, paletes de bloco). Trabalhadores andam, carregam e trabalham; quem está sem serviço fica no ponto de espera.
- **Tempo:** cada dia vai das 7h às 18h (com hora extra até 20h). Há manhã, tarde, fim de tarde, noite e chuva.
- **Personagens fixos:** Jorge (engenheiro), Luiz (engenheiro) e Pedro (mestre de obras). Equipe genérica: serventes, pedreiros e armadores.

## 2. Direção visual

- **Estilo:** ilustração de jogo mobile, limpa e nítida, com volume e luz suave. Referência de sensação: jogos de construção e cidade para celular (cores vivas, formas legíveis, pouco ruído). Nada de foto real, nada de pintura borrada, nada de contorno preto grosso.
- **Nitidez acima de tudo:** bordas limpas, sem desfoque, sem granulado, sem "brilho estourado". Contraste médio, sombras macias.
- **Luz:** sol vindo de **cima e da esquerda** em todas as peças (sombra cai para a direita e para trás). Isso é obrigatório para tudo combinar.
- **Paleta base** (hex):

| Uso | Cor |
|---|---|
| Laranja Prumo (marca, coletes, destaque) | `#F26B1D` |
| Amarelo guindaste / capacete | `#F2AE1C` |
| Azul noite da interface | `#0B1A2E` |
| Concreto | `#C3C7CB` |
| Bloco cerâmico | `#C9653B` |
| Madeira de fôrma | `#C8995B` |
| Ferro (vergalhão) | `#8C4A2E` |
| Grama | `#7AA45E` |
| Terra do lote | `#CFA676` |
| Asfalto | `#4A515C` |
| Caminhão concreto (cabine) | `#D8432A` |
| Caminhão ferro (cabine) | `#2B67B0` |
| Caminhão blocos (cabine) | `#2A8F55` |

- **Sem texto dentro das imagens** (placas, preços, números): o jogo escreve por cima. Exceção: o logo PRUMO.

## 3. Câmera e escala (o mais importante para encaixar)

Tudo precisa ser gerado **no mesmo ângulo**, senão as peças não se encaixam.

- **Projeção:** isométrica 2:1 (a mesma de jogos de cidade clássicos). Uma "casa" do chão é um losango com largura igual ao dobro da altura.
- **Direção:** a rua corre da esquerda para a direita na parte de baixo da tela; o prédio fica à esquerda, o depósito à direita, a baia de descarga perto do portão da direita.
- **Unidade de chão (tile):** losango de **256 × 128 px** na arte entregue (o jogo reduz no celular).
- **Escala de referência:** um trabalhador tem ~**150 px** de altura; um caminhão tem ~**4 tiles** de comprimento; um andar do prédio tem ~**330 px** de altura.
- **Âncora:** em todo sprite, o ponto que encosta no chão é o **centro da base**. Deixe a peça centrada na largura, com a base encostando na borda de baixo (com 8 px de folga).

Se a IA não conseguir manter o isométrico exato, peça "isometric 2:1 game asset, 30 degree camera, front-left view" e gere tudo na mesma conversa ou com a mesma imagem de referência.

## 4. Formatos de arquivo

| Tipo de peça | Formato | Observação |
|---|---|---|
| Sprites (caminhões, pessoas, prédio, props) | **PNG com fundo transparente (RGBA)** | Nunca JPG para sprite: JPG não tem transparência e cria serrilhado |
| Folhas de animação (sprite sheet) | **PNG transparente**, quadros lado a lado, mesmo tamanho cada | Informe o tamanho do quadro e a quantidade |
| Fundo do cenário (terreno, rua, vizinhança) | **PNG ou WebP**, sem transparência | Versão de dia e versão de noite |
| Ícones da interface | **SVG** (ideal) ou PNG transparente 256 × 256 | Traço simples, legível em 24 px |
| Retratos dos personagens | PNG transparente 512 × 512 | Busto, de frente, com capacete |
| Arte de abertura (tela inicial) | PNG ou WebP 1080 × 1920 | Sem texto, deixe espaço no terço de baixo para o logo |
| Logo PRUMO | **SVG** ou PNG transparente 1024 × 400 | |
| Modelos 3D (rota alternativa, ver seção 7) | **GLB** (glTF binário) | Até ~3.000 triângulos por caminhão, texturas 1024 px |

Regras gerais: sRGB, sem sombra projetada colada no sprite (eu desenho a sombra no chão), pode ter sombreamento próprio (volume). Resolução de entrega = o dobro do tamanho de uso, como está nas tabelas.

## 5. Lista de peças

Nome do arquivo entre crases. Use exatamente esses nomes, em minúsculas, sem acento.

### 5.1 Cenário
| Arquivo | Tamanho | O que é |
|---|---|---|
| `cenario-dia.webp` | 2160 × 2340 | Terreno vazio do canteiro (terra), cerca de obra com 2 portões na frente, calçada, rua de mão dupla, gramado, rua de trás com casas baixas e árvores. Sem prédio, sem guindaste, sem caminhões |
| `cenario-noite.webp` | 2160 × 2340 | O mesmo, à noite, postes acesos, janelas das casas acesas |
| `baia-descarga.png` | 600 × 400 | Faixa zebrada amarela no chão (vista isométrica) |

### 5.2 Prédio (camadas por andar)
Cada andar é uma pilha de camadas que eu acendo conforme o progresso. Gere o **térreo** e o **andar tipo** (2º e 3º usam o mesmo). Todas as camadas do mesmo andar com o mesmo tamanho e a mesma âncora (1200 × 900 px).

| Arquivo | Estado |
|---|---|
| `predio-fundacao.png` | Radier de concreto no chão |
| `andar-pilares-ferro.png` | Só as gaiolas de ferro dos pilares em pé |
| `andar-pilares-concreto.png` | Pilares de concreto prontos |
| `andar-laje-forma.png` | Laje em fôrma de madeira com escoras por baixo |
| `andar-laje-concreto.png` | Laje concretada |
| `andar-alvenaria-25.png`, `-50`, `-75`, `-100` | Paredes de bloco cerâmico subindo (25%, 50%, 75%, 100%), vãos de janela abertos |
| `andar-pronto.png` | Reboco claro, janelas com vidro e caixilho branco, sacada de vidro no meio |
| `andar-pronto-noite.png` | Igual, janelas acesas amarelas |
| `terreo-pronto.png` / `terreo-pronto-noite.png` | Térreo pronto com porta de vidro e toldo azul |
| `cobertura.png` | Platibanda, caixa d'água azul e casa de máquinas |
| `andaime.png` | Andaime metálico de 1 andar na fachada, com tábuas (repete por andar) |
| `tela-protecao.png` | Tela laranja do andaime (semitransparente) |

### 5.3 Guindaste de torre
| Arquivo | Tamanho | O que é |
|---|---|---|
| `guindaste-base.png` | 400 × 300 | Base de concreto com lastro |
| `guindaste-mastro.png` | 160 × 400 | Um módulo do mastro treliçado amarelo (eu empilho quantos precisar) |
| `guindaste-topo-00.png` … `-07.png` | 1600 × 900 | Topo giratório (cabine, lança treliçada, contra-lança com contrapeso, tirantes) em **8 direções**, de 45° em 45°, começando com a lança apontando para a direita |
| `guindaste-moitao.png` | 120 × 160 | Moitão amarelo e preto com gancho |
| `carga-ferro.png`, `carga-blocos.png` | 400 × 250 | Feixe de vergalhão amarrado e palete de blocos pendurados |

O cabo eu desenho em código.

### 5.4 Caminhões
Três caminhões, cada um em **8 direções** (de 45° em 45°, `-00` = virado para a direita), **cheio** e **vazio**. 768 × 512 px por quadro.

| Arquivo | O que é |
|---|---|
| `caminhao-betoneira-00.png` … `-07.png` | Betoneira de cabine vermelha, balão listrado branco e laranja |
| `caminhao-betoneira-balao-0.png` … `-3.png` | Só o balão, 4 quadros girando (ou eu giro em código) |
| `caminhao-ferro-00` … `-07` e `caminhao-ferro-vazio-00` … `-07` | Carroceria plana, cabine azul, feixes de vergalhão amarrados com cinta laranja |
| `caminhao-munck-00` … `-07` e `caminhao-munck-vazio-00` … `-07` | Cabine verde, guindauto amarelo dobrado atrás da cabine, 4 paletes de bloco embalados |

### 5.5 Equipe (folhas de animação)
Três uniformes: **servente** (capacete amarelo, colete laranja), **pedreiro** (capacete e colete laranja), **armador** (capacete branco, colete verde). Engenheiro com prancheta (capacete branco, camisa azul).

Cada folha: quadros de **192 × 256 px**, lado a lado, olhando para a **direita** (eu espelho para a esquerda) e uma versão olhando para **trás-direita**.

| Arquivo | Quadros |
|---|---|
| `{funcao}-andando.png` | 8 |
| `{funcao}-carregando.png` | 8 (servente com bloco ou vergalhão; pedreiro com bloco) |
| `{funcao}-trabalhando.png` | 6 (armador amarrando ferro, pedreiro assentando bloco, servente com pá) |
| `{funcao}-parado.png` | 4 (respirando, olhando o celular) |
| `engenheiro-prancheta.png` | 6 |

`{funcao}` = `servente`, `pedreiro`, `armador`.

### 5.6 Depósito
| Arquivo | O que é |
|---|---|
| `silo.png` (600 × 1000) | Silo de concreto em pé, com escada; o nível eu desenho por cima |
| `cavalete-ferro-0.png` … `-6.png` (700 × 400) | Cavaletes com 0 a 6 camadas de vergalhão |
| `palete-vazio.png`, `palete-blocos.png` (300 × 260) | Palete de madeira vazio e com blocos embalados |

### 5.7 Objetos do canteiro
PNG transparente, 400 × 400 cada: `banheiro-quimico`, `gerador`, `tabuas`, `monte-areia`, `carrinho-de-mao`, `cone`, `poste` (+ `poste-aceso` para a noite), `banco-e-galao` (ponto de espera), `placa-obra` (em branco, eu escrevo), `arvore-1` a `arvore-4`, `arbusto-1` e `-2`, `area-gourmet-25` / `-50` / `-100` (estrutura de madeira com telhado subindo).

### 5.8 Interface
| Arquivo | Tamanho | O que é |
|---|---|---|
| `retrato-jorge.png` | 512 × 512 | Engenheiro, uns 55 anos, bigode, capacete branco, camisa roxa, colete laranja. Simpático e experiente |
| `retrato-luiz.png` | 512 × 512 | Engenheiro, uns 40 anos, óculos, pele morena, capacete branco, camisa verde-água |
| `retrato-pedro.png` | 512 × 512 | Mestre de obras, uns 45 anos, barba, capacete amarelo, camisa rosa-escura |
| `retrato-{nome}-preocupado.png` / `-feliz.png` | 512 × 512 | Mesma pessoa, mesma roupa, outra expressão (usadas nos avisos) |
| `icone-concreto`, `icone-ferro`, `icone-blocos` | SVG / 256 | Betoneira, feixe de vergalhão, bloco cerâmico |
| `icone-equipe`, `icone-materiais`, `icone-contratos`, `icone-pausa`, `icone-velocidade`, `icone-config`, `icone-relogio`, `icone-calendario`, `icone-dinheiro` | SVG / 256 | Botões do dock e do topo |
| `icone-servente`, `icone-pedreiro`, `icone-armador` | SVG / 256 | Pá, colher de pedreiro, alicate de armador |
| `abertura.webp` | 1080 × 1920 | Canteiro ao amanhecer, prédio pela metade, guindaste, caminhão chegando |
| `logo-prumo.svg` | — | Palavra PRUMO com um prumo (o peso de pedreiro) no lugar do "U" ou pendurado |

## 6. Prompt-base (em inglês, que as IAs de imagem entendem melhor)

Cole antes de cada pedido e troque só o final:

> Isometric 2:1 mobile game asset, front-left 30 degree camera, clean stylized 3D-rendered look, soft studio lighting from the top-left, crisp sharp edges, no blur, no grain, no text, no ground shadow, transparent background, centered, base touching the bottom of the frame, consistent with a construction management mobile game. Palette: orange #F26B1D, crane yellow #F2AE1C, concrete #C3C7CB, ceramic brick #C9653B, rebar #8C4A2E. **Subject:** …

Exemplos de "Subject":
- `a concrete mixer truck with a red cab and a white and orange striped drum, facing right`
- `construction worker with yellow hard hat and orange safety vest, walking cycle, 8 frames sprite sheet, 192x256 per frame, facing right`
- `one floor of a 3-storey building under construction, concrete columns with exposed rebar cages and timber formwork slab with props underneath`

Para manter a consistência: gere tudo a partir da mesma imagem de referência (o primeiro caminhão aprovado, por exemplo) e peça "same style, same camera, same lighting as the reference".

## 7. Rota alternativa: modelos 3D

Se a IA gerar modelos 3D (por exemplo, de texto ou imagem para 3D), prefira isso para caminhões, guindaste, trabalhadores e props: a cena atual já é 3D e eu troco os modelos feitos em código pelos arquivos.

- Formato **GLB**, eixo Y para cima, frente do veículo para **+X**, base em Y = 0.
- Escala em metros reais (caminhão ~8 m, pessoa ~1,75 m), eu ajusto.
- Até ~3.000 triângulos por caminhão, ~1.500 por pessoa, ~500 por objeto pequeno.
- Uma textura por modelo, 1024 × 1024, PBR simples (cor, rugosidade). Sem luz assada na textura.
- Pessoas com esqueleto e animações `andar`, `carregar`, `trabalhar`, `parado` dentro do mesmo GLB, se a ferramenta fizer.
- Rodas dos caminhões e balão da betoneira como peças separadas (para girar).

## 8. Como me entregar

1. Coloque tudo numa pasta `assets/arte/` com as subpastas `cenario`, `predio`, `guindaste`, `caminhoes`, `equipe`, `deposito`, `objetos`, `interface`.
2. Pode mandar por partes. A ordem que mais muda o jogo: **caminhões → equipe → prédio → guindaste → cenário → interface**.
3. Para cada folha de animação, diga quantos quadros tem e o tamanho do quadro (ou siga a tabela).
4. Eu encaixo, testo em 390 × 844 e 360 × 640, e mando as capturas de volta.

Enquanto a arte não chega, a cena 3D atual continua funcionando, e cada peça nova substitui a desenhada em código assim que entra.
