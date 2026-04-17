# Umbral Bloom

Umbral Bloom e um prototipo web de metroidvania criado com React, TypeScript e Phaser. O projeto entrega um recorte jogavel original, inspirado em exploracao lateral, dash agressivo, combate de curto alcance e progressao diegetica, sem reutilizar conteudo protegido de Hollow Knight.

## O que existe hoje

- Cena unica com camera lateral, plataforma, dash, golpe corpo a corpo e cura contextual.
- Guardiao com patrulha e perseguicao curta, barra de vida e gate ligado ao combate.
- Pickup de progressao que libera salto duplo e conclui o slice ao retornar ao santuario.
- Shell React com HUD, estado da partida e direcao visual para apresentar o prototipo.

## Controles

- Mover: A / D ou setas
- Pular: Espaco, W ou seta para cima
- Atacar: J
- Dash: Shift
- Interagir ou curar no santuario: E

## Rodando localmente

```bash
npm install
npm run dev
```

## Build de producao

```bash
npm run build
npm run preview
```

## Direcao criativa

O projeto foi estruturado para ser uma base de expansao. A cena atual ja separa a shell React da implementacao do jogo em Phaser, o que facilita evoluir para novas salas, inimigos, combate com magias e sistemas de progressao mais amplos.
