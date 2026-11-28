(() => {
  'use strict';
  const entries = [
    {name:'Família', title:'Papai, mamãe e Sereno!', line:'Um beijo dos três!', voice:'Olha o Sereno, o papai e a mamãe!', albumTitle:'Papai, mamãe e Sereno'},
    {name:'Gatinhos', title:'Carona no aspirador!', line:'O Tom vai junto a pé.', voice:'A Montana e a Nebraska vão no robô. E olha o Tom!', pet:true, albumTitle:'O passeio dos gatinhos'},
    {name:'Avós', title:'Vovó e vovô', line:'Olha quem veio te ver!', voice:'Oi, Sereno! A vovó e o vovô vieram te ver!', albumTitle:'Vovó e vovô'},
    {name:'Quintal', title:'A família no quintal', line:'Todo mundo veio torcer!', voice:'Dindo Rodolfo, papai, vovó Inês, tia Wanessa e tia Veronica!', albumTitle:'A família no quintal', albumNote:'Dindo Rodolfo, papai, vovó Inês, tia Wanessa e tia Veronica'},
    {name:'Tio', title:'Til Ilde', line:'Olha o chapéu e o suspensório!', voice:'Olha o Til Ilde de chapéu e suspensório!', albumTitle:'Til Ilde'},
    {name:'Musica', title:'Vovô Humberto e primo Mário', line:'Escuta o violão rosa!', voice:'O primo Mário vai tocar pro vovô Humberto e pro Sereno!', albumTitle:'Humberto e Mário', albumNote:'Vovô Humberto e primo Mário com o violão rosa'},
    {name:'Lucas', title:'Tio Lucas e Tom', line:'Ronrom no colo do tio!', voice:'Olha o Tom no colo do tio Lucas!', albumTitle:'Tio Lucas e Tom'},
    {name:'Bisa', title:'Um beijo da Bisa!', line:'O vovô e o Sereno vieram junto!', voice:'Olha a Bisa, o vovô e o Sereno!', albumTitle:'Bisa, vovô e Sereno'},
    {name:'Livro', title:'Papai e vovô Humberto', line:'Olha o livro do papai!', voice:'O papai trouxe seu livro pro vovô Humberto!', albumTitle:'Papai e vovô Humberto'},
    {name:'Dindos', title:'Rodolfo e Daiane', line:'Um abraço dos dois!', voice:'Olha o dindo Rodolfo com a Daiane! Um abraço dos dois!', albumTitle:'Dindo Rodolfo e Daiane'},
    {name:'BrunoPaula', title:'Tio Bruno e tia Paula', line:'Os dois viram seu pulo!', voice:'O tio Bruno e a tia Paula viram você pular!', albumTitle:'Tio Bruno e tia Paula'},
    {name:'Sereno', title:'Olha o Sereno!', line:'Viva o dinossaurinho!', voice:'Olha o Sereno com a camiseta de rinoceronte!', albumTitle:'Sereno'},
    {name:'Tom', title:'Tom, o frajola', line:'Quem tem bigodinho preto?', voice:'É o Tom! Olha o bigodinho preto!', pet:true, albumTitle:'Tom'},
    {name:'Inês', title:'Vovó Inês', line:'Um beijo da vovó!', voice:'Um beijo da vovó Inês!', albumTitle:'Vovó Inês'},
    {name:'Rodolfo', title:'Dindo Rodolfo', line:'Dá um toque aqui!', voice:'Dá um toque no dindo Rodolfo!', albumTitle:'Dindo Rodolfo'},
    {name:'Montana', title:'Montana', line:'Olha a gatinha listrada!', voice:'É a Montana, a gatinha listradinha!', pet:true},
    {name:'Wanessa', title:'Tia Wanessa', line:'Um tchauzinho pra você!', voice:'A tia Wanessa está te dando tchau!', albumTitle:'Tia Wanessa'},
    {name:'Veronica', title:'Tia Veronica', line:'Vem ver o dino pular!', voice:'Pula, dinossaurinho! Olha a tia Veronica!', albumTitle:'Tia Veronica'},
    {name:'Nebraska', title:'Nebraska', line:'Que pintinhas douradas!', voice:'Olha a Nebraska com suas pintinhas douradas!', pet:true},
    {name:'Roney', title:'Papai', line:'Mandou um abraço!', voice:'Um abraço do papai!', albumTitle:'Papai'},
    {name:'Rúbia', title:'Mamãe', line:'Um beijo pro Sereno!', voice:'Um beijo da mamãe!', albumTitle:'Mamãe'},
    {name:'Vovô', title:'Vovô', line:'Olha lá o dinossauro!', voice:'O vovô viu o dinossaurinho!', albumTitle:'Vovô'},
    {name:'Vovó', title:'Vovó', line:'Te vi passar, Sereno!', voice:'A vovó te viu passar, Sereno!', albumTitle:'Vovó'},
    {name:'Carona', title:'Nebraska de carona!', line:'Lá vai o Tom com a Nebraska!', voice:'Olha a Nebraska pegando carona no Tom!', pet:true, albumTitle:'Nebraska de carona no Tom'}
  ];
  const people = new Set(['Roney','Rúbia','Sereno','Avós','Vovô','Vovó']);
  const relatives = new Set(['Tio','Quintal','Rodolfo','Inês','Wanessa','Veronica']);

  function draw(c, x, y, s, name, t, opts) {
    const closeup = Boolean(opts?.closeup);
    if (name === 'Família') {
      if (closeup) {
        window.SerenoPeople.draw(c, x - 22 * s, y - 20 * s, s * .66, 'Roney', t, opts);
        window.SerenoPeople.draw(c, x + 22 * s, y - 20 * s, s * .66, 'Rúbia', t, opts);
        window.SerenoPeople.draw(c, x, y + 4 * s, s * .62, 'Sereno', t, opts);
      } else {
        window.SerenoPeople.draw(c, x - 24 * s, y - 3 * s, s * .83, 'Roney', t, opts);
        window.SerenoPeople.draw(c, x + 24 * s, y - 3 * s, s * .84, 'Rúbia', t !== 0 ? t + .5 : 0, opts);
        window.SerenoPeople.draw(c, x, y + 2 * s, s * .68, 'Sereno', t !== 0 ? t + 1 : 0, opts);
      }
    } else if (name === 'Musica' || name === 'Lucas') {
      window.SerenoEncontros.draw(c, x, y, s, name, t, opts);
    } else if (name === 'Bisa') {
      if (closeup) {
        window.SerenoEncontros.draw(c, x - 22 * s, y - 20 * s, s * .66, 'Bisa', t, opts);
        window.SerenoPeople.draw(c, x + 22 * s, y - 20 * s, s * .66, 'Vovô', t, opts);
        window.SerenoPeople.draw(c, x, y + 4 * s, s * .62, 'Sereno', t, opts);
      } else {
        window.SerenoEncontros.draw(c, x - 24 * s, y - 3 * s, s * .88, 'Bisa', t, opts);
        window.SerenoPeople.draw(c, x + 24 * s, y - 2 * s, s * .90, 'Vovô', t !== 0 ? t + .6 : 0, opts);
        window.SerenoPeople.draw(c, x - 1 * s, y + 2 * s, s * .64, 'Sereno', t !== 0 ? t + 1 : 0, opts);
      }
    } else if (name === 'Livro') {
      if (closeup) {
        window.SerenoPeople.draw(c, x - 24 * s, y - 14 * s, s * .75, 'Roney', t, opts);
        window.SerenoEncontros.draw(c, x + 24 * s, y - 14 * s, s * .75, 'Humberto', t, opts);
      } else {
        window.SerenoPeople.draw(c, x - 22 * s, y, s * .86, 'Roney', t, opts);
        window.SerenoEncontros.draw(c, x + 21 * s, y, s * .89, 'Humberto', t !== 0 ? t + .7 : 0, opts);
        c.save(); c.translate(x - 10 * s, y - 47 * s); c.scale(s, s); c.rotate(-.09);
        c.fillStyle = '#263b41'; c.fillRect(-7, -13, 15, 20);
        c.fillStyle = '#ffdf79'; c.fillRect(-5, -10, 11, 1.5); c.fillRect(-5, -7, 9, 1);
        c.fillStyle = '#dfaa4c'; c.beginPath(); c.moveTo(-4, 2); c.lineTo(0, 1); c.lineTo(2, 3); c.lineTo(6, 0);
        c.lineTo(6, 4); c.lineTo(2, 6); c.lineTo(-4, 5); c.fill(); c.restore();
      }
    } else if (name === 'Carona') {
      if (window.SerenoCatsProps && typeof window.SerenoCatsProps.drawCat === 'function') {
        const handled = window.SerenoCatsProps.drawCat(c, x, y, s, 'Carona', t, opts);
        if (handled !== false) return;
      }
      window.DinoArt.family(c, x + 6 * s, y, s * .91, 'Tom', t, opts);
      window.DinoArt.family(c, x - 10 * s, y - 32 * s, s * .56, 'Nebraska', t, opts);
    } else if (name === 'Dindos' || name === 'BrunoPaula') {
      window.SerenoCouples.draw(c, x, y, s, name, t, opts);
    } else if (people.has(name)) {
      window.SerenoPeople.draw(c, x, y, s, name, t, opts);
    } else if (relatives.has(name)) {
      window.Parentes.draw(c, x, y, s, name, t, opts);
    } else {
      window.DinoArt.family(c, x, y, s, name, t, opts);
    }
  }

  window.SerenoCast = { entries, draw };
})();
