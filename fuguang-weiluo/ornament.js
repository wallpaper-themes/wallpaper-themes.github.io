// Ornament is completely static between minutes. All contours are inline so
// the embedded browser renders exactly the same digits with no network access.
((root)=>{
  'use strict';
  const pad=n=>String(n).padStart(2,'0');
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const group=(transform,content)=>`<g transform="${transform}">${content}</g>`;
  const at=(x,y,s,body)=>group(`translate(${x} ${y}) scale(${s})`,body);
  const spin=(angle,body)=>group(`rotate(${angle})`,body);
  const mirror=body=>body+group('translate(500 0) scale(-1 1)',body);
  const spoke=(n,body)=>seq(n,i=>spin(360*i/n,body));
  const ink='var(--face)',edge='var(--alloy)',stone='var(--jewel)',none='none';
  const path=(d,color=edge,w=1.65,fill=none,opacity=1)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="${fill}" opacity="${opacity}"/>`;
  const fill=(d,color=edge,a=1)=>path(d,none,0,color,a);
  const ring=(x,y,r,color=edge,w=1.5,a=1)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke-width="${w}" stroke="${color}" fill="none" opacity="${a}"/>`;
  const dot=(x,y,r,c=stone)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
  const cut=(x,y,s,c=stone)=>at(x,y,s,fill('M0-8 4 0 0 8-4 0Z',c));
  const star=(x,y,s,c=edge)=>at(x,y,s,fill('M0-13Q1-1 10 0 1 1 0 13-1 1-10 0-1-1 0-13Z',c));
  const gem=(x,y,r)=>at(x,y,r, path('M0-11 7 0 0 11-7 0Z',edge,1.6)+cut(0,0,.91)+fill('M0-7V5L-3 0Z',ink,.5));
  const leaf=fill('M0 0 Q-14-6-5-22Q6-12 0 0Z');
  const fleur=fill('M0 3C-5-7-9-11-14-4Q-11-17-3-10L0-24 3-10Q11-17 14-4C9-11 5-7 0 3M-6 0H6L0 7Z');
  const rosette=(x,y,r,n=8)=>at(x,y,r,ring(0,0,28)+ring(0,0,25,edge,1)+
    spoke(n,path('M0-4C-5-8-10-17 0-24C10-17 5-8 0-4Z',edge,1.25)+cut(0,-16,.6))+
    ring(0,0,6,ink,1.4)+dot(0,0,3));
  const type=(x,y,size,txt,c=ink,spacing=2)=>`<text x="${x}" y="${y}" font-family="'Palatino Linotype',Georgia,'STSong','SimSun',serif" text-anchor="middle" letter-spacing="${spacing}" fill="${c}" font-size="${size}" stroke="none">${txt}</text>`;
  const arcTicks=(size,step,from,to,len=7)=>seq(to-from+1,i=>spin((from+i)*step,path(`M0 ${-size}v${i%5?len:len*1.86}`,i%5?edge:ink,i%5?1:1.9,none,i%5?.78:1)));
  // Place each pair on optical centers with proportional spacing and a fixed
  // colon / sword, regardless of the date, language or available local fonts.
  function numerals(s,code,cx,y,h,dist,tracking=9,stretch=1){
    let data=root.FloatingDigits[s],unit=h*.001;
    const pair=(chars,center)=>{
      let [a,b]=[...chars].map(c=>data[c]);
      const bw=b[0]*unit*stretch+tracking,aw=a[0]*unit*stretch+tracking;
      return group(`translate(${center} ${y})`,
        group(`translate(${-bw/2} 0) scale(${unit*stretch} ${unit})`,fill(a[1],ink))+
        group(`translate(${aw/2} 0) scale(${unit*stretch} ${unit})`,fill(b[1],ink)));
    };
    return pair(code.slice(0,2),cx-dist)+pair(code.slice(-2),cx+dist);
  }
  const colon=(y,h=17)=>cut(250,y-h,1.05)+cut(250,y+h,1.05);
  function legend(code){
    // Tracery and lancet arches, a trefoil crown and two flanking spires.
    const pinnacle=path('M44 222V135L54 115 64 135V222M48 210V156Q48 146 54 141Q60 146 60 156V210M41 138H67M44 130H64M43 219H65M46 227H62M48 234 54 250 60 234',edge,2)+
      fill('M54 89 58 116 54 126 50 116Z M51 204V164L54 155 57 164V204Z',stone)+
      path('M15 180H34L44 170M25 191H36L44 183M54 109V85M64 151L72 141V112L82 99',edge,1.45)+star(15,180,.65)+cut(54,81,.88,ink);
    return mirror(pinnacle+path('M68 133C108 84 176 110 250 24 M79 132C123 85 187 115 250 37 M78 127C130 117 162 124 198 94L211 81M216 49Q180 93 114 92M124 97Q161 96 190 77',edge,2)+
      path('M80 235H176C196 235 208 241 218 250H250M66 241H160L172 249H194L205 257H250M99 246L120 252H150',edge,1.7)+
      path('M128 102Q162 91 182 113Q198 120 192 104Q184 101 185 109M170 96Q161 105 154 100',edge,1.3)+
      cut(104,108,.75)+cut(154,94,.6)+cut(211,62,.8)+at(89,103,.63,fleur)+at(232,45,.66,fleur)+
      gem(88,238,.59)+seq(5,i=>dot(110+i*12,232,1.5,edge)))+
      at(250,26,.93,fleur)+rosette(250,82,1.39,10)+
      numerals('legend',code,250,177,94,84)+colon(176)+gem(250,252,1.35)+
      mirror(path('M73 279H111L122 272H132',edge,1.3)+cut(67,279,.65));
  }
  function magic(code){
    const sword=fill('M250 22 255 45 253 88 262 104 257 207 250 239 243 207 238 104 247 88 245 45Z',edge)+
      fill('M250 105 255 111 253 204 250 231Z',ink)+
      path('M245 43H255M245 48H255M245 55H255M245 62H255M245 69H255',ink,2.2)+
      path('M250 99Q219 77 202 91L214 94 196 103Q215 100 226 102L250 115 274 102Q285 100 304 103L286 94 298 91Q281 77 250 99Z',edge,1.5,stone)+
      gem(250,102,1.41)+gem(250,28,1.1);
    return '<defs><clipPath id="sky-dial"><path d="M-152-152H152V-51H-152ZM-152 51H152V152H-152Z"/></clipPath></defs>'+
      at(250,164,1,'<g clip-path="url(#sky-dial)">'+ring(0,0,135,edge,1.05,.65)+ring(0,0,130,edge,1.55,.82)+ring(0,0,104,edge,1,.48)+
      arcTicks(123,3,-24,24,4)+spin(180,arcTicks(123,3,-24,24,4))+
      spoke(8,path('M0-141 -5-129 0-117 5-129Z',edge,1.2)+dot(0,-129,2.2,stone))+
      path('M0-116 100.46 58 -100.46 58Z',edge,1,none,.43)+
      spin(180,path('M0-116 100.46 58 -100.46 58Z',edge,1,none,.43))+'</g>')+
      mirror(path('M7 164H53M53 153 44 164 53 175 M56 144Q71 94 118 95 M56 184Q77 231 118 233',edge,1.5)+
        path('M142 70Q78 74 51 131 M138 251Q68 244 46 196',edge,1.05)+gem(34,164,1.03)+star(82,83,.85)+star(111,228,.66,stone)+dot(94,70,1.9,ink))+
      numerals('magic',code,250,164,91,98,8)+sword+gem(250,288,.72);
  }
  function classic(code,now){
    const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    const hand=(deg,len,w)=>spin(deg,fill(`M0 ${-len} L${w} ${-len+26} 2.2 -8 3.8 22 0 28 -3.8 22 -2.2 -8 ${-w} ${-len+26}Z`,ink)+
      cut(0,21,.86,edge)+dot(0,22,1.3,stone));
    const dial=ring(0,0,167,edge,2)+ring(0,0,162,edge,.95)+ring(0,0,145,edge,1.35)+ring(0,0,111,edge,1.4)+
      ring(0,0,107,edge,.72)+arcTicks(159,6,0,59,5)+
      seq(12,i=>{const a=i*Math.PI/6;return type(128*Math.sin(a),-128*Math.cos(a)+7,21,nums[i],ink,.4)})+
      spoke(12,cut(0,-104,.46,edge))+ring(0,0,35,edge,.9,.48)+spoke(12,path('M0-35 -3-17 0-10 3-17Z',edge,.86,none,.42))+
      at(0,-76,.54,fleur)+hand((now.getHours()%12)*30+now.getMinutes()*.5,75,6)+hand(now.getMinutes()*6,105,4.6)+dot(0,0,8,edge)+dot(0,0,4.4,stone);
    const olive=path('M200 360Q76 320 63 173Q45 126 92 80M68 213Q42 176 46 146',edge,2)+
      seq(9,i=>{let a=.027+i*.142,x=250-189*Math.cos(a),y=181+189*Math.sin(a);
        return at(x,y,1,spin(-57.3*a-47,leaf)+spin(-57.3*a+32,leaf)+dot(-3,2,2.3))})+
      path('M62 178Q86 144 50 116Q57 138 62 178',edge,1.5)+at(55,114,.82,leaf);
    return at(250,183,1,dial)+mirror(olive)+gem(250,16,.83)+
      numerals('classic',code,250,386,42,40,4)+cut(250,378,.55)+cut(250,393,.55);
  }
  function arabian(code){
    const blossom=spoke(8,path('M0-44 12-31 8-14 0-9 -8-14 -12-31Z',edge,1.35)+cut(0,-26,.87)+
      path('M-12-31 0-16 12-31',edge,.85))+ring(0,0,9,edge,1.8)+dot(0,0,4);
    const moon=fill('M15-25 A28 28 0 1 0 16 25 A32 32 0 0 1 15-25Z',edge)+star(13,0,1.06,stone);
    return mirror(path('M61 234V145C8 100 96 68 163 65Q219 62 250 15M68 231V142C27 106 95 78 162 73Q228 66 250 28M79 125C68 100 119 88 173 84Q193 84 205 74',edge,2)+
      path('M62 147V73M55 76H69M50 149V200M50 212V241 M43 192V132M35 154V184',edge,1.25)+
      path('M68 220Q90 231 122 231H202Q222 231 250 250M69 230Q90 239 127 239H198Q224 239 250 260',edge,1.8)+
      gem(50,211,.86)+dot(35,189,2.8)+at(115,88,.56,blossom)+at(176,77,.39,blossom)+
      at(95,234,.44,blossom)+cut(62,66,.73)+cut(70,198,.69)+cut(43,128,.67))+
      at(250,82,.96,moon)+star(250,16,.77,ink)+at(250,171,.52,blossom)+
      numerals('arabian',code,250,169,98,95,10)+gem(250,257,.71);
  }
  function sonnet(code){
    const rose=path('M0 0C-13-4-6-12 2-9C14-6 9 6-3 4C-20 4-19-18-2-16C12-16 20-6 14 6C6 20-13 19-19 6C-30-16-9-35 6-20C28-26 30-4 21 4C27 19 11 31-2 25C-15 32-29 17-22 10C-34 3-30-12-20-14M14-17 Q3-20-6-11 M-13-3Q-13 13-1 16 M21 4Q14 3 5 12',stone,2.35)+
      fill('M-3 7 Q11 3 18-7Q19 7-3 7M-19-4Q-23-14-13-17L-16-8Z',stone);
    const feather=path('M-19 38Q13-19 86-58M0 8Q5-32 36-42L25-28Q43-45 52-47L48-39Q61-56 97-62Q81-46 78-32L59-29 71-26Q60-13 39-10L45-7Q31 5 7 2',edge,1.9)+
      fill('M3 1Q15-23 35-34L24-21Q42-32 53-39L48-31Q61-42 84-55Q42-28 3 1',edge,.65)+
      path('M21-10 43-10M29-17 56-19 M38-25 65-30 M45-29 72-37 M62-41 80-46',edge,1.1);
    const branch=path('M70 238C90 197 123 254 48 255C-15 255 58 205 101 225C157 251 184 260 250 232M56 220Q12 180 48 151M51 208Q52 193 68 192Q71 202 51 208M120 101C99 68 149 46 211 73Q271 111 333 54M181 72Q226 32 254 76T325 81Q360 63 347 50',edge,1.57)+
      path('M118 212Q175 253 239 232Q285 218 350 238C425 266 455 185 471 220C474 248 389 244 384 267 M85 260Q138 241 163 262T225 257',ink,1.48);
    return branch+at(105,94,.88,rose)+at(68,136,.54,rose)+at(446,214,.51,rose)+
      at(115,68,.9,spin(-50,leaf))+at(84,91,1,spin(-76,leaf))+at(79,116,.74,spin(-120,leaf))+
      at(122,222,.8,spin(-42,leaf))+at(150,233,.80,spin(-129,leaf))+at(191,244,.69,spin(-37,leaf))+
      at(342,82,1,feather)+path('M97 109Q66 108 60 155M88 95Q37 75 50 153Q56 180 34 185',edge,1.7)+
      seq(14,i=>dot(156+14.1*i,102+4*Math.sin(i*.47),i===7?2.5:1.28,stone))+
      numerals('sonnet',code,250,166,116,81,10,1.08)+dot(249,143,4)+dot(243,179,4)+
      star(326,82,.82)+star(385,265,.61,stone);
  }
  const wings=(x,y,s,fallen=false)=>{
    const feathers=seq(7,i=>{
      const dy=8.5*i,ex=95-10*i,ey=-44+13.5*i;
      return path(`M${3+i*1.2} ${dy*.39} Q${29+i} ${dy*.6-10} ${ex} ${ey} Q${ex-14} ${ey+14} ${i*1.3+4} ${dy*.4+5}Z`,
        edge,1.45,i%2?none:edge,i%2?.89:.74);
    });
    return at(x,y,s,group(`scale(-1 ${fallen?-1:1})`,feathers+
      path('M0 15Q24 3 24-5Q12-11 7 3Q4 12 17 6',ink,1.6)));
  };
  function epic(code){
    const crown=path('M214 51 207 25 226 38 232 21 244 34 250 11 256 34 268 21 274 38 293 25 286 51Z',edge,2.45)+
      fill('M215 45 214 37 229 44 233 31 243 43 250 24 257 43 267 31 271 44 286 37 285 45Z')+
      gem(250,40,.69)+dot(207,24,3.3)+dot(293,24,3.3)+dot(250,10,3.6)+
      path('M250 58 282 58Q284 93 250 115Q216 93 218 58Z',edge,2.35,stone)+
      path('M250 62 277 62Q277 90 250 109Q223 90 223 62Z',edge,1.2)+
      at(250,91,.99,fleur)+fill('M250 68V99L243 88Z',ink,.7);
    return mirror(wings(217,64,1.3)+path('M217 105H101L31 122 9 119 30 132 10 149 53 144M43 137 100 114 163 114M50 144V212L91 239H187L206 249H250M61 207 94 231H213L239 242',edge,1.96)+
      fill('M41 155 35 175 41 205 46 174Z M81 240 111 249H155L115 245Z')+
      path('M17 166 27 181 26 206 50 229 92 258 149 265M54 226 44 230 59 232',edge,1.1)+
      gem(51,211,.9)+gem(92,235,.75)+cut(116,114,.68)+star(185,102,.71,stone)+cut(36,177,.59,stone))+
      crown+numerals('epic',code,250,176,98,88,9)+colon(171)+gem(250,246,1.31);
  }
  function requiem(code){
    const skull=path('M-22 1C-31-6-30-28 0-28C30-28 31-6 22 1L22 11 13 15 11 25 0 27-11 25-13 15-22 11Z',edge,2,ink)+
      fill('M-19-7Q-15-8-4 0Q-5 10-15 6Q-21 4-19-7M19-7Q15-8 4 0Q5 10 15 6Q21 4 19-7M0 4 4 13 0 12-4 13Z','var(--hollow)')+
      path('M-7 19V26M-2 17V26M2 17V26M7 19V26','var(--hollow)',2)+
      dot(-12,1,2.35)+dot(12,1,2.35)+cut(0,-17,.76);
    const horn=path('M229 76C185 81 198 46 166 17Q198 30 211 53L207 42Q220 48 232 64',edge,1.62)+
      fill('M222 72Q202 70 195 43Q208 60 222 72')+
      path('M232 88Q169 58 147 92Q134 112 178 96Q186 76 164 89M155 87Q158 62 110 48Q123 71 149 76M119 76Q63 50 59 107Q82 75 95 97',stone,1.77);
    const flame=fill('M53 214C5 184 50 153 26 121Q60 140 46 168C76 152 33 115 61 84Q55 112 74 138C88 162 70 190 68 195Q53 184 61 163Q37 186 53 214Z',stone,.87)+
      path('M56 211Q18 190 23 158M73 209C46 185 105 170 67 116M58 220Q40 210 37 230T75 226L88 212',edge,1.7)+
      path('M86 229Q209 202 250 265M77 238Q170 224 191 246Q227 284 250 275M112 259Q146 233 164 262M99 103Q153 138 220 93',edge,2)+
      fill('M85 231Q121 235 145 229L101 245 89 267Z M170 238Q190 262 182 274L202 249Z')+
      star(103,110,1)+cut(145,122,.69,stone);
    return mirror(horn+flame)+at(250,65,1.16,skull)+
      path('M235 42 250 9 265 42',edge,1.55)+gem(250,20,.83)+
      numerals('requiem',code,250,169,87,78,9,1.21)+
      path('M250 104 253 146 250 221 247 146Z',edge,1.1,stone)+gem(250,166,1.15)+gem(250,264,1.32);
  }
  const faces={legend,magic,classic,arabian,sonnet,epic,requiem};
  const dateY={legend:296,magic:335,classic:442,arabian:298,sonnet:297,epic:291,requiem:311};
  const dateText=d=>`${d.getMonth()+1}月${d.getDate()}日　星期${'日一二三四五六'[d.getDay()]}`;
  function art(style,now,showDate=true,eastern=false){
    const code=pad(now.getHours())+pad(now.getMinutes());
    const digits=eastern&&style==='arabian'?code.replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[+n]):code;
    const y=dateY[style];
    let body=faces[style](digits,now);
    if(showDate)body+=type(250,y,21,dateText(now),ink,2.6);
    const bottom=showDate?y+18:(style==='legend'||style==='epic'?y-18:y-22);
    return `<svg viewBox="0 0 500 ${bottom}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</svg>`;
  }
  const $=id=>document.getElementById(id);
  let last='';
  function update(s,now){
    const box=$('calendar'),side=s.clockside==='auto'?(s.pos<50?'right':'left'):s.clockside;
    document.body.dataset.side=side;
    box.hidden=!s.clock;
    if(!s.clock)return;
    const style=s.clockstyle,plain=style==='plain',time=pad(now.getHours())+':'+pad(now.getMinutes());
    box.dataset.style=style;
    box.style.setProperty('--size',s.clockscale/100);
    const stamp=[time,dateText(now),style,s.clockdate,s.eastern].join('|');
    if(last===stamp)return;
    last=stamp;
    $('time').textContent=time;$('time').dateTime=time;
    $('date').textContent=dateText(now);$('date').hidden=!s.clockdate;
    $('dial').innerHTML=plain?'':art(style,now,s.clockdate,s.eastern);
  }
  root.MistClock={art,update};
})(window);
