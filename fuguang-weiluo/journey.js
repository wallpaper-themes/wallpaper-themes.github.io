// Independent coordinates for the distance through cloud and the state of the building.
// The same point on the collapse timeline always has the same shards and burn line.
((root)=>{
  'use strict';
  const clamp=v=>Math.min(1,Math.max(0,v));
  const curve=t=>t*t*t*(10+t*(6*t-15));
  function journey(){
    let dive=0,fracture=0,target='clouds',direction=1,backwards=0;
    let loaded=true,announced='clouds',speed=5,done=true;
    const reached=()=>target==='clouds'?dive===0:dive===1&&fracture===+(target==='ruins');
    const state=()=>{
      const depth=clamp(curve(dive)),ash=fracture;
      const wind=4*depth*(1-depth);
      return {depth,ash,wind,loaded,backwards,direction,fall:dive,active:!done,
        arrived:done&&loaded?target:'',values:[depth,ash,backwards,wind]};
    };
    function set(name,seconds,ready,cut=false){
      speed=seconds;
      if(name!==target)announced='';
      target=name;loaded=ready;
      if(cut&&ready){
        dive=+(name!=='clouds');fracture=+(name==='ruins');backwards=0;
      }
      done=reached();
    }
    function advance(dt){
      if(!loaded)return state();
      const step=dt/speed;
      const destination=target==='clouds'?0:1;
      const delta=destination-dive;
      if(delta!==0){
        direction=Math.sign(delta);
        // A short ascent punches through the banks. A longer descent settles at floor level.
        dive=clamp(dive+direction*step*(direction<0?1.74:1.));
      }
      if(destination===1){
        const toward=+(target==='ruins')-fracture;
        const threshold=toward<0?.46:.79;
        if(toward!==0&&dive>threshold){
          const u=Math.min(step,Math.max(0,dive-threshold));
          const advance=u*Math.sign(toward);
          if(fracture===0||fracture===1)backwards=+(advance<0);
          else backwards+=(+(advance<0)-backwards)*(1-Math.exp(-10*dt));
          fracture=clamp(fracture+advance);
        }
      }
      done=reached();
      if(done&&announced!==target){
        announced=target;window.dispatchEvent(new CustomEvent('mist-arrived',{detail:target}));
      }
      return state();
    }
    return {set,advance,get view(){return state()}};
  }

  // Source patches are clipped to the rose, broken ribs and clerestory. The
  // vertex shader projects their rotation, flight, gravity and first bounce.
  function chips(){
    const result=[];
    let seed=846215;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function chip(x,y,w,h,stamp,kind){
      const q=rnd(),angle=rnd()*6.283185,cs=Math.cos(angle),sn=Math.sin(angle);
      const polygon=[[-.58,-.48],[.54,-.34],[.24,.62],[-.37,.21]];
      for(const i of (rnd()<.67?[0,1,2]:[0,1,2,0,2,3])){
        const a=polygon[i][0]*w,b=polygon[i][1]*h;
        result.push(x,y,a*cs-b*sn,a*sn+b*cs,q,stamp,kind,0);
      }
    }
    const width=1672/941;
    for(let i=0;i<139;i++){
      const a=-.56+rnd()*2.17,r=.023+rnd()*.113;
      const x=.782+Math.cos(a)*r/width,y=.141+Math.sin(a)*r;
      chip(x,y,.003+rnd()**3*.017,.005+rnd()**3*.037,.072+r*.84+rnd()*.064,1);
    }
    for(let i=0;i<189;i++){
      const x=.156+rnd()*.462,y=.022+rnd()*(.08+.62*(x-.15));
      const t=Math.hypot((x-.782)*1.34,y-.141)*.68+.068;
      chip(x,y,.004+rnd()**2*.027,.006+rnd()**2*.046,t+rnd()*.078,0);
    }
    for(let i=0;i<96;i++){
      const x=.28+rnd()*.39,y=.209+rnd()*.36;
      chip(x,y,.003+rnd()*.009,.007+rnd()*.018,.185+(1.-x)*.38+rnd()*.13,.5);
    }
    return new Float32Array(result);
  }
  // No WebGL context: keep the same camera, two illuminated banks and a
  // radial fire front. Small gradient stops replace the noise-based shader.
  function drawRoom(ctx,hall,ruins,view,dark,w,h){
    const {depth,ash,wind,backwards}=view;
    if(!hall||!depth)return;
    const ratio=1672/941,mag=1+.32*(1-depth);
    const W=Math.max(w,h*ratio)*mag,H=W/ratio;
    const x=(w-W)*.5,y=(h-H)*.5+.34*h*(1-depth);
    const light=dark?'#858ed1':'#fff9ff';
    ctx.save();
    const alpha=curve(clamp((depth-.085)/.82));
    function pair(data){
      ctx.drawImage(data[0],x,y,W,H);
      if(dark){const a=ctx.globalAlpha;ctx.globalAlpha*=dark;ctx.drawImage(data[1],x,y,W,H);ctx.globalAlpha=a}
    }
    ctx.globalAlpha=alpha;
    if(ash<1)pair(hall);
    if(ash>0&&ruins){
      const cx=x+W*.782,cy=y+H*.141,r=1.07*W*ash;
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);ctx.clip();pair(ruins);ctx.restore();
      if(ash<1){
        const glow=ctx.createRadialGradient(cx,cy,Math.max(0,r-.16*H),cx,cy,r+.16*H);
        glow.addColorStop(0,'#ffeed600');glow.addColorStop(.42,backwards>.5?'#94bbff80':'#f5c97a9a');
        glow.addColorStop(.50,'#fff8e6ed');glow.addColorStop(.6,backwards>.5?'#9aaeff6d':'#d8c2ff55');glow.addColorStop(1,'#d8c2ff00');
        ctx.fillStyle=glow;ctx.globalAlpha*=Math.min(1,ash*7,(1-ash)*7);ctx.fillRect(0,0,w,h);
      }
    }
    if(wind>0){
      ctx.globalAlpha=wind*.95;
      for(let s of [-1,1]){
        const gx=(.5+s*.55*depth)*w;
        const g=ctx.createRadialGradient(gx,.39*h,0,gx,.39*h,.62*w);
        g.addColorStop(0,light);g.addColorStop(.46,light+'ac');g.addColorStop(1,light+'00');
        ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      }
    }
    ctx.restore();
  }
  root.MistJourney={journey,chips,drawRoom};
})(typeof window==='undefined'?globalThis:window);
