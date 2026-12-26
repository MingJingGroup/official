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
    if(window.MJFlora){
      const g=group(parent,x,y,z);
      window.MJFlora.pot(g,0,0,0,h);
      shadow(g,0,0,0,.43*h,.414*h,.52);
      return g;
    }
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
        for(const value of Object.values(m))if(value?.isTexture&&value!==scene.environment&&value!==api.probe&&value!==screen&&value!==api.garden&&!api.films?.includes(value))used.add(value);
      }
    });
    for(const resource of used)resource.dispose();
    used.clear();
  }
  const api={scene,camera,renderer,screen,group,mat,box,cyl,sphere,label,shadow,plant,wood,sky,view,merge,hemi,sun,dispose};
  api.person=(...args)=>window.MJActors.place(api,...args);
  return api;
};
