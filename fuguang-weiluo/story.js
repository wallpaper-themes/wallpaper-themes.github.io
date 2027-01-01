// 浮光手记 · original text and scene-linked pagination
((root)=>{
  'use strict';
  const book={
    dawn:{title:'第一章　晨雾邮差',tag:'我替清晨收过一封信。',intro:'城还没醒，云海已经涨到了窗沿。她提起黑裙，沿着屋脊去找那个忘记写地址的人。',
      lines:[
        '别急着开窗。今天的云涨得很高，\n一开窗，就要流进你的房间了。',
        '我在雾里捡到一封信，\n收信人那一栏，画着一盏还亮着的灯。',
        '黑裙有个好处。掉在哪一道褶子里的星星，\n天亮了也找得见。',
        '我绕着钟楼飞了三圈。\n第四圈，终于看见你打了个呵欠。',
        '信里只有一句话。\n“醒来以后，记得看看窗外。”',
        '你抬头的那一刻，\n我正忙着把一朵云从发梢上摘下来。'
      ]},
    dusk:{title:'第二章　漏掉的一刻',tag:'晚钟少敲了一下。',intro:'钟匠翻遍了发条箱。她却听见，那一小段丢失的时间正在裙袋里打呼噜。',
      lines:[
        '暮色是从屋顶开始的。\n我坐在最高的那片瓦上，等它漫过鞋尖。',
        '你听见了吗？\n今天的晚钟，比昨天少了一声。',
        '那一刻钟被我藏起来了。\n它滚烫得像一颗刚出炉的栗子。',
        '给你。可以拿去多睡一会儿，\n也可以用来把没说完的话说完。',
        '倘若还是不够，我们就慢慢走。\n绕过钟楼的路，向来比地图上长。',
        '等最后一扇窗也点亮了，\n我再把剩下的金色还给天空。'
      ]},
    night:{title:'第三章　月亮的背面',tag:'今夜，换我来守灯。',intro:'她穿上白裙，把影子折好压在枕下。城里的猫都认得她，偶尔也借她的月光赶路。',
      lines:[
        '我把白裙晾在月亮上，\n收回来时，口袋里多了一片潮声。',
        '星星落在窗台上会有声音。\n很轻，像你翻过一页书。',
        '我听见你说了晚安。\n左耳听了一遍，右耳还想再听一遍。',
        '别数了。总有几颗星星躲在我身后，\n等你睡着才肯出来。',
        '有一盏灯迟迟不肯熄。\n我坐在云边，陪它又亮了一会儿。',
        '睡吧。明早我来敲窗，\n用一小截还没化掉的月光。'
      ]},
    hall:{title:'第四章　回声的名字',tag:'这座圣堂记得每个来过的人。',intro:'石阶尽头有一扇没有锁的门。她守的是门后那片寂静，好让走远的声音还能找到归路。',
      lines:[
        '请把脚步放轻一点。\n穹顶上，有一枚回声刚刚睡着。',
        '我小时候以为，玫瑰窗是会开的。\n每年春天，都来这里等上好几天。',
        '后来我学会了看地面。\n花瓣每天都在大理石上，开得很慢。',
        '骑士把剑留在门外，\n只带进来一个想念了很久的名字。',
        '我试着轻轻叫了你一声。\n从最远的拱门下，走回了两个你。',
        '你若又走到这里，认准那束斜光。\n我给你留的座位，就在它旁边。'
      ]},
    ashes:{title:'第五章　花窗的碎片',tag:'春天比钟声先回到了这里。',intro:'藤蔓沿着断柱慢慢往上爬。她捡起一块花窗的碎片，隔着那片浅蓝色，找到了很多年前坐过的石阶。',
      lines:[
        '屋顶不见了。\n现在，云也能进来坐一会儿了。',
        '火停了很久，藤蔓才爬到窗边。\n今天，它又长出一片新叶。',
        '我认得这块石头。\n以前是琴台，现在开满了小白花。',
        '别踩那片青苔。\n有一束光，每天都在那里歇脚。',
        '我把分针往回拨了一格。\n碎掉的花瓣，纷纷往天上落。',
        '幸好你还记得，那扇窗的样子。\n再说一遍吧，我照着你的话把它拼好。'
      ]},
    poem:{title:'十四行诗　浮光未落',tag:'请借我最后一行。',intro:'一张从云上寄来的薄笺。她把前十二行留给长夜，最后两行，留给了拆信的人。',
      lines:[
        '我把黄昏别在黑裙上，','沿着晚钟走过旧城墙。','一群白鸟掠低了翅膀，','把你的来信投进斜阳。','信里说北方落了初霜，','桥下的水冻住了月亮。','我解下发间细细的光，','请它去照一照你的窗。','可风绕过了千重回廊，','只捎回一缕桂花的香。','我这才听见门边的响，','是你把行囊搁在阶上。','那封回信还差最后两行，','你说，留到明天吧，夜还长。'
      ]}
  };
  const response=[
    ['呀，左边这只耳朵，\n正替你听远处的钟声呢。','嘘，躲在左耳尖上的那颗星星要醒了。','你是不是也听见了？\n风把你的名字念倒了。','好痒……发带都快被你碰歪了。'],
    ['右边这只耳朵很灵。\n你小声说，我也听得见。','听到了，听到了。\n这一回，是你的指尖先打的招呼。','本来只借你摸一下的。\n好吧，再一下。','嗯？我没睡。\n刚才只是在听月亮走路。']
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
