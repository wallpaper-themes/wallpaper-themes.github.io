// 浮光手记 · original text and scene-linked pagination
((root)=>{
  'use strict';
  const book={
    dawn:{title:'第一章　破晓的雾阶',tag:'雾还没散，光已经替我推开了第一扇门。',intro:'云海停在被遗忘的天空之门前。她提着黑裙坐在雾阶边缘，听风把远处礼拜堂的晨祷，一点一点吹上云端。',
      lines:[
        '天还没亮透，云雾先漫过了窗沿。\n我替早起的光，把第一缕温度收进黑裙里。',
        '在所有钟声醒来之前，风里只有一种声音。\n很轻，像有人在云下翻开蒙尘的歌集。',
        '黑裙的褶间藏着昨夜没落完的星尘。\n一低头，它们就顺着发梢飘向人间的屋脊。',
        '我不再细数等了多少个清晨。\n只看那束晨光穿过薄雾，比昨天又向右移了一寸。',
        '雾里的路没有脚印，也不会迷失。\n只要沿着微光往下看，就能找到那座安静的屋顶。',
        '早安。若你在风里听见一段没有词的旋律，\n那是我站在云隙间，替无人的圣堂试音。'
      ]},
    dusk:{title:'第二章　停摆的晚钟',tag:'当所有钟声停息，风里仍有未唱完的余音。',intro:'黄昏停在光与影的交界。远处的铜钟早已不再报时，她却在暮云深处侧耳倾听，把散落的回声拢成一盏微火。',
      lines:[
        '晚钟停在最后一声之前，再也没有落下。\n于是黄昏变得很慢，慢得足够听清风的呼吸。',
        '在祈祷中断的地方，光没有立刻离去。\n它化作细碎的金尘，正沿着暮云缓缓升起。',
        '我坐在白昼与长夜的缝隙里，不再计算时刻。\n只看斜阳越过拱顶，把影子拉得很长很轻。',
        '被遗忘的歌谣不会归于尘土。\n它们只是借着晚风，停在云层最柔软的一页。',
        '若有迷途的人在暮色里抬头，\n愿这缕还未落尽的浮光，能替他照亮归途的石阶。',
        '别怕天黑。等最后一抹琥珀色沉入云海，\n我会换上白裙，替这片寂静点亮灯火。'
      ]},
    night:{title:'第三章　守灯的月夜',tag:'已经可以安睡了，我会替长夜守到黎明。',intro:'她换上月色般的白裙，任银辉落在肩头。夜云之下万籁俱寂，唯有微光与低语，还在无声地守护着未醒的梦。',
      lines:[
        '我把白裙浸在月光里，没有留下一丝声响。\n今夜的云海很静，像一张铺开的古老星图。',
        '有一盏小灯在雾的尽头亮着。\n那是我为夜行的人留的记号，风吹不熄。',
        '把疲惫与悲伤都留在夜色外面吧。\n在这片浮光与月影之间，没有记忆会被真正遗忘。',
        '星子滑过云隙的时候，像极了低回的圣咏。\n没有听众也无妨，月亮会替我记下每一拍休止。',
        '我已经记不清，自己是从哪一个夜晚开始等待的。\n只知道每一次抬头，星光都还认得我的名字。',
        '光敛去了，夜风很轻。……晚安。\n安心睡吧，我会一直守到第一缕晨曦重返云端。'
      ]},
    hall:{title:'第四章　琉璃穹境',tag:'拨开云隙的光扉，整片浅水都在替我倾听。',intro:'斜光穿过半透明的花窗星盘，落在珍珠般微凉的浅镜水面上。云海从左缘漫过，她收膝跪坐，在光影流转间守着一场静默的回响。',
      lines:[
        '云隙的光扉在身后轻轻合拢。\n这片庭院没有尽头，只有星盘投下的斜光替我引路。',
        '纤细的琉璃拱弧隐入远方的薄雾。\n风掠过镜面时的微响，像极了很久以前的轻声吟唱。',
        '脚下的星轨在浅水里泛着微凉的银辉。\n我沿着光痕跪坐下来，替远行的人守住这方寂静。',
        '水面很浅，浅到能盛下整片云海与星辰。\n未被写下的名字，涟漪会替它一圈圈念完。',
        '花窗星盘筛落银蓝与淡紫的碎影，\n每一粒浮起的光尘，都是一句未曾说出口的祝愿。',
        '光向右移了一寸，像谁在梦的另一端，轻轻翻过一页。\n整座琉璃穹境都在无声的微光里轻轻应和。'
      ]},
    ashes:{title:'第五章　浮光花渚',tag:'光，向右移了。花，开了。……晚安。',intro:'星盘碎裂的时候没有声音，银叶与星屑白花在水痕间悄然生长。她早已忘记自己曾在等待什么，今天依旧在浮光与镜影里度过，不再细数时间。',
      lines:[
        '光，向右移了。\n浅水光痕边那朵小小的白花，今天也安静地开了。',
        '星盘碎开的时候没有声音，只有光，\n一片一片，学着花瓣的样子轻轻落下。',
        '水面很浅，浅到只够盛下一朵白花，\n和一个不肯醒来的我。',
        '我捡起一枚半透明的琉璃残片，贴近眉心。\n隔着微凉的紫光，仿佛还能看见云端最初的倒影。',
        '于是时间开始倒着走——\n碎光回到环上，而我回到你睡着之前。',
        '花渚一片寂静，光羽伴着微风升向黎明。\n晚安。等光再一次向右移，白花会替我说早安。'
      ]},
    poem:{title:'十四行诗　浮光花渚',tag:'在碎光与花影之间，仍有轻唱未曾落幕。',intro:'写给琉璃穹境与浮光花渚的一页残诗。前八行记下破云与光移，转折之后，留给花开、倒流与晚安。',
      lines:[
        '我曾穿过破晓最深处的云海与微光，',
        '推开云隙，步入光凝成的琉璃穹境上。',
        '斜光沿着纤细拱弧一寸寸向右移往，',
        '照亮浅水里未曾写完的银色旧星象。',
        '澄镜映着长裙，涟漪替我收藏了过往，',
        '浮萤掠过指尖，像谁轻轻叩响了微凉。',
        '无风的庭院替远行之人守住这一方，',
        '直到星盘边缘，悄然亮起一缕淡金芒。',
        '花窗星盘在无声中裂作满天碎光飘荡，',
        '银色雾叶垂落，替水面系上温柔的霜。',
        '浅痕间白花初绽，把夜色点成梦模样，',
        '于是金银时轮倒转，碎光沿原路归航。',
        '水面很浅，只够盛下一朵花与旧诗行，',
        '晚安。光再右移时，白花会替我迎朝阳。'
      ]}
  };
  const response=[
    ['嘘……左耳正侧耳倾听呢，\n琉璃穹境里，微风正沿着浅水轻轻歌唱。','别碰歪了左耳尖上的光尘，\n那是刚从花窗星盘飘下来的。','左边的耳朵听见了——\n水面静下来的地方，还有一朵白花绽开的声音。','好痒……左耳替你记下这声晚安了，\n连云雾都不会告诉。'],
    ['右耳捕捉到了一缕很轻的回声。\n是你穿过云隙的光扉了吗？','光向右移了一寸，\n刚好落在我右耳的绒毛上，暖洋洋的。','右边的耳朵最会保存秘密。\n就算星盘碎成花瓣，你的话也不会被遗忘。','嗯？我没睡着。\n右耳只是在听月光落在花渚上的脚步声。']
  ];
  const $=id=>document.getElementById(id);
  const panel=$('story'),text=$('passage'),title=$('chapterTitle'),pager=$('folio');
  const serial=n=>String(n).padStart(2,'0');
  let cfg,chapter,signature='',page=0,timer=0,asleep=false,interlude='';
  let replies=[0,0],particles=0,deadline=0,remaining=0,layout='';
  function sheets(){
    const current=book[chapter];
    if(interlude)return [[interlude]];
    if(cfg.loremode==='custom')return [[cfg.loretext||root.FloatingHour.defaults.loretext]];
    if(cfg.loremode==='preface')return [[current.tag,current.intro]];
    if(cfg.loremode==='verse')return current.lines.map(line=>[line]);
    if(chapter==='poem')return [current.lines.slice(0,4),current.lines.slice(4,8),current.lines.slice(8,12),current.lines.slice(12)];
    return [current.lines.slice(0,3),current.lines.slice(3)];
  }
  function schedule(){
    clearTimeout(timer);timer=0;deadline=0;
    if(asleep||!cfg.lore)return;
    if(!interlude&&(cfg.still||!cfg.loredelay||sheets().length===1))return;
    const wait=remaining|| (interlude?4300:cfg.loredelay*1000);
    remaining=0;
    deadline=performance.now()+wait;
    timer=setTimeout(()=>{deadline=0;if(interlude){interlude='';draw()}else flip(1)},wait);
  }
  function draw(animated=true){
    const pages=sheets();
    const lines=pages[page%pages.length];
    title.textContent=interlude?'耳边私语':cfg.loremode==='custom'?'浮光手记':book[chapter].title;
    pager.hidden=pages.length<2;
    panel.dataset.mode=interlude?'verse':cfg.loremode;
    $('pageMark').textContent=serial(page+1)+'  /  '+serial(pages.length);
    text.replaceChildren(...lines.map(line=>{
      const p=document.createElement('p');p.textContent=line;return p;
    }));
    if(animated&&!asleep&&!cfg.still&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      text.getAnimations?.().forEach(a=>a.cancel());
      text.animate?.([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:interlude?220:530,easing:'ease-out'});
    }
    schedule();
  }
  function flip(step=1){
    if(!cfg?.lore||asleep)return;
    remaining=0;
    if(interlude){interlude='';draw();return;}
    const n=sheets().length;
    page=(page+step+n)%n;draw();
  }
  function pause(sleep){
    if(asleep===sleep)return;
    asleep=sleep;
    if(sleep){
      if(deadline)remaining=Math.max(1,deadline-performance.now());
      clearTimeout(timer);timer=deadline=0;
      $('spark').hidden=true;
    }else if(cfg)schedule();
  }
  function update(s,scene,sleep){
    cfg=s;
    pause(sleep);
    const side=s.lorepos==='auto'?document.body.dataset.side:s.lorepos;
    panel.hidden=!s.lore;panel.dataset.side=side;panel.dataset.box=s.lorebox;
    panel.style.opacity=s.loreopacity/100;
    document.body.classList.toggle('reading',s.lore);
    document.body.classList.toggle('has-clock',s.clock);
    document.body.classList.toggle('has-spectrum',s.spectrum);
    document.body.classList.toggle('long-story',s.lore&&['chapter','preface','custom'].includes(s.loremode));
    if(!s.lore){clearTimeout(timer);timer=deadline=remaining=0;signature='';interlude='';return;}
    const name=s.lorechapter==='linked'?(s.environment==='ruins'?'ashes':s.environment==='palace'?'hall':scene.sky==='day'?'dawn':scene.sky):s.lorechapter;
    const id=JSON.stringify([name,s.loremode,s.loretext]),until=[s.still,s.loredelay].join(',');
    if(signature!==id){
      chapter=name;page=0;interlude='';remaining=0;
      draw(!!signature);signature=id;
    }else if(layout!==until){remaining=0;schedule()}
    layout=until;
  }
  function reply(e){
    if(!cfg||asleep||!cfg.earclick)return;
    const {side,x,y}=e.detail,glint=$('spark');
    clearTimeout(particles);
    glint.hidden=false;glint.style.left=x+'px';glint.style.top=y+'px';
    glint.replaceChildren();
    for(let i=0;i<6;i++){
      const item=document.createElement('i');
      const a=i*Math.PI/3-.41,r=28+14*(i%3);
      item.style.setProperty('--dx',Math.round(r*Math.cos(a))+'px');
      item.style.setProperty('--dy',Math.round(r*Math.sin(a)-16)+'px');
      item.style.animationDelay=i*26+'ms';glint.append(item);
    }
    particles=setTimeout(()=>{glint.hidden=true},1050);
    if(cfg.lore&&cfg.loremode!=='custom'){
      interlude=response[side][replies[side]++%response[side].length];
      remaining=0;draw();
    }
  }
  root.addEventListener('mist-ear',reply);
  $('earlier').onclick=()=>flip(-1);$('later').onclick=()=>flip(1);
  $('prevVerse').onclick=()=>flip(-1);$('nextVerse').onclick=()=>flip(1);
  text.onclick=()=>flip(1);
  root.MistStory={pause,update,flip,get state(){return {page,chapter,interlude,active:!!timer,asleep}}};
})(window);
