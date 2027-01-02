(function (root) {
  'use strict';
  const defaults = Object.freeze({
    "haircut":"loose","environment":"clouds",scenecycle:false,sceneseconds:5,scenehold:28,scenepose:true,"shadow":"natural","loremode":"verse","lorechapter":"linked","lorebox":"vellum","lorepos":"auto","earclick":true,"lore":true,"shadowstrength":100,"loreopacity":92,"loredelay":16,"loretext":"光向右移了一寸，浅水里的白花也开了。别急着赶路，这片琉璃穹境替你留着晚安。",
    "clockstyle":"legend","spectrumstyle":"dust","clockside":"auto","posemode":"arc","clockdate":true,"eastern":false,"posecycle":false,"clockscale":100,"spectrumgain":100,"poseseconds":3,"posehold":45,
    pose:'float', shoes:'on', gaze:false, glasses:false,
    theme:'auto', blacktime:'07:00', whitetime:'19:00',
    background:'linked', brighttime:'07:00', darktime:'19:00',
    mode:'linked', daytime:'07:00', dusktime:'17:30', nighttime:'19:00',
    transition:4, speed:100, hair:100, fog:100, dust:true,
    quality:'3', clock:false, still:false,
    volume:35, skirt:70, cloud:100, light:100, warmth:0, pos:62, zoom:96, music:true, ears:true, front:true, spectrum:false
  });
  const labels = {
    haircut:{"loose":"原版长发","braids":"星结双辫","pony":"缎带高马尾","twin":"卷发双马尾"},
    environment:{"clouds":"朦胧云海","palace":"琉璃穹境","ruins":"浮光花渚"},
    shadow:{"natural":"原版 · 落地","pool":"柔和浅影","cast":"斜光投影","echo":"幽蓝叠影","glass":"水镜倒影","off":"关闭"},
    loremode:{"verse":"单句","chapter":"章节","preface":"卷首语","custom":"自定义"},
    lorechapter:{"linked":"随景","dawn":"晨雾","dusk":"暮钟","night":"月色","hall":"穹境","ashes":"花渚","poem":"十四行诗"},
    lorebox:{"vellum":"雾面","ink":"墨晶","bare":"无底衬"},
    lorepos:{"auto":"自动","left":"左侧","right":"右侧"},

    clockstyle:{"legend":"中世纪传奇","magic":"剑与魔法","classic":"古典 · 罗马钟","arabian":"阿拉伯 · 星月","sonnet":"十四行诗","epic":"英雄史诗","requiem":"亡灵序曲","plain":"原版 · 简约"},
    spectrumstyle:{"organ":"圣堂管风琴","orbit":"星月花窗","ripple":"诗行涟漪","dust":"原版 · 星尘"},
    clockside:{"auto":"自动","left":"左侧","right":"右侧"},
    posemode:{"arc":"连贯动作","mist":"云雾隐现","cut":"直接切换"},

    pose:{float:'悬空',kneel:'跪坐'}, shoes:{on:'平底鞋',heel:'高跟鞋',off:'脱鞋'},
    theme:{auto:'定时',black:'黑裙',white:'白裙'},
    background:{linked:'联动',auto:'定时',bright:'亮雾',dark:'暗雾'},
    mode:{linked:'联动',auto:'定时',day:'银昼',dusk:'薄暮',night:'月夜'},
    quality:{'1':'节能','2':'柔雾','3':'原生','4':'逐帧'}
  };
  const groups = {
    theme:{name:'人物',keys:['black','white']},
    background:{name:'背景',keys:['bright','dark']},
    mode:{name:'天色',keys:['day','dusk','night']}
  };
  const limits={sceneseconds:[2,12],scenehold:[5,300],shadowstrength:[0,160],loreopacity:[30,100],loredelay:[0,90],
    clockscale:[65,135],spectrumgain:[20,200],poseseconds:[1,6],posehold:[8,300],
    transition:[1,40],speed:[30,150],hair:[0,150],fog:[0,150],
    volume:[0,100],skirt:[0,150],cloud:[0,200],light:[65,120],warmth:[-50,50],pos:[20,80],zoom:[60,100]};
  const toggles=['scenecycle','scenepose','earclick','lore',"clockdate","eastern","posecycle",'gaze','glasses','dust','clock','still','ears','front','spectrum','music'];
  const pad=n=>String(n).padStart(2,'0');
  function parse(value) {
    const match=/^(\d{1,2})[:：]([0-5]\d)$/.exec(String(value).trim());
    return match && +match[1]<24 ? 60*Number(match[1])+Number(match[2]) : -1;
  }
  const format=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  // All three clocks are independent. An invalid edit affects only its own schedule.
  function validate(patch,previous=defaults) {
    const state={...previous},errors={};
    if(!patch || typeof patch!=='object')patch={};
    if(typeof patch.loretext==='string')state.loretext=Array.from(patch.loretext.trim().replace(/\s+/g,' ')).slice(0,96).join('');
    for(const [key,options] of Object.entries(labels)){
      const chosen=String(patch[key]);
      if(own(options,chosen))state[key]=chosen;
    }
    for(const key of toggles)if(typeof patch[key]==='boolean')state[key]=patch[key];
    for(const [key,[min,max]] of Object.entries(limits)){
      const value=Number(patch[key]);
      if(Number.isFinite(value) && patch[key]!==null && patch[key]!=='')
        state[key]=Math.round(Math.max(min,Math.min(value,max)));
    }
    for(const [group,{name,keys}] of Object.entries(groups)){
      const values=keys.map(key=>parse(own(patch,key+'time')?patch[key+'time']:previous[key+'time']));
      if(values.includes(-1))errors[group]=name+'切换时间请用 24 小时制，例如 07:00。';
      else if(new Set(values).size!==keys.length)errors[group]=name+'的开始时间不能重复。';
      else keys.forEach((k,i)=>state[k+'time']=format(values[i]));
    }
    return {state,errors};
  }
  function opposite(theme){return theme==='black'?'bright':'dark';}
  function at(state,now){
    const minute=now.getHours()*60+now.getMinutes();
    const next={};
    function resolve(key) {
      if(key==='mode' && state.mode==='linked'){
        if(state.theme!=='auto')return state.theme==='black'?'day':'night';
      }else if(state[key]!=='auto')return state[key];
      const ordered=groups[key].keys.map(name=>({name,ago:(minute-parse(state[name+'time'])+1440)%1440}))
        .sort((a,b)=>a.ago-b.ago);
      next[key]=ordered[ordered.length-1].name;
      return ordered[0].name;
    }
    const theme=resolve('theme'), sky=resolve('mode');
    const background=state.background==='linked'?opposite(theme):resolve('background');
    return {theme,sky,background,next};
  }
  function renderState(s,active){
    const {pose,shoes,gaze,glasses,still,dust,transition}=s;
    return {pose,haircut:s.haircut,earclick:s.earclick,environment:s.environment,sceneseconds:s.sceneseconds,shadow:s.shadow,shadowstrength:s.shadowstrength,posemode:s.posemode,posecycle:s.posecycle,poseseconds:s.poseseconds,shoes,gaze,glasses,still,dust,transition,theme:active.theme,
      sky:active.sky,background:active.background,quality:Number(s.quality),
      hair:s.hair/100,speed:s.speed/100,fog:s.fog/100,skirt:s.skirt/100,ears:s.ears,front:s.front,
      cloud:s.cloud/100,light:s.light,warmth:s.warmth,pos:s.pos,zoom:s.zoom};
  }
  root.FloatingHour={defaults,labels,groups,limits,toggles,pad,parse,format,validate,at,opposite,renderState};
})(typeof window==='undefined'?module.exports:window);
