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
      'M295 0H775V12L721 22L704 34 Q673 48 642 70L631 74 637 66 619 78 624 70 601 87 Q581 100 559 112 Q535 119 519 115 Q480 106 445 137 L449 130 428 143 431 139 407 149 Q373 149 343 141 L295 158Z':
      'M295 0H795V8L690 22L661 39 Q625 53 606 72 L596 79 600 71 581 84 586 76 562 93 Q539 110 512 121 Q481 112 452 132 L454 125 422 141 Q384 145 352 136 L295 158Z');
  }
  // The outside edge of the compact under-hair follows the nape, shoulder,
  // forearm and waist. All the new tresses are drawn behind this layer.
  function silhouette(knee){
    return path(knee? `
      M0 0H1086V129 L751 112 C725 156 792 246 766 335 C769 398 824 426 778 513
      Q776 473 744 455 C785 505 784 571 761 635 Q755 684 730 699 Q698 784 665 808
      Q723 817 741 853 Q749 881 839 899 L1086 913V1448H0V947 L196 947 Q237 932 280 922
      Q304 900 313 867 Q337 823 373 791 Q396 764 406 693 C373 622 408 577 447 554
      L471 527 Q485 474 461 455 Q404 493 369 502 Q400 486 412 467 Q388 489 347 500
      Q397 458 388 405 Q350 358 340 270 L0 273Z` : `
      M0 0H1086V124 L738 123 C746 153 777 210 744 305 C764 381 808 414 743 472
      Q755 423 707 429 C731 460 737 523 701 568 Q701 597 668 627 L624 682
      Q650 661 686 690 Q728 708 751 766 L1086 790 V1448H0V810 L132 830 Q169 803 241 787
      Q293 709 374 654 L399 598 Q373 546 425 501 Q448 469 474 451 Q480 419 458 397
      Q425 435 381 463 Q409 442 413 417 Q385 440 357 451 C404 408 368 357 360 286 L0 234Z`);
  }
  function matte(knee,m) {
    const layer=surface();layer.drawImage(m,0,0);
    layer.fillStyle='#000';layer.fill(crown(knee));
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
      place(426-14*d,302+22*d,.284,253,614+73*d,361,115,0,512);
      place(669+29*d,245+24*d,-.247,270,665+70*d,149,94,512,512);
    }else if(style==='twin'){
      place(433-10*d,241,-.044,483,598+91*d,261,196,0,1086,true);
      place(714+17*d,183,.007,461-16*d,651+87*d,260,194,0,1086);
    }else if(style==='pony'){
      place(682+34*d,175,-.09,465-32*d,686+98*d,258,195,0,1086);
    }
  }
  function strands(g,white,knee){
    // Fine edge hairs prevent a hard cut at the back of the neck.
    g.save();g.lineCap='round';
    const k=+knee;
    g.strokeStyle=white?'#fffaff':'#c5b6da';
    for(let i=0;i<14;i++){
      g.lineWidth=i%4===0?1.5:.6;g.globalAlpha=.22+.14*Math.sin(i*9.7);
      const r=11*Math.sin(i*.495);
      g.beginPath();g.moveTo(686+22*k+r,200+4*i);
      g.bezierCurveTo(729+r+36*k,272,797+35*k+r,431+48*k,725+r+32*k,464+39*k-2*i);
      g.stroke();
      g.beginPath();g.moveTo(404+r,280+2*i);
      g.bezierCurveTo(352+r,351,426+r,380+60*k,365+r,442+61*k-3*i);
      g.stroke();
    }
    g.restore();
  }
  // Render interchangeable hairstyles to a pair of material channels, once
  // at selection time. Use a transfer curve to match the ink or pearl palette.
  function hairstyle(entry,style,sprite,mask){
    const [k,w]=entry.flags,rows=k?948:832;
    const outer=surface(width,rows,true);
    tresses(outer,sprite,k,style);
    const hair=outer.getImageData(0,0,width,rows),p=hair.data;
    for(let i=0;i<p.length;i+=4){
      if(!p[i+3])continue;
      if(!w){
        const v=Math.min(1,(p[i]*.30+p[i+1]*.55+p[i+2]*.15)/255);
        const gray=7+17*v+67*v**6;
        p[i]=gray*.98;p[i+1]=gray*.93;p[i+2]=gray*1.14+10;
      }else{p[i]*=.973;p[i+1]*=.97;}
    }
    outer.putImageData(hair,0,0);
    const img=surface(width,height,true);
    img.drawImage(entry.rgb,0,0);
    const matte=mask.getImageData(0,0,width,rows),m=matte.data;
    const silhouetteLayer=surface(width,rows,true);
    silhouetteLayer.fillStyle='#fff';silhouetteLayer.fill(silhouette(k));
    const keep=silhouetteLayer.getImageData(0,0,width,rows).data;
    const src=img.getImageData(0,0,width,rows),d=src.data;
    for(let i=0;i<m.length;i+=4){
      const a=m[i]*keep[i+3]/65025;
      d[i+3]=Math.round(a*255);
    }
    const fore=surface(width,rows);
    fore.putImageData(src,0,0);outer.drawImage(fore.canvas,0,0);
    strands(outer,w,k);
    const cut=outer.getImageData(0,0,width,rows).data;
    for(let i=0;i<m.length;i+=4){
      const a=cut[i+3]/255,bg=w?3:Math.min(252,204+Math.floor(i/(4*width))*.095);
      for(let c=0;c<3;c++)d[i+c]=cut[i+c]*a+bg*(1-a);
      m[i]=cut[i+3];d[i+3]=255;
    }
    mask.putImageData(matte,0,0);img.putImageData(src,0,0);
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
    const strip=white?'#fff7f2':'#e6bd89';
    const metal=ramp(787,1227,852,1300,white?['#70628d','#fffbf7','#9687a5','#fff1d6']:['#6a4734','#f7dbad','#b17c53','#f6d598']);
    const satin=ramp(847,1252,793,1320,white?['#8882b1','#c5c4e4','#f5f1ff','#ccc4eb','#827da4']:['#1d1828','#393049','#695c79','#372e46','#171324']);
    const sole=ramp(793,1210,934,1367,white?['#8c82b5','#dbd4f3','#a193bd','#f8edff']:['#372438','#171324','#443347','#201b30']);
    const heel=ramp(811,1181,829,1205,white?['#625b8d','#f5f1ff','#ccc7ee','#7d759e']:['#201e2a','#655875','#40354d','#1b1728']);
    const draw=(p,fill,stroke=edge,size=1.9)=>{
      const v=path(p);
      if(fill){g.fillStyle=fill;g.fill(v)}
      if(stroke){g.lineWidth=size;g.strokeStyle=stroke;g.stroke(v)}
    };
    g.lineJoin='round';g.lineCap='round';
    // The outward-pointing heel is seen above the shoe in this folded pose.
    draw('M766 1224 Q804 1214 852 1155 L860 1162 Q807 1217 817 1240 L802 1258Z',heel);
    draw('M783 1224 Q800 1221 854 1159',null,metal,2.7);
    draw('M848 1157 855 1150 866 1160 859 1168Z',metal,edge,1.2);
    draw('M747 1238 Q781 1193 815 1226 C841 1251 843 1270 890 1291 Q943 1318 950 1387 L944 1397 904 1388Z',sole);
    draw('M785 1216 C838 1215 818 1262 892 1296 Q941 1318 947 1389',null,metal,3.6);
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
    draw('M897 1309 Q931 1317 942 1378 Q927 1337 895 1327Z','#ffffff54',null);
    for(let i=0;i<6;i++){
      g.beginPath();g.arc(879-14*Math.sin(i*.31),1310+i*8,1.56,0,Math.PI*2);
      g.fillStyle=strip;g.fill();
    }
  }
  function highheels(image,mask,entry){
    const [k,w]=entry.flags;
    const tint=surface(604,408,true);tint.translate(-482,-1040);
    if(k){
      // Most of the heel counter is covered by the resting skirt.
      tint.save();
      tint.clip(path('M812 1273 Q864 1244 879 1213 Q906 1246 955 1266 L1050 1252 V1360H812Z'));
      const material=tint.createLinearGradient(900,1243,887,1329);
      const trim=w?'#9c88a5':'#ddbd92',pale=w?'#fffdf9':'#ffdea9';
      (w?['#9893c1','#dfddf9','#f2efff','#a19cc2']:['#211b31','#675776','#40364f','#1c1828']).forEach((c,i)=>material.addColorStop(i/3,c));
      tint.lineCap='round';tint.lineJoin='round';
      function ink(d,color,weight=2,fill){
        const v=path(d);
        if(fill){tint.fillStyle=fill;tint.fill(v)}
        tint.strokeStyle=color;tint.lineWidth=weight;tint.stroke(v);
      }
      ink('M823 1239 Q853 1267 843 1319 C913 1324 942 1321 1005 1324 Q1034 1322 1017 1304 C991 1272 951 1259 915 1244 L877 1207Z',w?'#8379a0':'#1a1425',2.3,material);
      ink('M849 1317 Q942 1315 1008 1320 Q1022 1320 1018 1311 M872 1234 Q913 1273 953 1268 Q987 1272 1011 1304',trim,2.45);
      ink('M860 1241 Q919 1277 925 1316 M909 1247 Q907 1285 861 1317',w?'#a598bf':'#23172c',11);
      ink('M860 1241 Q919 1277 925 1316 M909 1247 Q907 1285 861 1317',pale,2);
      ink('M895 1266L902 1276 915 1278 905 1287 907 1300 895 1294 884 1300 885 1287 876 1278 889 1276Z',trim,2,pale);
      ink('M895 1274L902 1284 895 1293 889 1284Z',trim,1,'#987ba9');
      ink('M957 1270Q931 1286 939 1317M964 1274Q939 1288 946 1317',pale,1.5);
      tint.restore();
    }else{
      tint.save();tint.clip(path('M564 1099Q613 1097 766 1059L797 1207 744 1226 567 1187Z'));
      tint.translate(625,1134);tint.rotate(-.012);tint.scale(.72,.82);tint.translate(-750,-1290);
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
