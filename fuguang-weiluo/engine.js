/* 浮光未落 · 光影之间
   Portrait data is loaded on demand. The same renderer runs
   as a local page and as a Wallpaper Engine web wallpaper. */
(() => {
  'use strict';
  const R=window.PrismResources;
  let canvas=document.getElementById('scene');
  const journey=window.MistJourney.journey();
  const prefs={environment:'clouds',sceneseconds:5,syncFlight:false,haircut:'loose',shadow:'natural',shadowstrength:100,earclick:true,posecycle:false,posemode:'arc',poseseconds:3,pose:'float',theme:'black',shoes:'on',sky:'day',background:'bright',gaze:false,
    glasses:false,dust:true,still:false,quality:3,transition:4,speed:1,hair:1,fog:1,skirt:.7,ears:true,front:true,cloud:1,light:100,warmth:0,pos:62,zoom:96};
  const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h));
  const ease=x=>x*x*(3-2*x);
  const lerp=(a,b,k)=>a+(b-a)*k;
  const keyOf=s=>[s.pose,s.theme,s.shoes].join('-')+(s.haircut==='loose'?'':'-'+s.haircut);
  const metadata=key=>{const [p,t,s]=key.split('-');return [+(p==='kneel'),+(t==='white'),s==='heel'?2:+(s==='on')];};
  const lighting=s=>[+(s.sky==='day'),+(s.sky==='dusk'),+(s.sky==='night'),+(s.background==='dark')];
  function noiseBytes(){
    const data=atob(R.noise), bytes=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
    return bytes;
  }
  function report(mode,message=''){
    canvas.dataset.renderer=mode;
    window.dispatchEvent(new CustomEvent('prism-status',{detail:{mode,message}}));
  }

  function placement(aspect){
    const height=Math.min(.958*prefs.zoom/96,aspect/.795);
    const fit=.38*height/aspect;
    const center=.5+(prefs.pos/100-.5)*(.119/.12)*ease(clamp((aspect-.788)/.797));
    return [clamp(center,fit,1-fit),height*(1-.11*journey.view.wind)];
  }
  // The slow, full-resolution cloud field runs on its own clock. Portrait,
  // reflection, eyes, foreground wisps and point lights use the display clock.
  async function gpuRenderer(gl){
    const asyncLink=gl.getExtension('KHR_parallel_shader_compile');
    function compile(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      return shader;
    }
    async function program(source,vertex=R.vertex){
      const handle=gl.createProgram(), u={handle};
      for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]){
        const s=compile(type,code);gl.attachShader(handle,s);gl.deleteShader(s);
      }
      gl.bindAttribLocation(handle,0,'aPosition');gl.bindAttribLocation(handle,1,'aPose');gl.bindAttribLocation(handle,2,'aType');gl.linkProgram(handle);
      if(asyncLink){
        while(!gl.getProgramParameter(handle,asyncLink.COMPLETION_STATUS_KHR)){
          if(gl.isContextLost())throw Error('Lost WebGL while linking');
          await new Promise(resolve=>setTimeout(resolve,28));
        }
      }
      if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
      gl.useProgram(handle);
      for(const name of 'Resolution Time Motion Hair Fog Dust Glasses Dark Sky Pointer A B Mix Placement Ear Front CloudTime Skirt Grade Phase Rig NearLeg FarLeg Pass Shadow Ears HairStyle'.split(' '))
        u[name]=gl.getUniformLocation(handle,'u'+name);
      ['Image0','Mask0','Image1','Mask1','Noise','Back0','Back1','Pieces'].forEach((name,i)=>{
        const loc=gl.getUniformLocation(handle,'u'+name);
        if(loc!==null)gl.uniform1i(loc,i);
      });
      return u;
    }
    const [cloud,scene,glass]=await Promise.all([program(R.cloud),program(R.fragment),program(R.glassFragment,R.glassVertex)]);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    const screen=gl.createBuffer(), mesh=gl.createBuffer(), cells=gl.createBuffer();
    const rig=window.FloatingRig;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cells);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,rig.index,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,screen);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    function tex(unit,img=null,width=0,height=0,noise=false){
      const texture=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,noise?gl.REPEAT:gl.CLAMP_TO_EDGE);
      if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,noise?noiseBytes():null);
      return texture;
    }
    tex(4,null,512,512,true);
    // Prepare the occlusion map alongside the existing noise texture. A first
    // click should not have to create a Canvas or read its pixels synchronously.
    tex(7,rig.joints());
    let warmed=false,glassBuffer=null,pointCount=0;
    function drawDebris(f,w,h){
      const {ash,depth}=f.room;
      if(ash<=0||ash>=1||depth<.45)return;
      gl.useProgram(glass.handle);
      if(!glassBuffer){
        const chips=window.MistJourney.chips();
        pointCount=chips.length/8;
        glassBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,glassBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,chips,gl.STATIC_DRAW);
      }else gl.bindBuffer(gl.ARRAY_BUFFER,glassBuffer);
      gl.uniform2f(glass.Resolution,w,h);
      gl.uniform1f(glass.Dark,f.sky[3]);
      gl.uniform4fv(glass.Pass,f.room.values);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,32,0);
      gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,8);
      gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,32,24);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
      gl.drawArrays(gl.TRIANGLES,0,pointCount);
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(1);
      gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.useProgram(cloud.handle);
    }
    function drawRig(k,u,center,height,aspect){
      const frame=rig.frame(k,center,height,aspect,journey.view.wind);
      gl.uniform4fv(u.FarLeg,frame.far);gl.uniform4fv(u.NearLeg,frame.near);
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
      gl.bufferData(gl.ARRAY_BUFFER,frame.vertices,gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);
      gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);
      gl.drawElements(gl.TRIANGLES,rig.index.length,gl.UNSIGNED_SHORT,0);
      gl.disableVertexAttribArray(1);
      gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    }
    const active=new Map(), slots=['',''], fbo=gl.createFramebuffer();
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const maxScreen=Array.from(gl.getParameter(gl.MAX_VIEWPORT_DIMS),n=>Math.min(n,maxSize));
    function bind(entry,slot){
      if(slots[slot]===entry.key&&active.has(entry.key))return;
      const start=slot*2;
      if(!active.has(entry.key)){
        active.set(entry.key,[tex(start,entry.rgb),tex(start+1,entry.mask)]);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Portrait upload failed');
      }else active.get(entry.key).forEach((texture,i)=>{
        gl.activeTexture(gl.TEXTURE0+start+i);gl.bindTexture(gl.TEXTURE_2D,texture);
      });
      slots[slot]=entry.key;
    }
    const building=[];
    // Reuse the four colour/mask units in the sky pass: this also works on
    // WebGL 1 devices with exactly eight fragment texture units.
    function useHall(ash){
      const data=ash>0?[hall[0],ruins[0],hall[1],ruins[1]]:[hall[0],null,hall[1]];
      data.forEach((image,i)=>{
        if(!image)return;
        if(!building[i]){
          building[i]=tex(i,image);
          if(gl.getError()!==gl.NO_ERROR)throw Error('Architecture upload failed');
        }else{
          gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,building[i]);
        }
      });
    }
    function restoreActors(){
      for(let i=0;i<4;i++){
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D,active.get(slots[i>>1])[i%2]);
      }
    }
    let layers=[],W=0,H=0,previousKey='',at=-Infinity,step=0,skyDraws=0;
    function atmosphere(f,center,height){
      const {a,b,sky,progress,flow,room}=f;
      const palace=room.depth;
      const sw=canvas.width,sh=canvas.height;
      const native=prefs.quality>=3;
      const scale=native?1:Math.min(1,Math.sqrt((prefs.quality===1?720000:1920000)/(sw*sh)));
      const w=Math.round(sw*scale)||1,h=Math.round(sh*scale)||1;
      // No buffer pair when the scene is stationary or each sample is shown once.
      const buffered=!prefs.still&&prefs.quality!==4&&prefs.cloud>0&&limit>24;
      const paired=buffered&&!room.active;
      const size=buffered?2:1;
      if(w!==W||h!==H||layers.length!==size){
        W=w;H=h;layers.forEach(t=>gl.deleteTexture(t));
        layers=Array.from({length:size},(_,i)=>tex(5+i,null,w,h));
        previousKey='';at=-Infinity;
      }
      const key=paired?[revision,center,sw/sh,a.key,b.key,palace,room.ash].join('/'):
        [revision,center,sw/sh,palace,room.ash,room.backwards,sky[0],sky[1],sky[2],sky[3],lerp(a.flags[0],b.flags[0],progress),lerp(a.flags[1],b.flags[1],progress)].join('/');
      const speed=prefs.speed*prefs.cloud;
      let changed=false;
      function write(texture,t){
        if(!changed){
          if(palace>0)useHall(room.ash);
          gl.useProgram(cloud.handle);
          gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
          gl.viewport(0,0,w,h);
          gl.uniform2f(cloud.Resolution,sw,sh);gl.uniform2f(cloud.Placement,center,height);
          gl.uniform3fv(cloud.A,a.flags);gl.uniform3fv(cloud.B,b.flags);
          changed=true;
        }
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
        if(!previousKey && gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cloud texture unavailable');
        const ahead=paired?(t-flow)/speed:0;
        const k=ahead&&colorTime<1?ease(clamp(colorTime+ahead/colorSpan)):0;
        const light=ahead&&colorTime<1?from.map((v,i)=>lerp(v,to[i],k)):sky;
        gl.uniform3f(cloud.Sky,light[0],light[1],light[2]);gl.uniform1f(cloud.Dark,light[3]);
        gl.uniform1f(cloud.Mix,inbound&&ahead?ease(clamp(blend+advance()*ahead)):progress);
        gl.uniform1f(cloud.CloudTime,t);
        gl.uniform4fv(cloud.Pass,room.values);
        gl.uniform1f(cloud.Dust,+prefs.dust);
        gl.drawArrays(gl.TRIANGLES,0,3);skyDraws++;
        if(palace>0)drawDebris(f,sw,sh);
      }
      // Integrate the light schedule to the next sample. Reversals and
      // changes of target invalidate the prediction before the next draw.
      let phase=0;
      if(!paired || previousKey!==key || flow<at-1e-5 || (step>0 && flow>at+step*2+.001)){
        if(previousKey!==key||Math.abs(at-flow)>.00001)write(layers[0],flow);
        at=flow;step=0;previousKey=key;
      }else if(flow>at+.00001){
        if(step===0){
          step=Math.min(1,speed)/20;
          if(flow-at>=step){at=flow;write(layers[0],at);}
          write(layers[1],at+step);
        }else if(flow>=at+step-.00001){
          at+=step;layers.reverse();write(layers[1],at+step);
        }
        phase=clamp((flow-at)/step);
      }
      if(changed){
        if(palace>0)restoreActors();
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,layers[0]);
        gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,layers[1]||layers[0]);
      }
      return phase;
    }
    return {
      mode:'webgl',maxScreen,
      get stats(){return {skyDraws,skySize:[W,H],buffers:layers.length,portraits:active.size};},
      stage(entry){
        // This method runs in a browser idle callback, between complete draws.
        // Use the second pair of texture units temporarily, then restore it.
        if(paused()||entry.key!==otherPose()||!current||inbound||pending||
          active.size!==1||active.has(entry.key)||!active.has(current.key))return;
        const pair=[tex(2,entry.rgb),tex(3,entry.mask)];
        if(gl.getError()===gl.NO_ERROR)active.set(entry.key,pair);
        else pair.forEach(t=>gl.deleteTexture(t));
        slots[1]='';bind(current,1);
      },
      draw(f){
        const {a,b,t,pointer,sky,progress,glasses}=f;
        const standby=a===b?otherPose():'';
        for(const [key,textures] of active){
          if(key===a.key||key===b.key||key===standby)continue;
          textures.forEach(h=>gl.deleteTexture(h));active.delete(key);
        }
        const moving=a.flags[0]!==b.flags[0]&&poseMode==='arc';
        const reverse=moving&&a.flags[0]===1;
        const source=reverse?b:a,target=reverse?a:b,k=reverse?1-progress:progress;
        bind(source,0);bind(target,1);
        const w=canvas.width,h=canvas.height;
        const [center,height]=placement(w/h);
        const phase=atmosphere(f,center,height);
        gl.useProgram(scene.handle);
        const u=scene;
        gl.viewport(0,0,w,h);gl.uniform2f(u.Resolution,w,h);
        gl.uniform1f(u.Time,t);gl.uniform1f(u.Motion,1);
        gl.uniform1f(u.Hair,prefs.hair);gl.uniform1f(u.Fog,prefs.fog);
        gl.uniform1f(u.Dust,+prefs.dust);gl.uniform1f(u.Glasses,glasses);
        gl.uniform1f(u.Rig,+moving);gl.uniform1f(u.Mix,k);gl.uniform1f(u.Dark,sky[3]);
        gl.uniform3f(u.Sky,sky[0],sky[1],sky[2]);gl.uniform3fv(u.Pointer,pointer);
        gl.uniform3fv(u.A,source.flags);gl.uniform3fv(u.B,target.flags);
        gl.uniform2f(u.Placement,center,height);
        gl.uniform1f(u.CloudTime,f.flow);gl.uniform1f(u.Phase,phase);
        gl.uniform2fv(u.Ears,f.ears);gl.uniform4fv(u.Pass,f.room.values);
        gl.uniform2f(u.Shadow,shadowIndex(),prefs.shadowstrength*.01);
        gl.uniform1f(u.Skirt,prefs.skirt);gl.uniform1f(u.Front,+prefs.front);
        gl.uniform2f(u.HairStyle,source.style||0,target.style||0);
        const L=prefs.light*.01,K=prefs.warmth*.002;
        gl.uniform3f(u.Grade,L*(1+K),L,L*(1-K));
        if(!warmed){
          gl.viewport(0,0,1,1);drawRig(0,u,center,height,w/h);
          gl.viewport(0,0,w,h);warmed=true;
        }
        if(moving)drawRig(k,u,center,height,w/h);
        else gl.drawArrays(gl.TRIANGLES,0,3);
      }
    };
  }


  function layer(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  }
  // CPU fallback for a disabled, lost or incompatible WebGL context. Decode
  // the matte only on first use, keeping the colour on partially covered hair.
  function cutout(entry){
    if(entry.cut)return entry.cut;
    const w=entry.rgb.width,h=entry.rgb.height;
    const ctx=layer(w,h);ctx.drawImage(entry.mask,0,0);
    const mask=ctx.getImageData(0,0,w,h).data;
    ctx.drawImage(entry.rgb,0,0);
    const src=ctx.getImageData(0,0,w,h), d=src.data;
    for(let i=0;i<d.length;i+=4){
      const a=mask[i]/255;
      if(a>0&&a<1){
        const mat=entry.flags[1]?3:210+44*ease(clamp((i/(4*w*h)-.055)/.351));
        for(let k=i;k<i+3;k++)d[k]=lerp(d[k],clamp((d[k]-mat*(1-a))/Math.max(.056,a),7,255),.85);
      }
      d[i+3]=mask[i];
    }
    ctx.putImageData(src,0,0);
    // Keep the small ankle region on the CPU for the compatibility renderer.
    const lower=4*(990*w);
    entry.pixels=d.slice(lower);
    entry.edge=mask.slice(lower);
    entry.cut=ctx.canvas;
    return entry.cut;
  }
  function flatRenderer(){
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('2D canvas unavailable');
    const noise=noiseBytes(),tile=layer(512,512),pixels=tile.createImageData(512,512);
    for(let i=0;i<noise.length;i+=4){
      const light=1.04*noise[i]+.56*noise[i+1]-.6*noise[i+2];
      const u=light>127?243:66;
      pixels.data.set([u,u+4,u+16,Math.min(100,Math.abs(light-127)*.46)],i);
    }
    tile.putImageData(pixels,0,0);
    const pattern=ctx.createPattern(tile.canvas,'repeat');
    const floor=layer(1086,160);
    function patch(x,y,w,h,color,opacity){
      ctx.save();ctx.translate(x,y);ctx.scale(w,h);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.globalAlpha*=opacity;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    const center=[[255,252,255],[255,227,202],[218,231,255],[97,106,131],[128,75,86],[47,63,111]];
    const edge=[[167,176,201],[143,106,147],[93,121,181],[24,28,43],[38,21,41],[7,12,32]];
    const veil=[[250,245,255],[255,203,178],[184,203,255],[158,170,203],[211,137,131],[121,149,204]];
    const palette=(colors,s)=>'rgb('+[0,1,2].map(k=>Math.round(
      s.slice(0,3).reduce((v,w,i)=>v+w*lerp(colors[i][k],colors[i+3][k],s[3]),0))).join(',')+')';
    function details(f,entry,x,y,H,dest=ctx){
      const [knee,white]=entry.flags, tex=cutout(entry);
      const pts=knee?[[506,376],[608,338]]:[[498,344.6],[584.2,310.5]];
      const [px,py,strength]=f.pointer;
      const dx=(px*canvas.width-x)/H-.375,dy=(py*canvas.height-y)/H-(knee?.246:.226);
      const gain=strength/Math.hypot(.26,dx,dy);
      if(strength>.001)for(const [vx,vy] of pts){
        dest.save();dest.beginPath();dest.ellipse(vx,vy,18,8,-.19,0,Math.PI*2);dest.clip();
        dest.drawImage(tex,vx-24,vy-14,48,28,vx-24+dx*4.3*gain,vy-14+dy*2.2*gain,48,28);
        dest.restore();
      }
      if(f.glasses>.001){
        dest.save();dest.globalAlpha*=f.glasses;
        dest.translate((pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);
        dest.rotate(-.36);dest.scale(knee?1.084:.926,knee?1.084:.926);
        dest.lineWidth=2.5;
        dest.strokeStyle=white?'#4b355b':'#d8b297';dest.fillStyle='rgba(218,224,250,.066)';
        for(const [a,r] of [[-56,40],[46.5,46.8]]){
          dest.beginPath();dest.ellipse(a,6,r,32,0,0,Math.PI*2);dest.fill();dest.stroke();
        }
        dest.beginPath();dest.moveTo(-17,5);dest.quadraticCurveTo(-8,-2,0,5);
        dest.moveTo(92,0);dest.lineTo(117,10);dest.stroke();dest.restore();
      }
    }
    let material,patchPixels;
    function footwear(f){
      const a=f.a,b=f.b,t=f.progress,knee=!!a.flags[0];
      const one=cutout(a),two=cutout(b);
      if(!material){material=layer(1086,1448);patchPixels=material.createImageData(1086-480,1448-990)}
      material.clearRect(0,0,1086,1448);
      material.globalAlpha=1-t;material.drawImage(one,0,0);
      material.globalCompositeOperation='lighter';
      material.globalAlpha=t;material.drawImage(two,0,0);
      material.globalCompositeOperation='source-over';material.globalAlpha=1;
      const pa=a.pixels,pb=b.pixels,da=a.edge,db=b.edge,out=patchPixels.data;
      if(!da.length||!db.length)return material.canvas;
      const bound=ease(clamp(Math.min(t,1-t)/.058));
      for(let y=990,j=0;y<1448;y++){
        const row=bound*ease(clamp((y-(knee?1112:990))/85));
        for(let x=480,i=4*((y-990)*1086+480);x<1086;x++,i+=4,j+=4){
          const d0=da[i+1]-128,d1=db[i+1]-128,d=d0+(d1-d0)*t;
          const aa=(1-t)*pa[i+3],ab=t*pb[i+3],base=aa+ab;
          if(!base){out[j+3]=0;continue}
          const amount= Math.abs(d)<112 && Math.abs(d0-d1)>2 ?
            row*ease(clamp((x-(knee?790:538))/96))*ease(clamp((112-Math.abs(d))/28))*ease(clamp((Math.abs(d0-d1)-2)/8)):0;
          const m=aa*(1-amount+amount*(.002+ease(clamp((d0+3)/25))));
          const n=ab*(1-amount+amount*(.002+ease(clamp((d1+3)/25))));
          const q=n/Math.max(.000001,m+n);
          for(let c=0;c<3;c++)out[j+c]=pa[i+c]+(pb[i+c]-pa[i+c])*q;
          out[j+3]=lerp(base,255*ease(clamp((d+6)/12)),amount);
        }
      }
      material.putImageData(patchPixels,480,990);
      return material.canvas;
    }
    function drawFigure(f,entry,opacity,c,H,combined){
      if(opacity<=0)return;
      const tex=combined||cutout(entry),[knee]=entry.flags,t=f.t;
      const x=c-H*.375+(1-knee)*.0015*Math.sin(.449*t-.8)*H;
      const y=canvas.height*(.501-.029*f.room.wind)-H*.5+(1-knee)*(.00593*Math.sin(.712*t+.9)+.00128*Math.sin(.343*t-.28))*H;
      ctx.save();ctx.globalAlpha=opacity;
      ctx.translate(x,y);ctx.scale(H/1448,H/1448);
      if(knee&&prefs.shadow==='natural'){
        patch(530,1340,548,43,'#1e182c',.48);
        floor.clearRect(0,0,1086,160);
        floor.save();floor.translate(0,160);floor.scale(1,-1);
        floor.drawImage(tex,0,1190,1086,160,0,0,1086,160);floor.restore();
        const fade=floor.createLinearGradient(0,0,0,148);
        fade.addColorStop(0,'rgba(0,0,0,.26)');fade.addColorStop(1,'rgba(0,0,0,0)');
        floor.globalCompositeOperation='destination-in';floor.fillStyle=fade;floor.fillRect(0,0,1086,160);
        floor.globalCompositeOperation='source-over';ctx.drawImage(floor.canvas,0,1341);
      }
      window.MistCompat.ears(ctx,tex,knee,f.ears);details(f,entry,x,y,H);
      ctx.restore();
    }
    return {mode:'canvas2d',maxScreen:[4096,4096],draw(f){
      const {width:w,height:h}=canvas,[position,scale]=placement(w/h),H=h*scale,c=w*position;
      const g=ctx.createRadialGradient(c,.45*h,.02*h,c,.45*h,.92*h);
      const tint=palette(veil,f.sky);
      g.addColorStop(0,palette(center,f.sky));g.addColorStop(1,palette(edge,f.sky));
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      for(let k=0;k<2;k++){
        ctx.save();const scale=h*(k?1.5:.94)/512;
        ctx.scale(scale,scale);ctx.translate((f.flow*(k?7:-9))%512,21*Math.sin(f.flow*.19));
        ctx.globalAlpha=k?.35:.49;ctx.fillStyle=pattern;ctx.fillRect(-521,-30,w/scale+1042,h/scale+63);
        ctx.restore();
      }
      patch(c,.471*h,.491*h,.658*h,palette(center,f.sky),.73);
      window.MistJourney.drawRoom(ctx,hall,ruins,f.room,f.sky[3],w,h);
      if(['pool','glass','cast','echo'].includes(prefs.shadow)){
        const strength=prefs.shadowstrength*.01;
        patch(c,.5*h+.45*H,.4*H,.031*H,'#211b41',.38*strength);
        if(prefs.shadow!=='pool'){
          const tex=cutout(f.progress>.5?f.b:f.a);
          ctx.save();ctx.globalAlpha=.20*strength;
          ctx.translate(c,.5*h);ctx.scale(H/1448,H/1448);
          if(prefs.shadow==='glass'){ctx.translate(0,698);ctx.scale(1,-.25);ctx.translate(0,665);}
          else if(prefs.shadow==='cast'){ctx.transform(1,0,.35,.69,-82,221);ctx.filter='brightness(0) blur(6px)';}
          else{ctx.translate(-47,18);ctx.filter='blur(10px)';}
          ctx.drawImage(tex,-543,-724);ctx.restore();
        }
      }
      if(prefs.dust)for(let k=0;k<50;k++){
        const x=((k*.61803399)%1)*w+14*Math.sin(.39*f.t+k);
        const y=(((k*.2339-.025*f.t)%1+1)%1)*h;
        const r=h*(.0014+.0021*(k%5)/4);
        patch(x,y,r,r,tint,.49+.34*Math.sin(k+.64*f.t));
      }
      if(f.a.flags[0]!==f.b.flags[0]&&poseMode==='arc'){
        const air=f.a.flags[0]?f.b:f.a,rest=f.a.flags[0]?f.a:f.b;
        const k=f.a.flags[0]?1-f.progress:f.progress;
        if(prefs.shadow==='natural')patch(c,.5*h+.43*H,.39*H,.036*H,'#1e182c',.42*k);
        window.MistCompat.animate(ctx,f,{entry:air,tex:cutout(air)},{entry:rest,tex:cutout(rest)},k,details,c-.375*H,(.501-.029*f.room.wind)*h-.5*H,H);
      }else if(f.progress>0 && f.a.flags[0]!==f.b.flags[0]){
        const visible=ease(Math.abs(f.progress-.5)*2);
        patch(c,.51*h,.49*H,.65*H,tint,(1-visible)*.33*Math.min(1,prefs.fog));
        if(visible>0)drawFigure(f,f.progress<.5?f.a:f.b,visible,c,H);
      }else if(f.progress>0 && f.a.flags[2]!==f.b.flags[2] && Math.max(f.a.flags[2],f.b.flags[2])<2){
        drawFigure(f,f.progress<.5?f.a:f.b,1,c,H,footwear(f));
      }else{
        drawFigure(f,f.a,1-ease(clamp((f.progress-.422)/.578)),c,H);
        if(f.progress>0)drawFigure(f,f.b,ease(clamp(f.progress/.843)),c,H);
      }
      if(prefs.front&&prefs.fog>0)for(let k=0;k<2;k++){
        const dt=k?((f.t+1.31)%27.4)-15.1:((f.t+4.2)%21.6)-9.2;
        const alpha=1-ease(clamp((Math.abs(dt)-1.62)/3.25));
        if(!alpha)continue;
        for(let j=-5;j<=5;j++){
          const x=c+H*((k?.174:-.086)+dt*(k?-.09:.119)+.063*j);
          const y=.5*h+H*((k?.368:.184)-.02*dt+.022*Math.sin(j*1.3+.81*dt));
          patch(x,y,.162*H,.064*H,tint,alpha*prefs.fog*.224*Math.exp(-j*j/15));
        }
      }
    }};
  }

  // The cache contains the two portraits currently on screen plus at most
  // one pending selection. Obsolete asynchronous decodes never replace a frame.
  const cache=new Map();
  let current=null,inbound=null,pending=null,serial=0;
  let renderer=null,request=0,previous=0,last=0,elapsed=0,flow=0,hostPause=false,limit=60;
  let dirtySize=true,dirty=true,ended=false,configured=false;
  let color=lighting(prefs),from=color,to=color,colorTime=1,colorSpan=1;
  let glasses=0,cursor=[.5,.5,0],point=[.5,.5,0],blend=0,span=1;
  const paused=()=>hostPause||document.hidden;
  const wake=()=>{if(!request&&!paused()&&!ended)request=requestAnimationFrame(tick);};
  function decode(uri){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{img.onload=img.onerror=null;resolve(img);};
      img.onerror=()=>reject(Error('Image decode failed'));
      img.src=uri;
    });
  }
  // Automatic cycling keeps a matching pair warm and releases it on disable.
  let prepare=0;
  function otherPose(){
    return (prefs.posecycle||prefs.syncFlight)&&!prefs.still?keyOf({...prefs,pose:prefs.pose==='float'?'kneel':'float'}):'';
  }
  function retain(){
    const next=otherPose();
    for(const k of cache.keys())if(k!==current?.key&&k!==inbound?.key&&k!==pending?.key&&k!==keyOf(prefs)&&k!==next&&!waiting.has(k))cache.delete(k);
    if(!next||!current||pending||inbound||paused()||cache.has(next)||prepare)return;
    prepare=setTimeout(()=>{
      prepare=0;
      const key=otherPose();
      if(!key||paused()||pending||inbound||cache.has(key))return;
      const prefetch=costume(key);
      cache.set(key,prefetch);
      prefetch.then(entry=>{
        const stage=()=>renderer?.stage?.(entry);
        if(window.requestIdleCallback)window.requestIdleCallback(stage,{timeout:1000});
        else setTimeout(stage,70);
      }).catch(()=>{if(cache.get(key)===prefetch)cache.delete(key)});
    },630);
  }
  // Separate scripts let file:// and the embedded browser load only the
  // requested pair. No file fetch permissions or local server are required.
  const waiting=new Map();
  window.prismPortrait=(key,pair)=>waiting.get(key)?.(pair);
  function artwork(key){
    return new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      const finish=pair=>{
        waiting.delete(key);tag.remove();
        if(pair)resolve(pair);
        else reject(Error('Missing portrait '+key));
      };
      waiting.set(key,finish);
      tag.src=key.startsWith('extra/')?'extras/'+key.slice(6)+'.js':'art/'+key+'.js';
      tag.onerror=()=>finish(null);
      tag.onload=()=>{if(waiting.has(key))finish(null);};
      document.head.append(tag);
    });
  }
  const inFlight=new Map();
  function assets(key){
    if(!inFlight.has(key))inFlight.set(key,artwork(key).finally(()=>inFlight.delete(key)));
    return inFlight.get(key);
  }
  async function costume(key){
    const [pose,color,shoes,hair='loose']=key.split('-');
    const art=[pose,color,shoes==='heel'?'off':shoes].join('-');
    const [base,sprite]=await Promise.all([assets(art),hair==='loose'?[]:assets('extra/'+hair)]);
    const hi=(pose==='kneel'?2:0)+(color==='white'?0:1),si=pose==='kneel'?5:4;
    const urls=hair==='loose'?base:[base[0],base[1],sprite[hi],sprite[si]];
    const flags=metadata(key);
    const {rgb,mask}=await window.MistWardrobe.prepare(urls,{flags,hair,shoes},decode);
    if(rgb.width!==1086||rgb.height!==1448||rgb.width!==mask.width||rgb.height!==mask.height)
      throw Error('Invalid portrait dimensions for '+key);
    const style=Math.max(0,['loose','braids','pony','twin'].indexOf(hair));
    return {key,rgb,mask,flags,style};
  }
  const shadowIndex=()=>['natural','pool','cast','echo','glass','off'].indexOf(prefs.shadow);
  let hall=null,ruins=null,roomRequest=0,bootRoom=null;
  const decoding=new Map();
  function loadRoom(key){
    if(!decoding.has(key)){
      const p=assets('extra/'+key).then(urls=>window.MistWardrobe.prepare(urls,null,decode)).then(frames=>{
        if(key==='palace')hall=frames;
        else ruins=frames;
      }).finally(()=>decoding.delete(key));
      decoding.set(key,p);
    }
    return decoding.get(key);
  }
  function chooseRoom(){
    const target=prefs.environment;
    const id=++roomRequest;
    if(!configured)bootRoom=target;
    else if(bootRoom!==target)bootRoom=null;
    const jobs=[];
    if(target!=='clouds'&&!hall)jobs.push(loadRoom('palace'));
    if(target==='ruins'&&!ruins)jobs.push(loadRoom('ruins'));
    const apply=()=>{
      if(id!==roomRequest)return;
      journey.set(target,prefs.sceneseconds,true,prefs.still||bootRoom===target);
      bootRoom=null;dirty=true;wake();
    };
    if(!jobs.length){apply();return}
    journey.set(target,prefs.sceneseconds,false);
    Promise.all(jobs).then(apply).catch(error=>{
      if(id!==roomRequest)return;
      console.warn(error);report('error','场景载入失败，已保留当前画面。请重新选择场景。');
    });
  }
  async function select(){
    const id=++serial, key=keyOf(prefs);
    if(key===current?.key||key===inbound?.key){
      pending=null;retain();wake();return;
    }
    try{
      if(!cache.has(key))cache.set(key,costume(key));
      const entry=await cache.get(key);
      if(id!==serial){retain();return;}
      pending=entry;
      if(!current){
        current=pending;pending=null;
        glasses=+prefs.glasses;color=from=to=lighting(prefs);colorTime=1;
      }
      retain();dirty=true;wake();
    }catch(error){
      cache.delete(key);
      if(id===serial){
        console.warn(error);report('error','图稿载入失败，请检查随附的资源文件。');
      }
    }
  }
  let revision=0,poseMode='arc';
  function advance(){
    const key=keyOf(prefs);
    if(key===inbound.key)return 1/span;
    if(key===current.key)return -1/span;
    return (blend>.5?1:-1)/(inbound.flags[0]!==current.flags[0]?Math.max(1.25,span*.64):.47);
  }
  function settle(dt){
    const key=keyOf(prefs);
    if(inbound){
      // A direct reversal retraces the exact same path. For a third choice,
      // finish the shorter side first, then attach only the latest portrait.
      const flight=journey.view;
      const follow=prefs.syncFlight&&flight.active&&poseMode==='arc'&&
        current.flags[0]!==inbound.flags[0]&&(key===inbound.key||key===current.key);
      if(follow){
        // Hold the knees above the near cloud bank until the floor is in
        // sight. A cold load or a mid-flight change catches up at finite speed.
        const landing=clamp((flight.fall-.19)/.81);
        const linked=current.flags[0]?1-landing:landing;
        const step=dt*Math.max(2.82/prefs.sceneseconds,1/span);
        if(flight.loaded)blend=clamp(blend+clamp(linked-blend,-step,step));
      }else blend=clamp(blend+dt*advance());
      if((blend>=1&&(!follow||key===inbound.key))||(blend<=0&&(!follow||key===current.key))){
        if(blend>=1)current=inbound;
        inbound=null;blend=0;retain();
      }
    }
    if(!inbound&&pending&&pending.key===key){
      if(current.key!==pending.key){
        inbound=pending;
        poseMode=prefs.posemode;
        const changingPose=current.flags[0]!==inbound.flags[0];
        span=changingPose?prefs.poseseconds:current.flags[1]!==inbound.flags[1]?prefs.transition:.84;
        if(changingPose&&(poseMode==='cut'||prefs.still)){
          current=inbound;inbound=null;blend=0;
        }
      }
      pending=null;retain();
    }
    journey.advance(dt);
    if(colorTime<1){
      colorTime=clamp(colorTime+dt/colorSpan);
      color=from.map((v,i)=>lerp(v,to[i],ease(colorTime)));
    }
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    const w=Math.max(1,rect.width||window.innerWidth), h=Math.max(1,rect.height||window.innerHeight);
    const quality=prefs.quality;
    const cap=renderer.mode==='webgl'?(quality===1?2621440:Infinity):2621440;
    const [maxW,maxH]=renderer.maxScreen;
    const scale=Math.min(window.devicePixelRatio||1,Math.sqrt(cap/(w*h)),maxW/w,maxH/h);
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    dirtySize=false;
  }
  function fallback(error){
    if(error)console.warn('Prism WebGL',error);
    try{
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);canvas=replacement;
      renderer=flatRenderer();dirtySize=dirty=true;
      report('canvas2d','当前使用兼容绘制，保留人物切换、眼镜和视线，简化发丝与云雾。');
      wake();
    }catch(err){
      ended=true;console.warn(err);report('error','未能初始化画布，请启用硬件加速后重试。');
    }
  }
  let initializing=false,poster=null,firstDraw=true;
  // During a cold driver compile, show the selected character as soon as the
  // artwork arrives. No network poster or unrelated look is substituted.
  function firstFrame(){
    if(!current||renderer||poster||!canvas.parentElement||ended)return;
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    const [center,height]=placement(w/h),scale=Math.min(1,Math.sqrt(1900000/(w*h)));
    const ctx=layer(Math.round(w*scale),Math.round(h*scale));
    ctx.scale(scale,scale);
    const dark=prefs.background==='dark';
    const sky=ctx.createRadialGradient(w*center,h*.5,0,w*center,h*.5,h*.91);
    sky.addColorStop(0,dark?'#47598c':'#fffaff');sky.addColorStop(1,dark?'#101832':'#c0c0d2');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const room=prefs.environment==='ruins'?ruins:prefs.environment==='palace'?hall:null;
    if(room){
      const image=room[+dark],ratio=Math.max(w/image.width,h/image.height);
      const W=image.width*ratio,H=image.height*ratio;
      ctx.drawImage(image,(w-W)/2,(h-H)/2,W,H);
    }
    const H=h*height;
    ctx.drawImage(cutout({...current}),w*center-H*.375,h*.501-H*.5,H*.75,H);
    poster=ctx.canvas;poster.setAttribute('aria-hidden','true');
    poster.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    canvas.after(poster);
  }
  async function init(){
    initializing=true;
    try{
      const gl=canvas.getContext('webgl',{alpha:false,depth:false,stencil:false,antialias:false,
        premultipliedAlpha:false,preserveDrawingBuffer:false});
      if(!gl){fallback();return;}
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();
        if(renderer?.mode!=='canvas2d')fallback();
      },{once:true});
      const ready=await gpuRenderer(gl);
      if(renderer?.mode==='canvas2d'||ended)return;
      renderer=ready;dirtySize=dirty=true;
      report('webgl');wake();
    }catch(error){if(!renderer&&!ended)fallback(error);}
    finally{initializing=false;}
  }
  function tick(now){
    request=0;
    if(paused()||ended)return;
    if(!renderer&&!initializing)init();
    if(!current||ended)return;
    if(!renderer){firstFrame();return;}
    const interval=1000/Math.min(limit,prefs.quality===1||renderer.mode==='canvas2d'?24:240);
    if(!dirty&&last&&now<last-.7){wake();return;}
    // Cap the catch-up after window dragging or shader compilation. Host pause
    // and document visibility reset the clock, preserving the phase on resume.
    const dt=previous?clamp((now-previous)/1000,0,Math.max(.15,interval*.0015)):.016;
    previous=now;
    // Advance a deadline, never re-round a 59.94 Hz callback to a 30 Hz frame.
    last=(!last||dirty||now-last>=interval)?now+interval:last+interval;
    if(dirtySize)resize();
    dirty=false;
    if(!prefs.still){earClock+=dt;elapsed+=dt*prefs.speed;flow+=dt*prefs.speed*prefs.cloud;}
    settle(dt);
    const approach=(a,b,s)=>Math.abs(a-b)<.00017?b:lerp(a,b,1-Math.exp(-dt*s));
    glasses=approach(glasses,+prefs.glasses,14);
    const gaze=point[2]*+prefs.gaze;
    cursor=[approach(cursor[0],point[0],13),approach(cursor[1],point[1],13),approach(cursor[2],gaze,10)];
    try{
      renderer.draw({a:current,b:inbound||current,t:elapsed,flow,progress:ease(blend),sky:color,pointer:cursor,glasses,room:journey.view,ears:earAngles()});
      if(firstDraw){
        firstDraw=false;
        if(poster){poster.remove();poster=null;}
        window.dispatchEvent(new CustomEvent('mist-ready'));
      }
      if(canvas.dataset.portrait!==current.key)canvas.dataset.portrait=current.key;
      const target=inbound?.key||'';
      if(canvas.dataset.transition!==target)canvas.dataset.transition=target;
    }catch(error){
      if(renderer.mode==='webgl'){fallback(error);return;}
      ended=true;console.warn(error);report('error','画面未能完成绘制，请尝试重新加载。');return;
    }
    const aiming=cursor[2]!==gaze||gaze&&(cursor[0]!==point[0]||cursor[1]!==point[1]);
    if(!prefs.still||inbound||colorTime<1||journey.view.active||aiming||glasses!==+prefs.glasses)wake();
    else previous=last=0;
  }
  function update(patch={}){
    ++revision;
    const before=keyOf(prefs),quality=prefs.quality;
    for(const [k,values] of Object.entries({environment:['clouds','palace','ruins'],haircut:['loose','pony','twin','braids'],shadow:['natural','pool','cast','echo','glass','off'],posemode:['arc','mist','cut'],pose:['float','kneel'],theme:['black','white'],shoes:['on','off','heel'],
      background:['bright','dark'],sky:['day','dusk','night']}))if(values.includes(patch[k]))prefs[k]=patch[k];
    for(const k of ['glasses','dust','gaze','still','ears','earclick','front','posecycle','syncFlight'])if(typeof patch[k]==='boolean')prefs[k]=patch[k];
    for(const [k,bounds] of Object.entries({sceneseconds:[2,12],shadowstrength:[0,160],poseseconds:[1,6],speed:[.3,1.5],hair:[0,1.5],fog:[0,1.5],transition:[1,40],quality:[1,4],skirt:[0,1.5],cloud:[0,2],pos:[20,80],zoom:[60,100],light:[65,120],warmth:[-50,50]}))
      if(Number.isFinite(+patch[k]))prefs[k]=clamp(+patch[k],...bounds);
    prefs.quality=Math.round(prefs.quality);
    if(quality!==prefs.quality)dirtySize=true;
    chooseRoom();
    if(!configured||before!==keyOf(prefs))select();
    else retain();
    configured=true;
    const light=lighting(prefs);
    if(light.some((v,i)=>v!==to[i])){
      from=color.slice();to=light;colorTime=0;colorSpan=prefs.transition;
    }
    dirty=true;wake();
  }
  function playback(){
    if(request)cancelAnimationFrame(request);
    if(!paused()&&current)retain();
    request=previous=last=0;dirty=true;wake();
  }
  // Both ears hinge independently. The impulse clock ignores the wallpaper's
  // speed setting so a tap always has the same immediate tactile response.
  let earClock=0,tapped=[-10,-10];
  function earAngles(){
    if(prefs.still)return [0,0];
    return [0,1].map(i=>{
      const phase=(elapsed+(i?4.54:1.42))%(i?8.3:7.21);
      const idle=prefs.ears?(.035*Math.sin(1.87*elapsed+.8+3*i)+.013*Math.sin(3.67*elapsed+2*i)+
        .196*Math.sin(20*phase)*Math.exp(-5*phase)+.117*Math.sin(13.8*phase)*Math.exp(-3.5*phase)):0;
      const bounce=(age)=>age<0||age>1.55?0:Math.sin(15.9*age)*Math.exp(-3.7*age);
      const input=prefs.earclick?.56*bounce(earClock-tapped[i])+.14*bounce(earClock-tapped[1-i]-.105):0;
      return clamp((i?1:-1)*(idle+input),-.47,.47);
    });
  }
  function touchEar(e){
    if(!current||paused()||!prefs.earclick||prefs.still||e.button>0)return;
    if(e.target?.closest?.('#controls, #story'))return;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const [center,scale]=placement(rect.width/rect.height);
    const q=lerp(current.flags[0],inbound?.flags[0]??current.flags[0],ease(blend));
    const x=543+1448*((e.clientX-rect.left)-center*rect.width)/(scale*rect.height);
    const y=724+1448*((e.clientY-rect.top)-(.501-.029*journey.view.wind)*rect.height)/(scale*rect.height);
    const side=x>515?1:0;
    const dx=x-(side?625+42*q:405-6*q),dy=y-(side?103-2*q:175-12*q);
    if(Math.hypot(dx/96,dy/95)>1)return;
    tapped[side]=earClock;dirty=true;wake();
    window.dispatchEvent(new CustomEvent('mist-ear',{detail:{side,x:e.clientX,y:e.clientY}}));
  }
  window.addEventListener('PointerEvent' in window?'pointerdown':'mousedown',touchEar,{passive:true});
  function pointer(e){
    if(!prefs.gaze)return;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    point=[clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height),1];
    if(prefs.gaze)wake();
  }
  function release(){point[2]=0;if(prefs.gaze)wake();}
  for(const type of ('PointerEvent' in window?['pointermove','pointerdown']:['mousemove']))window.addEventListener(type,pointer,{passive:true});
  window.addEventListener('mouseout',e=>{if(!e.relatedTarget)release();},{passive:true});
  window.addEventListener('pointercancel',release,{passive:true});
  window.addEventListener('blur',release);
  window.addEventListener('resize',()=>{dirtySize=dirty=true;wake();});
  window.addEventListener('pageshow',playback);
  document.addEventListener('visibilitychange',playback);
  window.Prism=Object.freeze({
    update,
    pause(value){hostPause=!!value;playback();},
    fps(n){if(Number.isFinite(+n))limit=+n>0?clamp(+n,1,240):60;last=0;wake();},
    get state(){return {...prefs,renderer:renderer?.mode||'loading',portrait:current?.key,next:inbound?.key,
      progress:ease(blend),palace:journey.view.depth,ruin:journey.view.ash,room:journey.view,arrived:journey.view.arrived,earAngles:earAngles(),time:elapsed,flow,stats:renderer?.stats,paused:paused(),cursor:cursor.slice(),glasses,brightness:prefs.light,light:color.slice()};}
  });
  // Let the schedule choose the first image before decoding any artwork.
  requestAnimationFrame(()=>{if(!configured)update();});
})();
