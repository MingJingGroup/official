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
    const [front,sweep,fly]=[257,108,39];
    const [main,back,temple,fine,crown]=near?[208,88,43,8,45]:[80,39,16,3,0];
    const strands=founder?368:short?front+sweep+fly:2*(main+back+temple+fine+crown);
    const size=strands*(divisions+1)*2;
    const pos=new Float32Array(size*3),shade=new Float32Array(size),orientation=new Float32Array(size*3);
    const indices=new (size>=65535?Uint32Array:Uint16Array)(strands*divisions*6);
    let cursor=0,offset=0;
    const scalp=new T.Vector3(0,1634,31);
    let seed=516;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const rand=()=>rnd()-.5;
    const v=new T.Vector3(),w=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3(),side=new T.Vector3();
    // 每束从颅骨表面发出。发束切线参与反光，发尾自然变细，避免用一整片几何体勾勒发际线。
    function lock(knots,width,intensity,tip=.77){
      const curve=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(...p)),false,'catmullrom',.46);
      curve.getPoint(0,v);
      for(let i=0;i<=divisions;i++){
        const u=i/divisions;
        curve.getPoint(Math.min(1,u+1/divisions),w);
        const k=cursor;
        if(i<divisions)t.subVectors(w,v).normalize();
        n.subVectors(v,scalp).normalize();
        side.crossVectors(t,n).normalize();
        const r=width*(.32+.68*T.MathUtils.smoothstep(u,0,.155))*(1.-T.MathUtils.smoothstep(u,tip,1.));
        const lum=intensity*(.61+.39*Math.sin(Math.PI*u));
        for(let s=-1;s<=1;s+=2){
          pos[cursor*3]=(v.x+side.x*r*s)*.001-pivot.x;
          pos[cursor*3+1]=(v.y+side.y*r*s)*.001-pivot.y;
          pos[cursor*3+2]=(v.z+side.z*r*s)*.001-pivot.z;
          t.toArray(orientation,cursor*3);
          shade[cursor++]=lum;
        }
        if(i){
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
        const a=i/front, lift=1.8*Math.sin(13*a)+Math.sin(32*a)+rand()*1.3;
        lock([
          [42,1687+43*a,108-52*a],
          [39+6*a,1690+43*a+lift,130-44*a*a+lift],
          [21,1666+82*a+lift,138+31*a-83*a*a+lift],
          [-17,1657+98*a+lift,136+54*a-108*a*a+lift],
          [-53,1648+90*a+lift,122+62*a-111*a*a+lift],
          [-83+5*a,1631+82*a+lift,95+49*a-88*a*a+lift],
          [-85-12*Math.sin(4*a)+lift,1616+68*a,60-79*a],
          [-81+14*a,1627+48*a,30-85*a],
          [-67+21*a,1631,-26-37*a],
        ],i<7?.14:.74+rnd()*.49,.57+.55*rnd(),.55);
      }
      for(let i=0;i<sweep;i++){
        const a=i/sweep,d=rand()*3;
        lock([
          [35,1682+39*a,111-44*a],
          [46+d,1682+42*a,122-48*a*a],
          [68+d,1659+52*a,89-28*a*a+d],
          [79+d,1637+57*a,71-37*a*a],
          [82+d,1621+55*a,51-56*a],
          [80+d,1631+37*a,22-70*a],
          [59,1639,-18-44*a]
        ],.73+rnd()*.22,.48+.61*rnd());
      }
      for(let i=0;i<fly;i++){
        const a=rnd()*25,dx=rand()*6;
        lock([
          [41,1698+a,102-a*1.8],
          [26+dx,1731+a,117-a*2.1],
          [-24,1740+a*.7,112-a*2.6],
          [-63+dx,1721+a*.42,97-a*2.3],
          [-94,1672+a*.44,68-a],
          [-89,1628,39]
        ],.068+rnd()*.11,.67+.56*rnd());
      }
    }else for(const s of [-1,1]){
      // 偏分双侧的主发束先向上拱起，再从额角绕到耳后。
      for(let i=0;i<main;i++){
        const a=(i+rnd())/main;
        const loose=i<5;
        const lift=Math.sin(10*a+s)+.79*Math.sin(a*36)+rand()*1.35;
        const y=lift-(loose?rnd()*3:0),z=lift*.5;
        const strength=.67+rnd()*.63;
        lock([
          [-7+rand()*2,1697+52*a,115-64*a*a-21*a],
          [-7+s*(11+4*a),1697+59*a+y,128-50*a*a-26*a+z],
          [-3+s*(33+5*a),1684+62*a+y,128-58*a*a-23*a+z],
          [s*(58+10*a),1658+67*a+y,114-62*a*a-15*a+z],
          [s*(73+11*a+z),1631+65*a+y,90-59*a+z],
          [s*(79+9*a+z),1615+65*a+y,56-59*a+z],
          [s*(79+7*a+z),1628+48*a+y*.2,33-54*a+z],
          [s*(77-5*a),1643+20*a,12-64*a],
          [s*56,1635,-43-20*a],
        ],loose?.12:(near?.71:1.43)+.38*rnd(),strength);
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
        const a=rnd(),dx=rand()*2;
        lock([
          [-7,1697,111],
          [s*13,1698+a*6,126],
          [s*(33+dx),1677+a*14,129],
          [s*(53+dx),1651+a*16,118],
          [s*(65+dx+a*9),1628+a*19,107-a*3],
          [s*(74+dx+a*7),1612+a*20,81-a*3],
          [s*(79+dx+a*2),1601+a*17,59-a*5],
          [s*(74+dx),1606+a*17,39],
        ],near?.68:1.1,.86+.61*rnd(),.57);
      }
      for(let i=0;i<fine;i++){
        const a=rnd(),dx=rand()*3,dy=rand()*6;
        const lower=(s<0?1537:1553)+rand()*37;
        lock([
          [-4+s*11,1709,108],
          [s*(33+dx),1682+dy,129],
          [s*(52+dx),1648+dy,118+rand()*4],
          [s*(63+dx),1623+dy,107+rnd()*4],
          [s*(70+dx),1602,95+a*6],
          [s*(77+dx+a*5),1584,80+a*9],
          [s*(80+dx+a*8),(1584+lower)*.5,70+a*11],
          [s*(75+dx+a*12),lower,69+a*12],
        ],.069+.09*rnd(),1.1+rnd()*.75,.58);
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
    geo.setIndex(new T.BufferAttribute(indices,1));
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,
      vertexShader:`
        attribute vec3 fiber;
        attribute float shade;
        varying vec3 tint;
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
          tint=(vec3(.092,.066,.056)+vec3(.17,.128,.085)*sheen*(.24+.76*side))*shade
             +vec3(.49,.34,.21)*rim*side;
          #ifdef MJ_LAB
            tint=mix(tint,vec3(.67,.86,1.)*dot(tint,vec3(.22,.7,.08)),.86);
          #endif
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 tint;
        void main(){ gl_FragColor=vec4(tint,1.); }`
    });
    if(short)mat.defines.MJ_LAB=1;
    const fringeMesh=new T.Mesh(geo,mat);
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
