// One transparent 2D canvas. Painter coordinates are independent of devicePixelRatio.
// The host supplies 64 frequency bins in each channel, bass first.
((root)=>{
 'use strict';
 const TAU=2*Math.PI;
 const palettes={
   dust:   ['64557d 8266a7 4d3c72','e9e4ff adbdf4 fffaff'],
   organ:  ['693b45 98612d b73155','fee5c1 d8a367 f28eac'],
   blades: ['342668 64529d 087b92','d6ccff 93c3ff a2fffb'],
   lyre:   ['594137 9b6727 9e3240','fff2ca eab577 ffa493'],
   orbit:  ['123d58 976518 017369','ffe6b3 68dddc f3c568'],
   ripple: ['6a2549 964164 b63861','ffe0f3 e2acce f991b2'],
   wings:  ['653421 995327 8a233d','fff4cb f0ae61 ff8073'],
   souls:  ['2c2858 5b4793 0e6890','9a9dff 70cbff c3fffe']
 };
 function paint(ctx,style,levels,dark,t){
   const w=ctx.canvas.width,h=ctx.canvas.height;
   ctx.clearRect(0,0,w,h);
   const scale=Math.min(w/500,h/206);
   ctx.save();
   ctx.translate(w*.5,h*.5);ctx.scale(scale,scale);ctx.translate(-250,-103);
   ctx.lineJoin='round';ctx.lineCap='round';
   const [ink,gold,gem]=(palettes[style]||palettes.dust)[+dark].split(' ').map(v=>'#'+v);
   const level=(idx,ch=-1)=>{
     const n=Math.min(63,Math.max(0,idx)),a=Math.floor(n),b=Math.min(a+1,63);
     const x=ch===1?64:0;
     let v=levels[a+x]+(levels[b+x]-levels[a+x])*(n-a);
     if(ch<0)v=(v+levels[a+64]+(levels[b+64]-levels[a+64])*(n-a))*.5;
     return v;
   };
   let peak=0,energy=0,bass=0;
   for(let i=0;i<64;i++){
      const a=level(i);
      peak=Math.max(peak,a);energy+=a/64;if(i<8)bass+=a/8;
   }
   const presence=Math.min(1,peak*6),a=presence*(dark?.96:.92);
   if(a<.001){ctx.restore();return;}
   const begin=(color,alpha=1,width=1.5)=>{
     ctx.globalAlpha=Math.min(1,a*alpha);ctx.lineWidth=width;
     ctx.strokeStyle=ctx.fillStyle=color;ctx.beginPath();
   };
   const line=(x1,y1,x2,y2,c=gold,alpha=1,b=1.5)=>{
     begin(c,alpha,b);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
   };
   const dot=(x,y,r,c=gem,alpha=1)=>{
     begin(c,alpha);ctx.arc(x,y,r,0,TAU);ctx.fill();
   };
   const ray=(x,y,r,c=gem,opacity=1)=>{
     begin(c,opacity);ctx.moveTo(x-r,y);ctx.quadraticCurveTo(x,y-.7,x,y-r*1.6);
     ctx.quadraticCurveTo(x+.9,y,x+r,y);ctx.quadraticCurveTo(x,y+.7,x,y+r*1.6);
     ctx.quadraticCurveTo(x-.9,y,x-r,y);ctx.fill();
   };
   const ring=(x,y,r,c=gold,opacity=.7,b=1.5)=>{
     begin(c,opacity,b);ctx.arc(x,y,r,0,TAU);ctx.stroke();
   };
   const diamond=(x,y,r,color=gold,alpha=1)=>{
     begin(color,alpha);ctx.moveTo(x,y-r*1.42);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*1.42);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();
   };
   function sides(n,draw){
     for(let sign=-1;sign<=1;sign+=2){
       ctx.save();ctx.translate(250,0);ctx.scale(sign,1);
       for(let i=0;i<n;i++)draw(i,i/Math.max(1,n-1),level(63*i/Math.max(1,n-1),+(sign>0)),sign);
       ctx.restore();
     }
   }
   function dust(){
     begin(ink,.96);
     for(let i=0;i<48;i++){
       const f=i/47,y=205*(.76-.297*Math.cos((f-.2)*2.8)),x=14+471*f;
       const n=Math.round(1+level(63*f)*16);
       for(let j=0;j<n;j++){
         ctx.moveTo(x+1.63,y-j*4.57);ctx.arc(x,y-j*4.57,1.63,0,TAU);
       }
     }
     ctx.fill();
   }
   function organ(){
     sides(22,(i,f,z)=>{
       const x=5.25+10.5*i,bottom=164-12*Math.cos(f*Math.PI);
       const core=Math.pow(1-f,.84)*.48+.16+.13*Math.cos(f*4*Math.PI);
       const y=bottom-11-(.68+core)*z*85-37*core;
       const roof=Math.max(11,y);
       begin(i%4===0?gem:gold,.19+.56*z);
       ctx.moveTo(x-3.6,bottom);ctx.lineTo(x-3.6,roof+6);ctx.lineTo(x,roof);ctx.lineTo(x+3.6,roof+6);ctx.lineTo(x+3.6,bottom);ctx.closePath();ctx.fill();
       line(x-3,roof+6,x-3,bottom,ink,.92,1.5);
       line(x+2,roof+10,x+2,bottom-3,gold,.86,.85);
       line(x-3,bottom-7,x+3,bottom-7,ink,.9,.92);
       if(i%4===0){diamond(x,roof-6,2.9,gem);ray(x,roof-10,2.85+z*1.7,ink)}
       else dot(x,roof-3,1.35,ink);
       line(x,bottom+5,x,bottom+6+z*11,gold,.56,2);
     });
     begin(gold,.85,1.48);
     ctx.moveTo(10,179);ctx.bezierCurveTo(135,181,143,154,250,154);ctx.bezierCurveTo(357,154,365,181,490,179);ctx.stroke();
     diamond(250,166,7);diamond(250,166,4,ink);
     line(181,169,235,166,gold,.78);line(265,166,319,169,gold,.78);
     ray(250,185,6+3*bass,gem);
   }
   function blades(){
     sides(14,(i,f,z)=>{
       const x=17+f*211,base=161-35*f*f;
       ctx.save();ctx.translate(x,base);ctx.rotate(.04+f*.48);
       const len=29+z*(82-20*f)+12*Math.cos(f*5);
       begin(ink,.91,1.3);
       ctx.moveTo(0,-len);ctx.lineTo(3.7,-len+15);ctx.lineTo(2,0);ctx.lineTo(-2,0);ctx.lineTo(-3.7,-len+15);ctx.closePath();ctx.stroke();
       begin(gold,.45+.55*z);ctx.moveTo(0,-len);ctx.lineTo(3,-len+15);ctx.lineTo(1,-2);ctx.lineTo(0,0);ctx.fill();
       line(-5.4,1,5.4,1,ink,.97,2.2);line(0,2,0,11,gold,.98,2);diamond(0,13,1.9,gem);
       if(z>.15)ray(0,-len-4,2.5+3*z,gem,z*.98);
       ctx.restore();
     });
     const len=54+87*bass;
     begin(gem,.89);ctx.moveTo(250,160-len);ctx.lineTo(256,160-len+20);ctx.lineTo(253,160);
     ctx.lineTo(247,160);ctx.lineTo(244,160-len+20);ctx.closePath();ctx.fill();
     line(250,164-len,250,182,ink,.93,2.4);line(237,158,263,158,gold,1,3.2);
     diamond(250,182,4.5,gem);ray(250,158-len,6,ink);
     begin(gold,.65);ctx.moveTo(13,137);ctx.quadraticCurveTo(250,232,487,137);ctx.stroke();
   }
   function lyre(){
     for(let i=0;i<35;i++){
       const f=i/34,x=79+342*f,z=level(63*f),v=Math.sin(t*5+9*f);
       const top=25+15*Math.sin(f*Math.PI*2.3)+35*f,base=160+17*Math.sin(f*Math.PI);
       const y=base-(base-top)*(.13+.84*z);
       begin(gold,.49,1);ctx.moveTo(x,top);ctx.quadraticCurveTo(x+z*v*9,(base+top)/2,x,base);ctx.stroke();
       line(x,base,x+z*v*2,y,ink,.66+.22*z,2.7);diamond(x,top,1.95,gold);
       if(i%4===1)ray(x+z*v*2,y,3.8+3*z,gem);else dot(x+z*v*2,y,2.14,gem);
     }
     begin(ink,.98,3.6);
     ctx.moveTo(78,24);for(let i=0;i<=34;i++){const f=i/34;ctx.lineTo(79+342*f,25+15*Math.sin(f*Math.PI*2.3)+35*f)}
     ctx.bezierCurveTo(480,86,449,31,421,49);ctx.bezierCurveTo(471,54,448,146,422,159);
     ctx.quadraticCurveTo(250,195,78,160);ctx.bezierCurveTo(57,145,34,0,80,14);ctx.bezierCurveTo(108,21,78,45,72,29);ctx.stroke();
     begin(gold,.93,2);ctx.moveTo(59,28);ctx.bezierCurveTo(25,4,14,124,75,164);
     ctx.quadraticCurveTo(250,207,426,165);ctx.bezierCurveTo(460,145,479,94,456,56);ctx.stroke();
     diamond(250,183,5,ink);ray(250,182,4+energy*4,gem);
   }   function orbit(){
     const arc=.13*Math.sin(t*.48),inner=42+9*bass;
     ring(250,103,inner,gold,.85);ring(250,103,inner-5,ink,.7,1);
     for(let j=0;j<8;j++){
       ctx.save();ctx.translate(250,103);ctx.rotate(j*TAU/8+arc);
       begin(ink,.72,1.3);
       ctx.moveTo(0,-inner+3);ctx.quadraticCurveTo(-23,-28,0,-18);ctx.quadraticCurveTo(23,-28,0,-inner+3);ctx.stroke();
       diamond(0,-inner+9,3.5,gem);ctx.restore();
     }
     for(let i=0;i<72;i++){
       const f=i/72,angle=TAU*f+arc,z=level(Math.abs(i-36)*63/36,i<36?0:1);
       const cos=Math.cos(angle),sin=Math.sin(angle),r=inner+5+(37*z);
       line(250+cos*(inner+2),103+sin*(inner+2),250+cos*r,103+sin*r,i%3?gold:ink,.89,2.45);
       if(i%3===0)dot(250+cos*(r+4),103+sin*(r+4),1.86,gem);
     }
     begin(gem,.96);
     ctx.arc(251,103,14,.35*Math.PI,1.65*Math.PI);
     ctx.quadraticCurveTo(235,102,258,115);ctx.fill();
     ray(257,101,4.6+1.4*bass,ink);
     sides(19,(i,f,z)=>{
       const x=100+7.6*i,y=103,r=2+(1-f)*z*33;
       line(x,y-r,x,y+r,ink,.72,1.4);
       if(i%4===2){diamond(x,y,3+3*z,gem);dot(x,y-r-4,1.9,gold);dot(x,y+r+4,1.9,gold)}
     });
   }
   function ripple(){
     // Nested splines follow the left channel, the mix and the right channel.
     for(let layer=0;layer<5;layer++){
       const off=layer-2;
       begin([gold,gem,ink,gem,gold][layer],off===0?.98:.42+energy*.46,off===0?2.75:1.45);
       ctx.moveTo(10,107+off*6);
       let lastX=10,lastY=107+off*6;
       for(let i=0;i<65;i++){
         const f=i/64,z=level(63*f,off===0?-1:off<0?0:1),x=10+480*f;
         const weight=Math.sin(Math.PI*f);
         const y=107+off*6+weight*(Math.sin(14.4*f-t*1.3+off*.45)*z*63+Math.sin(6.7*f+t*.56+off*.91)*16);
         ctx.quadraticCurveTo(lastX,lastY,(lastX+x)*.5,(lastY+y)*.5);
         lastX=x;lastY=y;
       }
       ctx.lineTo(lastX,lastY);ctx.stroke();
     }
     for(let i=0;i<45;i++){
       const x=18+10.55*i,z=level(63*i/44);
       const y=103+(i%2?1:-1)*(36*z+23+29*Math.sin(.37*t+2.52*i));
       if(!(i%5))ray(x,y,2+3*z,gem);else dot(x,y,1.25+z,gold,.8);
     }
     ray(12,106,6);ray(488,106,6);
   }
   function wings(){
     sides(22,(i,f,z)=>{
       const x=24+(1-f)*36,y=116+38*f,ex=230-170*f+z*19;
       const ey=102+67*f-.21*(ex-25)-z*(46-f*25);
       begin(i%3===0?gem:gold,.32+.52*z,1.5);
       ctx.moveTo(x,y);ctx.quadraticCurveTo(.55*ex+x*.46,y-27,ex,ey);
       ctx.quadraticCurveTo(.8*ex+x*.2,ey+34,x+6,y+5);ctx.closePath();ctx.fill();
       begin(ink,.93,1.45);ctx.moveTo(x,y);ctx.quadraticCurveTo(.55*ex+x*.46,y-27,ex,ey);ctx.stroke();
       if(i%4===0)dot(ex,ey,2.4,ink);
     });
     sides(1,()=>{begin(ink,.9,2.4);ctx.moveTo(0,81);ctx.lineTo(32,96);ctx.quadraticCurveTo(32,137,0,162);ctx.stroke()});
     diamond(250,114,17+6*bass,gold);diamond(250,114,13+6*bass,ink);diamond(250,114,8+5*bass,gem);
     ray(250,72,5+5*bass,gem);ray(250,172,3+4*energy,gold);
   }
   function souls(){
     const base=i=>163+11*Math.sin(5.2*i/36+t*.69);
     for(let i=0;i<37;i++){
       const f=i/36,z=level(63*f),x=24+452*f,y=base(i);
       const size=13+(99*z+29*Math.sin(f*Math.PI))*(.86+.14*Math.sin(t*2.8+i*9.3));
       const curl=9*Math.sin(t*1.67+i*.59)+6*Math.sin(i*1.94-t*2.4),tendril=10+z*4;
       const gradient=ctx.createLinearGradient(x,y-size,x,y+3);
       gradient.addColorStop(0,gem);gradient.addColorStop(.52,gold);gradient.addColorStop(1,ink);
       begin(gradient,.44+z*.49);
       ctx.moveTo(x-tendril,y);
       ctx.bezierCurveTo(x-13+curl,y-.29*size,x-3+curl*1.7,y-.51*size,x-curl,y-size);
       ctx.bezierCurveTo(x+9-curl,y-.57*size,x+16+curl,y-.45*size,x+tendril,y);
       ctx.quadraticCurveTo(x,y+7,x-tendril,y);ctx.fill();
       begin(gem,.92,1.55);
       ctx.moveTo(x,y-1);ctx.bezierCurveTo(x-8+curl,y-.28*size,x+curl,y-.44*size,x-curl,y-.90*size);ctx.stroke();
       if(i%3===1)ray(x-curl,y-size-7,1.6+z*2.6,gem);else dot(x-curl,y-size-5,1.45,ink);
       line(x,y+7,x,y+9+z*8,gem,.68,1.4);
     }
   }
   ({dust,organ,blades,lyre,orbit,ripple,wings,souls}[style]||dust)();
   ctx.restore();
 }
 // A short silent preview, invoked only by the browser demo control.
 function demo(data,elapsed){
   for(let i=0;i<128;i++){
     const f=(i%64)/63,l=i<64?1:-1;
     const pulse=.5+.5*Math.sin(4.2*elapsed+f*7.8+l*.68);
     const wave=.45+.22*Math.cos(17*f-elapsed*2.7)+.13*Math.sin(i*1.8+elapsed*7.2)+.12*Math.sin(5.2*f-elapsed*1.84+l);
     data[i]=Math.max(.03,(1-f*.43)*(.24+pulse*.52+wave*.44)*wave);
   }
   return data;
 }
 root.MistSpectrum={paint,demo};
})(window);
