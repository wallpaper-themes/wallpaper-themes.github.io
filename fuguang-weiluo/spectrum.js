// One transparent 2D canvas. Painter coordinates are independent of devicePixelRatio.
// The host supplies 64 frequency bins in each channel, bass first.
((root)=>{
 'use strict';
 const TAU=2*Math.PI;
 const palettes={
   dust:   ['64557d 8266a7 4d3c72','e9e4ff adbdf4 fffaff'],
   organ:  ['693b45 98612d b73155','fee5c1 d8a367 f28eac'],
   orbit:  ['123d58 976518 017369','ffe6b3 68dddc f3c568'],
   ripple: ['6a2549 964164 b63861','ffe0f3 e2acce f991b2'],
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
   function orbit(){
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
   ({dust,organ,orbit,ripple}[style]||dust)();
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
