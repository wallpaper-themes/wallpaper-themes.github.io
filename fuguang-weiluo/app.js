(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {defaults,labels,groups,limits,toggles,pad,validate,at,opposite,renderState}=window.FloatingHour;
  const engine=window.Prism, controls=$('controls'), settings=$('settings');
  const choices=Array.from(document.querySelectorAll('button[data-key]'));
  const tabs=[0,1,2].map(i=>$('tab-'+i));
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
  let lightPreview=query.get('preset')==='light';
  const rate=Number(query.get('fps'));
  if(rate>0||lightPreview)engine?.fps(rate>0?rate:30);
  const timeLinked=()=>prefs.mode==='linked'&&prefs.theme==='auto';
  const scheduled=g=>prefs[g]==='auto'||(g==='mode'&&timeLinked());
  let prevFrame='', prevError='', firstWake=true;
  const sleeping=()=>pausedByHost||document.hidden;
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
    window.MistMedia.sync(prefs,host,sleeping());
    const {theme,background,sky,next}=active;
    const frame=renderState(prefs,active);
    if(lightPreview&&!host)frame.quality=2;
    const key=JSON.stringify(frame);
    if(key!==prevFrame && engine){
      engine.update(frame);
      prevFrame=key;
    }
    document.body.dataset.background=background;
    document.body.dataset.sky=sky;
    document.body.style.setProperty('--fade',prefs.transition+'s');
    const summary=[labels.theme[theme],labels.background[background],labels.mode[sky]].join(' · ');
    $('summary').textContent=summary;
    $('current').textContent=summary+' · '+labels.pose[prefs.pose];
    $('scene').setAttribute('aria-label',summary+' · '+labels.pose[prefs.pose]+' · '+labels.shoes[prefs.shoes]);
    $('calendar').hidden=!prefs.clock;
    if(prefs.clock){
      $('time').textContent=pad(now.getHours())+':'+pad(now.getMinutes());
      $('date').textContent=(now.getMonth()+1)+'月'+now.getDate()+'日　星期'+'日一二三四五六'[now.getDay()];
    }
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
    for(const b of choices)b.setAttribute('aria-pressed',String((lightPreview&&!host&&b.dataset.key==='quality'?'2':prefs[b.dataset.key])===b.dataset.value));
    for(const key of toggles)$(key).checked=prefs[key];
    for(const key of Object.keys(limits)){
      $(key).value=prefs[key];
      $('show-'+key).textContent=prefs[key]+(key==='transition'?' 秒':'%');
    }
    if(syncTimes)for(const group of Object.keys(groups))syncSchedule(group);
    $('explain-background').textContent={
      linked:'黑衣配亮雾，白衣配暗雾。',
      auto:'只按这组时间切换背景，不受人物配色影响。',
      bright:'人物换色时仍保留亮雾。',dark:'人物换色时仍保留暗雾。'
    }[prefs.background];
    $('poseLabel').textContent=prefs.pose==='float'?'跪坐':'悬空';
    $('listen').setAttribute('aria-pressed', String(prefs.music&&prefs.volume>0));
    $('listenLabel').textContent=prefs.music&&prefs.volume>0?'暂停':'配乐';
    $('shoeLabel').textContent=prefs.shoes==='on'?'脱鞋':'穿鞋';
    for(const key of ['gaze','glasses'])$(key+'Quick').setAttribute('aria-pressed',String(prefs[key]));
  }
  function apply(changes){
    if(host)return;
    if(changes.quality!==undefined)lightPreview=false;
    const old=prefs;
    prefs=validate(changes,prefs).state;
    for(const group of Object.keys(groups))if(old[group]!==prefs[group]||(group==='mode'&&old.theme!==prefs.theme))syncSchedule(group);
    save('browser');sync();update();wake();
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
      const target={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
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
  $('poseQuick').onclick=()=>apply({pose:prefs.pose==='float'?'kneel':'float'});
  $('shoeQuick').onclick=()=>apply({shoes:prefs.shoes==='on'?'off':'on'});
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
    if(event.key?.toLowerCase()==='s'&&event.target?.tagName!=='INPUT')display(settings.hidden,true);
    if(event.key==='Tab')wake();
  });
  document.addEventListener('pointerdown',e=>{
    if(host)return;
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
    if(sleeping()){clearTimeout(clockTimer);window.MistMedia.sync(prefs,host,true)}
    else update();
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pageshow',visibility);
  window.addEventListener('focus',visibility);
  window.addEventListener('pagehide',()=>{engine?.pause(true);clearTimeout(clockTimer);window.MistMedia.sync(prefs,host,true);});
  // The desktop host sends property deltas. Keep the last valid copy of each clock.
  function attachHost(){
    if(host)return;
    host=true;
    clearTimeout(wakeTimer);
    controls.hidden=true;
    prefs=load('native');rawHost={...prefs};
  }
  window.wallpaperPropertyListener={
    applyUserProperties(properties){
      attachHost();
      for(const key of Object.keys(defaults))if(properties?.[key]?.value!==undefined)
        rawHost[key]=toggles.includes(key)?[true,1,'1','true'].includes(properties[key].value):properties[key].value;
      const result=validate(rawHost,prefs);
      prefs=result.state;
      save('native');
      const msg=Object.keys(groups).filter(g=>scheduled(g)&&result.errors[g]).map(g=>result.errors[g]).join(' ');
      if(msg!==prevError){notice(msg?msg+' 沿用上次有效时间。':'',4500);prevError=msg}
      update();
    },
    applyGeneralProperties(settings){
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
  // A real host owns the properties and must never show the browser controls.
  setTimeout(()=>{if(!host){controls.hidden=false;wake(10500)}},120);
})();
