# Dino do Sereno

O personagem corre sozinho por uma trilha de três faixas. Sereno pode mudar de lado, pular obstáculos, colher folhas e encontrar a família. Dá para brincar com quatro dinossauros, 28 pessoas da família ou o robô aspirador. No caminho há missões com figuras, ovos que chocam filhotes e 36 figurinhas para encontrar. O álbum reúne as 34 cenas.

## Jogar no celular ou no tablet

Abra <https://serenodinossauro.web.app/> e toque em **Jogar**. O endereço <https://roneymatusp2.github.io/Dino_do_Sereno/> tem a mesma versão.

Para jogar em tela cheia, use **Adicionar à Tela de Início** no menu de compartilhar do Safari, ou **Instalar app** no Chrome. O jogo se guarda no aparelho e abre também sem conexão. Na primeira vez, abra pelo ícone com internet e deixe a tela inicial aberta por um minuto.

## Jogar no computador

1. Extraia o ZIP e abra a pasta `Dino_do_Sereno`.
2. Com Node.js 20 ou mais recente instalado, abra o terminal nessa pasta e execute:

   ```sh
   node scripts/jogar-local.mjs
   ```

3. Abra <http://127.0.0.1:4173/> no navegador e toque em **Jogar**. O comando compila a cópia local e inicia o servidor no computador. Use **Ctrl+C** no terminal para encerrar.

O jogo usa apenas os arquivos do pacote. Para testar mudanças nos desenhos, na mecânica ou nas falas, salve os arquivos, reinicie o servidor e recarregue a página.

## Comandos

| Ação | Tela | Controle PlayStation | Teclado |
| --- | --- | --- | --- |
| Começar | Jogar | ✕ | Espaço |
| Mudar de faixa | Setas, arrastar para o lado ou tocar numa folha, fruta ou ovo | Direcional ou analógico esquerdo | ← e → ou A e D |
| Pular | Pular, tocar na pista ou arrastar para cima | ✕ | Espaço ou ↑ |
| Fazer carinho | Tocar em quem está na beira da trilha | | |
| Estourar uma bolha de longe | Tocar na bolha | | |
| Ouvir a missão | Tocar no cartão da missão | | |
| Pausar e continuar | Pausar / Continuar | Options | P ou Esc |
| Ver a família | Botão **Álbum** | △ | Navegue até o botão do álbum com Tab |
| Ver as figurinhas | Botão **Figurinhas**, no início ou na pausa | □ | Navegue até o botão das figurinhas com Tab |

O botão **Pular** acende quando há uma pedra ou um tronco logo à frente. No álbum, tocar na foto repete a fala e arrastar vira a página.

Em **Pausa na trilha**, ligue **Movimento mínimo** para jogar com menos animação.

## Missões, ovos e figurinhas

- **Missão:** o cartão no alto mostra a figura do que fazer e acende uma bolinha a cada acerto. Pode ser colher folhas, estourar bolhas, pular obstáculos, quicar no cogumelo, pegar frutas, pisar em poças ou fazer carinho. Cada missão completa vale uma estrela. Não há tempo para acabar nem castigo: se ela ficar parada, vem outra.
- **Ovo:** com as estrelas aparece um ovo na trilha. Quem passa por ele ganha a companhia do ovinho, e cada folha, bolha, fruta ou pulo o deixa mais quente, até o filhote nascer. São 12 filhotes. Se o ovo passar, ele volta mais à frente.
- **Filhote:** corre ao lado de quem joga. No caderno, toque em outro filhote para trocar, ou no mesmo para ele descansar.
- **Figurinhas:** o caderno tem 12 filhotes, 12 bichos e 12 descobertas do passeio. O que falta aparece como sombra, com uma dica. No álbum, um selo marca quem já apareceu na trilha.
- **Dificuldade:** a trilha acompanha quem joga. Começa com um obstáculo por vez. Quem já pula bem encontra dois obstáculos lado a lado e o tronco comprido, que só dá para passar pulando. Uma trombada deixa o caminho mais calmo. A velocidade é sempre a mesma.

Estrelas, filhotes e figurinhas ficam guardados no navegador do aparelho. Cada endereço do jogo guarda os seus, então use sempre o mesmo.

## Surpresas do passeio

- Folhas seguidas formam uma melodia. As folhas no alto dos obstáculos são colhidas com um pulo.
- A cada 10 folhas, o personagem dá pulinhos e ganha uma borboleta, até cinco. A cada 50, aparece um arco-íris. A limpeza do robô tem contagem própria, com as mesmas festas.
- O cogumelo joga bem alto quem pisa nele, até as folhas ou bolhas lá em cima.
- A paisagem muda no caminho: campo, lago, noite de lua, Natal, Carnaval e ipês. No céu passam pipa, balão, pássaros, uma nuvem de dinossauro e, à noite, estrelas cadentes. Uma placa marca cada 100 metros.
- Dinossauros amigos, jabuti, capivara, coelhinho, patinhos, sapinho, bem-te-vi, tucano e corujinha respondem ao toque.

## Onde editar

| Pasta ou arquivo | Conteúdo |
| --- | --- |
| `public/game.js`, `track.js`, `input.js` | Corrida, pista, toque, teclado e controle |
| `public/world-journey.js` | Paisagens, lago, festas, animais e dinossauros amigos |
| `public/festa.js` | Melodia das folhas, borboletas, arco-íris e corações |
| `public/missoes.js` | Regras das missões, dos ovos, das figurinhas e da dificuldade, e o que fica guardado |
| `public/surpresas.js` | Desenhos de bolhas, poças, cogumelos, frutas, ovos, filhotes e figurinhas |
| `public/painel.js`, `caderno.js`, `caderno.css` | Cartão da missão e caderno de figurinhas |
| `public/roster.js`, `runners-familia.js`, `robo-aspirador.js`, `picker-ui.js` | Quem pode jogar, corrida da família, robô e tela de escolha |
| `public/assets/familia-costas/` | As 28 pessoas vistas de costas, uma folha por pessoa: em pé, os dois passos, o meio do passo e o pulo. As medidas de cada folha ficam em `BACKS`, no `runners-familia.js` |
| `public/art.js`, `dinos.js`, `cats-props.js`, `people.js`, `parentes.js`, `casais.js`, `encontros.js`, `novos-parentes.js` | Desenhos dos dinossauros, gatinhos e familiares no Canvas |
| `public/cast.js`, `album.js`, `album-bg.js` | Elenco, legendas, retratos e álbum |
| `public/sound.js` | Efeitos do jogo, reprodução de MP3 e leitura do roteiro pelo aparelho |
| `public/index.html`, `style.css`, `album.css`, `icon.svg` | Tela principal, estilos e ícone |
| `public/manifest.json`, `sw.js`, `offline.json` | Instalação no aparelho e jogo sem internet |
| `public/vozes.html`, `vozes.js`, `vozes.css` | Página das gravações |
| `worker/falas.mjs` | Textos das 34 cenas em português do Brasil |
| `worker/narracao.mjs`, `index.mjs` | API de narração, armazenamento e publicação dos arquivos |
| `scripts/` | Compilação e servidor local |
| `.openai/hosting.json` | Configuração de hospedagem do projeto atual |
| `dist/` | Worker e manifesto compilados a partir deste código |

## Narração

As 34 falas gravadas ficam em `public/assets/audio/falas/` e seguem junto na publicação. Se faltar uma gravação, o jogo usa a voz em português do navegador, quando o aparelho tiver uma.

O servidor local também reconhece arquivos de `audio/corr-01.mp3` a `audio/corr-34.mp3`, na ordem de `worker/falas.mjs`. Reinicie o servidor depois de acrescentar uma gravação. Para ouvir a primeira, abra <http://127.0.0.1:4173/vozes>.

Na hospedagem do Sites, os MP3 ficam no armazenamento R2 com a vinculação `BUCKET`. O servidor usa `ELEVENLABS_API_KEY` como segredo para gerar a narração. O proprietário autorizado pode escolher a voz em `/vozes`. O Worker usa o segredo `DINO_VOICE_OWNER_EMAIL` para identificar essa conta pelo login do Sites. Configure os valores no painel da hospedagem.

### Gerar as falas com Zozo no seu computador

Zozo é a voz de personagem escolhida para a narração. A [demonstração de Zozo no catálogo da ElevenLabs](https://storage.googleapis.com/eleven-public-prod/database/user/9BSPmhBJkheqxBPDvE6kddOa9rF3/voices/4dlXQwYXFHlCAUmQAu9j/RFEh6QLe3gyd8GbTvchG.mp3) mostra o timbre. No jogo, os MP3 usam as falas da família, começando por “O papai e a mamãe!”.

1. Defina a variável de ambiente `ELEVENLABS_API_KEY` no seu computador e abra um terminal que receba essa variável. A chave precisa permitir **Text to Speech** e a conta precisa ter acesso a Zozo. O script lê a chave na memória e usa créditos da assinatura apenas ao solicitar áudio.
2. Na pasta do jogo, execute `node scripts/gerar-vozes.mjs`. Isso grava a primeira cena em `audio/corr-01.mp3`. Abra o MP3 para ouvir papai e mamãe.
3. Para gerar todas as outras falas com a mesma voz, execute `node scripts/gerar-vozes.mjs --todas`. Os MP3 existentes são reaproveitados. Reinicie o servidor local para disponibilizar os novos áudios no jogo e no álbum.

Se a conexão cair depois de um pedido, o script preserva a reserva da cena na pasta `audio/.gravando-corr-XX/`. Uma execução seguinte recupera o MP3 se o recebimento foi concluído. Se ela informar “geração em andamento ou interrompida”, espere o outro processo terminar e confira o histórico da ElevenLabs. Caso exista áudio gerado, baixe-o com o nome `audio/corr-XX.mp3`. Só remova a pasta de reserva dessa cena se você confirmou que quer fazer uma nova geração e que nenhum processo está usando a pasta.

## Compilar só o jogo

Execute `node scripts/build.mjs` na raiz do projeto para reconstruir `dist/server/index.js` e `dist/.openai/hosting.json`. A pasta `public/` contém todos os desenhos e recursos gráficos utilizados em tempo de execução.

## Publicar

1. Execute `node scripts/build.mjs`. Além de compilar, ele atualiza `public/falas-manifest.json` e `public/offline.json`, a lista do jogo sem internet.
2. Faça o commit e envie para a branch `main`. O GitHub Actions publica a pasta `public/` no Firebase Hosting e no GitHub Pages.

Imagens e áudios em `public/assets/` ficam um ano no cache dos aparelhos. Ao trocar o conteúdo de um arquivo que já foi publicado, dê a ele um nome novo.
