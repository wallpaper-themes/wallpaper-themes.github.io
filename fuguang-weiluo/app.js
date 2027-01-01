(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {defaults,labels,groups,limits,toggles,validate,at,renderState}=window.FloatingHour;
  const engine=window.Prism, controls=$('controls'), settings=$('settings');
  const choices=Array.from(document.querySelectorAll('button[data-key]'));
  const tabs=[0,1,2,3,4].map(i=>$('tab-'+i));
  const namespace='fuguang.mist.1.';
  const keyFor=group=>group==='mode'?'sky':group;
  const load=name=>{
    try{return validate(JSON.parse(localStorage.getItem(namespace+name))).state}
    catch{return {...defaults}}
  };
  function save(name){
    try{ localStorage.setItem(namespace+name,JSON.stringify(prefs)) }
    catch{ $('storage').hidden=false }
  }
  let host=false, pausedByHost=false, prefs=load('browser'), rawHost={...defaults};
  let clockTimer, wakeTimer, noticeTimer;
  const query=new URLSearchParams(location.search);
  const browserDefaults={...defaults,music:false};
  prefs.music=false;
  if(['white','black','auto'].includes(query.get('theme')))prefs.theme=query.get('theme');
  if(['float','kneel'].includes(query.get('pose')))prefs.pose=query.get('pose');
  // Share a particular look without changing saved browser preferences on load.
  const tour=query.get('showcase')==='journey';
  const showcase=tour||query.get('showcase')==='hall';
  const requested=showcase?{
    theme:'white',background:'linked',mode:'linked',pose:'float',shoes:'heel',haircut:'braids',
    environment:'palace',shadow:'glass',posemode:'arc',posecycle:true,posehold:8,poseseconds:3,
    still:false,earclick:true,ears:true,pos:62,zoom:96,transition:3,
    clock:true,clockstyle:'legend',clockscale:100,clockside:'auto',clockdate:true,
    spectrum:true,spectrumstyle:'organ',spectrumgain:100,lore:true,loremode:'verse',
    lorechapter:'linked',lorebox:'vellum',lorepos:'auto',loreopacity:92,loredelay:12
  }:{};
  if(tour)Object.assign(requested,{theme:'black',environment:'clouds',haircut:'loose',posecycle:false,
    scenecycle:true,scenepose:true,scenehold:6,sceneseconds:5,shadow:'natural',spectrumstyle:'orbit',
    pose:'float',poseseconds:4,clockstyle:'legend',loredelay:9});
  else if(showcase)requested.scenecycle=false;
  if(showcase&&['white','black','auto'].includes(query.get('theme')))requested.theme=query.get('theme');
  if(showcase&&['float','kneel'].includes(query.get('pose')))requested.pose=query.get('pose');
  for(const key of ['haircut','shoes','environment','shadow','loremode','lorechapter','posemode','clockside','background','mode'])
    if(query.has(key))requested[key]=query.get(key);
  for(const key of ['clock','spectrum']){
    if(!query.has(key))continue;
    const value=query.get(key),style=key+'style';
    if(Object.prototype.hasOwnProperty.call(labels[style],value)){requested[key]=true;requested[style]=value;}
    else if(value==='off'||value==='on')requested[key]=value==='on';
  }
  for(const key of ['lore','posecycle','eastern','scenecycle','scenepose'])if(query.has(key))requested[key]=query.get(key)==='on';
  if(query.has('environment')&&!query.has('scenecycle'))requested.scenecycle=false;
  prefs=validate(requested,prefs).state;
  let lightPreview=query.get('preset')==='light';
  const rate=Number(query.get('fps'));
  if(rate>0||lightPreview)engine?.fps(rate>0?rate:30);
  const timeLinked=()=>prefs.mode==='linked'&&prefs.theme==='auto';
  const scheduled=g=>prefs[g]==='auto'||(g==='mode'&&timeLinked());
  let prevFrame='', prevError='';
  const sleeping=()=>pausedByHost||document.hidden;
  // The requested pose stays persistent. Alternating appearances are local
  // playback state. A pause freezes the remaining dwell time.
  let visiblePose=prefs.pose,loop=0,deadline=0,rest=0,loopKey='',busy=false,ready=false;
  function stopLoop(remain=false){
    if(remain&&deadline)rest=Math.max(1,deadline-performance.now());
    else if(!remain)rest=0;
    clearTimeout(loop);loop=deadline=0;
  }
  function syncPose(reset=false){
    const id=[prefs.pose,prefs.posecycle,prefs.posehold,prefs.still].join('/');
    if(reset||id!==loopKey){
      loopKey=id;stopLoop();visiblePose=prefs.pose;busy=false;
    }
    if(!prefs.posecycle||prefs.still||!ready)return;
    if(sleeping()){stopLoop(true);return}
    if(loop)return;
    const duration=rest||((prefs.posehold+(busy&&prefs.posemode!=='cut'?prefs.poseseconds:0))*1000);
    rest=0;deadline=performance.now()+duration;
    loop=setTimeout(()=>{
      loop=deadline=0;visiblePose=visiblePose==='float'?'kneel':'float';busy=true;
      if(!host)sync();update();
    },duration);
  }
  // The timer starts after the last frame of the transition, including a
  // cold asset load. Temporary destinations never overwrite the saved start.
  const rooms={clouds:'palace',palace:'ruins',ruins:'clouds'};
  let visibleRoom=prefs.environment,roomKey='',roomTimer=0,roomLeft=0,roomEnd=0;
  function stopRoom(keep=false){
    if(keep&&roomEnd)roomLeft=Math.max(1,roomEnd-performance.now());
    else if(!keep)roomLeft=0;
    clearTimeout(roomTimer);roomTimer=roomEnd=0;
  }
  function syncRoom(reset=false){
    const id=[prefs.environment,prefs.scenecycle,prefs.still].join('/');
    if(reset||id!==roomKey){
      stopRoom();roomKey=id;visibleRoom=prefs.environment;
    }
    if(!ready||!prefs.scenecycle||prefs.still)return;
    if(sleeping()){stopRoom(true);return}
    if(roomTimer||engine.state.arrived!==visibleRoom)return;
    const wait=roomLeft||prefs.scenehold*1000;
    roomLeft=0;roomEnd=performance.now()+wait;
    roomTimer=setTimeout(()=>{
      roomTimer=roomEnd=0;visibleRoom=rooms[visibleRoom];
      update();if(!host)sync();
    },wait);
  }
  window.addEventListener('mist-arrived',()=>syncRoom());
  const linkedPose=()=>prefs.scenecycle&&prefs.scenepose&&!prefs.posecycle&&!prefs.still;
  const activePose=()=>linkedPose()?(visibleRoom==='clouds'?'float':'kneel'):visiblePose;
  function notice(message,duration=2600){
    clearTimeout(noticeTimer);
    $('notice').hidden=!message;
    $('notice').textContent=message;
    if(message && duration)noticeTimer=setTimeout(()=>$('notice').hidden=true,duration);
  }
  function wake(ms=5400) {
    if(host)return;
    clearTimeout(wakeTimer);
    controls.classList.add('awake');
    wakeTimer=setTimeout(()=>{
      if(!settings.hidden || controls.querySelector(':focus-visible'))return;
      controls.classList.remove('awake');
    },ms);
  }
  window.addEventListener('mist-blocked',e=>notice(e.detail,4500));
  window.addEventListener('mist-ear',()=>{
    if(host||!settings.hidden||!prefs.lore)return;
    // Keep the response readable on a phone where the dock covers the folio.
    if(innerWidth<760||innerWidth/innerHeight<=.66){
      clearTimeout(wakeTimer);
      controls.classList.remove('awake');
    }
  });
  function showRenderStatus(detail){
    if(!detail)return;
    const message=detail.mode==='webgl'?'':detail.message;
    $('renderStatus').hidden=!message;
    $('renderStatus').textContent=message||'';
    if(message && detail.mode==='error')notice(message,0);
    else if(message&&!host)notice(message,6500);
  }
  window.addEventListener('prism-status',event=>showRenderStatus(event.detail));
  function update(){
    clearTimeout(clockTimer);
    const now=new Date(), active=at(prefs,now);
    syncPose();syncRoom();
    document.body.dataset.background=active.background;
    document.body.dataset.sky=active.sky;
    window.MistClock.update(prefs,now);
    window.MistStory.update({...prefs,environment:visibleRoom},active,sleeping());
    window.MistMedia.sync(prefs,host,sleeping());
    const {theme,background,sky,next}=active;
    const frame=renderState({...prefs,pose:activePose(),environment:visibleRoom},active);
    if(lightPreview&&!host)frame.quality=2;
    frame.syncFlight=linkedPose();
    const key=JSON.stringify(frame);
    if(key!==prevFrame && engine){
      engine.update(frame);
      prevFrame=key;
    }
    document.body.dataset.environment=visibleRoom;
    document.body.style.setProperty('--fade',prefs.transition+'s');
    const summary=[labels.theme[theme],labels.background[background],labels.mode[sky]].join(' · ');
    $('summary').textContent=summary;
    $('current').textContent=summary+' · '+labels.pose[activePose()];
    $('scene').setAttribute('aria-label',summary+' · '+labels.pose[activePose()]+' · '+labels.shoes[prefs.shoes]+' · '+labels.haircut[prefs.haircut]+' · '+labels.environment[visibleRoom]);
    for(const g of Object.keys(groups)){
      const when=next[g], current=labels[g][active[keyFor(g)]];
      $('hint-'+g).textContent=when?prefs[when+'time']+' 切至'+labels[g][when]:
        (prefs[g]==='linked'?'当前':'固定')+current;
    }
    if(!sleeping() && (prefs.clock||Object.keys(groups).some(scheduled)))
      clockTimer=setTimeout(update,60000-now.getSeconds()*1000-now.getMilliseconds()+40);
  }
  function syncSchedule(group){
    $('schedule-'+group).hidden=!scheduled(group);
    $('error-'+group).hidden=true;
    for(const name of groups[group].keys){
      const input=$(name+'time');
      input.value=prefs[name+'time'];input.removeAttribute('aria-invalid');
    }
  }
  function sync(syncTimes=false){
    for(const b of choices)b.setAttribute('aria-pressed',String((lightPreview&&!host&&b.dataset.key==='quality'?'2':b.dataset.key==='pose'?activePose():b.dataset.key==='environment'?visibleRoom:prefs[b.dataset.key])===b.dataset.value));
    for(const key of toggles)$(key).checked=prefs[key];
    for(const key of Object.keys(limits)){
      $(key).value=prefs[key];
      $('show-'+key).textContent=key==='loredelay'&&prefs[key]===0?'手动':
        prefs[key]+(['transition','poseseconds','posehold','loredelay','sceneseconds','scenehold'].includes(key)?' 秒':'%');
    }
    if(syncTimes)for(const group of Object.keys(groups))syncSchedule(group);
    $('explain-background').textContent={
      linked:'黑衣配亮雾，白衣配暗雾。',
      auto:'只按这组时间切换背景，不受人物配色影响。',
      bright:'人物换色时仍保留亮雾。',dark:'人物换色时仍保留暗雾。'
    }[prefs.background];
    $('poseLabel').textContent=activePose()==='float'?'跪坐':'悬空';
    $('placeLabel').textContent={palace:'圣堂',ruins:'废墟',clouds:'云海'}[rooms[visibleRoom]];
    $('room-motion').hidden=prefs.still;
    $('row-scenehold').hidden=!prefs.scenecycle;
    $('row-scenepose').hidden=!prefs.scenecycle;
    $('scenepose').disabled=prefs.posecycle;
    $('motion-settings').hidden=prefs.still;
    $('motion-static').hidden=!prefs.still;
    $('row-poseseconds').hidden=prefs.posemode==='cut';
    $('row-posehold').hidden=!prefs.posecycle;
    $('row-shadowstrength').hidden=prefs.shadow==='off';
    $('clock-options').hidden=!prefs.clock;
    $('row-eastern').hidden=prefs.clockstyle!=='arabian';
    $('spectrum-options').hidden=!prefs.spectrum;
    $('placement-options').hidden=!prefs.spectrum&&!prefs.clock;
    $('loreOptions').hidden=$('loreFormat').hidden=!prefs.lore;
    $('row-loretext').hidden=prefs.loremode!=='custom';
    $('chapterOptions').hidden=prefs.loremode==='custom';
    $('prevVerse').parentElement.hidden=$('row-loredelay').hidden=['custom','preface'].includes(prefs.loremode);
    if(document.activeElement!==$('loretext'))$('loretext').value=prefs.loretext;
    $('ears').disabled=$('earclick').disabled=prefs.still;
    $('match').hidden=!prefs.clock;
    $('listen').setAttribute('aria-pressed', String(prefs.music&&prefs.volume>0));
    $('listenLabel').textContent=prefs.music&&prefs.volume>0?'暂停':'配乐';
    $('shoeLabel').textContent={on:'高跟鞋',heel:'脱鞋',off:'平底鞋'}[prefs.shoes];
    for(const key of ['gaze','glasses'])$(key+'Quick').setAttribute('aria-pressed',String(prefs[key]));
  }
  function apply(changes){
    if(host)return;
    if(changes.quality!==undefined)lightPreview=false;
    if(changes.pose!==undefined&&linkedPose()&&changes.scenepose===undefined)changes.scenepose=false;
    if(changes.scenecycle===false&&!changes.environment)changes.environment=visibleRoom;
    if(changes.scenehold!=null)stopRoom();
    const old=prefs;
    prefs=validate(changes,prefs).state;
    for(const group of Object.keys(groups))if(old[group]!==prefs[group]||(group==='mode'&&old.theme!==prefs.theme))syncSchedule(group);
    syncPose(changes.pose!==undefined);syncRoom(changes.environment!==undefined);save('browser');sync();update();wake();
  }
  function timeEdit(group){
    if(host)return;
    const changes={};
    const inputs=groups[group].keys.map(name=>$(name+'time'));
    inputs.forEach(input=>changes[input.id]=input.value);
    const error=validate(changes,prefs).errors[group];
    const note=$('error-'+group);
    note.hidden=!error;
    note.textContent=error?error+' 暂时保留上次有效设置。':'';
    inputs.forEach(input=>input.setAttribute('aria-invalid',String(!!error)));
    if(!error)apply(changes);
  }
  function selectTab(index,focus=false){
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(index===i));
      tab.tabIndex=index===i?0:-1;
      $('pane-'+i).hidden=i!==index;
    });
    controls.classList.toggle('accessories',index>=3);
    $('scroll').scrollTop=0;
    if(focus)tabs[index].focus({preventScroll:true});
  }
  function display(open,focus=false){
    if(host)return;
    update();
    settings.hidden=!open;
    controls.classList.toggle('editing',open);
    $('gear').setAttribute('aria-expanded',String(open));
    if(open){
      sync(true);
      if(focus)$('close').focus({preventScroll:true});
    } else {
      if(focus)$('gear').focus({preventScroll:true});
      wake();
    }
  }
  for(const b of choices)b.onclick=()=>apply({[b.dataset.key]:b.dataset.value});
  for(const key of toggles)$(key).onchange=()=>apply({[key]:$(key).checked});
  for(const key of Object.keys(limits))$(key).oninput=()=>apply({[key]:Number($(key).value)});
  for(const [group,{keys}] of Object.entries(groups))for(const key of keys)
    $(key+'time').onchange=()=>timeEdit(group);
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>selectTab(i);
    tab.onkeydown=e=>{
      const target={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(target!=null){e.preventDefault();selectTab(target,true)}
    };
  });
  $('gear').onclick=()=>display(true,true);
  $('close').onclick=()=>display(false,true);
  $('done').onclick=()=>{
    const group=Object.keys(groups).find(g=>!$('error-'+g).hidden);
    if(group){
      selectTab(group==='theme'?0:1);
      $(groups[group].keys[0]+'time').focus();
      return;
    }
    display(false,true);
  };
  $('reset').onclick=()=>{apply(browserDefaults);sync(true);notice('已恢复默认设置')};
  $('poseQuick').onclick=()=>apply({pose:activePose()==='float'?'kneel':'float'});
  $('shoeQuick').onclick=()=>apply({shoes:{on:'heel',heel:'off',off:'on'}[prefs.shoes]});
  $('placeQuick').onclick=()=>apply({environment:rooms[visibleRoom]});
  $('loretext').oninput=()=>apply({loretext:$('loretext').value});
  $('loretext').onblur=()=>{$('loretext').value=prefs.loretext};
  $('match').onclick=()=>{
    const match={legend:'organ',magic:'orbit',classic:'organ',arabian:'orbit',
      sonnet:'ripple',epic:'organ',requiem:'ripple',plain:'dust'};
    apply({spectrumstyle:match[prefs.clockstyle]||'dust'});
  };
  $('demo').onclick=()=>window.MistMedia.preview();
  $('playMusic').onclick=()=>$('listen').click();
  $('listen').onclick=()=>apply(prefs.music&&prefs.volume>0?{music:false}:{music:true,volume:prefs.volume||35});
  for(const key of ['glasses','gaze'])$(key+'Quick').onclick=()=>{
    apply({[key]:!prefs[key]});
    if(key==='gaze'&&prefs.gaze)notice('视线跟随已开启 · 在画面上移动鼠标或滑动手指');
  };
  if(document.fullscreenEnabled){
    $('fullscreen').hidden=false;
    $('fullscreen').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{notice('当前浏览器不允许全屏显示')}
    };
    document.addEventListener('fullscreenchange',()=>{
      const label=document.fullscreenElement?'退出全屏':'全屏';
      $('fullscreen').setAttribute('aria-label',label);$('fullscreen').title=label;
    });
  }
  document.addEventListener('keydown',event=>{
    if(host||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
    if(event.key==='Escape'){
      if(!settings.hidden)display(false,true);
      else controls.classList.remove('awake');
      return;
    }
    if(event.key?.toLowerCase()==='s'&&!['INPUT','TEXTAREA'].includes(event.target?.tagName))display(settings.hidden,true);
    if(event.key==='Tab')wake();
  });
  document.addEventListener('pointerdown',e=>{
    if(host)return;
    if(e.target.closest?.('#story'))return;
    if(!controls.contains(e.target) && !settings.hidden)display(false);
    wake();
  },{passive:true});
  document.addEventListener('pointermove',e=>{
    if(host||!settings.hidden)return;
    if(e.clientY<92 || e.clientY>window.innerHeight-118 || controls.contains(e.target))wake();
  },{passive:true});
  document.addEventListener('focusin',()=>{if(!host)wake()});
  function visibility(){
    engine?.pause(sleeping());
    if(sleeping()){
      clearTimeout(clockTimer);stopLoop(true);stopRoom(true);window.MistStory.pause(true);
      window.MistMedia.sync(prefs,host,true);
    }
    else update();
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pageshow',visibility);
  window.addEventListener('focus',visibility);
  window.addEventListener('pagehide',()=>{engine?.pause(true);clearTimeout(clockTimer);stopLoop(true);stopRoom(true);window.MistStory.pause(true);window.MistMedia.sync(prefs,host,true);});
  // The desktop host sends property deltas. Keep the last valid copy of each clock.
  function attachHost(){
    if(host)return;
    host=true;
    clearTimeout(wakeTimer);
    controls.hidden=true;
    prefs=load('native');rawHost={...prefs};loopKey=roomKey='';stopRoom();
  }
  window.wallpaperPropertyListener={
    applyUserProperties(properties){
      attachHost();
      for(const key of Object.keys(defaults))if(properties?.[key]?.value!==undefined)
        rawHost[key]=toggles.includes(key)?[true,1,'1','true'].includes(properties[key].value):properties[key].value;
      const result=validate(rawHost,prefs);
      if(prefs.scenehold!==result.state.scenehold)stopRoom();
      prefs=result.state;
      save('native');
      const msg=Object.keys(groups).filter(g=>scheduled(g)&&result.errors[g]).map(g=>result.errors[g]).join(' ');
      if(msg!==prevError){notice(msg?msg+' 沿用上次有效时间。':'',4500);prevError=msg}
      update();
    },
    applyGeneralProperties(settings){
      window.MistMedia.fps(Number(settings?.fps));
      if(settings?.fps!=null && Number(settings.fps)>0)engine?.fps?.(Number(settings.fps));
    },
    setPaused(value){
      pausedByHost=!!value;visibility();
    }
  };
  if(!engine)showRenderStatus({mode:'error',message:'未能载入渲染器。请完整解压项目，或打开单文件预览。'});
  if(typeof window.wallpaperRegisterAudioListener==='function'||typeof window.wallpaperRegisterMediaPropertiesListener==='function')attachHost();
  sync(true);update();
  if(document.hidden)visibility();
  window.addEventListener('mist-ready',()=>{
    ready=true;syncPose();syncRoom();
    if(!host&&!prefs.music&&requested.spectrum&&(query.get('demo')==='1'||showcase))window.MistMedia.preview();
  },{once:true});
  // A real host owns the properties and must never show the browser controls.
  setTimeout(()=>{if(!host){controls.hidden=false;wake(10500)}},120);
})();
