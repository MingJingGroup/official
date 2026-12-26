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
    cyl(g,0xccb9a1,0,.123,0,.144,.098,.246);
    cyl(g,0x493421,0,.246,0,.14,.14,.011);
    for(let i=0;i<13;i++){
      const a=i*2.4, k=(i%5)*.037, dx=Math.cos(a), dz=Math.sin(a);
      const stem=cyl(g,0x365540,dx*.07,.46-k/2,dz*.07,.004,.006,.48-k,6);
      stem.rotation.z=-dx*.33;stem.rotation.x=dz*.33;
      const leaf=sphere(g,[0x305e43,0x65904c,0x447641][i%3],dx*.168,.75-k*1.5,dz*.168,.076,.214,.019);
      leaf.rotation.order='YXZ';leaf.rotation.y=Math.PI/2-a;leaf.rotation.x=.45+k*4;
    }
    shadow(g,0,0,0,.53,.51);merge(g);return g;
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
      if(!o.isMesh||o.isInstancedMesh||o.children.length||Array.isArray(o.material))return;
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
        for(const value of Object.values(m))if(value?.isTexture&&value!==screen)used.add(value);
      }
    });
    for(const resource of used)resource.dispose();
    used.clear();
  }
  return {scene,camera,renderer,screen,group,mat,box,cyl,sphere,person,label,shadow,plant,wood,sky,view,merge,hemi,sun,dispose};
};
