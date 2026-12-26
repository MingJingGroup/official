// 本地三维构件库。每次只保留一个布景，切换楼层时回收几何和贴图。
window.MJScenes = {};
window.makeStage = function makeStage(renderer, screen) {
  'use strict';
  const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.035,600);
  const hemi=new T.HemisphereLight(0xfff9ef,0xbcb3b0,.65),sun=new T.DirectionalLight(0xfff4da,.72);
  sun.position.set(6,12,8);
  scene.add(hemi,sun);
  const materials=new Map(), shapes=new Map(), used=new Set();
  function mat(color, opts={}) {return new T.MeshStandardMaterial({color,...opts})}
  function group(parent=scene,x=0,y=0,z=0) {
    const obj=new T.Group(); parent.add(obj); obj.position.set(x,y,z); return obj;
  }
  function mesh(parent,m,geo,x,y,z) {
    if (!m?.isMaterial) {
      if(!materials.has(m))materials.set(m,mat(m));
      m=materials.get(m);
    }
    const o=new T.Mesh(geo,m);
    parent.add(o);o.position.set(x,y,z);return o;
  }
  function shape(key,create){
    if(!shapes.has(key))shapes.set(key,create());
    return shapes.get(key);
  }
  function box(parent,m,x,y,z,w,h,d,r=0){
    const geo=shape([w,h,d,r].join(':'),()=>{
      const g=new T.BoxGeometry(w,h,d,...(r?[6,6,6]:[]));
      if (!r) return g;
      const rad=Math.min(r,w*.49,h*.49,d*.49);
      const pos=g.attributes.position, normal=g.attributes.normal;
      const range=new T.Vector3(w/2-rad,h/2-rad,d/2-rad),low=range.clone().negate();
      const v=new T.Vector3(),p=new T.Vector3();
      for(let i=0;i<pos.count;i++) {
        v.fromBufferAttribute(pos,i);p.copy(v).clamp(low,range);
        v.sub(p).normalize();normal.setXYZ(i,v.x,v.y,v.z);
        p.addScaledVector(v,rad);pos.setXYZ(i,p.x,p.y,p.z);
      }
      return g;
    });
    return mesh(parent,m,geo,x,y,z);
  }
  function cyl(parent,m,x,y,z,a,b,h,n=24){
    return mesh(parent,m,shape(['c',a,b,h,n].join(':'),()=>new T.CylinderGeometry(a,b,h,n)),x,y,z);
  }
  function sphere(parent,m,x,y,z,rx,ry=rx,rz=rx) {
    const o=mesh(parent,m,shape('s',()=>new T.SphereGeometry(1,16,12)),x,y,z);
    o.scale.set(rx,ry,rz);return o;
  }
  function paint(w,h,fn){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c); t.anisotropy=4;return t;
  }
  function label(parent,text,x,y,z,w,h,color='#fff',bg='transparent',font='600 72px sans-serif'){
    const tex=paint(Math.min(2048,Math.round(192*w/h)),192,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
      const k=Math.min(W*.97/Math.max(1,c.measureText(text).width),H*.83/(parseFloat(font.match(/[\d.]+px/)?.[0])||72));
      c.translate(W/2,H*.52);c.scale(k,k);c.fillText(text,0,0);
    });
    const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
    return mesh(parent,m,new T.PlaneGeometry(w,h),x,y,z);
  }
  const ao=paint(128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#180e06');grad.addColorStop(.56,'rgba(30,12,1,.63)');grad.addColorStop(1,'rgba(24,11,1,0)');
    c.fillStyle=grad;c.fillRect(0,0,128,128);
  });
  function shadow(parent,x,y,z,w,d,opacity=.3){
    const s=mesh(parent,new T.MeshBasicMaterial({map:ao,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),new T.PlaneGeometry(w,d),x,y+.003,z);
    s.rotation.x=-Math.PI/2;return s;
  }
  const grain=paint(512,256,(c,w,h)=>{
    c.fillStyle='#dba977';c.fillRect(0,0,w,h);
    for(let i=0;i<750;i++){
      const y=i*.36;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(225,y+4*Math.sin(y*.09),345,y-3*Math.sin(y*.11),w,y);
      c.strokeStyle=i%2?'#70341414':'#fff2b71c';c.lineWidth=.3+(i*53%31)/24;c.stroke();
    }
  });
  const wood=mat(0xffffff,{map:grain,roughness:.67});
  function plant(parent,x,y,z,h=1.2){
    const g=group(parent,x,y,z);g.scale.setScalar(h);
    const key='ficus',tau=2*Math.PI;
    // 同一布景共用三种叶色、砂陶、土和树皮的图集，可随父组继续合批。
    if(!materials.has(key)){
      const atlas=paint(1024,512,c=>{
        for(let k=0;k<3;k++){
          c.save();c.translate(256*k,0);
          const color=c.createLinearGradient(0,0,256,0);
          const [edge,lit,deep]=[['#264937','#47764b','#183927'],['#365939','#6a924e','#27462c'],['#577433','#aaba5c','#456229']][k];
          for(const [t,col] of [[0,edge],[.34,lit],[.496,deep],[.51,edge],[.78,lit],[1,edge]])color.addColorStop(t,col);
          c.fillStyle=color;c.fillRect(0,0,256,512);
          const fade=c.createLinearGradient(0,0,0,512);
          fade.addColorStop(0,'#e5ff8821');fade.addColorStop(1,'#071e214f');
          c.fillStyle=fade;c.fillRect(0,0,256,512);
          for(const sign of [-1,1])for(let i=0;i<16;i++){
            const base=506-i*31+5*Math.sin(i*7+sign+k);
            for(let j=0;j<4;j++){
              const y=base-7*j;
              c.beginPath();c.moveTo(128,y);
              c.bezierCurveTo(128+sign*38,y-32,128+sign*92,y-23,128+sign*124,y-68);
              c.lineWidth=j?.9:2.1;c.strokeStyle=j?'#d4f19620':'#daed9e66';c.stroke();
            }
          }
          c.beginPath();c.moveTo(124,512);c.lineTo(128,4);c.lineTo(132,512);
          c.fillStyle='#e7e8a7bc';c.fill();c.restore();
        }
        const glaze=c.createLinearGradient(0,0,0,242);
        for(const [t,col] of [[0,'#c4a885'],[.065,'#f3e5cb'],[.19,'#e6d4b7'],[.86,'#ccb497'],[1,'#967254']])glaze.addColorStop(t,col);
        c.fillStyle=glaze;c.fillRect(768,0,256,242);
        c.fillStyle='#483224';c.fillRect(768,242,256,122);
        c.fillStyle='#77523a';c.fillRect(768,364,256,76);
        c.fillStyle='#66763b';c.fillRect(768,440,256,72);
        let state=43;
        const noise=()=>((state=state*16807%2147483647)/2147483647);
        for(let i=0;i<5400;i++){
          const a=noise()*256,b=noise()*511,soil=b>244&&b<362;
          c.fillStyle=i%3?'#210e0640':'#f9dea450';
          c.fillRect(768+a,b,soil?1+noise()*4:.9,soil?1+noise()*3:b>365?3+noise()*9:1.1);
        }
      });
      materials.set(key,mat(0xffffff,{map:atlas,side:T.DoubleSide,roughness:.62}));
    }
    const seed=Math.abs(Math.sin(13*x+7*z+h)*137);
    g.rotation.y=seed;
    const variant=Math.floor(seed)%3;
    const geo=shape(key+variant,()=>{
      const pos=[],tex=[],idx=[],seams=[];
      function surface(cols,rows,point,closed=true){
        const first=pos.length/3;
        if(closed)for(let i=0;i<=rows;i++)seams.push(first+i*(cols+1),first+i*(cols+1)+cols);
        for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
          const [p,u,v]=point(j/cols,i/rows,i);
          pos.push(p.x,p.y,p.z);tex.push(u/1024,1-v/512);
          if(i&&j){
            const n=first+i*(cols+1)+j;
            idx.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
          }
        }
      }
      // 盆足、腹、翻口与内壁共用连续剖面。盆土低于口沿。
      const profile=[[.001,0,236],[.09,0,236],[.095,.005,222],[.095,.013,216],[.104,.017,211],
        [.109,.024,206],[.12,.077,164],[.137,.202,56],[.138,.22,44],[.141,.222,38],
        [.144,.227,29],[.144,.242,18],[.141,.247,13],[.134,.248,10],[.13,.244,9],[.127,.207,237]];
      surface(40,profile.length-1,(t,s,i)=>{
        const [r,y,v]=profile[i];
        return [new T.Vector3(Math.cos(t*tau)*r,y,Math.sin(t*tau)*r),778+236*t,v];
      });
      surface(40,6,(t,s)=>{
        const dx=Math.cos(t*tau)*s,dz=Math.sin(t*tau)*s;
        return [new T.Vector3(.13*dx,.226-.006*s+.002*Math.sin(19*dx)*Math.cos(21*dz),.13*dz),896+112*dx,303+54*dz];
      });
      const dir=(a,r,y)=>new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
      function stem(points,r0,r1,rows,green=false){
        const curve=new T.CatmullRomCurve3(points),axes=curve.computeFrenetFrames(rows,false);
        const centers=curve.getSpacedPoints(rows);
        surface(green?5:8,rows,(t,s,i)=>{
          const r=r0+(r1-r0)*s;
          return [centers[i].clone().addScaledVector(axes.normals[i],r*Math.cos(t*tau))
            .addScaledVector(axes.binormals[i],r*Math.sin(t*tau)),779+230*t,(green?449:373)+53*s];
        });
        return curve;
      }
      const trunk=stem([dir(0,0,.21),dir(2,.026,.36),dir(1,.023,.52),dir(-1,.025,.664),dir(.18,.042,.765)],.013,.003,20);
      function foliage(branch,count,offset,phase){
        for(let k=0;k<count;k++){
          const t=k/(count-1),a=phase+2.4*k+.24*Math.sin(5*k+variant);
          const base=branch.getPointAt(offset+(1-offset)*t);
          const start=base.clone().add(dir(a,.038+.012*(1-t),.021+.018*t));
          stem([base,base.clone().add(dir(a,.026,.009)),start],.0035,.0019,3,true);
          // 新叶向上，成熟叶外展下垂。纵向拱起，主脉两侧微折，叶尖渐扭转。
          const high=branch===trunk&&k===count-1;
          const pitch=high?1.22:.08+t*.69+.19*Math.cos(3*a);
          const length=high?.174:.156+.04*Math.sin(a*7)+.014*(1-t);
          const width=length*(.28+.03*Math.cos(2*a));
          const across=dir(a+Math.PI/2,1,0),normal=dir(a,-Math.sin(pitch),Math.cos(pitch));
          const axis=dir(a,Math.cos(pitch),Math.sin(pitch));
          const tone=high?2:(k+variant+(phase>1?1:0))%2;
          surface(8,15,(u,v)=>{
            const q=u*2-1,span=Math.max(.001,Math.sin(v*Math.PI))**.69;
            const w=width*span*(1+.13*Math.sin(tau*v)+.05*Math.sin(14*v+a));
            const bend=length*(.15*Math.sin(v*Math.PI)-.082*v*v);
            const roll=.32*Math.sin(a+v*2.7)+.18*Math.sin(3*a);
            const p=start.clone().addScaledVector(axis,length*v)
              .addScaledVector(across,q*w+length*.05*Math.sin(a)*v*v)
              .addScaledVector(normal,bend+w*(.21*Math.abs(q)+roll*q+.065*q*q*Math.sin(v*14+a)));
            return [p,tone*256+10+236*u,502-492*v];
          },false);
        }
      }
      foliage(trunk,9,.4,variant*.82);
      for(let k=0;k<3;k++){
        const a=k*2.12+variant*.41,b=trunk.getPointAt(.21+.139*k);
        const twig=stem([b,b.clone().add(dir(a,.062,.065)),b.clone().add(dir(a+.18,.091,.161)),
          b.clone().add(dir(a-.08,.102,.208))],.006,.0026,9);
        foliage(twig,5,.21,a+.46);
      }
      const m=new T.BufferGeometry();
      m.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      m.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
      m.setIndex(idx);m.computeVertexNormals();
      // 展开图在周向断开，圆盆和枝条的接缝仍共用法线。
      const n=m.attributes.normal,left=new T.Vector3(),right=new T.Vector3();
      for(let i=0;i<seams.length;i+=2){
        left.fromBufferAttribute(n,seams[i]).add(right.fromBufferAttribute(n,seams[i+1])).normalize();
        n.setXYZ(seams[i],left.x,left.y,left.z);n.setXYZ(seams[i+1],left.x,left.y,left.z);
      }
      return m;
    });
    mesh(g,materials.get(key),geo,0,0,0);
    shadow(g,0,0,0,.53,.51);return g;
  }
  // 沿轮廓放样外套，按坐姿重新定位髋、膝、肘，避免把站姿人物压扁。
  function person(parent,x,y,z,{yaw=0,height=1.76,shirt=0x34485b,pants=0x25293a,hair=0x282525,skin=0xe8ad82,seated=false,style=0,pose='idle',hideArm=0}={}){
    const g=group(parent,x,y,z);
    g.scale.setScalar(height/1.76);g.rotation.y=yaw;
    const hip=seated?.514:.924;
    const portrait=pose==='hold'&&!seated&&!hideArm&&(style===2||style===3);
    const walking=(pose==='walk'||portrait)&&!seated,limbs=[];
    const body=group(g,0,hip,0);body.rotation.x=pose==='work'?.132:seated?-.06:.018;
    function link(parent,m,A,B,a,b){
      const v=new T.Vector3(...B).sub(new T.Vector3(...A)),o=cyl(parent,m,...A.map((x,i)=>(x+B[i])/2),b,a,v.length(),12);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
    }
    let fabric=shirt,face=skin,locks=hair,trim=shirt;
    if(portrait){
      // 眼睛、眉毛、唇线和腮红共用球面 UV。正脸位于球体经度的四分之一。
      const complexion=paint(1024,512,c=>{
        c.fillStyle='#'+new T.Color(skin).getHexString();c.fillRect(0,0,1024,512);
        c.translate(256,256);c.lineCap='round';
        const oval=(x,y,w,h,color)=>{
          c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
        };
        for(const s of [-1,1]){
          c.save();c.scale(s,1);
          const flush=c.createRadialGradient(90,35,2,90,35,48);
          flush.addColorStop(0,'#f56e626c');flush.addColorStop(1,'#f56e6200');
          oval(90,35,48,35,flush);
          c.beginPath();c.moveTo(37,-36);c.quadraticCurveTo(62,-53,94,-38);
          c.strokeStyle='#4b332d';c.lineWidth=5;c.stroke();
          oval(63,-2,18,16,'#fff4dd');oval(62,-2,13,16,'#54362b');
          oval(62,-4,9,12,'#271e20');oval(62-4*s,-9,4,4,'#ffffff');
          c.beginPath();c.moveTo(45,-7);c.quadraticCurveTo(59,-25,83,-10);
          c.strokeStyle='#302023';c.lineWidth=4;c.stroke();
          c.restore();
        }
        c.beginPath();c.moveTo(-32,66);c.quadraticCurveTo(0,86,32,66);
        c.strokeStyle='#8b413c';c.lineWidth=5;c.stroke();
      });
      face=mat(0xffffff,{map:complexion,roughness:.86,emissive:0x180e09,emissiveMap:complexion});
      const weave=paint(256,256,c=>{
        c.fillStyle='#fff';c.fillRect(0,0,256,256);
        c.fillStyle='#25222513';
        for(let i=0;i<256;i+=4){c.fillRect(i,0,1,256);c.fillRect(0,i,256,1)}
      });
      weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,2);
      fabric=mat(shirt,{map:weave,roughness:.96});
      trim=mat(style===3?0x465976:0x30594e);
      locks=mat(hair,{roughness:.62,map:paint(512,128,c=>{
        c.fillStyle='#fff';c.fillRect(0,0,512,128);
        for(let i=-12;i<525;i+=3){
          c.lineWidth=1+Math.sin(i)*.7;c.strokeStyle=i%2?'#19141277':'#2219143b';
          c.beginPath();c.moveTo(i,0);c.bezierCurveTo(i-12,44,i+15,80,i,128);c.stroke();
        }
      })});
    }
    const outline=[[.207,-.074],[.205,.042],[.18,.16],[.214,.405],[.228,.47],[.205,.502],[.098,.551],[.081,.552]];
    const coat=mesh(body,fabric,new T.LatheGeometry(outline.map(v=>new T.Vector2(...v)),24),0,0,0);
    coat.scale.z=.613;
    cyl(body,skin,0,.57,0,.075,.076,.127,16);
    cyl(body,fabric,0,.55,0,.091,.115,.037,16);
    if(portrait){
      cyl(body,trim,0,.567,0,.092,.095,.009,32);
      const linen=mat(0xeee8d9,{side:T.DoubleSide});
      trim.side=T.DoubleSide;
      for(const s of [-1,1]){
        // 贴合肩胸曲面的翻领，内外两层留出缝边。
        const flap=new T.BufferGeometry();
        flap.setAttribute('position',new T.Float32BufferAttribute([
          s*.087,.562,.077, s*.119,.531,.086, s*.073,.482,.141,
          s*.008,.525,.119, s*.042,.557,.097
        ],3));
        flap.setIndex([0,1,4,1,2,3,3,4,1]);
        flap.computeVertexNormals();
        mesh(body,linen,flap,0,0,0);
      }
      box(body,trim,0,.459,.139,.016,.132,.009);
      for(const y of [.493,.455,.417])sphere(body,linen,0,y,.145,.0045);
      box(body,trim,.124,.406,.118,.082,.012,.011).rotation.y=.36;
      sphere(body,0xffcf83,.118,.43,.122,.011,.011,.005);
    }
    const head=group(body,0,.689,.009);head.rotation.x=pose==='work'||pose==='hold'?.125:-.02;
    if(portrait){
      mesh(head,face,new T.SphereGeometry(.117,48,32),0,0,0).scale.set(1,1.22,.983);
    }else sphere(head,skin,0,0,0,.117,.143,.115);
    sphere(head,hair,0,.069,-.018,.129,.105,.129);
    sphere(head,hair,0,.027,-.054,.127,.126,.091);
    sphere(head,locks,-.039,.097,.058,.097,.045,.075).rotation.z=.32;
    if(portrait){
      sphere(head,locks,.076,.092,.056,.064,.041,.059).rotation.z=-.71;
      sphere(head,locks,-.091,.056,.054,.032,.075,.042).rotation.z=-.34;
      sphere(head,locks,-.027,.106,.074,.087,.029,.066).rotation.z=.41;
    }
    if(style===1||style===3)sphere(head,hair,0,-.048,-.087,.139,.167,.094);
    if(style===2)sphere(head,hair,0,.12,-.105,.082,.079,.088);
    if(style===3)sphere(head,locks,portrait?.109:.085,.02,.008,.05,.153,.092).rotation.z=.15;
    if(portrait)sphere(head,skin,0,-.024,.109,.013,.014,.013);
    else {
      sphere(head,skin,0,-.024,.108,.017,.022,.02);
      sphere(head,0x975843,0,-.066,.103,.024,.004,.005);
    }
    for(const s of [-1,1]){
      sphere(head,skin,s*.112,-.006,.001,.018,.031,.02);
      if(!portrait){
        sphere(head,hair,s*.045,.003,.106,.008,.011,.006);
        sphere(head,hair,s*.049,.032,.104,.025,.005,.006).rotation.z=s*-.1;
      }
      if(style===1)sphere(head,0x43372c,s*.045,.005,.108,.037,.027,.004);
      if(walking){
        const thigh=group(g,s*.108,hip,0),shin=group(thigh,0,-.43,0),foot=group(shin,0,-.4,0);
        cyl(thigh,pants,0,-.215,0,.101,.078,.43,12);
        sphere(shin,pants,0,0,0,.079);
        cyl(shin,pants,0,-.2,0,.078,.057,.4,12);
        sphere(foot,0x282420,0,-.049,.044,.071,.058,.14);
        sphere(foot,0x3b3530,0,-.081,.045,.073,.024,.143);
        limbs.push({s,thigh,shin,foot});
      }else{
        const knee=[s*.109,seated?.491:.468,seated?.376:0],ankle=[s*.117,.106,seated?.404+s*.048:0];
        link(g,pants,[s*.096,hip,0],knee,.101,.078);sphere(g,pants,...knee,.079);
        link(g,pants,knee,ankle,.078,.057);
        sphere(g,0x282420,ankle[0],.057,ankle[2]+.044,.071,.058,.14);
        sphere(g,0x3b3530,ankle[0],.025,ankle[2]+.045,.073,.024,.143);
      }
      if(hideArm===2||hideArm===s)continue;
      const sh=[s*.207,.454,0],el=[s*.248,.176,pose==='hold'?.1:pose==='work'?.114:0];
      let hand=[s*.252,-.063,.04];
      if(seated||pose==='work')hand=[s*.157,.211,.367];
      if(pose==='hold')hand=[s*.206,.25,.336];
      if(pose==='explain'&&s===1)hand=[s*.376,.36,.197];
      let sleeve=body;
      if(walking&&!portrait){
        const arm=group(body,...sh);
        sleeve=group(arm,-sh[0],-sh[1],0);
        limbs[limbs.length-1].arm=arm;
      }
      link(sleeve,fabric,sh,el,.071,.056);sphere(sleeve,fabric,...sh,.071);sphere(sleeve,fabric,...el,.057);
      const cuff=el.map((v,i)=>v+.89*(hand[i]-v));
      link(sleeve,fabric,el,cuff,.056,.041);sphere(sleeve,skin,...hand,.04,.059,.05);
      if(portrait)link(sleeve,trim,el.map((v,i)=>v+.73*(hand[i]-v)),cuff,.049,.045);
    }
    shadow(g,0,0,0,.86,.59,.53);
    if(!walking)return merge(g);
    // 每根骨骼各自合批，膝关节按目标落脚点计算，支撑脚保持水平。
    for(const {arm} of limbs)if(arm){merge(arm);arm.visible=false}
    merge(body);
    for(const {arm} of limbs)if(arm)arm.visible=true;
    g.userData.walk=(phase,amplitude=1)=>{
      const a=Math.max(0,Math.min(1,amplitude)),step=Math.sin(phase)*a;
      body.position.y=hip-.036*step*step;
      body.rotation.y=-.074*step;
      for(const {s,arm,thigh,shin,foot} of limbs){
        const z=.235*s*step, lift=.096*a*Math.max(0,s*Math.cos(phase))**2;
        const y=body.position.y-.106-lift;
        const bend=Math.acos(T.MathUtils.clamp((y*y+z*z-.43**2-.4**2)/(.86*.4),-1,1));
        thigh.position.y=body.position.y;
        thigh.rotation.x=-Math.atan2(z,y)-Math.atan2(.4*Math.sin(bend),.43+.4*Math.cos(bend));
        shin.rotation.x=bend;
        foot.rotation.x=-thigh.rotation.x-bend;
        if(arm)arm.rotation.x=.38*s*step;
      }
    };
    if(portrait)g.userData.mount=body;
    g.userData.walk(Math.PI/2,portrait?0:.63);
    return g;
  }
  function sky(){
    const geo=new T.SphereGeometry(440,48,32);
    const shader=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
      vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:`
        varying vec3 v;
        float hash(vec2 p){return fract(sin(dot(mod(p,900.),vec2(42.2,19.5)))*4142.18);}
        float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 q=floor(p);
          return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);}
        void main(){vec3 d=normalize(v);float y=max(.0,d.y);
          vec3 sky=mix(vec3(1.,.933,.813),vec3(.21,.53,.81),pow(min(y*1.21,1.),.66));
          vec2 p=d.xz/(y+.09)*vec2(2.,5.4);
          float n=noise(p)*.54+noise(p*2.3)*.28+noise(p*5.3)*.125+noise(p*11.5)*.055;
          sky=mix(sky,vec3(1.,.985,.951),smoothstep(.54,.79,n)*.82);
          float s=max(0.,dot(d,normalize(vec3(-.64,.33,-.68))));
          gl_FragColor=vec4(sky+vec3(1.,.79,.46)*(.52*pow(s,13.)+.8*pow(s,390.)),1.);
        }`});
    const dome=mesh(scene,shader,geo,0,0,0);dome.renderOrder=-50;return dome;
  }
  // 以材质为单位批处理静态网格，单批可使用 16 位索引。
  function merge(root){
    root.updateWorldMatrix(true,true);
    const inv=root.matrixWorld.clone().invert(),batches=new Map();
    root.traverseVisible(o=>{
      if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.children.length||Array.isArray(o.material))return;
      const m=o.material,a=o.geometry.attributes;
      if(m.transparent||m.isShaderMaterial||m.vertexColors||!a.position||!a.normal||!a.uv)return;
      if(!batches.has(m))batches.set(m,[]);
      batches.get(m).push(o);
    });
    for(const [m,objects] of batches){
      if(objects.length<2)continue;
      let positions=[],normals=[],uv=[],indices=[];
      function flush(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
        mesh(root,m,g,0,0,0);
        positions=[];normals=[];uv=[];indices=[];
      }
      const v=new T.Vector3(),tx=new T.Matrix4(),n=new T.Matrix3();
      for(const o of objects){
        const {attributes:a,index}=o.geometry;
        if(positions.length&&positions.length/3+a.position.count>65530)flush();
        const offset=positions.length/3;
        tx.multiplyMatrices(inv,o.matrixWorld);n.getNormalMatrix(tx);
        for(let i=0;i<a.position.count;i++){
          v.fromBufferAttribute(a.position,i).applyMatrix4(tx);positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();normals.push(v.x,v.y,v.z);
          uv.push(a.uv.getX(i),a.uv.getY(i));
        }
        for(let i=0;i<(index?index.count:a.position.count);i++)indices.push(offset+(index?index.getX(i):i));
        o.parent.remove(o);
      }
      if(positions.length)flush();
    }
    return root;
  }
  function view(pos,focus,fov=52){
    camera.position.set(...pos);camera.lookAt(...focus);
    camera.fov=fov;camera.updateProjectionMatrix();
  }
  function dispose(){
    scene.traverse(o=>{
      if(o.geometry)used.add(o.geometry);
      if(o.material)for(const m of [].concat(o.material)){
        used.add(m);
        for(const value of Object.values(m))if(value?.isTexture&&value!==screen&&value!==api.garden&&!api.films?.includes(value))used.add(value);
      }
    });
    for(const resource of used)resource.dispose();
    used.clear();
  }
  const api={scene,camera,renderer,screen,group,mat,box,cyl,sphere,person,label,shadow,plant,wood,sky,view,merge,hemi,sun,dispose};
  api.person=(...args)=>window.MJActors?.place(api,...args)||person(...args);
  return api;
};
