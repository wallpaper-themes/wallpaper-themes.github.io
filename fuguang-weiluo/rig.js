// Project the animated rig into the original illustration's coordinate system.
// Directions share a single path: 0 is airborne and 1 is at rest.
((root)=>{
  'use strict';
  const {pins,triangles,bones}=root.FloatingMesh;
  const index=new Uint16Array(triangles);
  const vertices=new Float32Array(pins.length*6);
  const groups=Object.entries(bones).flatMap(([name,count])=>Array(count).fill(name));
  const ramp=(a,b,x)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
  const smooth=(a,b,x)=>{const u=ramp(a,b,x);return u*u*(3-2*u);};
  const mix=(a,b,t)=>a+(b-a)*t;
  // A two-link leg. The knee leads, the ankle follows a circular arc and the
  // pointed toe folds back. At contact the sole cannot drop through the floor.
  function leg(k,near,lift){
    const q=smooth(near?.035:.139,near?.86:.982,k);
    const amount=smooth(0,.94,k);
    const x=mix(near?312:175,near?284:162,q)-Math.sin(Math.PI*q)*(near?8:13);
    const y=mix(near?1205:1104,near?1275:1262,q)+lift*(1-q);
    const length=(near?515:484)*(1+(near?.157:.139)*amount);
    const angle=near?.179:.063;
    const settle=mix(angle,near?-.012:-.016,smooth(0,.89,k))-(near?.067:.058)*Math.sin(Math.PI*q);
    const max=(near?1344:1328)-y-mix(99,50,amount);
    // The initial pose is freely suspended, so the constraint engages gradually.
    const contact=mix(settle,Math.min(settle,Math.asin(Math.max(-1,Math.min(1,max/length)))),smooth(.2,.8,k));
    return [x,y,contact-angle,length/(near?515:484)];
  }
  function frame(k,center=.5,height=1,aspect=.75){
    const swing=4*k*(1-k),anticipation=Math.sin(Math.PI*smooth(0,.33,k));
    const lift=-27*anticipation;
    const land=Math.sin(Math.PI*smooth(.56,.97,k));
    const nod=(.047*land-.024*anticipation+.018*swing);
    const roll=-.019*swing+.012*land;
    const arc=-19*swing+6*land;
    const settle=lift+13*land-3.4*Math.sin(Math.PI*smooth(.91,1,k));
    const far=leg(k,false,lift),near=leg(k,true,lift);
    const px=mix(561,579,k),py=mix(425,458,k);
    const cs=Math.cos(nod),sn=Math.sin(nod);
    for(let i=0;i<pins.length;i++){
      const [ax,ay,bx,by]=pins[i],group=groups[i];
      let x=mix(ax,bx,k),y=mix(ay,by,k);
      if(group!=='frame'&&group!=='edge'){
        const skull=1-smooth(350,578,ay);
        const root=1-smooth(757,1227,ay);
        const fabric=smooth(673,1100,ay)*(1-smooth(1100,1240,ay));
        const hair=(group==='locks'?1:0)*smooth(275,641,ay);
        const reach=group==='nearArm'||group==='farArm'?smooth(640,920,ay):0;
        // The neck tilts around the collar. Hair and hem trail the trunk.
        const dx=x-px,dy=y-py;
        let ox=(dx*(cs-1)-dy*sn)*skull + arc*root - roll*(ay-676)*root;
        let oy=(dx*sn+dy*(cs-1))*skull + settle*root;
        ox+=hair*(13*swing+8*land)+fabric*12*swing*(ax-515)/510;
        oy+=hair*(9*anticipation-20*swing+6*land);
        ox+=reach*5*swing;
        oy+=reach*(6*swing+5*land)+fabric*(.58*lift-13*swing+6*land);
        if(group==='floor'){
          ox=0;oy=.24*lift;
        }
        x+=ox;y+=oy;
      }
      const j=6*i;
      vertices[j]=2*(center+(x-543)*height/(1448*aspect))-1;
      vertices[j+1]=1-2*(.501+(y-724)*height/1448);
      vertices[j+2]=ax/1086;vertices[j+3]=ay/1448;
      vertices[j+4]=bx/1086;vertices[j+5]=by/1448;
    }
    return {vertices,index,far,near};
  }
  // Analytic cut lines run under the lace and between the two knees. Only the
  // last 548 rows of the artwork need depth labels. No portrait is baked in.
  function joints(){
    const sheet=document.createElement('canvas');sheet.width=1086;sheet.height=548;
    const g=sheet.getContext('2d',{alpha:false});
    g.translate(0,-900);
    const legs=new Path2D('M 0 1115 L 139 1035 Q 171 974 211 950 Q 246 960 271 1002 L 305 1031 Q 327 1010 351 1000 Q 393 1025 470 1078 L 512 1110 L 580 1110 L 634 1086 L 733 1069 L 1086 1069 V 1500 H 0 Z');
    g.save();g.clip(legs);g.fillStyle='#00ff00';g.fillRect(0,900,1086,600);
    g.fillStyle='#ff0000';
    g.fill(new Path2D('M 328 1010 Q 295 1068 254 1162 L 185 1226 L 169 1470 H 1086 V 1237 L 775 1222 L 746 1221 L 647 1192 L 530 1170 L 460 1167 L 378 1178 Q 411 1124 484 1066 L 465 972 Z'));
    g.restore();
    g.globalCompositeOperation='lighter';
    g.fillStyle='#0000ff';
    g.fill(new Path2D('M 0 1360 L 104 1290 Q 125 1208 197 1153 L 265 1175 L 338 1164 L 456 1253 L 527 1292 L 612 1334 L 751 1303 L 842 1256 L 883 1225 L 969 1264 L 1086 1278 V 1480 H 0 Z'));
    return sheet;
  }
  root.FloatingRig={frame,joints,index,vertices};
})(typeof window==='undefined'?globalThis:window);
