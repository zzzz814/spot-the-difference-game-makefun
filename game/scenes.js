/* Original postcard illustrations for The Quiet Hours. All art is local Canvas 2D. */
(function () {
  'use strict';
  const W = 720, H = 560;
  const C = { ink: '#284b49', cream: '#fff0d0', peach: '#edb18c', coral: '#d6775e', teal: '#537f79', pale: '#d8debc', yellow: '#e8b95b' };
  function rect(c,x,y,w,h,color) { c.fillStyle=color;c.fillRect(x,y,w,h); }
  function ellipse(c,x,y,rx,ry,color,rotation=0) { c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);c.fillStyle=color;c.fill(); }
  function circle(c,x,y,r,color) { ellipse(c,x,y,r,r,color); }
  function line(c,points,color,width=2) { c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(); }
  function poly(c,points,color,stroke) { c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();} }
  function round(c,x,y,w,h,r,color,stroke) { c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();} }
  function curve(c,points,color,width=2,fill) { c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=6)c.bezierCurveTo(...points.slice(i,i+6));if(fill){c.fillStyle=fill;c.fill();}else{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();} }
  function gradient(c,top,bottom,y=0,h=H) { const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g; }
  function noise(seed) { return function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}; }
  function paper(c,seed=7) { const r=noise(seed);c.save();for(let i=0;i<6300;i++){const x=r()*W,y=r()*H;c.fillStyle=i%2?'rgba(255,250,224,.09)':'rgba(40,56,49,.035)';c.fillRect(x,y,r()*1.4+.25,.7);}c.restore(); }
  function leaf(c,x,y,rx,ry,color,rotation=0) { ellipse(c,x,y,rx,ry,color,rotation); }
  function plant(c,x,y,size,seed=2,colors=['#355f50','#5f8560','#86a46e']) { const r=noise(seed);for(let i=0;i<16;i++){const a=(r()-.5)*2.6, len=(.4+r()*.6)*size;const ex=x+Math.sin(a)*len*.7,ey=y-Math.cos(a)*len;line(c,[[x,y],[ex,ey]],colors[0],1.6);leaf(c,ex,ey,size*.13,size*.28,colors[i%colors.length],-a);if(i%3===0)leaf(c,(x+ex)/2,(y+ey)/2,size*.1,size*.22,colors[(i+1)%colors.length],a+.7);} }
  function pot(c,x,y,w,h,color='#bb7758') { ellipse(c,x,y+h,w*.36,3,'rgba(38,61,52,.12)');poly(c,[[x-w/2,y],[x+w/2,y],[x+w*.38,y+h],[x-w*.38,y+h]],color);round(c,x-w*.55,y-3,w*1.1,7,2,'#d69870');line(c,[[x-w*.28,y+9],[x-w*.23,y+h-4]],'rgba(255,240,202,.3)',2); }
  function flower(c,x,y,color,size=6) { for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(c,x+Math.cos(a)*size*.7,y+Math.sin(a)*size*.7,size*.55,size*.7,color,a);}circle(c,x,y,size*.32,'#edc367'); }
  function flowerpot(c,x,y,w=27,seed=1,flowerColor='#dfb04f') { plant(c,x,y,w*1.3,seed,['#3d6753','#719064','#8da26b']);const r=noise(seed);for(let i=0;i<6;i++)flower(c,x+(r()-.5)*w*1.8,y-w*.3-r()*w*.8,flowerColor,3.7);pot(c,x,y,w,w*.8); }
  function pane(c,x,y,w,h,color='#385e5e',arch=false) { if(arch){c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+w/2);c.arc(x+w/2,y+w/2,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.closePath();c.fillStyle=color;c.fill();}else round(c,x,y,w,h,2,color);line(c,[[x+w/2,y+3],[x+w/2,y+h]],'#e8cca0',2);line(c,[[x,y+h*.52],[x+w,y+h*.52]],'#e8cca0',2);rect(c,x-3,y+h,w+6,4,'#e7c499'); }
  function gull(c,x,y,s=1,color='#fff4d8') { curve(c,[x-s*10,y+2,x-s*6,y-s*5,x-s*2,y-s*5,x,y,x+s*3,y-s*5,x+s*7,y-s*5,x+s*10,y+2],color,2); }
  function boat(c,x,y,s=1,color='#bc7059') { ellipse(c,x,y+15*s,58*s,4*s,'rgba(32,75,74,.16)');poly(c,[[x-58*s,y],[x+57*s,y],[x+38*s,y+20*s],[x-37*s,y+20*s]],color);line(c,[[x-56*s,y+1],[x+56*s,y+1]],'#f7dfb2',3*s);line(c,[[x-35*s,y+24*s],[x+36*s,y+24*s]],'rgba(247,230,183,.5)',2); }
  function cat(c,x,y,color='#dba565') { ellipse(c,x,y+8,24,3,'rgba(47,64,47,.12)');ellipse(c,x,y,20,10,color);ellipse(c,x-14,y-5,9,8,color);poly(c,[[x-22,y-9],[x-21,y-18],[x-14,y-12]],color);poly(c,[[x-15,y-12],[x-9,y-17],[x-8,y-7]],color);curve(c,[x+14,y+3,x+25,y+4,x+22,y-10,x+10,y-7],'#bd8451',5);curve(c,[x-20,y-4,x-18,y-2,x-16,y-2,x-14,y-4],'#655b45',1.3);line(c,[[x-5,y-7],[x-8,y-3]],'#b47e4d',2);line(c,[[x+1,y-8],[x-2,y-4]],'#b47e4d',2); }

  // THE SLEEPY HARBOR — distant hills, painted waterfront, quiet water, foreground quay.
  function harbor(c,v) {
    c.clearRect(0,0,W,H);rect(c,0,0,W,H,gradient(c,'#f6e5c1','#efc999'));
    circle(c,591,80,v?13:22,'#e7b258');circle(c,591,80,v?9:17,'#edc574');
    // Thin warm clouds and layered coastal hills.
    [[121,66,62],[295,103,47],[442,50,37]].forEach(([x,y,s])=>{round(c,x,y,s,5,4,'#f9eccd');round(c,x+19,y-7,s*.47,4,4,'#f9eccd');});
    poly(c,[[0,243],[0,196],[81,166],[133,179],[199,145],[257,178],[304,176],[376,224],[450,205],[507,237],[720,210],[720,331],[0,331]],'#c3c6a8');
    poly(c,[[0,252],[68,224],[138,228],[234,192],[315,241],[391,224],[466,250],[555,223],[615,228],[720,191],[720,344],[0,344]],'#9dac97');
    rect(c,0,303,720,257,gradient(c,'#729994','#366f71',303,257));
    for(let i=0;i<38;i++){const r=noise(i*897+4);const x=r()*720,y=317+r()*243;line(c,[[x,y],[x+10+r()*38,y]],i%3?'rgba(241,227,184,.22)':'rgba(230,212,165,.37)',1.4);}
    // Lighthouse on a grassy outcrop.
    poly(c,[[0,299],[13,274],[60,263],[101,280],[136,308],[0,322]],'#697f63');
    poly(c,[[65,278],[72,161],[96,161],[106,279]],'#f4e4bd');
    poly(c,[[86,161],[96,161],[106,279],[90,279]],'#d7c4a1');
    rect(c,68,155,32,8,v?'#4c7b72':'#c6775e');rect(c,70,132,29,25,'#e7d4ad');
    poly(c,[[66,133],[84,118],[103,133]],'#537973');
    pane(c,78,140,13,14,'#69948c');rect(c,76,190,13,20,'#75918a');rect(c,78,239,13,39,'#53726a');
    line(c,[[64,158],[103,158]],'#345e58',2);line(c,[[65,151],[65,160]],'#345e58',1);line(c,[[102,151],[102,160]],'#345e58',1);
    // A stepped town; every facade has its own roof and window rhythm.
    rect(c,119,234,63,101,'#cf9976');poly(c,[[112,235],[150,202],[190,235]],'#ad6954');
    pane(c,135,254,21,31);pane(c,134,303,23,30,'#577a6b');
    rect(c,171,205,151,148,'#e5b289');rect(c,171,205,13,148,'#d39b76');poly(c,[[163,205],[242,168],[330,205]],'#bd745e');
    line(c,[[175,205],[321,205]],'#f1cc9c',5);rect(c,284,172,13,28,'#c18669');
    pane(c,197,226,31,40,'#466e66',true);pane(c,258,226,31,40,'#466e66',true);
    [192,253].forEach(x=>{rect(c,x-6,234,5,32,'#6d8b70');rect(c,x+35,234,5,32,'#6d8b70');line(c,[[x-7,240],[x-2,240]],'#a5ae83',1);line(c,[[x+35,250],[x+40,250]],'#a5ae83',1);});
    // Canvas cafe awning; the changed stripe is contained in one local patch.
    rect(c,187,296,115,56,'#65877b');pane(c,199,300,31,49,'#476f67');pane(c,254,300,31,49,'#476f67');
    poly(c,[[181,278],[307,278],[320,299],[168,299]],'#f4dfad');
    for(let i=0;i<7;i++){const x=181+i*18;poly(c,[[x,278],[x+9,278],[x+9+(i-3)*3.5,299],[x+(i-3)*3.5,299]],i===3&&v?'#71958b':'#d4896c');}
    for(let i=0;i<12;i++)round(c,169+i*12.5,295,12.7,11,0,i%2?'#e5ae88':'#f3ddb0');
    rect(c,171,349,151,8,'#c18766');
    // Cafe table, chairs, cup and door lantern.
    ellipse(c,234,341,24,5,'#d2a274');line(c,[[234,342],[234,363]],'#715d48',3);line(c,[[223,363],[246,363]],'#715d48',2);
    rect(c,229,332,7,7,'#f6e6c3');line(c,[[236,333],[239,334],[239,338],[236,338]],'#f6e6c3',1.6);
    [[202,349],[272,349]].forEach(([x,y])=>{line(c,[[x,y-16],[x,y+11]],'#6b7455',3);line(c,[[x+14,y-16],[x+14,y+11]],'#6b7455',3);line(c,[[x,y-12],[x+14,y-12]],'#6b7455',3);line(c,[[x,y],[x+14,y]],'#6b7455',3);});
    line(c,[[309,256],[321,256],[321,271]],'#586a53',2);round(c,316,264,10,13,2,'#d7ae67');
    // Narrow ochre house and harbor stair.
    rect(c,326,241,78,113,'#d5ad72');poly(c,[[321,241],[363,218],[410,241]],'#7c8d76');pane(c,345,259,25,36,'#52766b');
    rect(c,347,311,28,43,'#7c8b6e');round(c,352,317,18,31,8,'#466b60');
    if(!v)flowerpot(c,389,323,21,45,'#efc554');
    rect(c,404,290,49,63,'#c8aa86');for(let i=0;i<8;i++){rect(c,404+i*2,304+i*6,49-i*4,5,'#f1d5a5');line(c,[[404+i*2,309+i*6],[452-i*2,309+i*6]],'#b8a485',1);}
    // Right waterfront with weathered roof tiles, shutters and tiled parapets.
    rect(c,450,220,114,138,'#d79a7f');rect(c,450,220,9,138,'#bc846d');poly(c,[[442,220],[502,179],[575,220]],'#ab705e');
    for(let row=0;row<3;row++)for(let col=0;col<7;col++)line(c,[[462+col*13-row*4,210-row*8],[471+col*13-row*4,210-row*8]],'#c38b70',2);
    pane(c,470,241,27,37,'#416e66',true);pane(c,517,241,27,37,'#416e66',true);
    pane(c,468,307,31,42,'#527e70');pane(c,518,307,30,42,'#527e70');
    [465,550].forEach(x=>{plant(c,x,349,24,x);pot(c,x,349,17,13,'#ab6d52');});
    rect(c,570,257,91,102,'#e7bc8d');poly(c,[[562,257],[616,222],[667,257]],'#6c8976');pane(c,589,277,21,30,'#658173');pane(c,624,277,21,30,'#658173');
    round(c,596,323,30,37,15,'#607568');rect(c,665,291,55,70,'#cb9475');poly(c,[[658,291],[694,265],[730,291]],'#a67563');pane(c,679,309,23,29,'#506e64');
    // Quayside edge, bollards and reflected facades.
    rect(c,113,356,607,13,'#d7be94');rect(c,113,369,607,7,'#9c9d80');
    for(let i=0;i<24;i++)line(c,[[119+i*26,359],[126+i*26,366]],'#c3a783',1);
    [[156,366],[423,366],[577,366],[685,366]].forEach(([x,y])=>{rect(c,x-4,y-10,8,11,'#5a7261');ellipse(c,x,y-10,6,3,'#6e8170');});
    [[203,395,88,'rgba(221,175,129,.2)'],[495,396,92,'rgba(221,159,130,.2)'],[613,402,68,'rgba(244,196,140,.16)']].forEach(([x,y,w,col])=>{for(let i=0;i<7;i++)rect(c,x+(i%2)*7,y+i*7,w-i*7,3,col);});
    // Fishing skiff and rigging, set in the large patch of open water.
    boat(c,552,438,1,'#bd795f');line(c,[[526,436],[526,348]],'#4c6a5b',3);
    poly(c,[[521,355],[521,428],[466,428]],'#f4e4be');poly(c,[[532,363],[532,429],[574,429]],'#e5c895');
    line(c,[[521,355],[466,428],[521,428]],'#d7c292',1);line(c,[[531,363],[574,429],[532,429]],'#cfb987',1);
    if(!v)poly(c,[[527,347],[546,354],[527,361]],'#b76555');
    circle(c,567,449,9,v?'#7faaa0':'#eee0b3');circle(c,567,449,4,'#b6765d');
    line(c,[[591,443],[622,386]],'#657c68',1);line(c,[[615,390],[620,394],[625,389]],'#758873',1);
    boat(c,382,416,.47,'#e1b678');line(c,[[357,415],[371,406],[385,406],[396,415]],'#637c6c',2);
    // Broad foreground stone pier, flowers and a cat enjoying the afternoon.
    poly(c,[[0,351],[92,351],[109,386],[178,395],[321,560],[0,560]],'#e4be8b');
    poly(c,[[0,367],[81,368],[102,403],[165,413],[292,560],[321,560],[178,395],[109,386],[92,351],[0,351]],'#f4d9a9');
    line(c,[[0,370],[80,370],[100,403],[165,415],[291,559]],'#ad9f7d',2);
    for(let i=0;i<8;i++)line(c,[[0,412+i*22],[183+i*13,412+i*22]],'rgba(170,143,105,.28)',1);
    for(let i=0;i<6;i++)line(c,[[29+i*42,405],[i*55,560]],'rgba(170,143,105,.25)',1);
    plant(c,48,461,68,40,['#4e7056','#7e9567','#9eab77']);pot(c,48,460,45,40,'#b77357');
    flowerpot(c,105,503,35,90,'#cb806a');
    // Decorative rope coil and small fishing basket.
    for(let i=0;i<4;i++){c.beginPath();c.ellipse(161,462,20-i*3,8-i,0,0,Math.PI*2);c.strokeStyle='#b89b69';c.lineWidth=2;c.stroke();}
    round(c,171,486,29,24,3,'#ac8b5c');for(let i=0;i<5;i++)line(c,[[174+i*5,489],[174+i*5,507]],'#c9a977',1);line(c,[[175,486],[178,478],[192,478],[196,486]],'#ac8b5c',2);
    cat(c,v?244:231,490);
    if(v){ellipse(c,347,509,12,7,'#e0ad98',-.15);for(let i=0;i<4;i++)line(c,[[339+i*4,506],[345,513]],'#c88f80',.8);}
    gull(c,365,109,.8);gull(c,419,128,.55);gull(c,645,173,.7);
    paper(c,42);
  }

  // THE GLASSHOUSE — a sunlit iron conservatory framed by lush leaves and warm tile.
  function glasshouse(c,v) {
    c.clearRect(0,0,W,H);rect(c,0,0,W,H,gradient(c,'#e4e7cc','#f4deb2'));
    // Soft garden outside the glass; ribs and panes establish the tall architecture.
    circle(c,508,96,41,'#f4e7b5');poly(c,[[0,285],[78,236],[162,264],[224,211],[303,254],[365,218],[438,258],[521,221],[610,255],[720,201],[720,430],[0,430]],'#b9c9a0');
    for(let i=0;i<18;i++){const r=noise(i*33+8);ellipse(c,r()*720,323+r()*64,35+r()*20,42+r()*30,['#a3bb91','#b4c59b','#c3cea6'][i%3]);}
    c.save();c.globalAlpha=.36;poly(c,[[120,124],[231,61],[473,390],[356,390]],'#fff6d2');poly(c,[[402,57],[453,68],[660,390],[581,390]],'#fff8dd');c.restore();
    rect(c,0,390,720,170,gradient(c,'#dbbd8a','#f0d6a5',390,170));
    // Terracotta perspective tiles.
    for(let i=0;i<9;i++)line(c,[[i*105-70,560],[360+(i-4)*37,390]],'#c3aa7e',1.4);
    [407,432,466,507,555].forEach(y=>line(c,[[0,y],[720,y]],'#c5ab7e',1.1));
    c.beginPath();c.moveTo(77,397);c.lineTo(77,227);c.bezierCurveTo(77,-7,640,-7,640,227);c.lineTo(640,397);c.strokeStyle='#456d5b';c.lineWidth=12;c.stroke();
    c.beginPath();c.moveTo(101,396);c.lineTo(101,225);c.bezierCurveTo(101,30,616,30,616,225);c.lineTo(616,396);c.strokeStyle='#7a9a78';c.lineWidth=3;c.stroke();
    [181,273,361,449,541].forEach((x,i)=>{const top=[95,57,44,57,95][i];line(c,[[x,top],[x,390]],'#6e8e71',4);});
    [207,299,390].forEach(y=>line(c,[[79,y],[638,y]],'#79977b',4));
    c.beginPath();c.moveTo(88,192);c.bezierCurveTo(199,137,516,137,629,192);c.strokeStyle='#79977b';c.lineWidth=3;c.stroke();
    line(c,[[361,42],[361,12]],'#54785d',5);ellipse(c,361,13,10,5,'#54785d');
    // Pitched side glazing and ornamental low wall.
    line(c,[[0,146],[78,227]],'#4d755d',7);line(c,[[640,227],[720,142]],'#4d755d',7);
    [28,60,658,693].forEach(x=>line(c,[[x,203],[x,390]],'#739575',4));
    rect(c,0,381,720,20,'#799175');rect(c,0,397,720,10,'#a5b18c');
    for(let i=0;i<15;i++)round(c,i*50+7,383,34,12,5,'#597d65');
    // Climbing vines soften the ordered metalwork.
    curve(c,[81,358,42,303,97,224,79,180,54,113,113,104,128,69],'#547552',3);
    for(let i=0;i<18;i++){const y=93+i*14;leaf(c,79+Math.sin(i*1.7)*14,y,8,16,i%2?'#769463':'#507453',i%2?.8:-.8);}
    curve(c,[639,358,678,309,632,245,656,197,669,155,639,118,627,104],'#547552',3);
    for(let i=0;i<16;i++)leaf(c,647+Math.sin(i*1.8)*12,130+i*14,8,17,i%2?'#8aa36c':'#547b59',i%2?-.8:.8);
    // Hanging baskets and trailing ivy.
    [[222,171],[514,164]].forEach(([x,y],n)=>{line(c,[[x,69+n*13],[x-17,y],[x+17,y],[x,69+n*13]],'#9f9770',1.5);plant(c,x,y,31,24+n,['#446e51','#648855','#90a76b']);});
    pot(c,222,171,v?24:36,23,'#b87856');pot(c,514,164,37,24,'#b57958');
    [[212,182],[229,185],[504,177],[525,180]].forEach(([x,y],n)=>{curve(c,[x,y,x-13,y+13,x+14,y+27,x-3,y+42],'#658351',2);for(let i=0;i<4;i++)leaf(c,x+(i%2?3:-5),y+i*10+7,5,8,n%2?'#91a66e':'#73925d',i%2?.9:-.7);});
    // Left palm with distinct arching fronds.
    pot(c,132,393,65,61,'#c1825d');curve(c,[132,390,117,323,142,255,130,220],'#9b9c68',5);
    for(let i=0;i<9;i++){const a=(i-4)*.34,ex=130+Math.sin(a)*95,ey=265-Math.cos(a)*57;
      curve(c,[131,287,131+Math.sin(a)*30,236,ex,ey-12,ex,ey],'#477255',3);
      for(let j=1;j<7;j++){const t=j/7,x=131+(ex-131)*t,y=275+(ey-275)*t-12*Math.sin(t*Math.PI);leaf(c,x,y,5,18,j%2?'#668b5e':'#416c50',a+(j%2?-.8:.8));}
    }
    // Far beds, citrus foliage and one bright hibiscus.
    plant(c,592,374,86,67,['#3e6e51','#60895e','#8fa76c']);pot(c,592,375,56,48,'#b77b55');
    flower(c,591,296,v?'#dca94f':'#d98570',13);flower(c,622,329,'#e6b06e',9);flower(c,564,334,'#cf8e72',8);
    plant(c,669,444,87,88,['#456f53','#6e8c5a','#99a46b']);pot(c,669,444,51,54,'#d3986b');
    // The central bench: bent green metal and light slats.
    ellipse(c,385,445,107,10,'rgba(83,99,65,.12)');line(c,[[310,380],[307,442]],'#4e7157',6);line(c,[[461,380],[467,442]],'#4e7157',6);
    [352,364,376].forEach(y=>round(c,308,y,154,7,2,'#ccb57e'));
    // The little backrest plaque is a localized missing object.
    if(!v)round(c,383,364,32,10,3,'#8c9c6e');
    round(c,298,398,176,10,3,'#bda26b');round(c,297,409,179,5,2,'#73865a');
    curve(c,[298,400,282,372,290,365,307,383],'#4c7158',4);curve(c,[474,400,490,373,480,365,463,383],'#4c7158',4);
    for(let i=0;i<3;i++)line(c,[[310,402+i*3],[462,402+i*3]],'#d8bd83',1);
    // Reading corner with a terracotta side table and a moved cup.
    ellipse(c,267,424,33,7,'#b39c6a');line(c,[[250,427],[244,463]],'#7c8b60',4);line(c,[[284,427],[290,463]],'#7c8b60',4);
    round(c,246,413,25,5,1,'#647f5d');round(c,249,408,25,5,1,'#e8c88c');
    const cupX=v?291:278;ellipse(c,cupX,422,11,3,'#e5d3a4');round(c,cupX-7,407,14,13,3,'#f9eac7');c.beginPath();c.arc(cupX+8,413,4,-Math.PI/2,Math.PI/2);c.strokeStyle='#f9eac7';c.lineWidth=3;c.stroke();
    // A tiny bird rests high on an iron crossbar.
    ellipse(c,465,138,11,7,v?'#cf8f66':'#6c9384');circle(c,473,133,6,v?'#cf8f66':'#6c9384');circle(c,475,132,1,'#314f44');poly(c,[[478,133],[485,135],[478,136]],'#d8b56b');poly(c,[[456,136],[448,128],[451,142]],'#6d8870');line(c,[[464,144],[464,149]],'#6b7955',1.5);line(c,[[470,144],[470,149]],'#6b7955',1.5);
    // Butterfly, watering can, seedling tray and low fern frame the foreground.
    if(!v){ellipse(c,389,228,7,11,'#e4b663',-.5);ellipse(c,403,228,7,11,'#e4b663',.5);ellipse(c,391,239,5,6,'#db9a62',-.5);ellipse(c,401,239,5,6,'#db9a62',.5);line(c,[[396,222],[396,240]],'#7b7951',2);}
    ellipse(c,496,487,43,7,'rgba(82,99,62,.13)');round(c,479,458,39,29,5,v?'#bb8465':'#75998b');ellipse(c,498,458,19,4,v?'#c88e6b':'#8eac97');
    line(c,[[516,472],[543,457]],'#75998b',8);poly(c,[[540,452],[549,449],[553,456],[544,462]],'#75998b');
    c.beginPath();c.ellipse(471,466,15,14,-.2,0,Math.PI*2);c.strokeStyle='#75998b';c.lineWidth=5;c.stroke();
    round(c,330,475,75,28,4,'#a78455');for(let i=0;i<4;i++){pot(c,342+i*17,479,13,15,'#bc8861');plant(c,342+i*17,478,18,100+i,['#597e50','#8c9b59','#a9ae6b']);}
    plant(c,45,515,94,330,['#39694e','#62865a','#8fa166']);pot(c,45,515,61,55,'#c28660');
    flowerpot(c,613,527,40,93,'#e3b16e');
    ellipse(c,146,480,21,3,'rgba(84,96,64,.12)');if(v){circle(c,148,470,11,'#d2a44f');leaf(c,152,459,5,9,'#6c8e58',.8);}
    line(c,[[205,498],[236,481]],'#859466',3);poly(c,[[230,481],[243,475],[247,481],[235,489]],'#8f9d71');
    paper(c,63);
  }

  // LANTERN LANE — an indigo evening, warm pools of light and tiny market treasures.
  function lantern(c,v) {
    c.clearRect(0,0,W,H);rect(c,0,0,W,H,gradient(c,'#253e58','#6c7890'));
    // Quiet sky, moon, stars and the silhouette of the old quarter.
    circle(c,91,70,28,'#e9ce92');circle(c,102,61,25,'#2b425b');
    const stars=[[192,51],[249,91],[374,40],[468,76],[690,94],[146,184],[406,122],[37,116]];
    stars.forEach(([x,y],i)=>{circle(c,x,y,i%3?1.3:2,'#d5c694');if(i%3===0){line(c,[[x-4,y],[x+4,y]],'#b7b793',.8);line(c,[[x,y-4],[x,y+4]],'#b7b793',.8);}});
    if(!v){line(c,[[632,45],[632,59]],'#e7cf98',2);line(c,[[625,52],[639,52]],'#e7cf98',2);circle(c,632,52,2,'#fbdf9e');}
    poly(c,[[0,260],[0,190],[53,190],[53,167],[114,167],[114,230],[172,212],[220,244],[260,190],[305,224],[360,188],[407,233],[450,207],[497,229],[563,185],[632,220],[682,190],[720,203],[720,415],[0,415]],'#344c62');
    // Distant lantern alley and receding shopfronts.
    rect(c,274,231,83,168,'#4d6571');poly(c,[[267,232],[316,204],[365,232]],'#2f4b61');pane(c,287,253,19,28,'#b4a77d');pane(c,325,253,19,28,'#d2b988');
    rect(c,366,246,84,155,'#596f77');poly(c,[[358,246],[409,215],[456,246]],'#344e60');pane(c,380,266,21,28,'#d8ba81');pane(c,418,266,19,28,'#a6a487');
    rect(c,318,318,24,73,'#324f61');rect(c,378,325,32,69,'#354e60');
    rect(c,0,391,720,169,gradient(c,'#687c86','#6c8190',391,169));
    poly(c,[[313,392],[408,392],[561,560],[171,560]],'#8d9396');
    for(let i=0;i<8;i++)line(c,[[360+(i-4)*41,560],[360+(i-4)*11,392]],'rgba(49,75,88,.33)',1);
    [411,439,477,526].forEach(y=>line(c,[[0,y],[720,y]],'rgba(49,75,88,.3)',1));
    // Overhead cables and softly glowing paper lanterns.
    curve(c,[0,62,180,157,474,27,720,84],'#254758',2);curve(c,[0,157,225,230,470,122,720,164],'#294e5e',2);
    function lamp(x,y,r,color,oval=1) {const glow=c.createRadialGradient(x,y,4,x,y,r*2.8);glow.addColorStop(0,'rgba(255,202,101,.19)');glow.addColorStop(1,'rgba(255,202,101,0)');circle(c,x,y,r*2.8,glow);line(c,[[x,y-r-17],[x,y-r]],'#243f50',1.5);ellipse(c,x,y,r,r*oval,color);for(let i=-2;i<=2;i++){c.beginPath();c.ellipse(x+i*r*.2,y,r*(.45-Math.abs(i)*.08),r*oval,0,-Math.PI/2,Math.PI/2);c.strokeStyle='rgba(105,61,56,.23)';c.lineWidth=1;c.stroke();}rect(c,x-r*.34,y-r*oval-2,r*.68,4,'#b98a60');rect(c,x-r*.34,y+r*oval-2,r*.68,4,'#aa7959');line(c,[[x,y+r*oval+2],[x,y+r*oval+12]],'#c6a57d',1.5);}
    lamp(176,119,25,'#d98f72',1.25);lamp(354,89,20,'#e6bc72',1.1);lamp(550,105,24,v?'#df8f76':'#e4bf70',1.22);lamp(675,177,18,'#e1a875',1.15);
    lamp(74,197,13,'#dec18a',1.1);lamp(285,197,12,'#cb8d7a',1.15);lamp(437,183,14,'#e0b574',1.1);lamp(585,195,12,'#d9927a',1.15);
    // Left noodle stand: painted timber, striped awning, roof scallops.
    rect(c,21,282,246,129,'#786e71');rect(c,30,289,226,100,'#394f60');
    poly(c,[[5,281],[39,239],[236,239],[277,281]],'#bd8b63');poly(c,[[7,281],[38,251],[237,251],[274,281]],'#e1b271');
    for(let i=0;i<9;i++)poly(c,[[38+i*23,251],[49+i*23,251],[30+i*27,281],[17+i*27,281]],'#cf9b66');
    for(let i=0;i<13;i++)round(c,6+i*20.7,278,21,12,0,i%2?'#c48c66':'#e0b171');
    rect(c,26,284,9,137,'#af8a71');rect(c,249,284,9,137,'#af8a71');rect(c,26,389,232,45,'#a37866');
    for(let i=0;i<11;i++)rect(c,31+i*21,397,3,30,'#80676a');rect(c,22,385,239,9,'#d2aa80');
    // Noodle bowls, utensils and a hanging menu decorated with a steam motif.
    round(c,54,302,35,54,3,'#c9aa7a');for(let i=0;i<5;i++)line(c,[[61,314+i*7],[80-i%2*6,314+i*7]],'#8f816d',2);
    rect(c,112,356,32,30,'#918470');for(let i=0;i<5;i++)line(c,[[118+i*5,354],[114+i*6,329]],'#c9b893',2);
    ellipse(c,180,366,37,8,'#759595');poly(c,[[144,365],[216,365],[204,383],[155,383]],'#b9c4ad');ellipse(c,180,365,33,6,'#e0c386');
    for(let i=0;i<6;i++)curve(c,[158+i*7,365,154+i*7,359,165+i*7,356,165+i*7,363],'#ba995f',1.2);
    line(c,[[187,364],[205,340]],'#d7c5a1',2);line(c,[[193,365],[212,342]],'#d7c5a1',2);
    if(!v){curve(c,[173,330,163,317,183,311,173,296],'rgba(239,224,184,.65)',3);curve(c,[187,327,178,318,195,310,186,301],'rgba(239,224,184,.45)',2);}
    ellipse(c,92,380,24,5,'#6d8e8e');poly(c,[[70,377],[113,377],[106,386],[77,386]],'#d2be9b');
    // Round blue tea pot on its own little low table.
    ellipse(c,279,407,35,7,'#4d6470');line(c,[[258,410],[254,443]],'#4d6470',4);line(c,[[301,410],[306,443]],'#4d6470',4);
    ellipse(c,278,388,17,13,v?'#ce9779':'#83a8a4');ellipse(c,278,377,12,3,v?'#d8a284':'#a0bab0');circle(c,278,373,3,'#c9b288');poly(c,[[292,385],[305,376],[308,380],[294,395]],v?'#ce9779':'#83a8a4');c.beginPath();c.arc(261,387,9,1.1,5.2);c.strokeStyle='#83a8a4';c.lineWidth=4;c.stroke();
    // Right flower and bun stand, with deep recesses and a tiled roof.
    rect(c,461,267,238,159,'#54706f');rect(c,475,280,211,112,'#344e5d');
    poly(c,[[445,269],[481,229],[668,229],[716,269]],'#8c7470');poly(c,[[452,267],[484,239],[666,239],[706,267]],'#cb9473');
    for(let row=0;row<3;row++)for(let i=0;i<13;i++){const x=464+i*18+row%2*5,y=258-row*8;curve(c,[x,y,x+4,y+5,x+10,y+5,x+14,y],'#a17e6c',1.5);}
    line(c,[[453,270],[709,270]],'#e3b482',4);rect(c,465,270,9,155,'#b39279');rect(c,687,270,9,155,'#b39279');
    // Cloth pennants are actual market decoration, distinct from the glowing sky.
    [490,526,562,598,634,670].forEach((x,i)=>{round(c,x,279,26,41,0,i%2?'#b88c73':'#cbac80');poly(c,[[x,317],[x+13,324],[x+26,317]],i%2?'#b88c73':'#cbac80');circle(c,x+13,294,5,i%2?'#cfb587':'#7f8976');});
    rect(c,457,384,244,11,'#c8a27d');rect(c,466,395,230,41,'#a38170');for(let i=0;i<9;i++)rect(c,476+i*25,400,3,31,'#786d6a');
    // Stacked bamboo steamer baskets and plump buns.
    round(c,483,362,68,22,5,'#bea371');ellipse(c,517,362,34,8,'#d8bc83');for(let i=0;i<8;i++)line(c,[[488+i*8,369],[488+i*8,380]],'#9b8c65',1);
    [[500,357],[519,351],[536,357]].forEach(([x,y],i)=>{if(!(v&&i===0)){ellipse(c,x,y,10,8,'#f1ddb0');curve(c,[x-4,y-3,x-2,y-6,x+2,y-6,x+4,y-3],'#d6bd8d',1);}});
    [[580,372],[608,370],[639,372]].forEach(([x,y],i)=>{round(c,x-10,y-18,20,29,3,['#8d9b78','#c49d7b','#9da98a'][i]);ellipse(c,x,y-18,9,2,'#ddc49b');});
    // Flower buckets and foreground foliage.
    plant(c,652,393,45,17,['#5b7d67','#839b72','#a3ae7c']);for(let i=0;i<7;i++)flower(c,631+i*7,345+(i%3)*11,i%2?'#d5ad82':'#d69285',5);pot(c,650,389,37,37,'#829182');
    plant(c,605,444,57,35,['#5d7c69','#8a9e79','#aeb58a']);pot(c,605,441,v?49:35,39,'#b98b6d');
    plant(c,59,477,58,43,['#3e6b62','#648978','#8ca38a']);pot(c,59,477,38,40,'#9e8072');
    plant(c,704,521,80,78,['#365e5c','#62867a','#92a28a']);pot(c,704,521,52,55,'#a08376');
    // Fruit crate, a curled cat, and golden reflections on the paving.
    round(c,122,448,59,27,2,'#9a8170');for(let i=0;i<3;i++)rect(c,127,454+i*6,49,2,'#bea180');for(let i=0;i<6;i++){circle(c,131+(i%3)*17,443-Math.floor(i/3)*9,7,'#d7ad72');leaf(c,133+(i%3)*17,435-Math.floor(i/3)*9,2.5,4,'#718c67',.5);}
    if(v){circle(c,101,441,9,'#d9ad70');leaf(c,104,432,3,6,'#759170',.7);}
    cat(c,v?410:397,486,'#c6b18d');
    for(let i=0;i<12;i++){const r=noise(i*82+37),x=100+r()*540,y=449+r()*107;line(c,[[x,y],[x+9+r()*23,y]],'rgba(233,199,141,.15)',2);}
    // Small stone lantern, ferns and a few scattered petals.
    rect(c,218,484,20,23,'#82918b');poly(c,[[211,484],[227,475],[244,484]],'#b7b59c');round(c,224,488,7,11,2,'#e0bc7c');rect(c,212,506,30,5,'#9ba399');
    [[192,519],[247,536],[577,480],[642,505],[315,455]].forEach(([x,y],i)=>ellipse(c,x,y,3,1.5,i%2?'#c8ab8e':'#d59c8a',i));
    paper(c,89);
  }
  window.SceneArt = {
    width:W,height:H,
    levels:[
      {id:'harbor',name:'The sleepy harbor',subtitle:'A little salt in the air. A little time to spare.',location:'POSTCARD 01 · THE COAST',accent:'#c38264',differences:[
        {id:'sun',x:591,y:80,r:29,label:'The afternoon sun',type:'size'},
        {id:'lighthouse',x:84,y:159,r:24,label:'The lighthouse balcony',type:'color'},
        {id:'awning',x:242,y:287,r:24,label:'A stripe on the café awning',type:'color'},
        {id:'flowers',x:389,y:317,r:30,label:'The little pot of flowers',type:'missing'},
        {id:'pennant',x:537,y:354,r:22,label:'The boat’s little flag',type:'missing'},
        {id:'buoy',x:567,y:449,r:23,label:'The life ring',type:'color'},
        {id:'cat',x:239,y:485,r:36,label:'The sleepy harbor cat',type:'move'},
        {id:'shell',x:347,y:509,r:23,label:'A shell on the water',type:'extra'}
      ],draw:harbor},
      {id:'glasshouse',name:'The glasshouse',subtitle:'Where even the smallest things have room to grow.',location:'POSTCARD 02 · THE GARDEN',accent:'#78916a',differences:[
        {id:'basket',x:222,y:178,r:27,label:'The hanging terracotta pot',type:'size'},
        {id:'bird',x:466,y:138,r:24,label:'The bird on the window frame',type:'color'},
        {id:'butterfly',x:396,y:231,r:27,label:'The golden butterfly',type:'missing'},
        {id:'hibiscus',x:591,y:296,r:25,label:'The big hibiscus flower',type:'color'},
        {id:'plaque',x:399,y:369,r:23,label:'The bench’s little plaque',type:'missing'},
        {id:'cup',x:286,y:414,r:26,label:'The cup of tea',type:'move'},
        {id:'can',x:499,y:471,r:29,label:'The watering can',type:'color'},
        {id:'fruit',x:148,y:470,r:24,label:'A fallen golden fruit',type:'extra'}
      ],draw:glasshouse},
      {id:'lantern',name:'Lantern lane',subtitle:'Follow the lights. There is no hurry to get home.',location:'POSTCARD 03 · AFTER DARK',accent:'#a58aab',differences:[
        {id:'star',x:632,y:52,r:22,label:'The bright northern star',type:'missing'},
        {id:'lantern',x:550,y:105,r:34,label:'The big paper lantern',type:'color'},
        {id:'steam',x:180,y:313,r:26,label:'The rising curl of steam',type:'missing'},
        {id:'teapot',x:281,y:387,r:30,label:'The little teapot',type:'color'},
        {id:'bun',x:500,y:357,r:21,label:'A bun in the bamboo basket',type:'missing'},
        {id:'planter',x:605,y:455,r:32,label:'The flowerpot beside the stall',type:'size'},
        {id:'orange',x:101,y:439,r:23,label:'The fallen market fruit',type:'extra'},
        {id:'cat',x:404,y:481,r:34,label:'The drowsy market cat',type:'move'}
      ],draw:lantern}
    ]
  };
}());


