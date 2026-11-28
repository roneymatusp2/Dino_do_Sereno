/* Illustrated visitors at the family barbecue. Origin at the centre of the feet. */
(() => {
  'use strict';
  const outline = '#4a4140', hairline = '#503d34';
  const paths = new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  function paint(c,d,fill,stroke=outline,w=1.6) {
    const p=path(d);
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(p); }
  }
  function line(c,d,colour,w=1.3) { paint(c,d,null,colour,w); }
  function ellipse(c,x,y,rx,ry,fill,stroke,w=1.1) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
  }
  function gradient(c,y1,y2,a,b) {
    const g=c.createLinearGradient(0,y1,2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  const info={
    Rodolfo:{skin:'#d99f7f',hair:'#483b36',top:'#dba842',hem:'#bf893b',lower:'#a7cbdb',shoe:'#eee6d6',type:'shorts',head:1.02},
    RoneyBoné:{skin:'#d69b74',hair:'#513b30',top:'#414141',hem:'#302f33',lower:'#e8e1cd',shoe:'#504e51',type:'striped',head:1.02},
    'Inês':{skin:'#ecc2a3',hair:'#d9ccac',top:'#afb1ad',hem:'#8b9190',lower:'#373c40',shoe:'#c8aa83',type:'shorts',head:.96},
    Wanessa:{skin:'#dfac8e',hair:'#383338',top:'#454147',hem:'#34323a',lower:'#3c3842',shoe:'#574b47',type:'dress',head:.97},
    Veronica:{skin:'#e6b494',hair:'#9e533c',top:'#403c3f',hem:'#312f34',lower:'#dbab4e',shoe:'#805e48',type:'skirt',head:1},
    Tio:{skin:'#c5997c',hair:'#e1d9ca',top:'#d8a98a',hem:'#c89c7f',lower:'#7893b1',shoe:'#715d50',type:'suspenders',head:1}
  };
  const shirt='M-6 -66 Q-12 -68 -17 -63 L-18 -50 L-14 -48 L-16 -33 Q0 -29 16 -33 L14 -49 L18 -52 L16 -62 Q12 -66 6 -66 Q0 -62 -6 -66 Z';
  const shorts='M-15 -36 Q-2 -33 15 -36 L16 -18 Q8 -16 3 -18 L1 -28 L-2 -18 Q-9 -17 -17 -19 Z';
  const dress='M-7 -66 Q-17 -67 -19 -59 L-17 -52 L-13 -49 L-12 -42 Q-14 -34 -20 -20 Q-3 -13 20 -20 Q14 -36 13 -42 L13 -49 L18 -53 L18 -58 Q16 -66 7 -66 Q0 -61 -7 -66 Z';

  function curls(c,front) {
    // Overlapping ringlets give Veronica a wide copper halo and two long side locks.
    const locks=front?[[-14,-86,5],[-9,-92,5],[-4,-95,4.4],[3,-94,4.6],[10,-93,5],[15,-88,5.1],[-17,-79,4.8],[18,-79,5.2],[-17,-71,4.8],[19,-70,5],[-16,-64,3.7],[17,-63,4]]:
      [[-20,-59,5],[-22,-68,5.7],[-21,-78,6.2],[-20,-86,6],[-14,-93,6.4],[-6,-96,6.6],[3,-97,6],[11,-94,6],[17,-89,6.2],[22,-82,6.5],[22,-74,6.3],[23,-66,5.7],[21,-57,5],[17,-52,4],[-17,-51,4]];
    if(!front){paint(c,'M-20 -52 Q-33 -70 -19 -91 Q-7 -104 9 -98 Q29 -94 26 -71 L24 -49 Q16 -48 11 -61 L-10 -62 L-16 -48 Z','#9b513a','#783f32',2);}
    for(let j=0;j<locks.length;j++){
      const [x,y,r]=locks[j];ellipse(c,x,y,r,r*1.07,j%3===1?'#b96740':j%3===2?'#a95737':'#c3784e','#8b4d38',1);
      if(front || j%2===0){c.save();c.translate(x,y);c.scale(r/5,r/5);line(c,'M-2 2 C-5 -1 -1 -4 1 -3 Q5 -2 2 1 Q1 2 0 1','#df9a68',1.02);c.restore();}
    }
  }
  function hairBack(c,name,i) {
    if(name==='Veronica'){curls(c,false);return;}
    if(name==='Inês'){
      paint(c,'M-14 -91 Q-8 -100 5 -98 Q18 -97 19 -84 L19 -65 Q18 -58 22 -50 Q13 -49 9 -59 L9 -70 L-9 -70 L-12 -56 L-17 -52 Q-20 -51 -22 -53 Q-18 -62 -19 -75 Q-21 -86 -14 -91 Z',gradient(c,-99,-49,'#ece1bb','#c5b99d'),'#887b69',1.6);
      line(c,'M-15 -85 Q-19 -65 -17 -57 M15 -85 Q18 -69 16 -59','#f2e5c3',1.4);
    }
    if(name==='Wanessa')paint(c,'M-19 -80 Q-21 -99 -1 -100 Q18 -101 20 -84 L20 -68 Q15 -66 8 -66 L-6 -68 L-20 -68 Z',i.hair,hairline,1.8);
  }
  function legs(c,name,i) {
    paint(c,'M-12 -23 L-5 -23 L-6 -5 Q-8 -2 -13 -4 Z M5 -24 L13 -23 L14 -5 Q11 -2 7 -4 Z',i.skin,outline,1.45);
    if(i.type==='shorts'||i.type==='striped'||i.type==='suspenders') {
      paint(c,shorts,i.lower);
      if(i.type==='striped'){
        c.save();c.clip(path(shorts));
        for(let y=-30;y<=-18;y+=3.3){line(c,'M-18 '+y+' Q0 '+(y+2)+' 18 '+y,'#8f9a99',1);}
        c.restore();
      }
      line(c,'M-13 -30 L-10 -32 M10 -31 L13 -29','#79746d',1);
    }
    if(i.type==='skirt'){
      paint(c,'M-14 -37 Q0 -39 14 -37 L19 -17 Q4 -13 -18 -17 Z',gradient(c,-40,-16,'#e2b455','#cb953a'),outline,1.6);
      line(c,'M-9 -33 Q-13 -23 -12 -18 M2 -33 L2 -18 M9 -32 L12 -19','#bd8938',1.1);
    }
    for(const x of [-9,10]){
      c.save();c.translate(x,-3);
      if(i.type==='suspenders'){
        ellipse(c,0,1,7.5,2.9,'#5e5752',outline,1);
        ellipse(c,-.35,.1,6.35,2.6,i.skin,null);
        line(c,'M-5 0 L0 -2 L4 1','#526166',1.25);
      } else {
        paint(c,'M-5 -3 Q-3 -2 2 -3 Q7 -3 8 0 Q10 3 4 3 L-5 3 Q-8 3 -7 1 Z',i.shoe,outline,1.25);
      }
      c.restore();
    }
  }
  function arm(c,x,y,flip,skin,col,t,raised=false) {
    c.save();c.translate(x,y);c.scale(flip,1);
    if(raised){
      c.rotate(Math.sin(t*3)*.076-.06);
      paint(c,'M-1 -2 Q3 -4 5 1 L9 5 L13 -3 Q12 -7 14 -9 Q16 -12 17 -9 L16 -5 Q21 -7 21 -4 Q22 -1 18 2 Q17 5 14 6 Q10 17 5 13 L-4 6 Z',skin,outline,1.25);
    }else{
      c.rotate(Math.sin(t*2)*.035);
      paint(c,'M-3 -3 Q4 -6 6 0 L8 14 Q10 19 6 22 Q0 25 -1 21 Q-2 18 -1 16 L-5 4 Z',skin,outline,1.3);
    }
    if(col)paint(c,'M-2 -6 Q4 -9 7 -4 L8 1 L2 6 L-5 4 Z',col,outline,1.25);
    c.restore();
  }
  function torso(c,name,i,t) {
    arm(c,-15,-59,-1,i.skin,name==='Tio'?null:i.top,t,name==='Rodolfo');
    arm(c,15,-59,1,i.skin,name==='Tio'?null:i.top,t+.5,name==='Veronica');
    const fabric=gradient(c,-65,-25,i.top,i.hem);
    if(i.type==='dress'){
      paint(c,dress,fabric);
      c.save();c.clip(path(dress));
      for(let row=0;row<8;row++){for(let k=-3;k<=3;k++)ellipse(c,k*7.8+(row%2)*3.9,-60+row*6,1.23,1.38,'#f6ead9');}
      c.restore();
    }else{paint(c,shirt,fabric);}
    if(i.type==='suspenders'){
      paint(c,'M-11 -64 L-8 -65 L-7 -34 L-11 -34 Z M9 -66 L13 -64 L11 -34 L7 -34 Z','#38445a','#38404b',.9);
      paint(c,'M-15 -35 Q0 -32 15 -35 L15 -31 Q0 -28 -15 -31 Z','#577493',outline,1.0);
      ellipse(c,0,-32,1.7,1.4,'#cec6af');
    } else if(i.type!=='dress') {
      line(c,'M-6 -64 Q0 -55 6 -64',name==='RoneyBoné'?'#626361':name==='Inês'?'#e1e0d8':'#ad8551',1.4);
      line(c,'M-12 -35 Q0 -32 12 -35','rgba(255,250,234,.25)',1);
    }
    if(name==='RoneyBoné'){
      line(c,'M-7 -64 Q-3 -50 0 -51 Q5 -53 8 -64 M-8 -62 Q-3 -46 1 -48 Q8 -52 9 -63','#c9c8bf',1);
      ellipse(c,0,-48,1.05,1.6,'#e3e1d7');
    } else if(name==='Inês'||name==='Tio'){
      line(c,'M-7 -64 Q-4 -54 0 -53 Q5 -54 8 -64','#d6ad57',1.25);
      ellipse(c,0,-52.5,1.7,2.35,'#e4bd69','#a88746',.65);
    }else if(name==='Veronica'){
      c.save();c.translate(0,-47);
      for(let k=0;k<8;k++){c.rotate(Math.PI/4);line(c,'M0 -4.5 L0 -7.1','#e4c269',1);}
      ellipse(c,0,0,4.0,4.0,'#d6ac53');
      line(c,'M0 -3.1 Q-3 0 0 2.8 Q2 1 1.4 0','#716143',1.0);
      c.restore();
    }
  }
  function specs(c,kind) {
    const justTint=kind==='Wanessa';
    const d=justTint?'M-15 -83 L-3 -82 L-2 -77 Q-4 -73 -10 -74 L-13 -76 Z M2 -82 L15 -83 L13 -76 Q10 -73 5 -74 L2 -77 Z M-3 -81 Q0 -83 3 -81':
      'M-15 -83 L-2 -83 L-2 -77 Q-3 -74 -11 -75 Q-14 -75 -14 -78 Z M2 -83 L15 -83 L14 -77 Q13 -74 5 -75 Q2 -75 2 -78 Z M-2 -81 L2 -81';
    paint(c,d,justTint?'rgba(248,207,212,.18)':kind==='Tio'?'#4e5356':'rgba(116,158,157,.13)',justTint?'#d6a0a5':'#35383a',justTint?1.75:2.1);
    line(c,'M-14 -82 L-17 -83 M14 -82 L17 -83',justTint?'#d6a0a5':'#35383a',1.6);
    if(kind==='Tio')line(c,'M-11 -81 L-8 -81 M6 -81 L9 -81','#9ca3a4',1);
  }
  function head(c,name,i,t) {
    c.save();c.translate(0,-77);c.scale(i.head,i.head);c.translate(0,77);
    paint(c,'M-5 -70 L-6 -64 Q0 -59 6 -64 L5 -71 Z',i.skin,outline,1.1);
    for(const x of [-15,15]) ellipse(c,x,-77,3.5,4.2,i.skin,outline,1.1);
    paint(c,'M-15 -88 Q-12 -98 0 -98 Q13 -98 16 -88 Q18 -79 14 -72 Q10 -65 2 -64 Q-8 -64 -13 -71 Q-17 -77 -15 -88 Z',i.skin,outline,1.65);
    const beard=name==='Rodolfo'||name==='RoneyBoné';
    if(beard){
      const shade=name==='Rodolfo'?'#705348':'#704c3c';
      paint(c,'M-15 -79 Q-12 -73 -10 -72 Q-6 -71 -3 -73 Q0 -75 3 -73 Q8 -70 12 -73 L15 -78 Q15 -68 6 -65 Q0 -62 -6 -65 Q-14 -68 -15 -79 Z',shade,null);
      for(const [x,y] of [[-9,-70],[-6,-68],[7,-69],[11,-72]])line(c,'M'+x+' '+y+' l1 1','#8a6753',.7);
    }
    if(name==='Tio'){
      paint(c,'M-15 -78 Q-12 -73 -10 -71 Q-6 -68 -4 -71 L3 -70 Q7 -69 11 -72 L15 -77 Q14 -68 9 -65 Q5 -61 0 -61 Q-5 -62 -9 -66 Q-13 -69 -15 -78 Z','#ecdfca','#c2ae9c',.65);
      paint(c,'M-7 -71 Q-6 -74 -2 -74 L0 -73 Q2 -75 5 -73 L7 -71 L3 -70 L0 -72 L-3 -70 Z','#eee3d1','#ab9282',.5);
    }
    for(const x of [-7,7]){
      line(c,'M'+(x-3)+' -84 q3 -2 6 0',beard?i.hair:'#715547',1.35);
      ellipse(c,x,-79.3,1.55,2.15,'#443a37');
      ellipse(c,x+.4,-80.2,.52,.68,'#fff1d9');
    }
    line(c,'M-1 -76 l-.6 2 2 .35','#b88370',.85);
    if(beard||name==='Tio')line(c,'M-3 -69 Q0 -67 4 -69',name==='Tio'?'#826e64':'#f0cc9f',1.2);
    else {line(c,'M-4 -70 Q0 -66 5 -70','#965e54',1.35);ellipse(c,-10,-73.4,2.5,1.1,'rgba(216,136,116,.5)');}
    if(name==='Rodolfo')paint(c,'M-16 -79 Q-19 -87 -14 -94 Q-15 -99 -9 -99 Q-3 -103 0 -100 Q8 -102 11 -98 Q18 -96 17 -88 L15 -79 L13 -86 Q12 -92 8 -91 Q3 -89 -2 -93 Q-7 -89 -10 -90 L-13 -85 Z',i.hair,hairline,1.6);
    if(name==='RoneyBoné'){
      paint(c,'M-16 -82 Q-20 -100 -5 -102 Q10 -105 16 -94 L18 -88 L1 -88 Z','#383a3a','#28292b',1.65);
      paint(c,'M-17 -88 Q-2 -94 14 -90 Q20 -90 24 -87 Q21 -84 5 -87 Q-7 -88 -15 -85 Z','#4f5050','#303135',1.3);
      line(c,'M-7 -99 Q-3 -102 3 -101','#656360',1);specs(c,name);
    }
    if(name==='Inês'){
      paint(c,'M-16 -81 Q-21 -93 -9 -97 Q-3 -101 6 -98 Q16 -95 17 -87 L15 -79 Q12 -84 12 -88 Q2 -88 -2 -95 Q-7 -86 -14 -85 L-15 -75 Z',gradient(c,-99,-77,'#f1e3ba','#cfc29e'),'#948773',1.4);
      line(c,'M-2 -96 Q-7 -90 -12 -89 M1 -96 Q6 -91 10 -91','#fff0ce',1.2);
      line(c,'M-13 -76 l2 1 M11 -76 l2 -1','#c29782',.7);
    }
    if(name==='Wanessa'){
      paint(c,'M-17 -78 Q-23 -95 -11 -98 Q-2 -104 9 -99 Q22 -95 19 -79 L18 -67 L15 -68 L13 -82 Q13 -87 10 -89 Q2 -90 -1 -94 Q-5 -86 -12 -87 L-15 -71 L-18 -68 Z',i.hair,'#372e31',1.35);
      line(c,'M-12 -94 Q-6 -98 -1 -98','#62535a',1.1);specs(c,name);
      for(const x of [-15.2,15.5])ellipse(c,x,-72,2.5,3.6,null,'#dcb86d',1.2);
    }
    if(name==='Veronica')curls(c,true);
    if(name==='Tio'){
      specs(c,name);
      paint(c,'M-15 -91 L-13 -99 Q-12 -104 -8 -104 L-3 -102 Q0 -100 4 -103 Q9 -106 12 -101 L16 -90 Z',gradient(c,-105,-89,'#ead3a2','#cea977'),'#836c50',1.5);
      paint(c,'M-15 -94 Q0 -90 14 -95 L16 -90 Q0 -86 -16 -90 Z','#34363a','#353436',1);
      paint(c,'M-21 -92 Q-16 -89 -9 -89 Q4 -87 17 -92 Q22 -94 23 -91 Q23 -86 11 -85 Q-4 -82 -17 -87 Q-24 -89 -21 -92 Z','#e4c894','#876e50',1.25);
    }
    c.restore();
  }
  const SPRITES = {
    Rodolfo: { bust: 'assets/familia/rodolfo-retrato.webp', body: 'assets/familia/rodolfo-corpo.webp', bodyH: 114, bustSize: 112, bustOffsetY: 109, phase: 0.1 },
    RoneyBoné: { bust: 'assets/familia/roney-bone-retrato.webp', body: 'assets/familia/roney-bone-corpo.webp', bodyH: 114, bustSize: 112, bustOffsetY: 109, phase: 0.6 },
    'Inês': { bust: 'assets/familia/vovo-ines-retrato.webp', body: 'assets/familia/vovo-ines-corpo.webp', bodyH: 109, bustSize: 112, bustOffsetY: 109, phase: 1.1 },
    Wanessa: { bust: 'assets/familia/tia-wanessa-retrato.webp', body: 'assets/familia/tia-wanessa-corpo.webp', bodyH: 110, bustSize: 112, bustOffsetY: 109, phase: 1.6 },
    Veronica: { bust: 'assets/familia/tia-veronica-retrato.webp', body: 'assets/familia/tia-veronica-corpo.webp', bodyH: 110, bustSize: 112, bustOffsetY: 109, phase: 2.1 },
    Tio: { bust: 'assets/familia/til-ilde-retrato.webp', body: 'assets/familia/til-ilde-corpo.webp', bodyH: 115, bustSize: 112, bustOffsetY: 109, phase: 0.3 }
  };

  function preload() {
    const loader = window.SerenoAssets;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    const paths = [];
    for (const k of Object.keys(SPRITES)) paths.push(SPRITES[k].bust, SPRITES[k].body);
    return loader.preload(paths);
  }

  function drawSpriteOne(c, x, y, s, name, t, opts) {
    const spec = SPRITES[name];
    const loader = window.SerenoAssets;
    if (!spec || !loader || typeof loader.get !== 'function') return false;
    const closeup = Boolean(opts && opts.closeup);
    const img = loader.get(closeup ? spec.bust : spec.body);
    if (!img) return false;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (closeup) {
      const sz = spec.bustSize;
      const w = sz * (img.naturalWidth / img.naturalHeight);
      c.drawImage(img, -w * 0.5, -spec.bustOffsetY, w, sz);
    } else {
      const moving = t !== 0;
      const sway = moving ? Math.sin(t * 1.9 + spec.phase) * 0.024 : 0;
      const breath = moving ? Math.sin(t * 2.5 + spec.phase) * 0.012 : 0;
      const h = spec.bodyH;
      const w = h * (img.naturalWidth / img.naturalHeight);
      ellipse(c, 0, -1, 21, 3.6, 'rgba(35,78,62,.16)');
      c.rotate(sway);
      c.scale(1 - breath * 0.45, 1 + breath);
      c.drawImage(img, -w * 0.5, -h * 0.965, w, h);
    }
    c.restore();
    return true;
  }

  function individual(c, x, y, s, name, t, opts) {
    if (drawSpriteOne(c, x, y, s, name, t, opts)) return;
    const i = info[name]; if (!i) return;
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    if (t !== 0) c.rotate(Math.sin(t * 1.8) * .012);
    hairBack(c, name, i); legs(c, name, i); torso(c, name, i, t); head(c, name, i, t); c.restore();
  }

  function draw(c, x, y, s = 1, name = 'Quintal', t = 0, opts) {
    const closeup = Boolean(opts && opts.closeup);
    if (name === 'Quintal') {
      if (closeup) {
        // Two-row compact bust cluster in #face 110x110 (left->right: Rodolfo, Papai boné / Inês, Wanessa, Veronica)
        const cluster = [
          ['Rodolfo', -26, -28, .60],
          ['RoneyBoné', 26, -28, .60],
          ['Inês', -43, 18, .58],
          ['Wanessa', 0, 20, .58],
          ['Veronica', 43, 18, .58]
        ];
        for (let i = 0; i < cluster.length; i++) {
          const [n, dx, dy, z] = cluster[i];
          individual(c, x + dx * s, y + dy * s, s * z, n, t, opts);
        }
      } else {
        // Exact Photo 16 left -> right order: Dindo Rodolfo, Papai de boné, Vovó Inês, Tia Wanessa, Tia Veronica!
        const group = [
          ['Rodolfo', -62, -2, .77],
          ['RoneyBoné', -31, -2, .78],
          ['Inês', 0, 0, .74],
          ['Wanessa', 30, 0, .75],
          ['Veronica', 61, 0, .75]
        ];
        for (let i = 0; i < group.length; i++) {
          const [n, dx, dy, z] = group[i];
          individual(c, x + dx * s, y + dy * s, s * z, n, t !== 0 ? t + i * .43 : 0, opts);
        }
      }
    } else if (info[name]) {
      if (name === 'Tio' && !closeup && window.DinoArt && window.DinoArt.bbq) {
        window.DinoArt.bbq(c, x - 35 * s, y - 2 * s, s * .72, t);
      }
      individual(c, x, y, s, name, t, opts);
    }
  }
  preload();
  window.Parentes = { draw, preload };
})();
