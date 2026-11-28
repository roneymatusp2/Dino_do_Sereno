(() => {
  'use strict';
  // Original 24 scenes keep fixed clipId ('corr-01'..'corr-24') so recorded narrations never shift.
  // New scenes (Leva 2/3) are appended with explicit clipId ('corr-25'..'corr-33') matching worker/falas.mjs.
  const entries = [
    {name:'Família', clipId:'corr-01', title:'Papai, mamãe e Sereno!', line:'Um beijo dos três!', voice:'Olha o Sereno, o papai e a mamãe!', albumTitle:'Papai, mamãe e Sereno'},
    {name:'Gatinhos', clipId:'corr-02', title:'Carona no aspirador!', line:'O Tom vai junto a pé.', voice:'A Montana e a Nebraska vão no robô. E olha o Tom!', pet:true, albumTitle:'O passeio dos gatinhos'},
    {name:'Avós', clipId:'corr-03', title:'Vovó e vovô', line:'Olha quem veio te ver!', voice:'Oi, Sereno! A vovó e o vovô vieram te ver!', albumTitle:'Vovó e vovô'},
    {name:'Quintal', clipId:'corr-04', title:'A família no quintal', line:'Todo mundo veio torcer!', voice:'Dindo Rodolfo, papai, vovó Inês, tia Wanessa e tia Veronica!', albumTitle:'A família no quintal', albumNote:'Dindo Rodolfo, papai, vovó Inês, tia Wanessa e tia Veronica'},
    {name:'Tio', clipId:'corr-05', title:'Til Ilde', line:'Olha o chapéu e o suspensório!', voice:'Olha o Til Ilde de chapéu e suspensório!', albumTitle:'Til Ilde'},
    {name:'Musica', clipId:'corr-06', title:'Vovô Humberto e primo Mário', line:'Escuta o violão rosa!', voice:'O primo Mário vai tocar pro vovô Humberto e pro Sereno!', albumTitle:'Humberto e Mário', albumNote:'Vovô Humberto e primo Mário com o violão rosa'},
    {name:'Lucas', clipId:'corr-07', title:'Tio Lucas e Tom', line:'Ronrom no colo do tio!', voice:'Olha o Tom no colo do tio Lucas!', albumTitle:'Tio Lucas e Tom'},
    {name:'Bisa', clipId:'corr-08', title:'Um beijo da Bisa!', line:'O vovô e o Sereno vieram junto!', voice:'Olha a Bisa, o vovô e o Sereno!', albumTitle:'Bisa, vovô e Sereno'},
    {name:'Livro', clipId:'corr-09', title:'Papai e vovô Humberto', line:'Olha o livro do papai!', voice:'O papai trouxe seu livro pro vovô Humberto!', albumTitle:'Papai e vovô Humberto'},
    {name:'Dindos', clipId:'corr-10', title:'Rodolfo e Daiane', line:'Um abraço dos dois!', voice:'Olha o dindo Rodolfo com a Daiane! Um abraço dos dois!', albumTitle:'Dindo Rodolfo e Daiane'},
    {name:'BrunoPaula', clipId:'corr-11', title:'Tio Bruno e tia Paula', line:'Os dois viram seu pulo!', voice:'O tio Bruno e a tia Paula viram você pular!', albumTitle:'Tio Bruno e tia Paula'},
    {name:'Sereno', clipId:'corr-12', title:'Olha o Sereno!', line:'Viva o dinossaurinho!', voice:'Olha o Sereno com a camiseta de rinoceronte!', albumTitle:'Sereno'},
    {name:'Tom', clipId:'corr-13', title:'Tom, o frajola', line:'Quem tem bigodinho preto?', voice:'É o Tom! Olha o bigodinho preto!', pet:true, albumTitle:'Tom'},
    {name:'Inês', clipId:'corr-14', title:'Vovó Inês', line:'Um beijo da vovó!', voice:'Um beijo da vovó Inês!', albumTitle:'Vovó Inês'},
    {name:'Rodolfo', clipId:'corr-15', title:'Dindo Rodolfo', line:'Dá um toque aqui!', voice:'Dá um toque no dindo Rodolfo!', albumTitle:'Dindo Rodolfo'},
    {name:'Montana', clipId:'corr-16', title:'Montana', line:'Olha a gatinha listrada!', voice:'É a Montana, a gatinha listradinha!', pet:true},
    {name:'Wanessa', clipId:'corr-17', title:'Tia Wanessa', line:'Um tchauzinho pra você!', voice:'A tia Wanessa está te dando tchau!', albumTitle:'Tia Wanessa'},
    {name:'Veronica', clipId:'corr-18', title:'Tia Veronica', line:'Vem ver o dino pular!', voice:'Pula, dinossaurinho! Olha a tia Veronica!', albumTitle:'Tia Veronica'},
    {name:'Nebraska', clipId:'corr-19', title:'Nebraska', line:'Que pintinhas douradas!', voice:'Olha a Nebraska com suas pintinhas douradas!', pet:true},
    {name:'Roney', clipId:'corr-20', title:'Papai', line:'Mandou um abraço!', voice:'Um abraço do papai!', albumTitle:'Papai'},
    {name:'Rúbia', clipId:'corr-21', title:'Mamãe', line:'Um beijo pro Sereno!', voice:'Um beijo da mamãe!', albumTitle:'Mamãe'},
    {name:'Vovô', clipId:'corr-22', title:'Vovô', line:'Olha lá o dinossauro!', voice:'O vovô viu o dinossaurinho!', albumTitle:'Vovô'},
    {name:'Vovó', clipId:'corr-23', title:'Vovó', line:'Te vi passar, Sereno!', voice:'A vovó te viu passar, Sereno!', albumTitle:'Vovó'},
    {name:'Carona', clipId:'corr-24', title:'Nebraska de carona!', line:'Lá vai o Tom com a Nebraska!', voice:'Olha a Nebraska pegando carona no Tom!', pet:true, albumTitle:'Nebraska de carona no Tom'},
    // Leva 2 — Prioridade #1: mais presença da mamãe com Sereno e no parque
    {name:'MamaeColo', clipId:'corr-25', title:'Mamãe e Sereno!', line:'Um abraço bem apertado!', voice:'Olha a mamãe com o Sereno no colo! Que abraço gostoso!', albumTitle:'Mamãe e Sereno no colo'},
    {name:'Parque', clipId:'corr-26', title:'Passeio no parque!', line:'Mamãe, Sereno, Júlia e Cora!', voice:'Olha a mamãe e o Sereno no parque com a Júlia e a Cora!', albumTitle:'Passeio no parque', albumNote:'Mamãe e Sereno com Júlia e Cora no parque'},
    // Levas 2 e 3 — Novos encontros da família (fotos 26 e 28–36)
    {name:'BelinhaBia', clipId:'corr-27', title:'Belinha e prima Bia', line:'Um tchauzinho das primas!', voice:'Olha a Belinha e a prima Bia dando tchau pro Sereno!', albumTitle:'Belinha e prima Bia'},
    {name:'Primas', clipId:'corr-28', title:'Valentina e Isabela', line:'As primas vieram brincar!', voice:'Olha a prima Valentina com a tiara de unicórnio e a prima Isabela de boné rosa!', albumTitle:'Primas Valentina e Isabela'},
    {name:'WaniaErasmo', clipId:'corr-29', title:'Vovó Wania e vovô Erasmo', line:'Os avós e o Sereno juntinhos!', voice:'Olha a vovó Wania, o vovô Erasmo e o Sereno juntinhos!', albumTitle:'Vovó Wania, Sereno e vovô Erasmo', albumNote:'Vovó Wania, vovô Erasmo e Sereno juntinhos'},
    {name:'WanessaUlisses', clipId:'corr-30', title:'Tia Wanessa e tio Ulisses', line:'Vieram de carro te ver!', voice:'A tia Wanessa e o tio Ulisses vieram de carro ver o dinossaurinho!', albumTitle:'Tia Wanessa e tio Ulisses'},
    {name:'LelaIlde', clipId:'corr-31', title:'Tia Lela e Til Ilde', line:'Olha quem chegou junto!', voice:'Olha a tia Lela e o Til Ilde dando tchau pro Sereno!', albumTitle:'Tia Lela e Til Ilde'},
    {name:'FabioAline', clipId:'corr-32', title:'Tio Fábio e tia Aline', line:'Vieram torcer por você!', voice:'O tio Fábio e a tia Aline vieram torcer pelo dinossaurinho!', albumTitle:'Tio Fábio e tia Aline'},
    {name:'AriWaniaIlde', clipId:'corr-33', title:'Tio Ari, vovó Wania e Til Ilde', line:'Três tchauzinhos pra você!', voice:'Olha o tio Ari, a vovó Wania e o Til Ilde! Três tchauzinhos pro Sereno!', albumTitle:'Tio Ari, vovó Wania e Til Ilde'},
    // Tia Nika com violão junto à trilha
    {name:'TiaNikaViolao', clipId:'corr-34', title:'Tia Nika', line:'A tia Nika está tocando!', voice:'Escuta só! A tia Nika está tocando violão pra você, Sereno!', albumTitle:'Tia Nika no violão', albumNote:'Tia Nika tocando violão no banco junto à trilha'}
  ];

  // Run encounter sequence: Mamãe appears right at the start (1st encounter, quintal gate)
  // and returns in Família, MamaeColo, and Parque (lake); Tia Nika no violão appears early
  // on the trail; new Leva 2/3 scenes stay well spaced across the run.
  const runOrder = [
    'Rúbia',
    'Gatinhos',
    'Família',
    'TiaNikaViolao',
    'Parque',
    'Musica',
    'Avós',
    'MamaeColo',
    'Lucas',
    'BelinhaBia',
    'Quintal',
    'Primas',
    'Tio',
    'Bisa',
    'WanessaUlisses',
    'Livro',
    'WaniaErasmo',
    'Dindos',
    'FabioAline',
    'BrunoPaula',
    'Sereno',
    'LelaIlde',
    'Tom',
    'Inês',
    'Rodolfo',
    'Montana',
    'AriWaniaIlde',
    'Wanessa',
    'Veronica',
    'Nebraska',
    'Roney',
    'Vovô',
    'Vovó',
    'Carona'
  ];

  function getRunEntries() {
    const byName = new Map(entries.map(e => [e.name, e]));
    const ordered = [];
    const seen = new Set();
    for (const name of runOrder) {
      const entry = byName.get(name);
      if (entry && !seen.has(name)) {
        ordered.push(entry);
        seen.add(name);
      }
    }
    for (const entry of entries) {
      if (!seen.has(entry.name)) {
        ordered.push(entry);
        seen.add(entry.name);
      }
    }
    return ordered;
  }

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
    } else if (name === 'MamaeColo' || name === 'Parque') {
      if (window.SerenoPeople?.draw?.(c, x, y, s, name, t, opts)) return;
      if (window.SerenoEncontros?.draw?.(c, x, y, s, name, t, opts)) return;
      // Graceful fallback until dedicated MamaeColo / Parque illustrations are loaded.
      if (closeup) {
        window.SerenoPeople.draw(c, x - 20 * s, y - 14 * s, s * .74, 'Rúbia', t, opts);
        window.SerenoPeople.draw(c, x + 20 * s, y - 8 * s, s * .68, 'Sereno', t, opts);
      } else if (name === 'MamaeColo') {
        window.SerenoPeople.draw(c, x - 10 * s, y - 2 * s, s * .92, 'Rúbia', t, opts);
        window.SerenoPeople.draw(c, x + 14 * s, y + 2 * s, s * .68, 'Sereno', t !== 0 ? t + .6 : 0, opts);
      } else {
        window.SerenoPeople.draw(c, x - 22 * s, y - 2 * s, s * .86, 'Rúbia', t, opts);
        window.SerenoPeople.draw(c, x + 16 * s, y + 2 * s, s * .68, 'Sereno', t !== 0 ? t + .6 : 0, opts);
      }
    } else if (name === 'Musica' || name === 'Lucas') {
      window.SerenoEncontros.draw(c, x, y, s, name, t, opts);
    } else if (name === 'TiaNikaViolao') {
      if (window.SerenoEncontros?.draw?.(c, x, y, s, name, t, opts) !== false) return;
      window.Parentes?.draw?.(c, x, y, s, 'Veronica', t, opts);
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
    } else if (window.SerenoNovosParentes?.draw?.(c, x, y, s, name, t, opts)) {
      return;
    } else if (window.SerenoEncontros?.draw?.(c, x, y, s, name, t, opts)) {
      return;
    } else if (window.SerenoCouples?.draw?.(c, x, y, s, name, t, opts)) {
      return;
    } else {
      window.DinoArt.family(c, x, y, s, name, t, opts);
    }
  }

  window.SerenoCast = { entries, runOrder, getRunEntries, draw };
})();
