(() => {
  'use strict';
  const $=id=>document.getElementById(id),track=new Audio(),view=$('spectrumView');
  track.preload='none';track.loop=true;track.id='mist';track.hidden=true;
  document.body.append(track);
  const latest=new Float32Array(128), levels=new Float32Array(128), zero=new Float32Array(128);
  let engine=null,analyser=null,bytes=null,bands=null,system=false,registered=false;
  let enabled=false,paused=false,retry=false,playing=false,style='dust',gain=1;
  let raf=0,limit=30,phase=0,age=0,peak=.24,previous=0,sampled=false;
  let demoTime=0;
  const web=['http:','https:'].includes(location.protocol);
  const request=()=>{if(!raf&&enabled&&!paused)raf=requestAnimationFrame(run)};
  function refreshTip(){
    $('demo').setAttribute('aria-pressed',String(demoTime>0));
    $('demo').textContent=demoTime?'结束预览':'预览 8 秒';
    $('playMusic').setAttribute('aria-pressed',String(playing));
    $('playMusic').textContent=playing?'暂停配乐':'播放配乐';
    $('audioTip').textContent=demoTime?'正在模拟节拍，不播放声音。':
      !web?'本地网页可预览 8 秒。Wallpaper Engine 使用系统音频。':
      playing&&analyser?'正在分析《雾与微光》。暂停配乐后频谱会收起。':'点「预览 8 秒」静音试用，或播放配乐查看实时频谱。';
  }
  // Register exactly once. Penetration of a host audio callback into the render
  // loop is limited to copying two channel arrays and waking an idle canvas.
  function receive(data){
    if(!system||!enabled||paused||!data)return;
    let any=false;
    for(let i=0;i<128;i++){
      const v=Number(data[i]);
      latest[i]=Number.isFinite(v)?Math.max(0,Math.min(3,v)):0;
      if(latest[i]>.0003)any=true;
    }
    sampled=true;if(any)request();
  }
  function connect(){
    if(!web||system||!playing||!enabled||paused||!window.AudioContext)return;
    // Remote preview only. A file:// web wallpaper must keep native playback.
    try{
      if(!engine){
        engine=new AudioContext();
        analyser=engine.createAnalyser();analyser.fftSize=2048;
        analyser.smoothingTimeConstant=.57;
        bytes=new Uint8Array(analyser.frequencyBinCount);
        bands=Array.from({length:65},(_,i)=>Math.max(1,Math.min(bytes.length-1,
          Math.round(40*Math.pow(405,i/64)*analyser.fftSize/engine.sampleRate))));
        const source=engine.createMediaElementSource(track);
        source.connect(engine.destination);source.connect(analyser);
      }
      if(engine.state==='suspended')engine.resume().catch(()=>{});
    }catch(e){console.warn('Web audio analysis unavailable',e);analyser=null;}
  }
  function readTrack(){
    analyser.getByteFrequencyData(bytes);
    for(let i=0;i<64;i++){
      let m=0;
      const end=Math.max(bands[i]+1,bands[i+1]);
      for(let j=bands[i];j<end;j++)m=Math.max(m,bytes[j]);
      latest[i+64]=latest[i]=Math.pow(m/255,2.5);
    }
    sampled=true;
  }
  function release(){
    if(raf)cancelAnimationFrame(raf);
    raf=previous=age=0;peak=.24;levels.fill(0);latest.fill(0);sampled=false;
    if(enabled)view.getContext('2d').clearRect(0,0,view.width,view.height);
    else if(view.width!==1||view.height!==1)view.width=view.height=1;
  }
  function run(now){
    raf=0;
    if(!enabled||paused)return;
    if(previous&&now-previous<1000/limit-.75){request();return}
    const step=previous?Math.min(.5,(now-previous)*.001):1/limit;
    previous=now;phase+=step;
    const listen=!system&&playing&&!!analyser&&!track.paused&&track.readyState>1;
    if(demoTime>0){
      window.MistSpectrum.demo(latest,8-demoTime);sampled=true;
      demoTime=Math.max(0,demoTime-step);
      if(!demoTime)refreshTip();
    }else if(listen)readTrack();
    age=sampled?0:age+step;sampled=false;
    const frame=age<.10?latest:zero;
    peak=Math.max(.073,peak*Math.exp(-step*1.05));
    for(const v of frame)peak=Math.max(v,peak);
    const up=1-Math.exp(-step*24),down=1-Math.exp(-step*8.9);
    let any=false;
    for(let i=0;i<128;i++){
      const target=frame[i]<.0003?0:Math.min(1,gain*Math.sqrt(frame[i]/peak)*.91);
      const s=levels[i]+(target-levels[i])*(target>levels[i]?up:down);
      levels[i]=s<.006?0:s;any=any||levels[i]>0;
    }
    if(any)MistSpectrum.paint(view.getContext('2d'),style,levels,document.body.dataset.background==='dark',phase);
    else view.getContext('2d').clearRect(0,0,view.width,view.height);
    if(any||listen||demoTime>0)request();else previous=0;
  }
  function size(){
    if(!enabled)return;
    const rect=view.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio||1);
    view.width=Math.min(1920,Math.max(1,Math.round(rect.width*scale)));
    view.height=Math.min(1080,Math.max(1,Math.round(rect.height*scale)));
    request();
  }
  view.width=view.height=1;
  window.addEventListener('resize',size);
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
  function unlock(){if(retry)play();if(playing&&engine?.state==='suspended')engine.resume().catch(()=>{})}
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock);
  track.addEventListener('playing',()=>{if(!system&&analyser)request()});
  window.MistMedia={
    fps(n){if(n>0)limit=Math.max(1,Math.min(30,n))},
    preview(seconds=8){
      if(system||!enabled)return;
      demoTime=demoTime?0:seconds;refreshTip();request();
    },
    sync(prefs,host,sleeping){
      const before=enabled,wasPlaying=playing,oldStyle=style;
      paused=sleeping;system=host;
      enabled=prefs.spectrum&&(!host||typeof window.wallpaperRegisterAudioListener==='function');
      style=prefs.spectrumstyle;gain=prefs.spectrumgain/100;
      playing=prefs.music&&prefs.volume>0;
      if(!enabled||system||(!wasPlaying&&playing))demoTime=0;
      view.hidden=!enabled;
      if(enabled&&!before)size();
      if(system&&typeof window.wallpaperRegisterAudioListener==='function'&&!registered){
        registered=true;window.wallpaperRegisterAudioListener(receive);
      }
      track.volume=Math.max(0,Math.min(1,prefs.volume*.01));
      if(!playing||paused){
        retry=false;if(!track.paused)track.pause();
        if(engine?.state==='running')engine.suspend().catch(()=>{});
      }else{
        connect();unlock();play();
      }
      if(paused||!enabled)release();
      else if((!system&&playing&&analyser)||demoTime||style!==oldStyle)request();
      if(!system)refreshTip();
    },
    get state(){return {system,enabled,registered,style,analysing:!!analyser&&engine.state==='running',demo:demoTime,visible:levels.some(x=>x>0),frames:phase}}
  };
})();
