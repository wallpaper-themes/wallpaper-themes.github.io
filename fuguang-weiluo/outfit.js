// Costume attachments in the original drawing's local frame. The four source
// silhouettes stay immutable. Only the two active looks are retained by Prism.
(function wardrobe(root){
  'use strict';
  const width=1086,height=1448;
  const path=s=>new Path2D(s);
  const surface=(w=width,h=height,read=false)=>{
    const c=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
    if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
    return c.getContext('2d',{willReadFrequently:read});
  };
  // A single crest per ear. Trim the extra inner tufts above the hairline;
  // the original fur, braid, outer contour, and bow stay in the source.
  function crown(knee){
    return path(knee?
      'M295 0H775V12L721 22L704 34 Q673 48 642 70L631 74 637 66 619 78 624 70 601 87 Q581 100 559 112 Q535 119 519 115 Q480 106 445 137 L448 132 Q426 145 407 149 Q373 149 343 141 L295 158Z':
      'M295 0H795V8L690 22L661 39 Q625 53 606 72 L596 79 600 71 581 84 586 76 562 93 Q539 110 512 121 Q489 114 475 119 L478 116 Q463 119 450 128 L454 123 Q434 134 420 140 Q384 145 352 136 L295 158Z');
  }
  // The outside edge of the compact under-hair follows the nape, shoulder,
  // forearm and waist. All the new tresses are drawn behind this layer.
  function silhouette(knee){
    return path(knee? `
      M0 0H1086V129 L751 112 C725 156 792 246 766 335 C769 398 824 426 778 513
      Q776 473 744 455 C785 505 784 571 761 635 Q755 684 730 699 Q698 784 665 808
      Q723 817 741 853 Q751 881 784 886 L812 893 L830 900 L850 916 L875 929 L930 945 L1086 1028V1448H0V947 L196 947 Q237 932 280 922
      Q304 900 313 867 Q337 823 373 791 Q396 764 406 693 C373 622 408 577 447 554
      L471 527 Q490 477 472 448 Q460 487 431 517 Q451 480 445 466 Q421 522 369 531 Q402 507 411 475 Q388 508 348 519
      Q397 458 388 405 Q350 358 340 270 L0 273Z` : `
      M0 0H1086V124 L738 123 C746 153 777 210 744 305 C764 381 808 414 743 472
      Q755 423 707 429 C731 460 737 523 701 568 Q701 597 668 627 L624 682
      Q650 661 686 690 Q728 708 751 766 L1086 845 V1448H0V810 L132 830 Q169 803 241 787
      Q293 709 374 654 L399 598 Q373 546 425 501 Q448 469 474 451 Q480 419 458 397
      Q425 435 381 463 Q409 442 413 417 Q385 440 357 451 C404 408 368 357 360 286 L0 234Z`);
  }
  function matte(knee,m) {
    const layer=surface();layer.drawImage(m,0,0);
    layer.fillStyle='#000';layer.fill(crown(knee));
    // The original luminance matte treated highlighted skin as sky.
    // Restore interior coverage at the jaw while leaving the fringe and
    // free hair untouched. Applies to both WebGL and Canvas portraits.
    layer.fillStyle='#ff8000';
    layer.fill(path(knee?
      'M442 273 Q539 216 677 265 L674 404 Q625 430 580 456 Q537 439 516 423 Q485 399 456 377 Z':
      'M441 256 Q517 230 650 251 L646 353 Q612 385 562 412 Q521 400 497 381 L463 352 Z'));
    return layer;
  }
  function tresses(g,sprite,knee,style){
    const d=knee?1:0;
    const place=(x,y,angle,w,h,dx,dy,sx,sw,flip=false)=>{
      g.save();g.translate(x,y);g.rotate(angle);if(flip)g.scale(-1,1);
      g.scale(w/sw,h/sprite.height);
      g.drawImage(sprite,sx,0,sw,sprite.height,-dx,-dy,sw,sprite.height);g.restore();
    };
    if(style==='braids'){
      // A half-up weave. The two plaits run through the long original locks,
      // with the nearer one travelling farther before it reaches its ribbon.
      place(443-15*d,335+24*d,.254,208,492+69*d,358,111,0,512);
      place(672+29*d,274+26*d,-.354,228,603+65*d,154,96,512,512);
    }else if(style==='twin'){
      // The far tie sits lower and its curls are foreshortened by the head turn.
      place(442-9*d,282+18*d,.222,344,521+91*d,261,196,0,1086,true);
      place(697+22*d,223+17*d,-.057,402-20*d,645+91*d,260,194,0,1086);
    }else if(style==='pony'){
      place(682+31*d,181+14*d,-.065,446-36*d,722+103*d,258,195,0,1086);
    }
  }
  function fringe(g,white,knee,style){
    // Broken tapering flyaways link the painted temple to the tie, with the
    // underside in shadow. The bend changes with the distance to each shoulder.
    const k=+knee,braided=style==='braids';
    const w=white?['#eae5ff','#9d91bd','#fffaff']:['#71667e','#262230','#c9afd6'];
    const curves=[
      [682+29*k,260,744+35*k,326+23*k,736+42*k,421+44*k,766+42*k,451+49*k],
      [663+29*k,285,727+32*k,323+42*k,795+42*k,444+49*k,735+34*k,480+51*k],
      [433-7*k,321+25*k,429-6*k,405+50*k,369-7*k,437+62*k,337-8*k,482+69*k],
      [424-6*k,301+23*k,397-16*k,334+19*k,401-12*k,435+31*k,349-20*k,425+57*k]
    ];
    g.save();g.lineCap='round';
    for(let n=0;n<curves.length;n++){
      const [x,y,a,b,c,d,u,v]=curves[n];
      for(let i=0;i<8;i++){
        const f=i/7-.5,j=8.4*Math.sin(i*8.57+6*n);
        const edge=g.createLinearGradient(x,y,u,v);
        edge.addColorStop(0,w[1]+'00');edge.addColorStop(.37,w[i%3]+'99');
        edge.addColorStop(.77,w[i%2?0:2]+'88');edge.addColorStop(1,w[0]+'00');
        g.strokeStyle=edge;g.globalAlpha=(braided?.36:.67)*(.8+.2*Math.cos(i*.46));
        g.lineWidth=i%4===0?1.8:.86;
        g.beginPath();g.moveTo(x+f*14,y+j);
        g.bezierCurveTo(a+f*39+j,b+f*12,c+j*2+f*12,d+f*32,u+f*44+j,v+j*2);
        g.stroke();
      }
    }
    g.restore();
  }
  const sat=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const v=sat(x);return v*v*(3-2*v)};
  function hairstyle(entry,style,sprite,mask){
    const [k,w]=entry.flags,rows=k?952:837;
    const outer=surface(width,rows,true);
    tresses(outer,sprite,k,style);
    const braid=style==='braids',pony=style==='pony';
    const hair=outer.getImageData(0,0,width,rows),p=hair.data;
    const img=surface(width,height,true);
    img.drawImage(entry.rgb,0,0);
    const matte=mask.getImageData(0,0,width,rows),m=matte.data;
    // The original drawing has two different matte colours. Work in premultiplied
    // space to preserve the exact light through the tiny gaps between strands.
    const region=surface(width,rows,true);
    region.fillStyle='#fff';region.fill(silhouette(k));
    const rough=region.getImageData(0,0,width,rows).data;
    const fade=surface(width,rows,true);
    fade.filter='blur(26px)';fade.drawImage(region.canvas,0,0);
    const soft=fade.getImageData(0,0,width,rows).data;
    fade.clearRect(0,0,width,rows);
    fade.filter='blur(8px)';fade.drawImage(outer.canvas,-5,6);
    const shadow=fade.getImageData(0,0,width,rows).data;
    const src=img.getImageData(0,0,width,rows),d=src.data;
    const bg=new Float32Array(3),ink=new Float32Array(3);
    for(let y=0,i=0;y<rows;y++){
      const level=y/(1+k*.145),haze=smooth((level-319)/412);
      const plate=smooth((y/height-.055)/.351);
      bg[0]=w?3:210+44*plate;bg[1]=w?2:208+43*plate;bg[2]=w?6:226+28*plate;
      for(let x=0;x<width;x++,i+=4){
        const A=m[i]/255,S=p[i+3]/255;
        if(!A&&!S)continue;
        let core=rough[i+3]/255;
        const fade=soft[i+3]/255;
        // Feather the exposed lock below the far cheek, away from the lips.
        if(k&&!braid&&x<485&&y>428&&y<550){
          const loose=smooth((485-x)/47)*smooth((y-428)/47)*(1-smooth((y-507)/43));
          core*=1.-loose*smooth((y-479+12*Math.sin(x*.173+y*.091))/61);
        }
        const right=x>551;
        const spread=right?x-695-30*k:429-x;
        const outerLight=smooth((spread-95)/272);
        // Keep the original undercoat and nape. Narrow, feathered underlayers
        // disappear into the new silhouette behind the collar and the ears.
        const falloff=1-smooth((spread-(right?63:29))/(right?133:100));
        const bridge=sat(fade*2.1+.34*falloff*(1.-haze));
        const veil=right?1-smooth((level-435)/201):1-smooth((level-328)/(k?159:133));
        const bleed=braid?1:veil;
        const protect=level<220?1-smooth((level-132)/88):0;
        const F=Math.max(core,protect*falloff,fade*.81*bleed);
        const B=braid?1:bleed*Math.max(bridge,(right||!pony?.83:.29)*falloff*(1-haze*.94));
        const fore=A*F;
        let sp=S*(1-fore);
        if(!sp&&(F>.999||braid))continue;
        const retain=F+(1-F)*(1-S)*B;
        const a=sat(A*retain+sp);
        const rim=.61*haze+.42*outerLight+.066*(1-S);
        if(S){
          if(w){
            const tone=.909+.069*rim+.022*smooth((level-244)/231);
            ink[0]=p[i]*tone;ink[1]=p[i+1]*tone;ink[2]=p[i+2]*(.952+.044*rim);
          }else{
            const v=(p[i]*.30+p[i+1]*.55+p[i+2]*.15)/255;
            const gray=13+14*v+48*v**5+rim*(34+29*v)+16*(1-S);
            ink[0]=gray*1.017;ink[1]=gray*.958;ink[2]=gray*1.126+8;
          }
        }
        const cast=(1-F)*shadow[i+3]/255*(braid?.18:.095);
        for(let c=0;c<3;c++){
          const original=Math.min(255*A,Math.max(0,d[i+c]-bg[c]*(1-A)))*retain*(1-cast);
          d[i+c]=Math.round(sat((original+sp*ink[c]+bg[c]*(1-a))/255)*255);
        }
        m[i]=Math.round(a*255);
      }
    }
    img.putImageData(src,0,0);
    // Flyaways belong to the coverage channel as well as the colour channel.
    const threads=surface(width,rows,true);
    fringe(threads,w,k,style);
    const filaments=threads.getImageData(0,0,width,rows).data;
    for(let i=0;i<filaments.length;i+=4)m[i]+=(255-m[i])*filaments[i+3]/255;
    mask.putImageData(matte,0,0);img.drawImage(threads.canvas,0,0);
    return img;
  }

  // One shoe in local ankle coordinates, with separate sole, stiletto, instep
  // straps, piping and a cut-glass star. Rotate about the ankle with the tibia.
  function pump(g,white){
    const ramp=(x,y,u,v,stops)=>{
      const r=g.createLinearGradient(x,y,u,v);
      stops.forEach((c,i)=>r.addColorStop(i/(stops.length-1),c));return r;
    };
    const edge=white?'#817caa':'#1e192b';
    const strip=white?'#fff7f2':'#d6b997';
    const metal=ramp(787,1227,852,1300,white?['#70628d','#fffbf7','#9687a5','#fff1d6']:['#6a4734','#f7dbad','#b17c53','#f6d598']);
    const satin=ramp(847,1252,793,1320,white?['#8882b1','#c5c4e4','#f5f1ff','#ccc4eb','#827da4']:['#1d1828','#393049','#695c79','#372e46','#171324']);
    const sole=ramp(793,1210,934,1367,white?['#8c82b5','#dbd4f3','#a193bd','#f8edff']:['#372438','#171324','#443347','#201b30']);
    const heel=ramp(803,1192,820,1218,white?['#625b8d','#f5f1ff','#ccc7ee','#7d759e']:['#201e2a','#655875','#40354d','#1b1728']);
    const draw=(p,fill,stroke=edge,size=1.9)=>{
      const v=path(p);
      if(fill){g.fillStyle=fill;g.fill(v)}
      if(stroke){g.lineWidth=size;g.strokeStyle=stroke;g.stroke(v)}
    };
    g.lineJoin='round';g.lineCap='round';
    // The heel touches the same ground plane as the forefoot. Its last
    // section is normal to the forefoot-to-tip line in this local projection.
    draw('M774 1220 C792 1214 800 1206 828 1190 L832 1198 C811 1211 807 1223 813 1235 L794 1233Z',heel,edge,1.7);
    draw('M781 1219 Q800 1210 828 1193',null,metal,1.85);
    draw('M824 1191 L830 1187 Q834 1189 836 1197 L830 1200Z',sole,edge,1.3);
    draw('M825 1192 L829 1198',null,metal,1.5);
    draw('M747 1238 Q781 1193 815 1226 C841 1251 843 1270 890 1291 Q943 1318 950 1387 L944 1397 904 1388Z',sole);
    draw('M785 1216 C838 1215 818 1262 892 1296 Q941 1318 947 1389',null,metal,2.5);
    draw('M783 1219 Q810 1217 825 1244 Q806 1227 783 1224Z',white?'#66517d33':'#130b2261',null);
    draw('M724 1255 Q759 1219 781 1222 Q810 1223 826 1261 Q858 1301 884 1301 Q933 1311 947 1385 Q951 1408 915 1396 C871 1371 857 1347 804 1340 Q850 1311 793 1279 Q760 1265 724 1255Z',satin);
    draw('M733 1252 Q766 1225 781 1229 Q806 1232 822 1266 M823 1341 Q895 1347 939 1390',null,metal,2.2);
    draw('M877 1302 C854 1320 849 1335 858 1357 M887 1304 Q855 1323 865 1361',null,strip,1.55);
    draw('M740 1248 C765 1248 765 1306 742 1328 L730 1325 Q765 1284 727 1252Z',satin);
    draw('M748 1328 Q825 1314 828 1265 L820 1253 Q813 1305 738 1319Z',satin);
    draw('M755 1327 Q798 1332 818 1345 L823 1337 Q799 1321 753 1318Z',satin);
    draw('M739 1253 Q767 1287 735 1326 M754 1321 Q819 1300 823 1260',null,strip,1.85);
    draw('M804 1286 816 1292 830 1288 826 1301 833 1314 817 1311 806 1316 808 1301Z',metal,edge,1.1);
    draw('M813 1295 826 1305 816 1311 809 1301Z',white?'#9084d5':'#936cae',strip,1.1);
    draw('M817 1297 820 1303 815 1302Z','#fff',null);
    draw('M897 1309 Q931 1317 942 1378 Q927 1337 895 1327Z',ramp(892,1307,934,1362,['#ffffff00','#ffffff3f','#fff8ff00']),null);
    draw('M769 1226 Q793 1216 815 1246 Q794 1228 769 1232Z','#fbf6ff35',null);
    draw('M887 1368 Q932 1400 943 1387',null,white?'#f8f2ffa5':'#a090b16e',1.35);
    for(let i=0;i<6;i++){
      g.beginPath();g.arc(879-14*Math.sin(i*.31),1310+i*8,1.56,0,Math.PI*2);
      g.fillStyle=strip;g.fill();
    }
  }
  function highheels(image,mask,entry){
    const [k,w]=entry.flags;
    const tint=surface(604,408,true);tint.translate(-482,-1040);
    if(k){
      // Match the rigid foot at the end of the shin arc. The counter
      // disappears under the existing lace instead of growing a second buckle.
      tint.save();
      tint.clip(path('M826 1274 Q861 1253 879 1214 Q906 1246 955 1266 L1040 1252 V1327 Q935 1321 829 1320 Z'));
      tint.translate(868,1276);tint.rotate(-.475);tint.translate(-824,-1297);
      pump(tint,w);
      tint.restore();
    }else{
      // The receding foot sits just behind the lace. Keep a small air gap
      // between the far toe and the near counter throughout the lift.
      tint.save();tint.clip(path('M564 1102 Q616 1109 690 1075 L765 1055 L798 1218 742 1226 567 1187Z'));
      tint.translate(620,1131);tint.rotate(-.018);tint.scale(.685,.779);tint.translate(-750,-1290);
      pump(tint,w);tint.restore();
      pump(tint,w);
    }
    image.drawImage(tint.canvas,482,1040);
    const ink=tint.getImageData(0,0,604,408).data,m=mask.getImageData(482,1040,604,408);
    for(let j=0;j<ink.length;j+=4){
      m.data[j]=Math.max(m.data[j],ink[j+3]);
      if(ink[j+3])m.data[j+1]=Math.max(m.data[j+1],ink[j+3]);
    }
    mask.putImageData(m,482,1040);
  }
  function dress(entry,hair,shoes,sprite){
    const mask=matte(entry.flags[0],entry.mask);
    let image=sprite?hairstyle(entry,hair,sprite,mask):null;
    if(shoes==='heel'){
      if(!image){image=surface();image.drawImage(entry.rgb,0,0)}
      highheels(image,mask,entry);
    }
    return {...entry,mask:mask.canvas,rgb:image?.canvas||entry.rgb};
  }
  if(typeof document==='undefined'){
    async function decode(url){
      const begin=url.indexOf(',')+1;
      const encoded=url.slice(begin);
      let bytes;
      if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(encoded);
      else{
        const raw=atob(encoded);
        bytes=new Uint8Array(raw.length);
        for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      }
      return createImageBitmap(new Blob([bytes],{type:url.slice(5,url.indexOf(';'))}));
    }
    root.onmessage=async({data})=>{
      try{
        const {job,urls}=data;
        const frames=await Promise.all(urls.map(decode));
        if(!job){root.postMessage(frames,frames);return;}
        const [base,matte,part]=frames;
        const prepared=dress({rgb:base,mask:matte,flags:job.flags},job.hair,job.shoes,part);
        const rgb=prepared.rgb===base?base:prepared.rgb.transferToImageBitmap();
        const mask=prepared.mask.transferToImageBitmap();
        root.postMessage({rgb,mask},[rgb,mask]);
      }catch(error){root.postMessage({error:String(error)})}
    };
    return;
  }
  // Only rasterize an outfit on selection. Keep pixel conversion off the
  // animation thread, including when a future pose is prepared in advance.
  const workerSource='('+wardrobe.toString()+')(self);';
  let background=!!(root.OffscreenCanvas&&root.Worker&&root.createImageBitmap);
  async function prepare(urls,job,decode){
    const fallback=async()=>{
      const frames=await Promise.all(urls.map(decode));
      if(!job)return frames;
      const [rgb,mask,part]=frames;
      return dress({rgb,mask,flags:job.flags},job.hair,job.shoes,part);
    };
    if(!background)return fallback();
    let url,thread,alarm;
    try{
      url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}));
      thread=new Worker(url);
      const task=new Promise((resolve,reject)=>{
        alarm=setTimeout(()=>reject(Error('Accessory timeout')),7000);
        thread.onerror=e=>{e.preventDefault();reject(Error('Accessory renderer unavailable'))};
        thread.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);
      });
      // Send compressed bytes, not decoded DOM images. createImageBitmap on a
      // large HTMLImageElement can synchronously force a decode on the UI thread.
      thread.postMessage({job,urls});
      return await task;
    }catch{
      background=false;
      return fallback();
    }finally{
      clearTimeout(alarm);thread?.terminate();if(url)URL.revokeObjectURL(url);
    }
  }
  root.MistWardrobe={prepare,get offThread(){return background}};
})(window);
