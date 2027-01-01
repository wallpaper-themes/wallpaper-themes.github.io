(() => {
  'use strict';
  const track=new Audio(), view=document.getElementById('spectrumView');
  track.preload='none';
  track.loop=true;
  track.id='mist';
  track.hidden=true;
  document.body.append(track);
  const levels=new Float32Array(48), bars=new Uint8Array(48);
  let enabled=false,paused=false,registered=false,last=0,playing=false,request=0,visible=false;
  let tint='',retry=false;
  function paint(now){
    request=0;
    if(!enabled||paused||!visible)return;
    if(now-last<32){request=requestAnimationFrame(paint);return;}
    last=now;
    const ctx=view.getContext('2d'),w=view.width,h=view.height;
    let dirty=false,any=false;
    const color=document.body.dataset.background==='dark'?'#eeeaffcd':'#655688ab';
    for(let i=0;i<levels.length;i++){
      const n=Math.min(16,Math.round(levels[i]*42));
      dirty=dirty||n!==bars[i];any=any||n>0;
      bars[i]=n;
      levels[i]*=.82;
    }
    if(dirty||tint!==color){
      tint=color;ctx.clearRect(0,0,w,h);
      ctx.fillStyle=color;ctx.beginPath();
      for(let i=0;i<bars.length;i++){
        const f=i/47,x=w*(.026+.934*f),y=h*(.76-.297*Math.cos((f-.2)*2.8));
        const r=Math.max(1,h*.0065);
        for(let j=0;j<bars[i];j++){
          const yy=y-j*h*.021;
          ctx.moveTo(x+r,yy);ctx.arc(x,yy,r,0,2*Math.PI);
        }
      }
      ctx.fill();
    }
    visible=any;
    if(any)request=requestAnimationFrame(paint);
  }
  function receive(data){
    if(!enabled||paused)return;
    let active=false;
    for(let i=0;i<48;i++){
      const a=Math.min(1,Math.max(0,((data[i]||0)+(data[i+64]||0))*.5));
      levels[i]+=(a-levels[i])*(a>levels[i]?.54:.14);
      active=active||levels[i]>.011;
    }
    if(active&&!request){visible=true;request=requestAnimationFrame(paint);}
  }
  function size(){
    if(!enabled)return;
    view.width=Math.max(1,Math.round(innerWidth*.23*devicePixelRatio));
    view.height=Math.max(1,Math.round(innerHeight*.19*devicePixelRatio));
    tint='';
  }
  window.addEventListener('resize',size);
  view.width=view.height=1;
  function play(){
    if(paused||!playing||!track.paused)return;
    if(!track.getAttribute('src'))track.src=track.canPlayType('audio/ogg; codecs="vorbis"')?'mist.ogg':'mist.mp3';
    retry=false;
    const job=track.play();
    if(job)job.catch(err=>{
      if(err.name==='AbortError'||paused||!playing)return;
      if(err.name==='NotAllowedError')retry=true;
      window.dispatchEvent(new CustomEvent('mist-blocked',{detail:retry?'轻点画面播放《雾与微光》':'无法播放配乐，请检查随附的音频文件。'}));
    });
  }
  function unlock(){if(retry)play();}
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock);
  window.MistMedia={
    sync(prefs,host,sleeping){
      paused=sleeping;
      playing=prefs.music&&prefs.volume>0;
      track.volume=Math.max(0,Math.min(1,prefs.volume*.01));
      if(!playing||paused){
        retry=false;
        if(!track.paused)track.pause();
      }else play();
      const next=host&&prefs.spectrum&&typeof window.wallpaperRegisterAudioListener==='function';
      if(next!==enabled){
        enabled=next;view.hidden=!enabled;
        if(enabled){
          size();
          if(!registered){registered=true;window.wallpaperRegisterAudioListener(receive);}
        }else view.width=view.height=1;
      }
      if(paused||!enabled){
        if(request)cancelAnimationFrame(request);
        request=0;visible=false;bars.fill(0);levels.fill(0);tint='';
        if(enabled)view.getContext('2d').clearRect(0,0,view.width,view.height);
      }
    }
  };
})();
