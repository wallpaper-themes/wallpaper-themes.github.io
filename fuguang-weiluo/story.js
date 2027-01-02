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
    hall:{title:'第四章　无人的圣咏',tag:'推开锈迹斑斑的门，礼拜堂里只剩光在倾听。',intro:'斜光穿过高窗，落在象牙白的旧石柱与蒙尘的歌集上。无人的圣堂里没有喧哗，她收膝跪坐，在光尘中守着一场静默的弥撒。',
      lines:[
        '锈迹斑斑的门在身后轻轻合拢。\n长廊空无一人，只有高窗投下的斜光替我引路。',
        '蒙尘的圣歌集还摊开在旧石台上。\n风翻动书页的声响，像极了很久以前的合唱。',
        '脚下的星图铭刻在冰凉的石板之间。\n我沿着微光跪坐下来，替远行的人守住这方寂静。',
        '角落里那座为汝之名而留的石碑，依旧空白。\n没关系，未被写下的名字，回声会替它一字字念完。',
        '玫瑰花窗筛落琥珀与银蓝的碎影，\n每一粒浮起的光尘，都是一句未曾说出口的祝祷。',
        '这是一场没有听众的弥撒。\n可当管风琴的余韵漫过穹顶，整座圣堂都在轻轻应和。'
      ]},
    ashes:{title:'第五章　灰烬与白花',tag:'光，向右移了。花，开了。……晚安。',intro:'祈祷化作灰烬之后，藤蔓与青苔爬上了断柱。她早已忘记自己曾在等待什么，今天依旧在无声的礼拜堂里度过，不再细数时间。',
      lines:[
        '光，向右移了。\n石缝间那朵小小的白花，今天也安静地开了。',
        '即使光芒终有一天忘记了你的名字，\n这片长满青苔的废墟，也会替它温柔地铭记。',
        '祈祷化为灰烬，穹顶向天空敞开。\n你的歌却未归于尘土，仍在穿过残拱的风中徘徊。',
        '我捡起一枚碎裂的花窗，贴近眉心。\n隔着半透明的微光，仿佛还能看见天堂曾在此处的模样。',
        '若你愿意，请把时钟的指针轻轻往回拨一格。\n看灰烬升回高窗，碎裂的流光沿原路重归完整。',
        '废墟一片寂静，微尘伴着低唱升向黎明。\n把悲伤留在这里吧……晚安，愿今夜的梦没有荒芜。'
      ]},
    poem:{title:'十四行诗　浮光圣咏',tag:'在灰烬与浮光之间，仍有歌声未曾落幕。',intro:'写给无人礼拜堂的一页残诗。前十二行记下破云、碎窗与花开，最后两行，留给在光影里重逢的人。',
      lines:[
        '我曾穿过破晓最深处的云海与微光，',
        '推开锈门，步入空无一人的古旧圣堂。',
        '斜阳沿着灰白石柱一寸寸向右移往，',
        '照亮蒙尘歌集里未曾唱完的旧乐章。',
        '后来大火吞没了穹顶与彩绘的玫瑰窗，',
        '祈祷化作灰烬，钟声停在断壁的中央。',
        '藤蔓攀上残拱，替岁月抚平焦黑的伤，',
        '石缝开出白花，在寂静里吐露着微香。',
        '纵使光芒遗忘，废墟仍将你名字珍藏，',
        '未归尘土的歌谣，依旧在晚风里回响。',
        '我不再细数时间，只守着浮光与月凉，',
        '等碎裂的花窗随倒流的指针重回原样。',
        '当所有喧嚣落定，请侧耳听这一曲低唱，',
        '花已开了，夜色温柔，道一声晚安无恙。'
      ]}
  };
  const response=[
    ['嘘……左耳正侧耳倾听呢，\n无人的礼拜堂里，风还在轻轻歌唱。','别碰歪了左耳尖上的光尘，\n那是刚从玫瑰花窗飘下来的。','左边的耳朵听见了——\n钟声停息的地方，还有一朵花开的声音。','好痒……左耳替你记下这声晚安了，\n连风都不会告诉。'],
    ['右耳捕捉到了一缕很轻的回声。\n是你推开那扇旧圣堂的门了吗？','光向右移了一寸，\n刚好落在我右耳的绒毛上，暖洋洋的。','右边的耳朵最会保存秘密。\n就算祈祷化作灰烬，你的话也不会被遗忘。','嗯？我没睡着。\n右耳只是在听月光穿过断柱的脚步声。']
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
