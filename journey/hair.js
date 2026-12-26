// 明境 · 头部造型。控制点来自本地 MakeHuman 网格截面，沿用人物绑定姿势的毫米坐标。
(() => {
  'use strict';
  const T=window.THREE;
  function fringe(head,pivot,near,cache=new Map(),short=false,founder=false){
    const key=founder?'strands-back':short?'strands-short':near?'strands-near':'strands';
    if(cache.has(key)){
      head.add(cache.get(key).clone());
      return;
    }
    // 在同一楼层内复用整个网格，远景的控制曲线与细分数同时降低。
    const divisions=near?38:15;
    const [front,sweep,fly,cap]=[268,112,64,209];
    const [main,back,temple,fine,crown]=near?[204,80,47,40,37]:[80,39,16,3,0];
    const strands=founder?368:short?front+sweep+fly+cap:2*(main+back+temple+fine+crown);
    const size=strands*(divisions+1)*2;
    const pos=new Float32Array(size*3),shade=new Float32Array(size),orientation=new Float32Array(size*3);
    const indices=new (size>=65535?Uint32Array:Uint16Array)(strands*divisions*6);
    let cursor=0,offset=0;
    const fineIndices=[];
    const scalp=new T.Vector3(0,1634,31);
    let seed=516;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const rand=()=>rnd()-.5;
    const v=new T.Vector3(),w=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3(),side=new T.Vector3();
    // 每束从颅骨表面发出。发束切线参与反光，发尾自然变细，避免用一整片几何体勾勒发际线。
    function lock(knots,width,intensity,tip=.77){
      // 发梢分束。近景中每束的离轴方向、弯曲幅度和高光峰值都略有差别。
      const groom=near&&!founder;
      const wisp=groom&&width<.22;
      const phase=cursor*.03125;
      const bend=groom?(.43+.38*Math.sin(phase*2.12)):0;
      if(groom)knots=knots.map(([x,y,z],i)=>{
        const theta=phase+i*1.53;
        const d=bend*Math.sin(Math.PI*i/(knots.length-1));
        return [x+1.77*d*Math.sin(theta),y+1.51*d*Math.cos(theta),z+d*Math.cos(theta*.9)];
      });
      const curve=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)),false,'catmullrom',.46);
      curve.getPoint(0,v);
      for(let i=0;i<=divisions;i++){
        const u=i/divisions;
        curve.getPoint(Math.min(1,u+1/divisions),w);
        const k=cursor;
        if(i<divisions)t.subVectors(w,v).normalize();
        n.subVectors(v,scalp).normalize();
        side.crossVectors(t,n).normalize();
        const taper=(.32+.68*T.MathUtils.smoothstep(u,0,.155))*(1.-T.MathUtils.smoothstep(u,tip,1.));
        const r=wisp?.73:width*taper;
        const lum=intensity*(.61+.39*Math.sin(Math.PI*u))*
          (1.+bend*(.18*Math.sin(phase+u*11)+.081*Math.cos(phase+u*32)));
        for(let s=-1;s<=1;s+=2){
          pos[cursor*3]=(v.x+side.x*r*s)*.001-pivot.x;
          pos[cursor*3+1]=(v.y+side.y*r*s)*.001-pivot.y;
          pos[cursor*3+2]=(v.z+side.z*r*s)*.001-pivot.z;
          t.toArray(orientation,cursor*3);
          shade[cursor++]=wisp?s*lum*taper:lum;
        }
        if(i&&wisp){
          fineIndices.push(k-2,k-1,k,k,k-1,k+1);
        }else if(i){
          indices[offset++]=k-2;indices[offset++]=k-1;indices[offset++]=k;
          indices[offset++]=k;indices[offset++]=k-1;indices[offset++]=k+1;
        }
        v.copy(w);
      }
    }
    if(founder){
      // 创始人开场的后脑近景，沿发旋向左右耳和颈部弯下。打散后颈发尾的锯齿边界。
      for(let i=0;i<strands;i++){
        const a=(i+rnd())/strands*2-1,b=a*a,d=rand()*3;
        lock([
          [14+23*a,1730,1],
          [7+43*a,1747-14*b+d,-23+28*b],
          [-2+69*a,1719-7*b+d,-49+32*b+d],
          [-6+85*a,1672+d,-64+44*b+d],
          [-3+86*a,1628+d,-61+49*b+d],
          [71*a,1585+22*b+d,-43+43*b],
          [65*a,1555+27*b+d,-35+48*b+d],
          [61*a+d,1537+29*b+rand()*11,-29+46*b+d]
        ],.38+rnd()*.36,.56+.75*rnd(),.66);
      }
    }else if(short){
      // 短发从右侧分界向左前弯下，沿耳廓向后收束，梢端使用更细的出丝。
      for(let i=0;i<front;i++){
        const a=i/front, lift=1.8*Math.sin(13*a)+Math.sin(32*a)+rand()*3.1;
        const base=i%5===2&&i>4,b=base?-1:0;
        const wave=Math.sin(a*48)*1.58+Math.sin(a*18)*1.43;
        const fringe=(2.7*(1.-a)**2+wave-((i%19===0)?rnd()*3:0));
        lock([
          [40+rand()*6,1684+43*a,111-52*a],
          [39+6*a,1690+43*a+lift,127-44*a*a+lift+2*b],
          [21,1666+82*a+lift+fringe,137+31*a-83*a*a+lift+4*b],
          [-17,1657+98*a+lift+fringe,136+54*a-108*a*a+lift+4*b],
          [-53+wave,1648+90*a+lift+fringe*.48,120+62*a-111*a*a+lift+4*b],
          [-83+5*a,1631+82*a+lift,95+49*a-88*a*a+lift],
          [-85-12*Math.sin(4*a)+lift,1616+68*a,60-79*a],
          [-81+14*a,1627+48*a,30-85*a],
          [-67+21*a,1631,-26-37*a],
        ],base?2.4:i<8||!(i%19)?.11:.62+rnd()*.58,base?.74:.62+.79*rnd(),.55);
      }
      for(let i=0;i<sweep;i++){
        const a=i/sweep,d=rand()*3+.59*Math.sin(i*.21);
        const base=i%4===1,b=base?-2.2:0;
        lock([
          [35+rand()*3,1682+39*a,111-44*a],
          [46+d,1681+42*a+d,122-48*a*a+b],
          [68+d,1659+52*a,89-28*a*a+d+b],
          [79+d,1637+57*a,71-37*a*a],
          [82+d,1621+55*a,51-56*a],
          [80+d,1631+37*a,22-70*a],
          [59,1639,-18-44*a]
        ],base?2.25:.67+rnd()*.48,base?.72:.6+.74*rnd());
      }
      for(let i=0;i<fly;i++){
        const a=rnd()*25,dx=rand()*6;
        if(i%3!==0){
          const phase=i/7,u=rnd(),shift=4*Math.sin(phase);
          lock([
            [40,1696+u*19,104],
            [37,1691+u*23,129+dx],
            [11+dx,1665+u*16+shift,141+2*dx],
            [-34+dx,1653+u*13+shift,132+dx],
            [-65+dx,1642+u*9,109+dx],
            [-84+dx,1622+u*6,85+shift],
            [-86+dx,1602+u*8,49+dx],
            [-79+dx,1589+u*28,43+dx],
          ],.078+rnd()*.095,.84+.64*rnd(),.52);
          continue;
        }
        lock([
          [41,1698+a,102-a*1.8],
          [26+dx,1731+a,117-a*2.1],
          [-24,1740+a*.7,112-a*2.6],
          [-63+dx,1721+a*.42,97-a*2.3],
          [-94,1672+a*.44,68-a],
          [-89,1628,39]
        ],.068+rnd()*.11,.67+.56*rnd());
      }
      // 短发顶区与耳后区保持连续。左侧蓬松向后扫，右侧收束在耳廓上沿。
      for(let i=0;i<cap;i++){
        const left=i<132,a=left?i/132:(i-132)/(cap-132);
        const loft=1.2*Math.sin(14*a)+rand()*3,span=rand()*3.8;
        const stray=i%17===0;
        lock(left?[
          [36+span,1727+6*a,83-61*a],
          [5+span,1752+loft,92-82*a],
          [-29+span,1752+loft,90-87*a],
          [-66+span,1731+loft,86-91*a],
          [-86+span,1702+loft,78-89*a],
          [-101+8*a+span,1671+loft,61-95*a],
          [-97+21*a+span,1642+loft,36-94*a],
          [-82+21*a,1622+loft,7-55*a],
          [-67+17*a,1593+loft,-8-34*a]
        ]:[
          [34+span,1728+6*a,85-62*a],
          [50+span,1726+loft,86-96*a],
          [69+span,1704+loft,75-97*a],
          [81-4*a+span,1673+loft,56-96*a],
          [83-6*a+span,1640+loft,25-72*a],
          [72-12*a,1615+loft,-3-42*a],
          [65-16*a,1599+loft,-15-31*a]
        ],stray?.11:.48+.46*rnd(),.58+.61*rnd(),.69);
      }
    }else for(const s of [-1,1]){
      // 偏分双侧的主发束先向上拱起，再从额角绕到耳后。
      for(let i=0;i<main;i++){
        const a=(i+rnd())/main;
        const loose=i<6;
        const lift=2.12*Math.sin(10*a+s)+1.32*Math.sin(a*36)+rand()*2.29;
        const y=lift-(loose?rnd()*3:0),z=lift*.5;
        // 每五缕下方是一束稍暗、较宽的底发，防止正面出现漏光。
        const base=near&&i%5===1&&i>6,b=base?-3:0;
        const strength=base?.71:.67+rnd()*.63;
        lock([
          [-7+rand()*2,1698+52*a,116-64*a*a-21*a],
          [-7+s*(11+4*a),1697+59*a+y,126-50*a*a-26*a+z+b],
          [-3+s*(33+5*a),1684+62*a+y,128-58*a*a-23*a+z+b],
          [s*(58+10*a+b*.7),1658+67*a+y,114-62*a*a-15*a+z+b],
          [s*(73+11*a+z+b),1631+65*a+y,90-59*a+z+b],
          [s*(79+9*a+z),1615+65*a+y,56-59*a+z],
          [s*(79+7*a+z),1628+48*a+y*.2,33-54*a+z],
          [s*(77-5*a),1643+20*a,12-64*a],
          [s*56,1635,-43-20*a],
        ],base?2.42:loose?.096:(near?.59:1.43)+.38*rnd(),strength);
      }
      // 向后收拢的发片盖住胎毛与发网接缝。
      for(let i=0;i<back;i++){
        const a=i/back,u=a*Math.PI/2;
        const dx=rnd()*3;
        lock([
          [-7+s*(8+dx),1721+33*a,90-83*a],
          [s*(34+dx),1713+36*a,94-88*a],
          [s*(61+dx),1707+20*a,79-91*a],
          [s*(78+dx-9*a),1688+13*a,48-82*a],
          [s*(85+dx-27*a*a),1658+14*a,20-83*Math.sin(u)],
          [s*(79-39*a),1644,-12-62*Math.sin(u)],
          [s*42,1625,-62]
        ],near?.97:1.87,.71+.39*rnd());
      }
      // 从偏分处落下的两缕鬓发有不同的厚度和卷度。
      for(let i=0;i<temple;i++){
        const a=rnd(),dx=rand()*4;
        const side=s<0;
        const puff=(side?3.:1.4)*Math.sin(9*a)*(near?1:0);
        lock([
          [-7,1698,111],
          [s*13,1699+a*6+puff,126],
          [s*(31+dx),1675+a*14+puff,128],
          [s*(51+dx+puff),1651+a*16,117],
          [s*(65+dx+a*9+puff),1626+a*19,103-a*3],
          [s*(72+dx+a*7+puff),1609+a*20,81-a*3],
          [s*(79+dx+a*2),1604+a*17,59-a*5],
          [s*(75+dx),1609+a*17,39],
        ],near?.42+.25*rnd():1.1,.86+.61*rnd(),.57);
      }
      for(let i=0;i<fine;i++){
        // 额边碎发先沿着颧骨侧面，随后向外绕过耳坠，左右保留不同长度和卷度。
        const a=rnd(),dx=rand()*4,dy=rand()*6;
        const lower=(s<0?1538:1561)+rand()*38;
        const curl=4*Math.sin(a*9.3+s)+2*s;
        const outside=i%3===1;
        lock([
          [-4+s*11,1704,108],
          [s*(29+dx),1684+dy,128],
          [s*(49+dx),1661+dy,122+rand()*4],
          [s*(60+dx+curl),1634+dy,108+rnd()*5],
          [s*(67+dx+curl),1611+dy,95+a*6],
          [s*((outside?84:75)+dx+a*4+curl),1586,80+a*9],
          [s*((outside?90:73)+dx+a*7-curl*.44),(1586+lower)*.5,70+a*11],
          [s*(75+dx+a*12-curl),lower,56+a*13],
        ],.057+.078*rnd(),1.14+rnd()*.94,.5+.32*rnd());
      }
      for(let i=0;i<crown;i++){
        const a=rnd()*42,b=rnd()*24;
        lock([
          [s*(4+rand()*12),1725,76],
          [s*(15+rand()*14),1753+rand()*12,74-a],
          [s*51,1740+rand()*8,57-a],
          [s*(74+b*.31),1704+rand()*12,48-a],
          [s*(86+rand()*12),1673-b,28-a],
          [s*79,1649,-23]
        ],.08+.09*rnd(),.94+.81*rnd());
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('fiber',new T.BufferAttribute(orientation,3));
    geo.setAttribute('shade',new T.BufferAttribute(shade,1));
    indices.set(fineIndices,offset);
    geo.setIndex(new T.BufferAttribute(indices,1));
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,
      vertexShader:`
        attribute vec3 fiber;
        attribute float shade;
        varying vec3 tint;
        #ifdef MJ_WISP
          varying vec2 profile;
        #endif
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vec3 along=normalize(normalMatrix*fiber);
          vec3 view=normalize(-p.xyz);
          vec3 up=normalize(normalMatrix*normalize(position-vec3(.0,.039,.01)));
          vec3 key=normalize(vec3(-.8,.54,.19));
          float rim=pow(1.-abs(dot(up,view)),3.);
          vec3 h=normalize(view+key);
          float sheen=pow(max(0.,1.-pow(abs(dot(along,h)),2.)),21.);
          float side=clamp(dot(up,key),0.,1.);
          float value=shade;
          #ifdef MJ_WISP
            profile=vec2(sign(shade),abs(shade));
            value=1.28;
          #endif
          tint=(vec3(.092,.066,.056)+vec3(.17,.128,.085)*sheen*(.24+.76*side))*value
             +vec3(.49,.34,.21)*rim*side;
          #ifdef MJ_CLOSE
            float glint=dot(along,normalize(view+vec3(-.26,.76,.51)));
            float streak=exp(-33.*glint*glint)*(.36+.64*side);
            tint+=value*vec3(.138,.103,.077)*streak+vec3(.098,.065,.038)*rim;
            float fiberRim=pow(max(0.,dot(up,normalize(vec3(-.89,.38,-.32)))),2.);
            tint+=vec3(.316,.214,.138)*fiberRim*value;
          #endif
          #ifdef MJ_LAB
            tint=mix(tint,vec3(.73,.89,1.)*dot(tint,vec3(.22,.7,.08)),.76);
          #endif
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 tint;
        #ifdef MJ_WISP
          varying vec2 profile;
        #endif
        void main(){
          float opacity=1.;
          #ifdef MJ_WISP
            opacity=.214*profile.y*(1.-smoothstep(.06,1.,abs(profile.x)));
          #endif
          gl_FragColor=vec4(tint,opacity);
        }`
    });
    if(near&&!founder)mat.defines.MJ_CLOSE=1;
    if(short)mat.defines.MJ_LAB=1;
    // 只有发际碎发进入第二个薄层。放宽几何覆盖范围，在片元中软化发梢以抑制闪烁。
    let materials=mat;
    if(fineIndices.length){
      const soft=mat.clone();
      soft.defines.MJ_WISP=1;
      soft.transparent=true;
      soft.depthWrite=false;
      geo.addGroup(0,offset,0);
      geo.addGroup(offset,fineIndices.length,1);
      materials=[mat,soft];
    }
    const fringeMesh=new T.Mesh(geo,materials);
    cache.set(key,fringeMesh);
    head.add(fringeMesh);
  }
  function earrings(head,pivot){
    const gold=new T.MeshStandardMaterial({color:0xe3b075,metalness:.59,roughness:.26});
    const bead=new T.SphereGeometry(.0027,12,8);
    const loop=new T.TorusGeometry(.0052,.0007,6,28);
    for(const side of [-1,1]){
      const stud=new T.Mesh(bead,gold);
      stud.position.set(side*.08,1.591,.035).sub(pivot);
      const hoop=new T.Mesh(loop,gold);
      hoop.position.copy(stud.position);
      hoop.position.y-=.0052;
      hoop.rotation.y=side*.79;
      head.add(stud,hoop);
    }
  }
  window.MJHair={fringe,earrings};
})();
