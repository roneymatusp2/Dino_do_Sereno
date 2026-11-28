# Créditos de Recursos Externos — Dino do Sereno

Registro de autoria, origem, licença e alterações dos recursos incorporados ao pacote do jogo. Somente os arquivos efetivamente utilizados entram em `public/` e no build final.

---

## 1. Áudio — O violão do Primo Mário (`public/assets/audio/violao-do-mario.mp3`)

- **Descrição**: Frase original de três notas (Sol3 em 0,045 s, Mi4 em 0,530 s e Dó4 em 1,170 s, duração 3,90 s, mono 48 kHz / 160 kb/s, -21,4 LUFS, -8,2 dBTP) montada para a cena **Primo Mário e Vovô Humberto** (`Musica`).
- **Autor / Coleção**: Meta Creative Audio — **Meta Nylon Guitar** (camada dedilhada `Vel01Finger`).
- **URL de origem**:
  - https://github.com/facebookincubator/Meta-open-sound/tree/514c926efecdb3c7812bf00eedf8e5c8d61dd681/systems/instruments/meta-nylon-guitar
  - Amostras utilizadas (blobs Git SHA-1):
    - `INSGuitarNylon_StringG_Vel01Finger_G3_01.ogg` (`1b51583ef2571199f1a9c9f6656cb26db53f6fc8`)
    - `INSGuitarNylon_StringHighE_Vel01Finger_E4_01.ogg` (`01603e3280332642701c201ba462b82fdb9f9033`)
    - `INSGuitarNylon_StringB_Vel01Finger_C4_01.ogg` (`c30dd6608bdec5ef9cf45c9ea1f921acaef04998`)
- **Licença**: CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/). *(Nota: apenas o banco Meta Nylon Guitar é CC0; outros pacotes do repositório têm licenças distintas e não foram utilizados.)*
- **Alterações e uso no jogo**:
  - Embutido como `public/assets/audio/violao-do-mario.mp3` (`audio/mpeg`) sem reencodificação.
  - Decodificado e reutilizado em memória na Web Audio API (`public/sound.js`) para o encontro `Musica` (tocado 1× por encontro) e para repetição interativa na página `Musica` do álbum (`public/album.js`), com ganho dedicado e ducking suave sempre que a narração da família está ativa.

---

## 2. Ícones de Controle PlayStation (`public/assets/controle/`)

- **Descrição**: Quatro ícones PNG 128×128 (resolução dupla) exibidos dinamicamente nas dicas de controle quando um controle PlayStation está conectado (`pad === true`), mantendo os sinais de toque quando o controle não está conectado.
- **Autor / Pacote**: Kenney — **Input Prompts (1.5A)**.
- **URLs de origem**:
  - Página do autor: https://kenney.nl/assets/input-prompts
  - Distribuição itch.io: https://kenney-assets.itch.io/input-prompts
  - Cópia pública: https://github.com/Maaack/Kenney-Input-Prompts/tree/68c6f1b4f08d23d966d8ba92eb058cb15cdd54f6
- **Licença**: CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/).
- **Arquivos incluídos (sem alteração de conteúdo)**:
  - `public/assets/controle/playstation_button_color_cross.png` (SHA-256: `24de33a24451add412c6d921ece672ef45870233be6c5b544c515a28f92262ba`)
  - `public/assets/controle/playstation_dpad_left.png` (SHA-256: `9b576722e5b4b7a0b94ed673ad71cc0d451f85c5d37776d7fdf14e24ecd699cf`)
  - `public/assets/controle/playstation_dpad_right.png` (SHA-256: `b7b4386603bfbd29035910109761b51dd553e75ea5a5df64f7d7de9082950888`)
  - `public/assets/controle/playstation_stick_l_horizontal.png` (SHA-256: `3ed84d16c11569a619d0be90021dd0e186095e42a9e5c22fc6c5ddf4ad0d5211`)

---

## 3. Silhuetas Anatômicas de Referência (uso exclusivo de oficina, não empacotadas no jogo)

- **Licença**: CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/).
- **Triceratops** — Richard Rich (PhyloPic, 2025-11-17): https://www.phylopic.org/images/57d2507a-be74-453b-8522-f6993b2fc401/triceratops
- **Stegosaurus stenops** — enviado por Olivia Binfield (PhyloPic, 2026-04-03): https://www.phylopic.org/images/429d71d8-2940-449b-838b-a5b7f1733eba/stegosaurus-stenops
- **Diplodocus carnegii** — Jagged Fang Designs (PhyloPic, 2021-01-20): https://www.phylopic.org/images/aae9fef6-0845-4842-8537-1dc418f27c94/diplodocus-carnegii
- **Uso**: Referências anatômicas de silhueta utilizadas durante a ilustração em guache das espécies selecionáveis; não entram em `public/` nem em `dist/`.
