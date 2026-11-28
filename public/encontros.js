/* Hand-illustrated visits, drawn on the same baseline as the illustrated family. */
(() => {
  'use strict';
  const contours=new Map(), ink='#4e4542', shadow='#896653';
  function drawShape(c,d,f,stroke=ink,w=1.65){
    let p=contours.get(d);if(!p){p=new Path2D(d);contours.set(d,p);}
    if(f){c.fillStyle=f;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
  }
  function line(c,d,col,w=1.2){drawShape(c,d,null,col,w);}
  function oval(c,x,y,a,b,fill,stroke,w=1.1){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}}
  function grad(c,top,bottom,a,b){const g=c.createLinearGradient(0,top,0,bottom);g.addColorStop(0,a);g.addColorStop(1,b);return g;}
  function start(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';c.lineJoin='round';}
  const ids={
    Humberto:{skin:'#dfb296',hair:'#68645f',shirt:'#e5e9e2',pants:'#c8b998',shoes:'#776754'},
    'Mário':{skin:'#d8a082',hair:'#403735',shirt:'#373638',pants:'#454449',shoes:'#e3dbcf'},
    Lucas:{skin:'#dda98c',hair:'#51413c',shirt:'#f8f5e9',pants:'#4f525d',shoes:'#eee8da'},
    Bisa:{skin:'#ddb396',hair:'#996345',shirt:'#ded4c2',pants:'#68606d',shoes:'#7e6355'}
  };
  const upper='M-7 -66 Q-13 -67 -17 -62 L-20 -54 L-15 -50 L-14 -36 Q0 -32 15 -36 L14 -50 L19 -53 L17 -60 Q15 -65 8 -66 Q1 -61 -7 -66 Z';
  function torso(c,n){
    const p=ids[n];
    drawShape(c,'M-6 -72 L-7 -64 Q0 -59 7 -64 L6 -73 Z',p.skin,ink,1.15);
    const shade=n==='Humberto'?'#cbd1c9':n==='Lucas'?'#dadbd4':n==='Bisa'?'#ccae9b':'#2d2e30';
    drawShape(c,upper,grad(c,-65,-35,p.shirt,shade));
    if(n==='Humberto'){
      drawShape(c,'M-7 -66 L-2 -61 L-5 -57 L-10 -62 Z M7 -66 L2 -61 L5 -57 L10 -63 Z','#faf5e6','#979f96',.95);
      line(c,'M0 -61 L1 -35','#a9b0a7',1);
      for(let i=0;i<4;i++)oval(c,.7,-57+i*6.1,.9,.85,'#828e87');
      line(c,'M5 -55 L12 -55 L11 -50 L8 -49 L5 -51 Z','#9da79f',.75);
    }else if(n==='Bisa'){
      c.save();c.clip(contours.get(upper));
      for(let r=0;r<5;r++){
        for(let k=-3;k<=3;k++){c.save();c.translate(k*10+(r%2)*5,-64+r*8);drawShape(c,'M0 -6 L4.5 0 L0 6 L-4.5 0 Z',(k+r)%3===0?'#a34845':(k+r)%2===0?'#4c5260':'#eaddc6',null);c.restore();}
      }
      c.restore();
      line(c,'M-8 -65 Q-5 -54 1 -52 Q7 -55 8 -65','#e9c382',1.45);oval(c,1,-51.4,1.35,1.9,'#c8974c');
    }else line(c,'M-7 -65 Q0 -56 7 -65',n==='Lucas'?'#bfc4ba':'#666460',1.45);
  }
  function legs(c,n){
    const p=ids[n];
    drawShape(c,'M-15 -37 Q0 -33 14 -37 L14 -23 L12 -6 L5 -6 L1 -26 L-3 -6 L-12 -6 L-14 -23 Z',p.pants);
    line(c,'M1 -32 L1 -26 M9 -21 L8 -9 M-8 -22 L-8 -9','rgba(80,73,65,.25)',1.1);
    for(const x of [-9,9]){c.save();c.translate(x,-4);drawShape(c,'M-4 -2 Q-1 -1 3 -3 L6 -2 Q11 0 9 3 L-6 3 Q-9 2 -7 0 Z',p.shoes,ink,1.2);c.restore();}
  }
  function arm(c,n,x,y,mirror,t,wave=false) {
    const p=ids[n];c.save();c.translate(x,y);c.scale(mirror,1);
    c.rotate(wave?Math.sin(t*2.3)*.075:Math.sin(t*1.2)*.02);
    if(wave){drawShape(c,'M-4 0 Q1 -3 4 1 L8 6 L13 0 L13 -5 Q12 -10 15 -10 L16 -6 L19 -11 Q21 -12 21 -8 L19 -4 Q22 -7 23 -5 Q23 -2 18 2 L17 5 Q11 16 7 15 Q2 15 -3 7 Z',p.skin,ink,1.25);}
    else{drawShape(c,'M-4 1 L4 -1 L6 13 L8 17 Q9 22 6 23 Q2 26 -1 22 L-2 17 L-3 13 Z',p.skin,ink,1.3);}
    drawShape(c,'M-5 -4 L-1 -6 Q3 -7 5 -2 L7 2 L1 6 L-4 3 Z',p.shirt,ink,1.15);c.restore();
  }
  function head(c,n){
    const p=ids[n],old=n==='Humberto'||n==='Bisa';
    for(const x of [-15.7,15.7])oval(c,x,-78,3,4,p.skin,ink,1.15);
    const face=n==='Humberto'?'M-14 -89 Q-12 -98 0 -98 Q13 -98 15 -87 Q17 -77 13 -71 Q8 -64 2 -64 Q-6 -63 -12 -71 Q-16 -76 -14 -89 Z':
      'M-16 -88 Q-14 -98 -1 -98 Q11 -100 16 -89 Q19 -81 15 -73 Q12 -66 3 -64 Q-6 -62 -12 -69 Q-18 -76 -16 -88 Z';
    drawShape(c,face,p.skin,ink,1.65);
    for(const x of [-7,7]){
      line(c,'M'+(x-3.2)+' -84 q3.5 -2.2 6.5 .1',p.hair,n==='Lucas'?1.8:1.3);
      if(n==='Bisa'){line(c,'M'+(x-3)+' -79 q3 -3.6 6 0','#594640',1.55);}
      else{oval(c,x,-79,1.55,2.03,'#463a36');oval(c,x+.42,-79.8,.54,.66,'#fff2dc');}
    }
    line(c,'M-.4 -76 Q-2 -74 -.8 -73.5 L1 -73.4','#bb8975',.95);
    if(n==='Bisa'){
      line(c,'M-6 -71 Q0 -64 7 -71','#975d54',1.6);line(c,'M-11 -72 q-1 2.2 1 4 M11 -72 q1 1.7 -1 4 M-13 -78 l1.4 1 M12 -78 l1.3 -.7','#bd917c',.85);
    }else line(c,'M-4 -70 Q.5 -66.5 5 -70','#8a5c51',1.4);
    if(old)ellipseCheeks(c);
    if(n==='Humberto'){
      drawShape(c,'M-15 -78 Q-19 -88 -13 -95 Q-8 -100 0 -100 Q10 -100 15 -94 Q18 -90 15 -79 L13 -84 L12 -90 Q4 -88 0 -93 Q-6 -89 -11 -89 L-12 -83 Z',p.hair,ink,1.5);
      line(c,'M-12 -93 Q-8 -97 -4 -97 M2 -97 Q7 -97 10 -94','#a3a199',1);
      drawShape(c,'M-14 -83 L-2 -82 L-3 -76 Q-6 -74 -11 -76 L-13 -78 Z M2 -82 L14 -83 L13 -77 Q10 -74 5 -76 L3 -77 Z M-2 -81 Q0 -82 2 -81','rgba(195,214,203,.16)','#55595a',1.15);
      line(c,'M-14 -82 L-16 -83 M14 -82 L16 -83','#55595a',1.12);
    }else if(n==='Mário'){
      drawShape(c,'M-15 -79 Q-19 -91 -11 -98 Q0 -104 11 -98 Q18 -94 16 -83 L14 -79 L13 -88 Q9 -94 1 -94 Q-5 -94 -10 -91 L-13 -83 Z',p.hair,ink,1.5);
      line(c,'M-11 -95 l1 -1 M-7 -97 l1 -.7 M-3 -98 l1 -.6 M1 -98 l1 .2 M6 -97 l1 .5 M11 -95 l.8 .5','#75655a',.87);
      line(c,'M-5 -71.7 Q-3 -73.6 -.8 -72.4 M1 -72.5 Q3 -73.5 5 -71.7','#665046',1.15);
      drawShape(c,'M-3 -66 Q0 -64 3.6 -66 L2.5 -63.8 Q.5 -62.3 -2 -64 Z','#655043',null);
    }else if(n==='Lucas'){
      drawShape(c,'M-16 -76 Q-20 -76 -19 -82 Q-23 -85 -20 -90 Q-22 -95 -17 -98 Q-15 -103 -9 -102 Q-7 -106 -1 -104 Q4 -107 8 -103 Q15 -105 17 -100 Q23 -98 20 -93 Q23 -90 19 -86 Q19 -81 15 -78 L13 -86 Q7 -83 7 -89 Q4 -83 -1 -86 Q-3 -89 -2 -91 Q-8 -85 -11 -88 Q-12 -84 -15 -85 Z',p.hair,ink,1.55);
      line(c,'M-16 -95 Q-17 -99 -12 -100 M-8 -99 Q-7 -104 -2 -102 M2 -100 Q4 -104 8 -101 M12 -97 Q16 -99 17 -96','#70574b',1.2);
      drawShape(c,'M-6 -71 Q-4 -74 -.5 -72.8 Q2 -74 4 -73 L6 -70.5 Q3 -70.7 0 -71.7 Q-2 -70.3 -6 -71 Z','#705143',null);
    }else{
      drawShape(c,'M-16 -78 Q-20 -80 -18 -86 Q-20 -95 -11 -98 Q-6 -103 1 -101 Q9 -102 14 -95 Q20 -91 17 -81 L15 -76 L13 -83 Q10 -90 8 -91 Q1 -85 -8 -87 Q-12 -85 -14 -79 Z',p.hair,'#6d5040',1.4);
      line(c,'M-13 -93 Q-7 -100 2 -98 M-7 -91 Q1 -92 8 -96 M12 -92 q3 1 4 5','#c3916d',1.35);
    }
  }
  function ellipseCheeks(c){oval(c,-11.5,-74,2.9,1.2,'rgba(213,139,122,.33)');oval(c,11,-74,2.9,1.2,'rgba(213,139,122,.33)');}

  function guitar(c,t) {
    c.save();c.translate(0,-41);c.rotate(-.30+Math.sin(t*3)*.018);
    drawShape(c,'M-12 -10 Q-20 -15 -26 -8 Q-31 0 -24 6 Q-20 11 -12 9 Q-8 7 -5 4 Q-2 2 1 3 Q9 4 10 -2 Q10 -8 6 -11 Q3 -14 -2 -11 Q-7 -8 -12 -10 Z',grad(c,-12,11,'#fa71ad','#ce3f85'),'#893e65',1.7);
    drawShape(c,'M4 -7 L26 -8 L27 -4 L5 -3 Z','#966652','#6a4942',1.1);
    drawShape(c,'M24 -9 L30 -11 L33 -9 L32 -4 L25 -3 Z','#d35b90','#7a455d',1.05);
    oval(c,-5.6,-4.3,3.5,3.75,'#743d52','#f9b1cb',1.25);
    drawShape(c,'M-19 -5 L-16 -5 L-16 .5 L-19 1 Z','#74465a',null);
    for(let k=0;k<3;k++)line(c,'M-18 '+(-3.4+k*.75)+' L29 '+(-7.1+k*.69),'#fcdec4',.5);
    for(let k=1;k<=5;k++)line(c,'M'+(7+k*3)+' -7 L'+(7+k*3)+' -3.9','#d3b28d',.42);
    oval(c,30,-10,1,1,'#e2d3b9');oval(c,31,-4,1,1,'#e2d3b9');
    c.restore();
    c.save();c.translate(0,Math.sin(t*4));
    line(c,'M-29 -48 Q-33 -43 -31 -40 M-32 -49 Q-37 -45 -35 -40','#c48b87',1.05);
    line(c,'M27 -62 L27 -69 L31 -70 L31 -63','#a47772',1.2);
    oval(c,25.5,-61.5,2,1.4,'#a47772');oval(c,29.8,-62.8,2,1.4,'#a47772');c.restore();
  }
  function mario(c,t){
    legs(c,'Mário');torso(c,'Mário');
    drawShape(c,'M-15 -59 Q-20 -57 -22 -47 Q-23 -41 -17 -38 L-8 -39 L-8 -44 L-15 -46 L-11 -55 Z',ids['Mário'].skin,ink,1.4);
    drawShape(c,'M13 -60 Q18 -61 21 -55 L24 -49 L28 -48 L27 -43 L20 -44 L14 -51 Z',ids['Mário'].skin,ink,1.4);
    drawShape(c,'M-12 -64 Q-20 -64 -22 -54 L-14 -51 L-8 -58 Z M12 -64 Q18 -65 21 -56 L15 -51 L10 -56 Z','#38383a',ink,1.3);
    head(c,'Mário');guitar(c,t);
    c.save();c.translate(0,Math.sin(t*7)*.65);oval(c,-8,-43,4.5,3.2,ids['Mário'].skin,ink,1.05);c.restore();
    oval(c,23,-52.7,2.65,3,ids['Mário'].skin,ink,.98);
  }

  function tomInLap(c,t) {
    c.save();c.translate(0,Math.sin(t*.95)*.4);
    const fur='#383a3e';
    drawShape(c,'M-19 -18 Q-24 -23 -17 -27 Q-11 -31 1 -28 Q15 -29 17 -19 Q18 -11 7 -11 L-9 -11 Q-21 -10 -19 -18 Z',fur,'#34363a',1.5);
    drawShape(c,'M-19 -20 Q-22 -14 -13 -13 Q-6 -12 0 -15 L5 -16 Q6 -11 -3 -9 Q-14 -6 -21 -11 Q-26 -16 -22 -20 Z','#303338','#333438',1.05);
    drawShape(c,'M3 -27 Q11 -27 15 -22 L12 -15 L7 -12 L5 -15 L1 -13 L3 -19 Z','#faf0dc',null);
    oval(c,8,-12.4,4.5,2.9,'#fff3df','#69635b',.9);
    drawShape(c,'M3 -28 L3 -36 L8 -33 Q13 -35 16 -33 L21 -37 L21 -28 Q25 -24 21 -20 Q17 -16 11 -18 Q6 -18 3 -22 Q2 -24 3 -28 Z',fur,'#323538',1.3);
    drawShape(c,'M5 -33 L5.7 -30 L7.6 -31.6 Z M19.6 -34 L17.4 -32 L19.4 -31 Z','#bd8c88',null);
    drawShape(c,'M4 -24 Q8 -25 9 -24 L12 -23 L14 -24 Q18 -26 22 -24 Q22 -21 19 -19 Q16 -17 12 -18 Q7 -18 4 -22 Z','#fff4de',null);
    for(const dx of [8,17]){oval(c,dx,-27,2.35,1.6,'#cbda80','#43463a',.55);oval(c,dx+.15,-27,.56,1.12,'#343934');}
    drawShape(c,'M10 -24 L14 -24 L12 -22.5 Z M6 -22.8 Q9 -24 11 -22.8 L10.4 -21.6 L7 -21.7 Z','#34373a',null);
    line(c,'M17 -22 L23 -23 M7 -21 L2 -21','#918375',.55);c.restore();
  }
  function lucas(c,t){
    // Chair and bent legs frame the resting cat.
    drawShape(c,'M-19 -55 L-14 -54 L-13 -10 L-16 -3 L-19 -3 L-17 -13 Z M19 -52 L22 -52 L19 -4 L16 -4 Z','#986f51','#705943',1.3);
    drawShape(c,'M-22 -28 Q-4 -25 20 -28 L20 -23 Q0 -20 -21 -23 Z','#bc8867','#765d4a',1.2);
    drawShape(c,'M-16 -29 Q-21 -23 -19 -18 L-17 -3 Q-15 1 -10 -1 L-10 -14 L-4 -24 Z M9 -27 L17 -28 Q22 -24 20 -17 L19 -3 Q17 0 12 -1 L12 -14 L5 -19 Z',ids.Lucas.skin,ink,1.6);
    drawShape(c,'M-14 -38 Q-4 -35 14 -38 L17 -33 Q22 -30 22 -24 L21 -18 L12 -17 L7 -22 Q0 -17 -6 -20 L-9 -16 L-20 -17 Q-23 -25 -17 -30 Z',ids.Lucas.pants,ink,1.5);
    for(const x of [-13.7,16])oval(c,x,-1.5,6,2.5,'#ded8c7',ink,.95);
    c.save();c.translate(0,5);torso(c,'Lucas');head(c,'Lucas');
    drawShape(c,'M-15 -58 L-19 -47 Q-21 -36 -12 -32 L-4 -30 L-3 -35 L-12 -40 L-10 -53 Z M14 -57 Q20 -53 21 -42 L20 -34 L15 -31 L11 -33 L14 -39 L12 -52 Z',ids.Lucas.skin,ink,1.35);
    drawShape(c,'M-10 -64 Q-18 -65 -21 -54 L-12 -50 L-7 -56 Z M11 -64 Q18 -65 21 -55 L14 -51 L9 -57 Z','#eeeede',ink,1.35);
    c.restore();
    c.save();c.translate(0,-6);tomInLap(c,t);c.restore();
    oval(c,-8,-26,4.5,2.7,ids.Lucas.skin,ink,1);
    oval(c,17,-24,3.25,2.5,ids.Lucas.skin,ink,.95);
  }

  function tiaNikaBench(c, t) {
    const moving = t !== 0;
    const strum = moving ? Math.sin(t * 8.6) : 0;
    const sway = moving ? Math.sin(t * 2.4) * 0.015 : 0;
    // Rustic wooden trailside bench anchored at y = 0
    drawShape(c, 'M-30 -24 L30 -24 L30 -18 L-30 -18 Z', '#b47d52', '#644633', 1.4);
    drawShape(c, 'M-28 -44 L28 -44 L28 -36 L-28 -36 Z', '#c48d60', '#644633', 1.3);
    drawShape(c, 'M-25 -44 L-21 -44 L-22 -2 L-26 -2 Z M21 -44 L25 -44 L26 -2 L22 -2 Z', '#7c563c', '#533928', 1.3);
    // Legs + mustard skirt seated on bench
    drawShape(c, 'M-15 -34 Q0 -31 15 -34 L18 -14 Q0 -10 -18 -14 Z', '#dfa842', ink, 1.5);
    drawShape(c, 'M-11 -14 L-6 -14 L-7 -2 L-12 -2 Z M6 -14 L11 -14 L12 -2 L7 -2 Z', '#e2b294', ink, 1.25);
    for (const sx of [-9.5, 9.5]) oval(c, sx, -1.5, 5.2, 2.2, '#8b5c3e', ink, 1.0);
    // Upper body + curly copper-red hair
    c.save();
    c.rotate(sway);
    // Back copper curls
    drawShape(c, 'M-20 -72 Q-26 -86 -16 -96 Q0 -106 16 -96 Q26 -86 20 -70 Q24 -56 15 -49 L-15 -49 Q-24 -56 -20 -72 Z', '#b44f22', '#6d3218', 1.55);
    // Black tee torso
    drawShape(c, 'M-13 -64 Q0 -60 13 -64 L14 -34 Q0 -31 -14 -34 Z', '#343538', ink, 1.5);
    // Neck + warm smiling head
    drawShape(c, 'M-4.5 -70 L-5 -62 Q0 -58 5 -62 L4.5 -70 Z', '#e2b294', ink, 1.1);
    drawShape(c, 'M-14 -84 Q-12 -95 0 -95 Q12 -95 14 -84 Q16 -74 11 -68 Q5 -62 0 -62 Q-6 -62 -11 -68 Q-16 -74 -14 -84 Z', '#e8ba9b', ink, 1.5);
    // Front copper curls framing face
    drawShape(c, 'M-16 -74 Q-20 -88 -10 -96 Q0 -101 11 -96 Q20 -89 16 -73 Q12 -85 4 -88 Q-5 -87 -12 -83 Z', '#c45b28', '#6d3218', 1.4);
    for (const ex of [-5.5, 5.5]) {
      oval(c, ex, -79, 1.5, 1.9, '#46352f');
      oval(c, ex + 0.4, -79.7, 0.5, 0.6, '#fff4df');
    }
    oval(c, -9.5, -74, 2.6, 1.2, 'rgba(220,130,115,.38)');
    oval(c, 9.5, -74, 2.6, 1.2, 'rgba(220,130,115,.38)');
    drawShape(c, 'M-5 -71 Q0 -65 5.5 -71 Q2 -68.5 -5 -71 Z', '#fff4e0', '#8d4d46', 1.2);
    // Acoustic honey-wood guitar angled across lap
    c.save();
    c.translate(1, -41);
    c.rotate(-0.26 + (moving ? Math.sin(t * 2.8) * 0.014 : 0));
    drawShape(c, 'M-11 -9 Q-19 -14 -25 -7 Q-29 1 -23 7 Q-19 12 -11 9 Q-7 7 -4 4 Q-1 2 2 3 Q9 4 10 -2 Q10 -8 6 -11 Q2 -13 -3 -10 Z', grad(c, -12, 11, '#e6ae65', '#b97838'), '#6d4423', 1.6);
    drawShape(c, 'M4 -6.5 L26 -7.5 L27 -3.8 L5 -2.8 Z', '#7d5034', '#4e3322', 1.05);
    drawShape(c, 'M25 -8.5 L31 -10 L33 -8 L32 -3.5 L26 -2.8 Z', '#6b422a', '#4e3322', 1.0);
    oval(c, -5.5, -3.5, 3.6, 3.8, '#4e301d', '#f4d399', 1.2);
    for (let k = 0; k < 3; k++) line(c, 'M-17 ' + (-2.8 + k * 0.72) + ' L29 ' + (-6.6 + k * 0.66), '#fae7c8', 0.5);
    c.restore();
    // Fretting hand on neck + strumming hand moving gently over soundhole
    oval(c, 19, -51, 3.0, 2.6, '#e8ba9b', ink, 1.0);
    oval(c, -5, -42 + strum * 1.1, 4.1, 3.0, '#e8ba9b', ink, 1.05);
    c.restore();
    if (moving) drawNikaMusicNotes(c, t);
  }

  const SPRITES = {
    Lucas: {
      bust: 'assets/familia/lucas-tom-retrato.webp',
      soloBust: 'assets/familia/lucas-retrato.webp',
      body: 'assets/familia/lucas-tom-corpo.webp',
      bodyH: 118,
      bustSize: 112,
      bustOffsetY: 108,
      phase: 0.4
    },
    'Mário': {
      bust: 'assets/familia/mario-retrato.webp',
      body: 'assets/familia/mario-corpo.webp',
      bodyH: 114,
      bustSize: 108,
      bustOffsetY: 106,
      phase: 0
    },
    Humberto: {
      bust: 'assets/familia/humberto-retrato.webp',
      body: 'assets/familia/humberto-corpo.webp',
      bodyH: 116,
      bustSize: 112,
      bustOffsetY: 108,
      phase: 0.8
    },
    Bisa: {
      bust: 'assets/familia/bisa-retrato.webp',
      body: 'assets/familia/bisa-corpo.webp',
      bodyH: 112,
      bustSize: 112,
      bustOffsetY: 108,
      phase: 1.2
    },
    TiaNikaViolao: {
      bust: 'assets/familia-jogavel/tia-nika-violao-retrato.webp',
      soloBust: 'assets/familia/tia-veronica-retrato.webp',
      body: 'assets/familia-jogavel/tia-nika-violao-corpo.webp',
      bodyH: 112,
      bustSize: 112,
      bustOffsetY: 108,
      phase: 0.6
    }
  };

  function preload() {
    const loader = window.SerenoAssets;
    if (!loader || typeof loader.preload !== 'function') return Promise.resolve([]);
    return loader.preload([
      'assets/familia/lucas-retrato.webp',
      'assets/familia/lucas-tom-retrato.webp',
      'assets/familia/lucas-tom-corpo.webp',
      'assets/familia/mario-retrato.webp',
      'assets/familia/mario-corpo.webp',
      'assets/familia/humberto-retrato.webp',
      'assets/familia/humberto-corpo.webp',
      'assets/familia/bisa-retrato.webp',
      'assets/familia/bisa-corpo.webp',
      'assets/familia-jogavel/tia-nika-violao-retrato.webp',
      'assets/familia-jogavel/tia-nika-violao-corpo.webp'
    ]);
  }

  function drawNikaMusicNotes(c, t) {
    // Warm golden-amber & coral musical notes rising gently from Tia Nika's acoustic guitar
    const lift1 = ((t * 0.58) % 1);
    const lift2 = ((t * 0.58 + 0.52) % 1);
    c.save();
    for (const [phase, ox, oy, col] of [
      [lift1, -22, -62, '#e28836'],
      [lift2, 20, -76, '#d95f49']
    ]) {
      const alpha = Math.sin(Math.PI * phase) * 0.88;
      const ny = oy - phase * 19;
      const nx = ox + Math.sin(phase * Math.PI * 2) * 3.8;
      c.save();
      c.globalAlpha *= alpha;
      c.translate(nx, ny);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = 1.65;
      c.beginPath(); c.ellipse(-1.4, 0, 2.4, 1.8, -0.3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(0.7, -0.2); c.lineTo(0.7, -9.0); c.lineTo(5.6, -10.4); c.lineTo(5.6, -2.5); c.stroke();
      c.beginPath(); c.ellipse(3.6, -2.3, 2.3, 1.7, -0.3, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // Delicate vibrating guitar-string shimmer
    const strum = Math.sin(t * 12.5);
    c.strokeStyle = 'rgba(255, 240, 200, 0.58)';
    c.lineWidth = 1.15;
    c.beginPath();
    c.moveTo(-14, -49 + strum * 0.65);
    c.quadraticCurveTo(-2, -52 + strum * 1.3, 11, -57 + strum * 0.45);
    c.stroke();
    c.restore();
  }

  function drawMusicNotes(c, t) {
    // Gentle storybook music notes & golden string shimmer near the pink guitar soundhole
    const lift1 = ((t * 0.65) % 1);
    const lift2 = ((t * 0.65 + 0.5) % 1);
    c.save();
    for (const [phase, ox, oy, col] of [
      [lift1, -24, -64, '#e64d94'],
      [lift2, 18, -78, '#f0a63a']
    ]) {
      const alpha = Math.sin(Math.PI * phase) * 0.85;
      const ny = oy - phase * 18;
      const nx = ox + Math.sin(phase * Math.PI * 2) * 3.5;
      c.save();
      c.globalAlpha *= alpha;
      c.translate(nx, ny);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = 1.6;
      c.beginPath(); c.ellipse(-1.5, 0, 2.4, 1.8, -0.3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(0.6, -0.2); c.lineTo(0.6, -8.5); c.lineTo(5.8, -10); c.lineTo(5.8, -2.4); c.stroke();
      c.beginPath(); c.ellipse(3.8, -2.2, 2.3, 1.7, -0.3, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    // Delicate vibrating string glimmer across soundhole
    const strum = Math.sin(t * 14);
    c.strokeStyle = 'rgba(255, 244, 210, 0.55)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-16, -54 + strum * 0.7);
    c.quadraticCurveTo(-4, -57 + strum * 1.4, 9, -62 + strum * 0.5);
    c.stroke();
    c.restore();
  }

  function drawPurrWaves(c, t) {
    // Soft purring breathing ripples rising gently from Tom curled in Tio Lucas's lap
    const p1 = (t * 0.55) % 1;
    const p2 = (t * 0.55 + 0.5) % 1;
    c.save();
    for (const [p, ox, oy] of [[p1, 4, -76], [p2, 13, -72]]) {
      const alpha = Math.sin(Math.PI * p) * 0.65;
      c.save();
      c.globalAlpha *= alpha;
      c.translate(ox, oy - p * 11);
      c.strokeStyle = '#fff3d4';
      c.lineWidth = 1.7;
      c.beginPath();
      c.arc(0, 0, 4.5 + p * 3.5, -Math.PI * 0.78, -Math.PI * 0.22);
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  function drawSpritePerson(c, x, y, s, name, t, opts) {
    const spec = SPRITES[name];
    const loader = window.SerenoAssets;
    if (!spec || !loader || typeof loader.get !== 'function') return false;
    const closeup = Boolean(opts && opts.closeup);
    const img = closeup
      ? (loader.get(spec.bust) || (spec.soloBust ? loader.get(spec.soloBust) : null))
      : loader.get(spec.body);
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
      const h = spec.bodyH;
      const w = h * (img.naturalWidth / img.naturalHeight);
      const dx = -w * 0.5;
      const dy = -h * 0.965;
      oval(c, 0, -1, (name === 'Lucas' || name === 'TiaNikaViolao') ? 30 : 22, 3.8, 'rgba(35,78,62,.18)');

      if (name === 'Lucas') {
        // Seated chair stays grounded; subtle breathing/purring rise when t !== 0
        const breath = moving ? Math.sin(t * 2.2) * 0.011 : 0;
        c.scale(1 + breath * 0.4, 1 + breath);
        c.drawImage(img, dx, dy, w, h);
        if (moving) {
          // Subtle localized purring breath pulse over Tom curled in lap
          const purrY = Math.sin(t * 3.8) * 0.85;
          c.save();
          c.beginPath();
          c.ellipse(w * 0.06, dy + h * 0.49, w * 0.23, h * 0.12, -0.05, 0, Math.PI * 2);
          c.clip();
          c.drawImage(img, dx, dy + purrY, w, h);
          c.restore();
          drawPurrWaves(c, t);
        }
      } else if (name === 'TiaNikaViolao') {
        // Seated on bench stays firmly grounded; gentle musical sway + strumming hand + warm notes when t !== 0
        const sway = moving ? Math.sin(t * 2.4 + spec.phase) * 0.012 : 0;
        const bob = moving ? Math.sin(t * 4.8 + spec.phase) * 0.007 : 0;
        c.rotate(sway);
        c.scale(1 - bob * 0.35, 1 + bob);
        c.drawImage(img, dx, dy, w, h);
        if (moving) {
          // Gentle strumming-hand motion over the acoustic guitar soundhole (calibrated to tia-nika-violao-corpo.webp!)
          const strumDy = Math.sin(t * 8.6) * 1.45;
          const strumDx = Math.cos(t * 8.6) * 0.50;
          c.save();
          c.beginPath();
          c.ellipse(dx + w * 0.44, dy + h * 0.50, w * 0.075, h * 0.065, 0.12, 0, Math.PI * 2);
          c.clip();
          c.drawImage(img, dx + strumDx, dy + strumDy, w, h);
          c.restore();
          drawNikaMusicNotes(c, t);
        }
      } else if (name === 'Mário') {
        const sway = moving ? Math.sin(t * 2.9) * 0.018 : 0;
        const bob = moving ? Math.sin(t * 5.8) * 0.008 : 0;
        c.rotate(sway);
        c.scale(1 - bob * 0.4, 1 + bob);
        c.drawImage(img, dx, dy, w, h);
        if (moving) {
          // Subtle strumming hand motion over the pink guitar strings (source hand around x=36..49%, y=40..50%)
          const strumDy = Math.sin(t * 9.5) * 1.45;
          const strumDx = Math.cos(t * 9.5) * 0.55;
          c.save();
          c.beginPath();
          c.ellipse(dx + w * 0.425, dy + h * 0.448, w * 0.085, h * 0.055, 0.15, 0, Math.PI * 2);
          c.clip();
          c.drawImage(img, dx + strumDx, dy + strumDy, w, h);
          c.restore();
          drawMusicNotes(c, t);
        }
      } else {
        // Vovô Humberto: gentle warm listening nod/breath pivoted at feet
        const sway = moving ? Math.sin(t * 2.1 + spec.phase) * 0.020 : 0;
        const breath = moving ? Math.sin(t * 2.6 + spec.phase) * 0.011 : 0;
        c.rotate(sway);
        c.scale(1 - breath * 0.4, 1 + breath);
        c.drawImage(img, dx, dy, w, h);
      }
    }
    c.restore();
    return true;
  }

  function portrait(c, x, y, s, n, t, opts) {
    if (SPRITES[n] && drawSpritePerson(c, x, y, s, n, t, opts)) return;
    start(c, x, y, s);
    if (n === 'Lucas') { lucas(c, t); c.restore(); return; }
    if (n === 'Mário') { mario(c, t); c.restore(); return; }
    if (n === 'TiaNikaViolao') { tiaNikaBench(c, t); c.restore(); return; }
    legs(c, n); arm(c, n, -15, -58, -1, t, n === 'Humberto'); arm(c, n, 15, -58, 1, t + .3, n === 'Bisa'); torso(c, n); head(c, n);
    c.restore();
  }
  function draw(c, x, y, s = 1, n = 'Musica', t = 0, opts) {
    if (n === 'Musica' || n === 'Música') {
      const closeup = Boolean(opts && opts.closeup);
      if (closeup) {
        // Side-by-side busts in #face 110x110 so both Primo Mário and Vovô Humberto read crisply
        portrait(c, x - 24 * s, y - 14 * s, s * .75, 'Mário', t, opts);
        portrait(c, x + 24 * s, y - 14 * s, s * .75, 'Humberto', t, opts);
      } else {
        // Mário left (pink guitar neck reaching naturally right, unmirrored!) + Vovô Humberto right
        portrait(c, x - 25 * s, y, s * .89, 'Mário', t, opts);
        portrait(c, x + 28 * s, y, s * .89, 'Humberto', t, opts);
      }
    } else if (n === 'TiaNikaViolao' || n === 'TiaNika') {
      portrait(c, x, y, s, 'TiaNikaViolao', t, opts);
    } else {
      const name = n === 'Mario' ? 'Mário' : n;
      if (ids[name]) portrait(c, x, y, s, name, t, opts);
    }
  }
  preload();
  window.SerenoEncontros = { draw, preload };
})();
