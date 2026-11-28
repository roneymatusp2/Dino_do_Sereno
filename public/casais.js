/* Two more family portraits for both the album and the route. */
(() => {
  'use strict';
  const ink='#453d39', hairline='#3c3331', paths=new Map();
  function fill(c, d, color, outline, width=2) {
    let p=paths.get(d);
    if(!p){p=new Path2D(d);paths.set(d,p);}
    if(color){c.fillStyle=color;c.fill(p);}
    if(outline){c.strokeStyle=outline;c.lineWidth=width;c.stroke(p);}
  }
  function line(c,d,col,w=1.8){fill(c,d,null,col,w);}
  function oval(c,x,y,rx,ry,col,edge,lw=1.5){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(col){c.fillStyle=col;c.fill();}
    if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}
  }
  function tone(c,y1,y2,a,b){const g=c.createLinearGradient(0,y1,0,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
  const wardrobe={
    Daiane:{skin:'#edb78f',cheek:'#dc9c7c',top:'#494943',shade:'#303735',bottom:'#83815a',crease:'#555a40',shoe:'#856f5d'},
    Rodolfo:{skin:'#e8ad87',cheek:'#cf9479',top:'#9ab4c2',shade:'#7c9bab',bottom:'#435563',crease:'#304552',shoe:'#61574b'},
    Bruno:{skin:'#edb793',cheek:'#d99b7e',top:'#f8efdc',shade:'#e4d9c8',bottom:'#705240',crease:'#513f36',shoe:'#79614e'},
    Paula:{skin:'#efbd9a',cheek:'#dea488',top:'#fdf3da',shade:'#e9dfc8',bottom:'#a1b8c5',crease:'#6a8595',shoe:'#ad835e'}
  };
  function shoes(c,p){
    fill(c,'M-18 -8 Q-12 -9 -7 -8 L-5 -4 Q-8 0 -22 -1 Q-27 -3 -20 -6 Z M6 -8 L17 -9 Q21 -6 24 -5 Q28 0 9 -1 L4 -4 Z',p.shoe,ink,1.9);
    line(c,'M-23 -2 Q-14 0 -7 -3 M8 -3 Q16 -1 23 -3','#d3c0a5',1.3);
  }
  function trousers(c,name,p){
    if(name==='Bruno'){
      fill(c,'M-20 -37 L-4 -35 -6 -6 -17 -6 Z M4 -35 L19 -36 17 -7 5 -6 Z',p.skin,ink);
      fill(c,'M-22 -48 Q2 -52 22 -46 L23 -22 Q18 -20 5 -21 L1 -29 -2 -20 -23 -22 Z',p.bottom,p.crease,2.2);
      line(c,'M-18 -25 L-6 -24 M8 -25 L19 -24','#92715e',1.65);
    }else if(name==='Daiane'){
      fill(c,'M-20 -49 Q-1 -53 19 -49 Q20 -30 25 -9 Q15 -5 3 -7 L1 -32 -3 -8 Q-15 -5 -26 -8 Q-21 -29 -20 -49 Z',tone(c,-51,-7,'#95906a',p.bottom),p.crease,2.1);
      line(c,'M-13 -41 Q-11 -27 -17 -13 M11 -40 Q10 -29 15 -11','#b1a881',1.8);
      line(c,'M-17 -45 Q-11 -40 -9 -42 M8 -43 Q13 -40 18 -44',p.crease,1.5);
    }else{
      fill(c,'M-20 -48 Q-1 -52 20 -48 L20 -34 17 -6 4 -7 1 -32 -4 -7 -18 -7 -21 -37 Z',p.bottom,p.crease,2.1);
      line(c,'M-13 -30 L-13 -10 M11 -32 L10 -10','rgba(253,244,220,.33)',1.8);
      line(c,'M-17 -44 Q-12 -41 -9 -44 M9 -44 Q13 -41 17 -44 M0 -45 L1 -36',p.crease,1.4);
      if(name==='Paula'){
        fill(c,'M-21 -49 Q0 -47 20 -50 L20 -45 Q2 -43 -21 -45 Z','#574c42',ink,1);
        fill(c,'M-3 -48 L4 -48 4 -44 -3 -44 Z',null,'#cdb78b',1.4);
      }
    }
    shoes(c,p);
  }
  function arms(c,name,p,woman){
    // The inside arm is held close, the outside hand rests by the hip.
    const side=woman?-1:1;
    c.save();c.scale(side,1);
    fill(c,'M16 -87 Q25 -90 29 -80 Q31 -75 32 -68 L35 -53 Q36 -44 30 -43 Q23 -44 23 -50 L18 -64 12 -74 Z',p.skin,ink,1.95);
    line(c,'M28 -51 Q30 -53 32 -52 M28 -48 L30 -47',p.cheek,1.3);
    if(name!=='Paula'){
      fill(c,'M13 -89 Q24 -91 29 -81 L33 -70 21 -65 14 -76 Z',p.top,ink,1.9);
      line(c,'M22 -68 L31 -72',p.shade,1.8);
    }
    c.restore();
    if(!woman)fill(c,'M-15 -83 Q-21 -85 -26 -80 L-38 -71 Q-42 -67 -39 -62 Q-36 -58 -29 -63 L-11 -70 Z',p.skin,ink,1.75);
  }
  function torso(c,name,p){
    const form=name==='Paula'?'M-13 -91 Q-18 -91 -20 -88 Q-17 -79 -23 -71 L-21 -49 Q-1 -46 21 -50 L20 -69 Q16 -80 19 -88 L10 -92 Z':'M-13 -91 Q-23 -91 -26 -83 L-20 -70 -21 -46 Q-1 -41 21 -47 L20 -66 25 -79 Q26 -88 11 -92 Z';
    fill(c,form,tone(c,-87,-44,p.top,p.shade),ink,2);
    if(name==='Paula'){
      fill(c,'M-12 -91 L1 -73 12 -91 Q0 -85 -12 -91 Z',p.skin,ink,1.4);
      line(c,'M1 -74 L1 -51','#b7a98d',1.35);
      [ -68,-61,-54 ].forEach(y=>oval(c,3,y,1.2,1.2,'#8c826f'));
      line(c,'M-16 -86 Q-15 -75 -21 -69 M16 -87 Q13 -77 19 -69','#c7bba0',1.3);
    }else if(name==='Rodolfo'){
      fill(c,'M-11 -91 L0 -85 -6 -76 -15 -86 Z M11 -92 L0 -85 5 -76 15 -86 Z','#abc0cd','#5e7f91',1.6);
      line(c,'M0 -84 L1 -71','#5c7c8c',1.5); oval(c,2,-77,.95,.95,'#e0e5df');
      line(c,'M10 -66 Q15 -64 18 -67','#718f9d',1.4);
    }else{
      line(c,'M-11 -91 Q0 -80 11 -91',name==='Bruno'?'#a99d87':'#687064',2);
      if(name==='Bruno')fill(c,'M12 -75 Q16 -79 18 -75 L16 -71 11 -72 14 -74 Z','#b86053');
    }
    if(name!=='Paula')line(c,'M-17 -48 Q0 -44 17 -49',name==='Daiane'?'#6b7064':p.shade,1.3);
  }
  function eyework(c,p,woman){
    for(const side of [-1,1]){
      c.save();c.translate(side*11.4,-116);
      line(c,'M-5 -7 Q0 -10 5 -7',woman?'#5b4136':'#493832',woman?1.8:2.6);
      fill(c,'M-4 0 Q-2 -5 2 -4 Q5 -3 5 1 Q0 4 -4 2 Z','#fff5da',ink,1.15);
      oval(c,1,-.5,2.25,3.05,'#41362f');oval(c,1.7,-1.6,.8,.9,'#fff7df');
      if(woman)line(c,'M-4 0 Q1 -6 6 -2',ink,1.4);
      c.restore();
    }
    line(c,'M1 -116 Q-1 -111 0 -108 Q3 -107 5 -109',p.cheek,1.5);
    oval(c,-16,-107,4,2,p.cheek);oval(c,16,-107,4,2,p.cheek);
  }
  function mouth(c,woman){
    c.save();c.translate(1,woman?-103:-101);
    fill(c,'M-10 -1 Q-1 3 10 -2 Q9 7 2 9 Q-6 9 -10 -1 Z','#884e47',ink,1.3);
    fill(c,'M-8 0 Q0 3 9 -1 Q6 3 1 4 Q-5 4 -8 0 Z','#fff4db');
    fill(c,'M-2 7 Q3 5 7 6 Q3 10 -2 7 Z','#d48e83');c.restore();
  }
  function head(c,name,p,woman){
    const headShape=woman?'M-24 -128 Q-22 -143 -2 -146 Q21 -144 25 -128 Q27 -115 21 -105 Q16 -94 4 -90 Q-7 -88 -18 -98 Q-27 -107 -25 -117 Z':'M-26 -129 Q-24 -145 0 -146 Q23 -146 26 -130 L26 -114 Q25 -101 17 -96 Q5 -87 -6 -90 Q-20 -93 -24 -106 Q-29 -114 -26 -129 Z';
    if(name==='Paula'){
      fill(c,'M-31 -123 Q-35 -142 -19 -150 Q-1 -160 17 -151 Q34 -144 33 -126 L30 -104 Q31 -96 35 -91 Q22 -86 11 -92 L-13 -88 Q-29 -85 -35 -92 Q-31 -102 -31 -123 Z','#4a3934',hairline,2.3);
    }
    if(name==='Daiane'){
      oval(c,2,-149,15.5,14.5,'#4b3830',hairline,2.1);
      line(c,'M-6 -155 Q3 -163 12 -154','#82604b',1.9);
    }
    for(const side of [-1,1]){
      oval(c,side*25,-113,5.1,7.6,p.skin,ink,1.6);
      c.save();c.scale(side,1);line(c,'M25 -115 Q29 -116 28 -110',p.cheek,1.45);c.restore();
    }
    fill(c,'M-8 -98 L8 -100 10 -89 Q2 -82 -9 -88 Z',p.skin,ink,1.6);
    fill(c,headShape,tone(c,-141,-90,'#f6caa5',p.skin),ink,2.15);
    eyework(c,p,woman);
    if(name==='Daiane'){
      fill(c,'M-25 -110 Q-31 -118 -29 -131 Q-29 -145 -17 -150 Q-1 -159 14 -152 Q29 -149 30 -131 L25 -112 22 -117 20 -132 Q9 -136 3 -145 Q-1 -140 -11 -137 Q-21 -134 -22 -124 Z',tone(c,-153,-113,'#4c392f','#573e33'),hairline,2.2);
      line(c,'M-24 -133 Q-21 -144 -11 -147 M-17 -137 Q-11 -146 -2 -148 M7 -146 Q15 -137 22 -135','#7b5945',1.6);
      for (const side of [-1,1]){const xx=side*25;oval(c,xx,-107,1.6,1.5,'#ece6ca','#6c7471',.7);
        c.save();c.translate(xx,-106);fill(c,'M0 0 Q5 6 2 11 Q-2 14 -3 9 Q-4 5 0 0 Z',null,'#ced0c5',1.8);line(c,'M1 1 Q5 6 2 9','#69716c',.7);c.restore();}
    }else if(name==='Paula'){
      fill(c,'M-29 -113 Q-35 -136 -23 -147 Q-7 -161 13 -152 Q30 -147 30 -130 Q32 -115 27 -105 Q25 -98 29 -93 Q20 -96 19 -108 Q22 -119 19 -128 Q10 -135 7 -141 Q1 -133 -9 -130 Q-22 -126 -24 -119 Q-24 -103 -30 -99 Z',tone(c,-153,-103,'#443731','#554039'),hairline,2.2);
      line(c,'M-26 -135 Q-15 -148 2 -148 M15 -145 Q23 -137 23 -128','#836253',1.7);
      for (const side of [-1,1])oval(c,side*25,-106,2.2,2.2,'#ebeade','#7f8782',1);
    }else{
      const black=name==='Rodolfo';
      fill(c,'M-24 -119 Q-21 -114 -19 -108 Q-14 -105 -9 -106 Q-1 -111 8 -106 Q14 -105 20 -111 L24 -120 Q30 -108 22 -96 Q19 -89 7 -86 L2 -84 -3 -85 Q-14 -85 -22 -95 Q-29 -104 -25 -116 Z',tone(c,-116,-86,black?'#413733':'#6c5143',black?'#352f2d':'#5d483c'),hairline,2);
      fill(c,'M-10 -105 Q-3 -111 1 -107 Q7 -110 13 -104 Q9 -102 5 -102 L1 -104 Q-3 -101 -10 -105 Z',black?'#302b2a':'#533d32');
      line(c,'M-15 -101 L-13 -97 M-10 -95 L-8 -92 M13 -99 L11 -95 M4 -93 L3 -91',black?'#65554b':'#977a61',1.4);
      if(black){
        fill(c,'M-25 -116 Q-33 -128 -24 -141 Q-20 -150 -11 -150 Q-5 -154 1 -150 Q12 -152 22 -143 Q31 -139 28 -124 L25 -116 22 -126 Q21 -137 12 -140 Q8 -143 4 -140 Q-3 -144 -9 -140 Q-15 -143 -20 -133 L-22 -120 Z','#403631',hairline,2.1);
        line(c,'M-22 -139 Q-16 -146 -11 -146 M9 -146 Q18 -144 21 -139','#756054',1.7);
      }else{
        fill(c,'M-27 -132 Q-27 -150 -14 -155 Q4 -163 21 -152 Q28 -146 26 -136 L9 -129 -24 -127 Z',tone(c,-155,-128,'#a89973','#8c8261'),'#5e5b47',2.2);
        fill(c,'M-24 -132 Q-5 -136 17 -137 L31 -138 Q40 -137 35 -133 Q28 -129 15 -129 Q-4 -130 -23 -127 Z','#8e8568','#5c5949',1.8);
        fill(c,'M3 -149 Q8 -152 13 -148 L12 -142 Q8 -140 4 -143 Z','#d2b56e','#85713e',1.2);
        line(c,'M6 -146 L8 -144 11 -147','#8c743a',1);
      }
    }
    mouth(c,woman);
  }
  function person(c,x,y,scale,name,tilt,t){
    const p=wardrobe[name],woman=name==='Daiane'||name==='Paula';
    c.save();c.translate(x,y);c.scale(scale,scale);
    oval(c,0,-1,25,3,'rgba(42,77,60,.17)');
    c.translate(0,-.4-.5*Math.sin(t*1.6));
    trousers(c,name,p);arms(c,name,p,woman);torso(c,name,p);
    c.save();c.translate(0,-90);c.rotate(tilt+.009*Math.sin(t*1.6+.4));c.translate(0,90);head(c,name,p,woman);c.restore();
    c.restore();
  }
  const SPRITES = {
    Rodolfo: { bust: 'assets/familia/rodolfo-retrato.webp', body: 'assets/familia/rodolfo-corpo.webp', bodyH: 114, bustSize: 112, bustOffsetY: 109, phase: 0.5 },
    Daiane: { bust: 'assets/familia/daiane-retrato.webp', body: 'assets/familia/daiane-corpo.webp', bodyH: 109, bustSize: 112, bustOffsetY: 109, phase: 0 },
    Bruno: { bust: 'assets/familia/tio-bruno-retrato.webp', body: 'assets/familia/tio-bruno-corpo.webp', bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.5 },
    Paula: { bust: 'assets/familia/tia-paula-retrato.webp', body: 'assets/familia/tia-paula-corpo.webp', bodyH: 107, bustSize: 112, bustOffsetY: 109, phase: 0 }
  };

  function preload() {
    const loader = window.SerenoAssets;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    const paths = [];
    for (const k of Object.keys(SPRITES)) paths.push(SPRITES[k].bust, SPRITES[k].body);
    return loader.preload(paths);
  }

  function drawSpriteOne(c, x, y, scale, name, t, opts) {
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
      const moving = t !== 0;
      const sway = moving ? Math.sin(t * 1.8 + spec.phase) * 0.024 : 0;
      const breath = moving ? Math.sin(t * 2.4 + spec.phase) * 0.012 : 0;
      const h = spec.bodyH;
      const w = h * (img.naturalWidth / img.naturalHeight);
      oval(c, 0, -1, 21, 3.6, 'rgba(42,77,60,.17)');
      c.rotate(sway);
      c.scale(1 - breath * 0.45, 1 + breath);
      c.drawImage(img, -w * 0.5, -h * 0.965, w, h);
    }
    c.restore();
    return true;
  }

  function draw(c, x, y, scale = 1, name = 'Dindos', t = 0, opts) {
    if (name !== 'Dindos' && name !== 'BrunoPaula') return false;
    const loader = window.SerenoAssets;
    const closeup = Boolean(opts && opts.closeup);
    const pair = name === 'Dindos' ? ['Daiane', 'Rodolfo'] : ['Bruno', 'Paula'];
    const ready = loader && pair.every(n => loader.get(closeup ? SPRITES[n].bust : SPRITES[n].body));
    if (ready) {
      if (closeup) {
        drawSpriteOne(c, x - 24 * scale, y - 14 * scale, scale * .75, pair[0], t, opts);
        drawSpriteOne(c, x + 24 * scale, y - 14 * scale, scale * .75, pair[1], t, opts);
      } else if (name === 'Dindos') {
        // Daiane (arms wide open for a hug!) on left + Dindo Rodolfo on right (Photo 17 order)
        drawSpriteOne(c, x + 29 * scale, y - 1 * scale, scale * .92, 'Rodolfo', t !== 0 ? t + .6 : 0, opts);
        drawSpriteOne(c, x - 28 * scale, y, scale * .91, 'Daiane', t, opts);
      } else {
        // Tio Bruno on left + Tia Paula on right (Photo 18 order)
        drawSpriteOne(c, x - 24 * scale, y - 1 * scale, scale * .93, 'Bruno', t !== 0 ? t + .6 : 0, opts);
        drawSpriteOne(c, x + 24 * scale, y, scale * .91, 'Paula', t, opts);
      }
      return true;
    }
    c.save(); c.translate(x, y); c.scale(scale, scale); c.lineCap = 'round'; c.lineJoin = 'round';
    if (name === 'Dindos') {
      person(c, 18, -.9, .66, 'Rodolfo', -.10, t !== 0 ? t + .6 : 0); person(c, -18, 0, .61, 'Daiane', .09, t);
    } else {
      person(c, 18, -.8, .69, 'Bruno', -.075, t !== 0 ? t + .6 : 0); person(c, -18, 0, .60, 'Paula', .10, t);
    }
    c.restore(); return true;
  }
  preload();
  window.SerenoCouples = { draw, preload };
})();
