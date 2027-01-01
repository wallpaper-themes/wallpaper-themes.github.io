/* 2D compatibility skin for machines on which WebGL is unavailable. */
((root)=>{
  'use strict';
  const W=1086,H=1448,rig=root.FloatingRig;
  function layer(w,h){
    const surface=document.createElement('canvas');
    surface.width=w;surface.height=h;return surface.getContext('2d');
  }
  function ears(g,image,k,angles){
    if(Math.abs(angles[0])+Math.abs(angles[1])<.002){g.drawImage(image,0,0);return}
    g.drawImage(image,0,220,W,H-220,0,220,W,H-220);
    g.drawImage(image,0,0,300,220,0,0,300,220);
    g.drawImage(image,780,0,W-780,220,780,0,W-780,220);
    g.drawImage(image,462,0,115,220,462,0,115,220);
    for(let side=0;side<2;side++){
      const x=side?511:300,w=side?269:211;
      const rootY=side?137:212;
      const shear=-angles[side]*.79;
      g.save();g.translate(-shear*rootY,0);g.transform(1,0,shear,1,0,0);
      g.drawImage(image,x,0,w,rootY,x,0,w,rootY);g.restore();
      g.drawImage(image,x,rootY,w,220-rootY,x,rootY,w,220-rootY);
    }
  }
  const split=new WeakMap();
  function parts(figure){
    if(split.has(figure))return split.get(figure);
    const mask=rig.joints().getContext('2d').getImageData(0,0,W,548).data;
    const base=layer(W,H);base.drawImage(figure,0,0);
    const solids=base.getImageData(0,900,W,548);
    const out=[base.canvas];
    for(const near of [false,true]){
      const limb=layer(W,548),pixels=limb.createImageData(W,548);
      pixels.data.set(solids.data);
      for(let i=0;i<mask.length;i+=4){
        const x=(i/4)%W,y=Math.floor(i/4/W);
        const toe=x>761&&y>240&&y<325;
        pixels.data[i+3]*=toe?+near:mask[i+(near?0:1)]/255;
      }
      limb.putImageData(pixels,0,0);out.push(limb.canvas);
      base.save();base.globalCompositeOperation='destination-out';base.drawImage(limb.canvas,0,900);base.restore();
    }
    split.set(figure,out);
    return out;
  }
  // A small bounding box per triangle lets Canvas skip most of each texture.
  const cells=[];
  for(let i=0;i<rig.index.length;i+=3){
    const indices=Array.from(rig.index.subarray(i,i+3));
    const uv=indices.map(j=>root.FloatingMesh.pins[j]);
    if(uv.some(p=>Math.abs(p[0])>2000))continue;
    cells.push({indices,uv});
  }
  function skin(g,tex,data,slot){
    for(const {indices,uv} of cells){
      const [i,j,l]=indices;
      const x0=(data[i*6]+1)*543,y0=(1-data[i*6+1])*724-1.448;
      const x1=(data[j*6]+1)*543,y1=(1-data[j*6+1])*724-1.448;
      const x2=(data[l*6]+1)*543,y2=(1-data[l*6+1])*724-1.448;
      const u=uv[0][slot],v=uv[0][slot+1];
      const a=uv[1][slot]-u,b=uv[1][slot+1]-v,c=uv[2][slot]-u,d=uv[2][slot+1]-v;
      const det=a*d-b*c;
      const xx=((x1-x0)*d-(x2-x0)*b)/det,xy=((y1-y0)*d-(y2-y0)*b)/det;
      const yx=((x2-x0)*a-(x1-x0)*c)/det,yy=((y2-y0)*a-(y1-y0)*c)/det;
      const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3;
      g.save();g.beginPath();
      for(const [x,y] of [[x0,y0],[x1,y1],[x2,y2]]){
        const r=1.8/Math.max(1,Math.hypot(x-cx,y-cy));
        g.lineTo(x+(x-cx)*r,y+(y-cy)*r);
      }
      g.closePath();g.clip();
      g.transform(xx,xy,yx,yy,x0-u*xx-v*yx,y0-u*xy-v*yy);
      const x=u+Math.min(0,a,c)-4,y=v+Math.min(0,b,d)-4;
      const w=Math.max(0,a,c)-Math.min(0,a,c)+8,h=Math.max(0,b,d)-Math.min(0,b,d)+8;
      g.drawImage(tex,x,y,w,h,x,y,w,h);g.restore();
    }
  }
  let temp,portrait,blend;
  function animate(ctx,f,air,rest,k,details,left,top,h){
    const {vertices,near,far}=rig.frame(k);
    if(!temp){
      temp=layer(W,H);portrait=layer(W,H);blend=layer(W,H);
    }
    const tex=parts(air.tex);
    const weight=(from,to)=>{
      const t=Math.min(1,Math.max(0,(k-from)/(to-from)));
      return t*t*(3-2*t);
    };
    const coverage=[[0,weight(.30,.48)],[.27,weight(.31,.49)],[.49,weight(.40,.65)],
      [.65,weight(.53,.74)],[.77,weight(.61,.79)],[.84,weight(.784,.925)],[1,weight(.784,.925)]];
    blend.clearRect(0,0,W,H);
    const turn=(img,pivot,x,y)=>{
      const near=x===312;
      const ax=near?512:482,ay=near?92:30;
      const flex=-(near?.475:.328)*weight(.058,.778)-pivot[2];
      portrait.save();
      portrait.translate(pivot[0],pivot[1]);portrait.rotate(pivot[2]);
      // The two stencil regions share one boundary in shin space, so the
      // buckle rotates rigidly instead of stretching into the landing pose.
      const join=(ax-72)*pivot[3];
      portrait.save();portrait.beginPath();portrait.rect(-540,-500,540+join+.8,1170);
      portrait.clip();portrait.scale(pivot[3],1);portrait.drawImage(img,-x,900-y);portrait.restore();
      portrait.beginPath();portrait.rect(join-.8,-500,736,1170);portrait.clip();
      portrait.translate(ax*pivot[3],ay);portrait.rotate(flex);
      portrait.drawImage(img,-x-ax,900-y-ay);portrait.restore();
    };
    for(const [source,slot] of [[air,0],[rest,2]]){
      if((slot===0&&k>=.93)||(slot===2&&k<=.30))continue;
      portrait.clearRect(0,0,W,H);
      if(slot===0){
        // Restore the small regions of stocking revealed under the moving hem.
        portrait.save();portrait.globalAlpha=Math.min(1,k*16);
        portrait.lineCap='round';portrait.lineWidth=74;
        portrait.strokeStyle=air.entry.flags[1]?'#aea8cf':'#302b3c';
        portrait.beginPath();portrait.moveTo(far[0]+350,far[1]+5);
        portrait.lineTo(far[0]+42,far[1]);portrait.lineTo(far[0]+110,far[1]-128);
        portrait.stroke();portrait.restore();
        turn(tex[1],far,175,1104);turn(tex[2],near,312,1205);
      }
      temp.clearRect(0,0,W,H);
      ears(temp,slot===0?tex[0]:source.tex,source.entry.flags[0],f.ears);
      details(f,source.entry,left,top,h,temp);
      if(slot===2&&k>.65){
        const grounded=weight(.62,.797);
        for(let i=0;i<vertices.length;i+=6){
          const v=vertices[i+5],w=grounded*Math.max(0,Math.min(1,(v-.685)/.195));
          vertices[i]+=(vertices[i+4]*2-1-vertices[i])*w;
          vertices[i+1]+=(1-2*v-vertices[i+1])*w;
        }
      }
      skin(portrait,temp.canvas,vertices,slot);
      if(k>.30&&k<.93){
        const wash=portrait.createLinearGradient(0,0,0,H);
        for(const [f,amt] of coverage)wash.addColorStop(f,`rgba(0,0,0,${slot?amt:1-amt})`);
        portrait.save();portrait.globalCompositeOperation='destination-in';
        portrait.fillStyle=wash;portrait.fillRect(0,0,W,H);portrait.restore();
      }
      blend.save();blend.globalCompositeOperation='lighter';
      blend.drawImage(portrait.canvas,0,0);blend.restore();
    }
    ctx.drawImage(blend.canvas,left,top,h*.75,h);
  }
  root.MistCompat={animate,ears};
})(window);
