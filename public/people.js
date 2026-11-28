/* Family cameos. Their local origin is midway between their feet. */
(() => {
  'use strict';
  const outlines = new Map();
  const ink = '#463e3b';
  const skin = '#efb38b';
  const warm = '#ce866c';
  const skinLight = '#f8c9a2';
  const hairInk = '#44342f';

  function paint(c, data, fill, stroke, width=2.2) {
    let path=outlines.get(data);
    if(!path){path=new Path2D(data);outlines.set(data,path);}
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path);}
  }
  function line(c,d,color,width=2){paint(c,d,null,color,width);}
  function oval(c,x,y,rx,ry,color,stroke,width=2){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(color){c.fillStyle=color;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function gradient(c,y1,y2,a,b){
    const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function legs(c,child,trouser){
    if(child){
      paint(c,'M-18 -37 L-2 -35 -5 -7 Q-12 -4 -18 -7 Z M6 -36 L20 -35 19 -6 7 -7 Z',skin,ink);
      paint(c,'M-21 -43 Q0 -47 22 -43 L22 -23 5 -23 2 -32 -1 -23 -21 -24 Z','#688da1','#435b66');
      line(c,'M-18 -29 L-5 -28 M8 -28 L19 -28 M0 -42 L1 -33','#9ab6c0',2);
      for(const x of [-12,13]){c.save();c.translate(x,-4);oval(c,0,-1,11,4.8,'#876147',ink,1.7);paint(c,'M-7 -6 Q-5 -9 -3 -8 L2 -2 -1 -2 Z M0 -6 L4 -8 8 -4 5 -2 Z','#e3ba87');c.restore();}
    }else{
      paint(c,'M-22 -46 Q-3 -51 22 -44 L18 -9 Q14 -6 4 -9 L2 -34 -4 -9 Q-11 -5 -19 -9 Z',trouser,ink,2.4);
      line(c,'M-12 -36 L-12 -13 M9 -35 L10 -14','rgba(255,255,250,.19)',2.4);
      paint(c,'M-19 -11 Q-12 -8 -5 -11 L-5 -5 Q-11 0 -24 -2 Q-28 -5 -22 -9 Z M5 -10 Q13 -7 19 -10 L25 -6 Q28 0 10 -2 L4 -4 Z','#534b46',ink,2.1);
      line(c,'M-24 -4 Q-15 -2 -7 -5 M8 -4 Q17 -2 23 -4','#a18b73',1.5);
    }
  }
  function hand(c,x,y,angle,flip=1){
    c.save();c.translate(x,y);c.scale(flip,1);c.rotate(angle);
    paint(c,'M-5 8 Q-7 4 -8 -2 Q-11 -9 -8 -10 Q-6 -11 -3 -5 L-5 -13 Q-5 -16 -2 -15 L1 -7 0 -16 Q0 -19 3 -17 L5 -8 6 -14 Q8 -17 9 -13 L9 -4 Q12 -9 14 -7 Q15 -5 12 0 Q9 6 5 9 Z',skinLight,ink,1.8);
    line(c,'M0 3 Q3 1 7 2',warm,1.3);c.restore();
  }
  function arms(c,shirt,t,both=false){
    // Left hand waves from the shoulder, with the palm above eye level.
    c.save();c.translate(-20,-78);c.rotate(Math.sin(t*3.1)*.12-.12);
    paint(c,'M4 4 Q-9 10 -18 -3 L-28 -24 -18 -28 -8 -14 3 -16 Z',skin,ink,2.4);
    paint(c,'M3 -12 Q-6 -21 -14 -16 L-23 -12 -15 -1 -10 3 4 4 Z',shirt,ink,2);
    hand(c,-23,-26,-.18,.92);c.restore();
    if(both){
      c.save();c.translate(20,-74);c.scale(-1,1);c.rotate(.16+Math.sin(t*3.4)*.10);
      paint(c,'M-3 6 Q-15 5 -19 -4 L-25 -16 -18 -22 -10 -12 3 -10 Z',skin,ink,2);
      paint(c,'M2 -13 L-9 -14 -18 -7 -13 2 -3 4 4 -1 Z',shirt,ink,2);
      hand(c,-21,-19,.1);c.restore();
    }else{
      paint(c,'M17 -84 Q30 -87 32 -70 L35 -53 Q34 -45 28 -45 Q23 -44 23 -52 L16 -66 Z',skin,ink,2.3);
      paint(c,'M14 -87 Q26 -91 31 -80 L34 -70 22 -65 14 -74 Z',shirt,ink,2.2);
    }
  }
  function shirtBody(c,kind,top,bottom){
    const child=kind==='kid';
    paint(c,'M-12 -91 Q-24 -92 -27 -78 L-21 -61 -22 -41 Q0 -34 22 -42 L21 -61 26 -79 Q24 -90 11 -92 Z',gradient(c,-92,-39,top,bottom),ink,2.4);
    if(kind==='suit'){
      paint(c,'M-10 -92 Q0 -87 13 -91 L6 -42 -6 -41 Z','#fcf1d3',ink,1.7);
      paint(c,'M-13 -91 L-24 -79 -17 -74 -21 -67 -6 -43 -6 -75 Z M13 -92 L25 -80 18 -75 20 -69 5 -43 7 -76 Z','#62829b','#394959',1.9);
      paint(c,'M-10 -91 L0 -84 -5 -75 -12 -83 Z M10 -91 L1 -84 6 -76 13 -85 Z','#fffae2','#b4a88e',1.15);
      line(c,'M16 -63 L24 -65 M-19 -52 L-11 -51','#2d4659',2);
      oval(c,-5,-53,1.6,1.6,'#495461');
    }else{
      paint(c,'M-12 -92 Q-2 -81 12 -91 L9 -84 Q-2 -78 -10 -84 Z',kind==='striped'?'#e8d7bb':bottom,ink,1.5);
      line(c,'M-17 -43 Q2 -39 17 -44',kind==='navy'?'#52687b':'#ac9c87',1.3);
    }
    if(kind==='striped'){
      c.save();c.clip(outlines.get('M-12 -91 Q-24 -92 -27 -78 L-21 -61 -22 -41 Q0 -34 22 -42 L21 -61 26 -79 Q24 -90 11 -92 Z'));
      for(let y=-78;y<-44;y+=8){c.fillStyle='#f6e8cd';c.fillRect(-28,y,56,3.5);}
      c.restore();
    }
    if(kind==='blouse'){
      // Loose botanical ink sketch printed on ivory.
      line(c,'M-2 -53 Q-3 -63 3 -73 M-2 -60 Q-10 -61 -11 -68 Q-4 -68 -2 -60 M0 -65 Q6 -70 10 -67 Q8 -60 0 -61','#615e54',1.45);
    }
    if(child){
      // The little rhino has a barrel body, two horns, ears and four feet.
      paint(c,'M-15 -62 Q-13 -69 -5 -69 Q2 -72 8 -67 L11 -70 12 -65 16 -64 19 -68 18 -61 15 -58 11 -58 9 -53 6 -53 6 -58 0 -57 -1 -52 -4 -52 -5 -58 -8 -57 -10 -52 -12 -52 -12 -58 -15 -58 -14 -61 -18 -63 Z','#59696b');
      oval(c,11.8,-63.6,.8,.8,'#fff1d7');
    }
  }
  function ears(c){
    for(const side of [-1,1]){
      oval(c,side*26,-115,5.5,8.2,skin,ink,1.8);
      c.save();c.scale(side,1);line(c,'M26 -116 Q30 -118 28 -112',warm,1.55);c.restore();
    }
  }
  function head(c,kind){
    ears(c);
    paint(c,'M-8 -103 Q0 -97 9 -102 L11 -89 Q3 -81 -8 -88 Z',skin,ink,1.7);
    const d=kind==='kid'?'M-28 -126 Q-29 -147 -4 -149 Q21 -151 27 -132 Q28 -122 25 -113 Q32 -101 21 -95 Q12 -85 -1 -86 Q-14 -86 -23 -94 Q-32 -100 -27 -111 Z':'M-25 -132 Q-22 -149 0 -149 Q24 -148 27 -131 Q29 -113 22 -103 Q17 -91 3 -89 Q-13 -88 -21 -99 Q-28 -108 -27 -119 Z';
    paint(c,d,gradient(c,-145,-92,'#f7c7a2','#edaf89'),ink,2.4);
    oval(c,-17,-109,5.4,2.5,'#eaa187');
    oval(c,18,-110,5.2,2.5,'#eaa187');
  }
  function eyes(c,kind){
    const y=kind==='kid'?-117:-120;
    for(const side of [-1,1]){
      c.save();c.translate(side*12,y);
      paint(c,'M-4 0 Q-3 -6 1 -6 Q5 -5 5 0 Q2 4 -3 3 Z','#fff4d8',ink,1.2);
      oval(c,1,-1.2,2.6,3.6,'#493d35');
      oval(c,1.7,-2.8,1,1.1,'#fff8df');
      line(c,'M-5 -9 Q0 -12 5 -9',kind==='old'?'#9b9990':hairInk,2.7);
      c.restore();
    }
    line(c,'M0 -118 Q-2 -112 -1 -109 Q2 -107 5 -110',warm,1.7);
  }
  function smile(c,y=-106,wide=1){
    c.save();c.translate(0,y);c.scale(wide,1);
    paint(c,'M-11 0 Q0 4 12 -1 Q11 10 2 11 Q-6 11 -11 0 Z','#904f4b',ink,1.6);
    paint(c,'M-9 1 Q0 4 10 0 Q8 5 0 5 Q-6 5 -9 1 Z','#fff4dc');
    paint(c,'M-2 9 Q4 6 8 8 Q6 11 1 10 Z','#eaa39a');c.restore();
  }
  function glasses(c,sunglasses,oversized){
    c.save();c.translate(0,-120);if(oversized)c.scale(1.1,1.12);
    const lens=sunglasses?'#34424b':'rgba(207,233,226,.11)';
    paint(c,'M-25 -5 Q-17 -8 -4 -6 L-2 -3 -4 6 Q-5 9 -14 9 Q-23 9 -24 4 Z M3 -6 Q14 -8 24 -6 L25 -2 22 6 Q20 10 10 8 Q5 8 4 4 Z',lens,'#292c31',3);
    line(c,'M-3 -3 Q0 -6 4 -3 M-25 -3 L-29 -6 M25 -3 L29 -6','#292c31',2.6);
    line(c,'M-21 -4 L-12 -5 M8 -4 L16 -5',sunglasses?'#81949e':'#e2cdb3',1.4);c.restore();
  }
  function beard(c,silver=false) {
    paint(c,'M-24 -121 Q-19 -118 -18 -110 Q-13 -105 -7 -106 Q0 -110 8 -106 Q14 -105 20 -114 L24 -121 Q29 -102 18 -94 Q17 -89 9 -88 L3 -84 -2 -86 -8 -85 -11 -89 Q-23 -91 -26 -104 Z',gradient(c,-115,-85,silver?'#e0e0d5':'#6d4d3d',silver?'#babcb2':'#6b5044'),silver?'#767e79':hairInk,1.9);
    paint(c,'M-10 -106 Q-4 -110 0 -107 Q6 -111 12 -105 Q6 -100 1 -103 Q-5 -100 -10 -106 Z',silver?'#f6f3df':'#523c31');
    for(const s of [-1,1]){c.save();c.scale(s,1);line(c,'M8 -94 L6 -91 M13 -98 L11 -95 M17 -101 L16 -98 M2 -91 L1 -89',silver?'#e8e6d7':'#a1866c',1.6);c.restore();}
  }
  function swept(c,kid){
    if(kid){
      paint(c,'M-26 -111 Q-34 -119 -32 -133 Q-35 -144 -23 -149 Q-9 -159 3 -154 Q17 -159 27 -147 Q33 -141 31 -126 Q33 -113 27 -107 L23 -115 23 -130 Q18 -127 11 -132 Q2 -137 -11 -130 Q-16 -126 -21 -129 L-21 -116 -25 -108 Z',gradient(c,-155,-111,'#77563e','#886448'),hairInk,2.5);
      line(c,'M-23 -138 Q-12 -152 7 -149 M-12 -138 Q-6 -144 7 -143','#ad8362',2);
    } else{
      paint(c,'M-25 -114 Q-32 -127 -28 -136 Q-31 -143 -22 -149 L-25 -152 Q-16 -158 -9 -157 Q-2 -164 7 -161 Q18 -163 27 -156 L24 -154 Q33 -149 29 -137 Q32 -125 25 -117 L22 -126 20 -138 Q13 -136 4 -139 Q-5 -142 -14 -135 Q-21 -130 -21 -120 Z',gradient(c,-161,-117,'#493c35','#392f2e'),hairInk,2.5);
      line(c,'M-22 -143 Q-15 -152 -4 -153 M-11 -142 Q3 -153 19 -150 M3 -144 Q15 -149 24 -145','#705744',2);
    }
  }
  function hairBack(c,straight){
    paint(c,straight?'M-33 -124 Q-38 -144 -21 -153 Q0 -164 20 -153 Q36 -145 33 -121 L33 -92 Q29 -85 17 -88 L-21 -88 Q-36 -87 -34 -96 Z':'M-32 -126 Q-35 -143 -22 -152 Q-5 -165 17 -155 Q33 -150 33 -134 Q29 -122 36 -118 Q43 -112 35 -103 Q35 -97 40 -94 Q35 -82 20 -84 Q8 -82 0 -89 Q-14 -83 -27 -86 Q-38 -86 -38 -97 Q-45 -103 -37 -112 Z',straight?'#4e4039':'#714f3d',hairInk,2.5);
  }
  function fringe(c,straight){
    paint(c,straight?'M-31 -117 Q-35 -142 -22 -151 Q0 -161 21 -151 Q35 -144 31 -118 L26 -109 23 -126 Q13 -134 9 -143 Q-2 -134 -14 -133 Q-24 -132 -25 -119 L-27 -102 -31 -95 Z':'M-29 -111 Q-34 -127 -29 -142 Q-21 -158 -4 -157 Q14 -160 24 -148 Q35 -138 28 -121 Q34 -111 36 -108 Q37 -101 31 -95 Q34 -101 27 -103 Q19 -113 23 -124 Q22 -135 12 -141 Q6 -134 -3 -132 Q-16 -128 -23 -122 Q-21 -108 -28 -102 Q-31 -98 -29 -93 Q-38 -98 -32 -109 Z',gradient(c,-157,-95,straight?'#453c38':'#795441',straight?'#4d4039':'#815c42'),hairInk,2.2);
    line(c,'M-26 -138 Q-21 -150 -7 -152 M15 -147 Q25 -143 26 -133',straight?'#736054':'#ac7d58',2.2);
  }
  function silverHair(c){
    paint(c,'M-26 -118 Q-33 -128 -26 -139 Q-25 -152 -13 -153 Q-10 -158 2 -155 Q8 -160 17 -153 Q31 -150 28 -135 L25 -121 22 -122 20 -138 Q10 -141 1 -138 Q-8 -136 -16 -137 L-21 -132 -22 -119 Z',gradient(c,-156,-119,'#ede9dd','#b8bcb4'),'#777f77',2.1);
    line(c,'M-19 -146 Q-12 -151 -6 -151 M0 -148 Q9 -153 16 -149','#fff9e9',1.8);
  }
  function person(c,who,t){
    const child=who==='kid',female=who==='mother'||who==='grandma',elder=who==='grandpa';
    const colors=who==='father'?['#5e839f','#405b76']:who==='grandma'?['#d8bca0','#bf9e80']:who==='mother'?['#fff2cf','#e7d6b3']:child?['#bcc4bd','#93a4a0']:['#304a65','#23374c'];
    if(female)hairBack(c,who==='grandma');
    legs(c,child,who==='mother'?'#648599':who==='grandma'?'#726756':'#45576a');
    arms(c,colors[0],t,child);
    shirtBody(c,who==='father'?'suit':child?'kid':who==='mother'?'blouse':who==='grandma'?'striped':'navy',colors[0],colors[1]);
    head(c,who==='kid'?'kid':'adult');
    eyes(c,elder?'old':who);
    if(who==='father'||elder)beard(c,elder);
    if(female){fringe(c,who==='grandma');oval(c,24,-108,2.3,2.7,'#e9bc68','#9a7845',.8);}
    else if(elder)silverHair(c);
    else swept(c,child);
    if(who==='father'||who==='grandma'||elder)glasses(c,elder,who==='grandma');
    smile(c,who==='father'||elder?-104:child?-103:-107,child?.68:who==='mother'?1.17:.92);
  }
  const SPRITES = {
    Roney: { bust: 'assets/familia/roney-retrato.webp', body: 'assets/familia/roney-corpo.webp', bodyH: 116, bustSize: 114, bustOffsetY: 110, phase: 0 },
    'Rúbia': { bust: 'assets/familia/rubia-retrato.webp', body: 'assets/familia/rubia-corpo.webp', bodyH: 115, bustSize: 114, bustOffsetY: 110, phase: 0.7 },
    Sereno: { bust: 'assets/familia/sereno-retrato.webp', body: 'assets/familia/sereno-corpo.webp', bodyH: 92, bustSize: 108, bustOffsetY: 106, phase: 1.4 },
    'Vovô': { bust: 'assets/familia/vovo-lago-retrato.webp', body: 'assets/familia/vovo-lago-corpo.webp', bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.4 },
    'Vovó': { bust: 'assets/familia/vovo-12-retrato.webp', body: 'assets/familia/vovo-12-corpo.webp', bodyH: 111, bustSize: 112, bustOffsetY: 109, phase: 1.1 },
    MamaeColo: { bust: 'assets/familia/mamae-colo-retrato.webp', body: 'assets/familia/mamae-colo-corpo.webp', bodyH: 106, bustSize: 114, bustOffsetY: 110, phase: 0.5, shadowRx: 32 },
    MamaeParque: { bust: 'assets/familia/mamae-parque-retrato.webp', body: 'assets/familia/mamae-parque-corpo.webp', bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.3 },
    JuliaCora: { bust: 'assets/familia/julia-cora-retrato.webp', body: 'assets/familia/julia-cora-corpo.webp', bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 1.0 }
  };

  function drawSprite(c, x, y, scale, name, time, opts) {
    const spec = SPRITES[name];
    const loader = window.SerenoAssets;
    if (!spec || !loader || typeof loader.get !== 'function') return false;
    const closeup = Boolean(opts && opts.closeup);
    const img = loader.get(closeup ? spec.bust : spec.body);
    if (!img) return false;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (closeup) {
      const sz = spec.bustSize;
      const w = sz * (img.naturalWidth / img.naturalHeight);
      c.drawImage(img, -w * 0.5, -spec.bustOffsetY, w, sz);
    } else {
      const moving = time !== 0;
      const sway = moving ? Math.sin(time * 1.9 + spec.phase) * (name === 'MamaeColo' ? 0.015 : 0.026) : 0;
      const breath = moving ? Math.sin(time * 2.6 + spec.phase) * 0.013 : 0;
      const h = spec.bodyH;
      const w = h * (img.naturalWidth / img.naturalHeight);
      oval(c, 0, -1, spec.shadowRx || (name === 'Sereno' ? 19 : 23), 3.8, 'rgba(35,78,62,.18)');
      c.rotate(sway);
      c.scale(1 - breath * 0.45, 1 + breath);
      c.drawImage(img, -w * 0.5, -h * 0.962, w, h);
    }
    c.restore();
    return true;
  }

  function preload() {
    const loader = window.SerenoAssets;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    const paths = [];
    for (const key of Object.keys(SPRITES)) {
      paths.push(SPRITES[key].bust, SPRITES[key].body);
    }
    return loader.preload(paths);
  }

  function draw(c, x, y, scale = 1, name = 'Roney', time = 0, opts) {
    if (!['Roney', 'Rúbia', 'Sereno', 'Avós', 'Vovô', 'Vovó', 'MamaeColo', 'Parque'].includes(name)) return false;
    if (name === 'Avós') {
      const loader = window.SerenoAssets;
      const closeup = Boolean(opts && opts.closeup);
      const ready = loader && loader.get(closeup ? SPRITES['Vovó'].bust : SPRITES['Vovó'].body)
        && loader.get(closeup ? SPRITES['Vovô'].bust : SPRITES['Vovô'].body);
      if (ready) {
        if (closeup) {
          drawSprite(c, x - 24 * scale, y - 14 * scale, scale * .75, 'Vovó', time, opts);
          drawSprite(c, x + 24 * scale, y - 14 * scale, scale * .75, 'Vovô', time + .6, opts);
        } else {
          drawSprite(c, x - 24 * scale, y, scale * .92, 'Vovó', time, opts);
          drawSprite(c, x + 24 * scale, y - 2 * scale, scale * .94, 'Vovô', time + .6, opts);
        }
        return true;
      }
    } else if (name === 'Parque') {
      const loader = window.SerenoAssets;
      const closeup = Boolean(opts && opts.closeup);
      const ready = loader && loader.get(closeup ? SPRITES.MamaeParque.bust : SPRITES.MamaeParque.body)
        && loader.get(closeup ? SPRITES.JuliaCora.bust : SPRITES.JuliaCora.body);
      if (ready) {
        if (closeup) {
          drawSprite(c, x - 24 * scale, y - 14 * scale, scale * .74, 'MamaeParque', time, opts);
          drawSprite(c, x + 24 * scale, y - 14 * scale, scale * .74, 'JuliaCora', time + .5, opts);
        } else {
          // Exact Photo 27 left -> right: Mamãe holding Sereno on left, Júlia holding Cora on right!
          drawSprite(c, x - 25 * scale, y, scale * .93, 'MamaeParque', time, opts);
          drawSprite(c, x + 25 * scale, y, scale * .93, 'JuliaCora', time !== 0 ? time + .5 : 0, opts);
        }
        return true;
      }
      // Graceful Canvas fallback while images load
      draw(c, x - 18 * scale, y, scale * .86, 'Rúbia', time, opts);
      draw(c, x + 16 * scale, y + 2 * scale, scale * .68, 'Sereno', time !== 0 ? time + .6 : 0, opts);
      return true;
    } else if (name === 'MamaeColo') {
      if (drawSprite(c, x, y, scale, 'MamaeColo', time, opts)) return true;
      // Graceful Canvas fallback while image loads
      draw(c, x - 10 * scale, y, scale * .90, 'Rúbia', time, opts);
      draw(c, x + 10 * scale, y + 2 * scale, scale * .66, 'Sereno', time !== 0 ? time + .5 : 0, opts);
      return true;
    } else if (SPRITES[name] && drawSprite(c, x, y, scale, name, time, opts)) {
      return true;
    }
    c.save(); c.translate(x, y); c.scale(scale, scale); c.lineCap = 'round'; c.lineJoin = 'round';
    function cameo(dx, dy, s, kind, phase = 0) {
      c.save(); c.translate(dx, dy); c.scale(s, s);
      oval(c, 0, -1, 29, 4.4, 'rgba(35,78,62,.18)');
      const bob = time !== 0 ? (-.45 - .45 * Math.sin(time * 2 + phase)) : 0;
      c.translate(0, bob); person(c, kind, time !== 0 ? time + phase : 0); c.restore();
    }
    if (name === 'Avós') { cameo(16, -2, .62, 'grandpa', 1); cameo(-16, 0, .59, 'grandma'); }
    else if (name === 'Vovô' || name === 'Vovó') { cameo(0, 0, .66, name === 'Vovô' ? 'grandpa' : 'grandma'); }
    else cameo(0, 0, name === 'Sereno' ? .59 : .68, name === 'Roney' ? 'father' : name === 'Rúbia' ? 'mother' : 'kid');
    c.restore(); return true;
  }
  preload();
  window.SerenoPeople = { draw, preload };
})();
