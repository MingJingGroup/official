// 明境 · 空间漫游。建筑、树冠、玻璃反射及室内陈设均在本地生成。
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, {sin, cos} = Math;
  const clamp = x => Math.min(1, Math.max(0,x));
  const ease = x => (x=clamp(x), x*x*(3-2*x));
  function random(seed) {
    return () => ((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  }
  // 超长竖屏保持最小水平视野，避免裁掉门楣和展板两侧文字。
  function fitAngle(fov,aspect) {
    if(aspect>=.46)return fov;
    return 2*Math.atan(.46/aspect*Math.tan(fov*PI/360))*180/PI;
  }
  function track(K,p,frames) {
    const i = Math.min(frames.length-2,Math.max(0,Math.floor(p)));
    const v = frames[i].map((x,k)=>x+(frames[i+1][k]-x)*ease(p-i));
    K.view(v.slice(0,3),v.slice(3,6),fitAngle(v[6],K.camera.aspect));
  }
  function canvas(w,h,paint) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex = new T.CanvasTexture(c);
    tex.anisotropy=4;
    return tex;
  }
  function mesh(root,geo,mat,x=0,y=0,z=0) {
    const object=new T.Mesh(geo,mat);
    root.add(object);
    object.position.set(x,y,z);
    return object;
  }
  const light = color => new T.MeshBasicMaterial({color});
  function line(K,g,m,a,b,r=.02,r2=r) {
    const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v);
    const rod=K.cyl(g,m,...v.addScaledVector(d,.5).toArray(),r2,r,d.length(),8);
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    return rod;
  }
  function ring(g,m,x,y,z,r,t=.025) {
    const torus = mesh(g,new T.TorusGeometry(r,t,7,72),m,x,y,z);
    torus.rotation.x=PI/2;
    return torus;
  }
  function fill(K,x,y,z,color,intensity=1,d=10) {
    const l=new T.PointLight(color,intensity,d,1.3);
    K.scene.add(l); l.position.set(x,y,z);
  }
  function pavement(K,g,x,z,w,d,color,size=1.4) {
    const rnd=random(1);
    const texture=canvas(512,512,c=>{
      c.fillStyle='#fff'; c.fillRect(0,0,512,512);
      for(let i=0;i<13000;i++) {
        c.fillStyle='rgba(46,41,34,'+(rnd()*.07)+')';
        c.fillRect(rnd()*512,rnd()*512,rnd()*6+1,1+rnd()*2);
      }
      c.strokeStyle='#c3bfb8'; c.lineWidth=2;
      c.strokeRect(0,0,512,512);
    });
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.repeat.set(w/size,d/size);
    const floor=mesh(g,new T.PlaneGeometry(w,d),K.mat(color,{map:texture,roughness:.42}),x,0,z);
    floor.rotation.x=-PI/2;
    return floor;
  }
  // Build a contiguous curved strip. UVs stay aligned at panel seams across floors.
  function ribbon(g,m,a,b,depthA,yA,depthB,yB) {
    const pos=[],uv=[],idx=[];
    const steps=Math.ceil((b-a)*48);
    for(let i=0;i<=steps;i++) {
      const t=a+(b-a)*i/steps;
      for(const [dep,y] of [[depthA,yA],[depthB,yB]]) {
        pos.push((31+dep)*sin(t),y,(17+dep)*cos(t)-17);
        uv.push((t+PI/2)*18, y===yA?0:1);
      }
      if(i) idx.push(i*2-2,i*2,i*2+1,i*2-2,i*2+1,i*2-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return mesh(g,geo,m);
  }
  function facadeGlass() {
    // A reflected environment, sampled in view space from the actual panel normals.
    const rnd=random(821);
    const sky=canvas(1024,512,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#569dcb');grad.addColorStop(.45,'#c8e8f8');
      grad.addColorStop(.62,'#fff3d8');grad.addColorStop(1,'#667980');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=0;i<18;i++){
        let x=rnd()*w,y=rnd()*245+25;
        for(let j=0;j<68;j++){
          c.fillStyle='rgba(255,255,255,.09)';
          c.beginPath();c.ellipse(x+rnd()*134,y-rnd()*13,10+rnd()*49,1+rnd()*17,-.08,0,PI*2);c.fill();
        }
      }
      for(let i=0;i<65;i++){
        let x=rnd()*w,y=180+rnd()*145;
        c.fillStyle=['#8aa7ba','#afc9d7','#829aad','#8197a4'][i%4]; c.fillRect(x,y,16,512);
        c.fillStyle='#dfebeb'; c.fillRect(x,y,3,512);
        for(let yy=y+3;yy<337;yy+=5) c.fillRect(x,yy,16,1);
      }
      for(let k=0;k<100;k++){
        let x=rnd()*w,y=260+rnd()*80;
        for(let j=0;j<39;j++) {
          c.fillStyle=['#314d47','#738967','#617e61','#455f53'][j%4];
          c.beginPath(); c.arc(x+rnd()*44,y+rnd()*53,rnd()*9,0,2*PI); c.fill();
        }
      }
    });
    sky.wrapS=T.RepeatWrapping;
    const glass=new T.ShaderMaterial({
      uniforms:{sky:{value:sky}},transparent:true,depthWrite:false,
      vertexShader:`varying vec3 normalWorld, pos; varying vec2 coord;
        void main(){
          normalWorld=normalize(mat3(modelMatrix)*normal);
          vec4 p=modelMatrix*vec4(position,1.);
          pos=p.xyz; coord=uv; gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`varying vec3 normalWorld,pos; varying vec2 coord; uniform sampler2D sky;
        void main(){
          vec3 dir=normalize(pos-cameraPosition);
          float id=floor(coord.x); float u=fract(coord.x);
          vec3 n=normalize(normalWorld + .012*vec3(sin(id*32.)+u,.45*sin(id),0.));
          vec3 v=reflect(dir,n);
          vec2 lookup=vec2(.5+atan(v.x,v.z)/6.2832,.44+.59*v.y);
          vec3 col=texture2D(sky,lookup).rgb;
          float glint=pow(max(0.,dot(v,normalize(vec3(-.49,.56,.72)))),55.);
          col=mix(col*vec3(.51,.79,.95), vec3(1.,.94,.79),glint);
          float f=1.-abs(dot(dir,n));
          float pane=step(.022,u)*step(u,.985);
          float rim=step(.97,u)*step(u,.985);
          float strength=.51+.32*f+.066*sin(id*40.)+.17*coord.y;
          // 檐口和窗台压暗，玻璃中部接住天空与邻楼的反射。
          float shade=1.-.34*smoothstep(.73,1.,coord.y)-.18*(1.-smoothstep(0.,.18,coord.y));
          col*=shade*mix(.87,1.,smoothstep(0.,.07,min(u,1.-u)));
          gl_FragColor=vec4(mix(vec3(.08,.135,.18),col,pane)+rim*.2,mix(.94,strength,pane));
        }`
    });
    glass.addEventListener('dispose',()=>sky.dispose());
    return glass;
  }
  // Draw many independent leaf clusters in one geometry per tree, with tapered branches.
  function orchard(K,base) {
    const rnd=random(932);
    const leaf=canvas(256,256,c=>{
      for(let i=0;i<530;i++){
        const a=rnd()*2*PI,r=Math.sqrt(rnd())*114;
        c.fillStyle=['#ffffff','#b4b6a7','#d4d6c9','#eaeedb'][i%4];
        c.beginPath(); c.ellipse(128+cos(a)*r,128+sin(a)*r,3+rnd()*8,3+rnd()*4,a,0,PI*2);c.fill();
      }
    });
    const foliage=new T.MeshBasicMaterial({map:leaf,vertexColors:true,alphaTest:.45,side:T.DoubleSide});
    const bark=K.mat(0x6c5645);
    return (x,y,z,h,w=1) => {
      const tree=K.group(base,x,y,z);
      tree.scale.set(h*w,h,h*w);
      const pos=[],uv=[],rgb=[],idx=[];
      function tuft(cx,cy,cz,r) {
        const n=pos.length/3;
        const angle=rnd()*PI,tilt=rnd()*.8-.4;
        const color=new T.Color(0x345948).lerp(new T.Color(0xb3c85a),clamp(1.9*(cy-.62)+.36*rnd()+.24*cx));
        for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          pos.push(cx+a*r*cos(angle),cy+b*r*.69+a*r*tilt,cz+a*r*sin(angle));
          uv.push((a+1)/2,(b+1)/2);rgb.push(...color.toArray());
        }
        idx.push(n,n+1,n+2,n,n+2,n+3);
      }
      line(K,tree,bark,[0,0,0],[-.022,.35,0],.023,.014);
      line(K,tree,bark,[-.022,.35,0],[.035,.66,0],.014,.008);
      for(let j=0;j<14;j++){
        const a=j*2.4,r=.16+rnd()*.17,sy=.3+j*.024;
        const end=[r*sin(a),sy+.25+rnd()*.14,r*cos(a)];
        const mid=[end[0]*.56,sy+.13,end[2]*.56];
        line(K,tree,bark,[-.022+(sy-.35)*.18,sy,0],mid,.009,.006);
        line(K,tree,bark,mid,end,.006,.001);
        for(let k=0;k<12;k++)tuft(end[0]+(rnd()-.5)*.23,end[1]+(rnd()-.5)*.15,end[2]+(rnd()-.5)*.24,.095+rnd()*.128);
      }
      const geo=new T.BufferGeometry();
      for(const [id,array,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(id,new T.Float32BufferAttribute(array,n));
      geo.setIndex(idx); mesh(tree,geo,foliage);
      K.shadow(K.scene,x-.22*h,.014,z+.15*h,h*1.36,h*.85,.46);
    };
  }
  function arrival(K) {
    const {scene,sky,group,mat,box,cyl,sphere,label,plant,shadow,wood}=K;
    sky();
    const g=group(scene), lobby=group(scene);
    const porcelain=mat(0xeceae1,{side:T.DoubleSide});
    const edge=mat(0xb5b7b2,{side:T.DoubleSide});
    const bronze=mat(0x413b35,{side:T.DoubleSide});
    const stone=mat(0xb4a591), ivory=mat(0xf5f1e6), dark=mat(0x283841);
    const lamp=light(0xffefc1), glass=facadeGlass();
    const soffit=mat(0xad8d6a,{side:T.DoubleSide});
    const shape=(m,da,ya,db,yb)=>ribbon(g,m,-PI/2,PI/2,da,ya,db,yb);
    K.sun.position.set(-7,11,6);
    K.hemi.color.setHex(0xe1efff);
    K.hemi.intensity=.65;
    K.sun.intensity=.565;
    pavement(K,g,0,0,95,76,0xaea99f,1.9);
    for(let i=0;i<6;i++){
      const lo=i*4.1,hi=lo+4.1;
      const lip=i===0?1.09:1.1+.34*cos(i*1.15);
      // Continuous eaves, shadow joints, slim aluminium caps and recessed light.
      shape(soffit,-11,hi-.38,lip,hi-.38);
      for(let j=0;j<3;j++)shape(bronze,.44+.18*j,hi-.394,.456+.18*j,hi-.394);
      shape(lamp,.22,hi-.392,.31,hi-.392);
      shape(bronze,lip-.08,hi-.38,lip,hi-.31);
      shape(porcelain,lip,hi-.31,lip,hi+.13);
      shape(edge,lip,hi+.13,lip-.14,hi+.22);
      if(i) shape(dark,-1.2,lo+.2,0,lo+.2);
      if(i===0){
        ribbon(g,glass,-PI/2,-.102,0,lo,0,hi-.39);
        ribbon(g,glass,.102,PI/2,0,lo,0,hi-.39);
      } else {
        shape(glass,0,lo+.16,0,hi-.39);
        shape(dark,-7,lo,-7,hi-.38);
        shape(edge,-6,lo+.13,.2,lo+.13);
      }
      for(let j=-20;j<=20;j++){
        const a=j*.074;
        if(!i && Math.abs(j)<2)continue;
        const x=28*sin(a),z=14*cos(a)-17;
        if(j%3===0)cyl(g,ivory,x,lo+2.05,z,.26,.26,4.1,12);
        if(i&&j%5===1)box(g,wood,x,lo+1.95,z,2,3.7,.15).rotation.y=a;
        box(g,lamp,x,hi-.43,z+1,1.63,.054,.18).rotation.y=a;
        if(i&&Math.abs(j%4)===2) {
          box(g,stone,x,lo+.82,z+1.25,1.94,.11,.82);
          box(g,dark,x,lo+1.14,z+1.25,.68,.38,.1);
        }
      }
    }
    // Ground-floor portal and sliding frameless doors.
    const door=mat(0x8dbecc,{transparent:true,opacity:.26,depthWrite:false});
    box(g,bronze,0,3.64,1.26,8.4,.89,2.99,.055);
    box(g,wood,0,3.19,1.18,8.21,.045,2.94);
    for(const s of [-1,1]) {
      box(g,bronze,s*3.23,1.64,.07,.26,3.3,.74);
      box(g,lamp,s*3.33,3.14,1.33,.075,.028,2.3);
      box(g,door,s*2.38,1.61,0,1.53,3.22,.045);
    }
    label(scene,'明 境   M I N G J I N G',0,3.64,2.77,5.2,.69,'#fff9e7');
    const doors=[-1,1].map(s=>{
      const d=group(scene);
      box(d,door,0,1.59,.12,1.57,3.18,.042);
      box(d,bronze,-s*.77,1.59,.14,.04,3.18,.053);
      box(d,bronze,-s*.58,1.37,.21,.046,.79,.057);
      box(d,ivory,0,1.04,.16,1.52,.026,.018);
      return d;
    });
    for(const s of [-1,1]){
      for(const z of [-4,-10,-16]){
        cyl(lobby,ivory,4.1*s,1.96,z,.31,.31,3.92,32);
        shadow(scene,4.1*s,.009,z,2,2);
        ring(lobby,lamp,4.1*s,3.62,z,.45,.05);
      }
      for(let k=0;k<14;k++)box(lobby,wood,s*8,1.92,-3-k*.79,.27,3.84,.25);
      box(lobby,lamp,s*2.12,3.67,-8.6,.06,.05,15.5);
      plant(scene,3.15*s,0,-9.1,2.33);
      plant(scene,4.1*s,0,-1,2.2);
      for(const z of [-6,-8]) {
        box(lobby,stone,5.8*s,.44,z,2.05,.6,1.35,.23);
        box(lobby,ivory,5.8*s,.92,z-.45,2.04,.6,.36,.16);
      }
    }
    box(lobby,ivory,0,3.91,-11,34,.4,22);
    box(lobby,bronze,0,2,-13,22,4,.4);
    for(const s of [-1,1]) {
      for(let i=0;i<31;i++)box(lobby,wood,s*(4.39+i*.21),2,-12.71,.142,4,.18);
      box(lobby,lamp,s*4.248,2,-12.63,.057,3.81,.08);
    }
    box(lobby,ivory,0,2,-12.7,8.42,3.78,.35);
    label(scene,'明 境  ·  M I N G J I N G',0,2.22,-12.48,4.36,.55,'#59422b');
    box(lobby,bronze,0,.087,-10,4.12,.174,1.1,.042);
    box(lobby,wood,0,.568,-10,4.33,.834,1.24,.114);
    box(lobby,ivory,0,1.008,-10,4.4,.084,1.33,.038);
    box(lobby,lamp,0,.17,-9.416,4.04,.025,.04);
    box(lobby,bronze,.89,1.27,-10.03,.72,.41,.042,.019);
    box(lobby,bronze,.89,1.121,-10.03,.048,.16,.08);
    plant(scene,-1.52,1.05,-10.12,.62);
    for(const [r,h] of [[1.72,3.07],[1.16,2.85],[.72,2.67]])ring(lobby,lamp,0,h,-6,r,.042);
    for(const s of [-1,1])line(K,lobby,bronze,[s*.73,2.69,-6],[s*.73,3.75,-6],.009);
    fill(K,0,2.56,-8.9,0xffecd3,.48,7.8);
    shadow(scene,0,.015,-9.9,6.3,2.6,.41);
    shadow(scene,0,.009,1.04,15,8,.44);
    // Broken light from the trees at the edge of the paved approach.
    const dapple=canvas(512,512,c=>{
      const rnd=random(42);
      const mask=document.createElement('canvas');
      mask.width=mask.height=512;
      const pen=mask.getContext('2d');
      pen.fillStyle='rgba(22,35,47,.20)';
      for(let i=0;i<47;i++){
        const x=rnd()*365+56,y=rnd()*365+66;
        for(let j=0;j<82;j++){
          const a=rnd()*PI*2,r=rnd()*59;
          pen.beginPath(); pen.ellipse(x+r*cos(a),y+r*sin(a),rnd()*13+4,rnd()*5+3,a,0,PI*2);pen.fill();
        }
      }
      c.filter='blur(4px)';
      c.drawImage(mask,0,0);
    });
    const pattern=new T.MeshBasicMaterial({map:dapple,transparent:true,opacity:.59,depthWrite:false});
    for(const [x,z,r] of [[-5,7,9],[-4.2,14.4,12],[7.3,12,10]]) {
      const shade=mesh(g,new T.PlaneGeometry(r,r),pattern,x,.018,z);
      shade.rotation.set(-PI/2,0,.46);
    }
    const tree=orchard(K,g);
    for(const s of [-1,1]){
      box(g,bronze,3.84*s,.018,11,.053,.03,22);
      for(const [x,z,h,r] of [[9.1,10.1,8.2,3.24],[7.45,3.86,5.55,2.13],[17,-1.7,9,3.9],[13.9,6.62,6.3,2.65],[23,4.21,9,4.12]]){
        cyl(g,porcelain,s*x,.23,z,r,r*.96,.46,64);
        cyl(g,0x68804d,s*x,.48,z,r*.94,r*.94,.08,64);
        ring(g,bronze,s*x,.45,z,r*.955,.032);
        shadow(scene,s*x,.021,z,2.95*r,2.95*r,.54);
        tree(s*x,.47,z,h);
        for(let j=0;j<15;j++)sphere(g,j%2?0x617d4a:0x818e48,
          s*x+cos(j*2.4)*r*.66,.52,z+sin(j*2.4)*r*.66,.26*r,.29+.16*cos(j),.23*r);
      }
      for(let j=0;j<5;j++){
        const z=3+j*3;
        cyl(g,bronze,s*4.36,.31,z,.083,.1,.62);
        cyl(g,lamp,s*4.36,.62,z,.081,.081,.112);
        shadow(scene,s*4.36,.017,z,.63,.5);
      }
    }
    const founder=K.person(scene,-.66,0,18.48,{yaw:PI-.05,height:1.8,style:0,shirt:0x233143,pants:0x232931,pose:'walk'});
    K.merge(g); K.merge(lobby);
    return (p,t,aspect)=>{
      const narrow=clamp((1.3-aspect)/.86);
      const opening=ease((p-1.25)/.46);
      doors.forEach((d,i)=>d.position.x=(i?1:-1)*(.792+opening*1.61));
      // 视线从左肩旁掠过，人物始终在镜头横向安全距离之外。
      const walk=ease(p*2);
      founder.position.set(-.79+.345*narrow-.12*walk,0,18.36-1.29*walk);
      founder.visible=p<.48;
      founder.userData.walk?.(walk*PI*2+.32,1);
      lobby.visible=true;
      K.sun.intensity=.565-.196*opening;
      track(K,p*2,[
        [0,1.39,20.13,0,8.35,0,69+narrow*8],
        [-.08,1.63,16.1,0,9.08,0,70+narrow*8],
        [0,1.69,9.6+narrow*1.4,0,8.94-narrow*1.21,0,78+narrow*7],
        [0,1.59,5.7,0,2.38,0,60+narrow*18],
        [0,1.59,-2.81+narrow*1.13,0,1.78,-10,61+narrow*15]
      ]);
    };
  }
  function picture(g,map,x,y,z,w,h) {
    return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
  }
  function plan() {
    return canvas(900,540,(c,w,h)=>{
      c.fillStyle='#fff9ed'; c.fillRect(0,0,w,h);
      c.lineWidth=1; c.strokeStyle='#bdbeb4';
      const rnd=random(468);
      for(let i=0;i<55;i++){
        c.beginPath();c.moveTo(17*i,0);c.lineTo(17*i,h);c.stroke();
        c.beginPath();c.moveTo(0,17*i);c.lineTo(w,17*i);c.stroke();
      }
      function pen(x,y,x1,y1) {
        c.beginPath(); c.moveTo(x+rnd()*7,y+rnd()*6);
        c.lineTo(x1-rnd()*8,y1-rnd()*8);c.stroke();
      }
      const project=(x,y,z)=>[380+x*67-z*44,330+x*18-y*63+z*23];
      for(const [x,y,z,dx,dy,dz] of [[-3,0,0,6,2.4,2],[-2,2.4,0,4,1.8,2],[-3.2,2.4,-.3,6.4,.15,2.9],[-2.2,4.2,-.2,4.4,.2,2.4]]) {
        for(const j of [0,1]){
          const a=project(x,y+dy*j,z), b=project(x,y+dy*j,z+dz),
            d=project(x+dx,y+dy*j,z+dz),e=project(x+dx,y+dy*j,z);
          c.strokeStyle='#323a44';c.lineWidth=3;
          for(let i=0;i<2;i++) {pen(...a,...b);pen(...b,...d);pen(...d,...e);pen(...e,...a);}
          for(const xx of [x,x+dx]) for(const zz of [z,z+dz])pen(...project(xx,y,zz),...project(xx,y+dy,zz));
          c.lineWidth=1;
          for(let xx=x+.25;xx<=x+dx;xx+=.36)pen(...project(xx,y,z+dz),...project(xx,y+dy,z+dz));
        }
      }
      for(const x of [97,160,648,700,766]) {
        c.lineWidth=3; c.strokeStyle='#727952';pen(x,342,x,244);
        c.fillStyle='#94a08b4d';
        for(let j=0;j<16;j++){c.beginPath();c.arc(x-25+rnd()*53,215+rnd()*73,19,0,PI*2); c.fill();}
      }
      c.fillStyle='#41413d'; c.font='21px sans-serif';c.fillText('M I N G J I N G      /      01',54,52);
      c.fillRect(640,458,190,4);
    });
  }
  function model(K,g,x,y,z,scale) {
    const {box,wood,mat,cyl,sphere}=K;
    const b=K.group(g,x,y,z);
    b.scale.setScalar(scale);
    const card=mat(0xebe7db),glass=mat(0x48667b,{roughness:.26,metalness:.08});
    box(b,wood,0,.03,0,1.62,.06,.89,.03);
    box(b,card,-.11,.067,.285,.37,.019,.225);
    box(b,card,-.11,.084,.244,.37,.017,.143);
    for(let i=0;i<2;i++){
      const w=i?.83:1.18;
      box(b,glass,0,.23+.42*i,-.06,w,.38,.47);
      box(b,card,0,.45+.42*i,-.03,w+.15,.056,.6);
      box(b,card,-w*.34,.23+.42*i,.18,.25,.38,.056);
      box(b,card,-.085,.244+.42*i,.18,.014,.36,.022);
      box(b,card,0,.384+.42*i,.184,w,.013,.017);
      for(const dir of [-1,1]){
        box(b,card,dir*w*.5,.239+.42*i,.16,.018,.36,.044);
        box(b,card,dir*w*.5,.239+.42*i,-.132,.018,.36,.044);
      }
      for(let j=0;j<5;j++)box(b,wood,w*(.43-j*.1),.23+.42*i,.18,.018,.38,.056);
    }
    for(const a of [-1,1]){
      cyl(b,wood,.678*a,.19,.25,.01,.016,.29);
      sphere(b,a<0?0x89977d:0x566748,.678*a,.37,.25,.125,.176,.137);
    }
    return b;
  }
  const warm=0xfff0c3,wall=0xe8e6de;
  // 室内静态陈设只投影一次，移动人物单独保留脚下的接触阴影。
  function lightRoom(K,g) {
    const {sun,renderer}=K;
    renderer.shadowMap.enabled=true;
    sun.castShadow=true;
    const shade=sun.shadow;
    shade.mapSize.setScalar(K.camera.aspect<.95?1024:2048);
    Object.assign(shade.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:38});
    shade.camera.updateProjectionMatrix();
    shade.normalBias=.018;
    shade.bias=-.00016;
    shade.autoUpdate=false;
    shade.needsUpdate=true;
    K.merge(g);
    g.traverse(o=>{
      if(!o.material?.isMeshStandardMaterial)return;
      o.receiveShadow=true;
      o.castShadow=o.geometry.type!=='PlaneGeometry';
    });
  }
  function room(K,mode) {
    const {box,group,wood,mat,scene,plant,shadow}=K;
    const g=group(scene),isLab=mode==='lab',isMeet=mode==='meet';
    const edge=mat(isLab?0x59708a:0x655c52);
    const led=light(isLab?0xa3f8ff:warm);
    const plaster=mat(isLab?0x3c546d:wall);
    K.sky();
    K.hemi.color.setHex(isLab?0xb3ccff:0xe8efff);
    K.hemi.intensity=isLab?.42:.60;
    K.sun.position.set(16,6.32,4.2);
    K.sun.intensity=isLab?.28:.68;
    wood.color.setHex(0xe9dfd2);
    const floor=pavement(K,g,0,1,18,16,isLab?0x607b8e:0xb8b1a6);
    floor.geometry.addEventListener('dispose',()=>K.sun.shadow.dispose());
    box(scene,plaster,0,4.24,1,18,.31,16);
    box(g,isMeet?wood:plaster,0,2,-6.85,18,4.1,.21);
    box(g,plaster,-8.75,2,1,.29,4.1,16);
    for(let j=0;j<31;j++)box(g,isLab?edge:wood,-8.45,2,-6.5+j*.5,.31,4.1,.11);
    for(let j=0;j<11;j++)box(g,edge,8.71,2,-6.78+1.54*j,.14,4.2,.074);
    for(const y of [.12,3.75])box(g,edge,8.71,y,1,.18,.12,16);
    // A distant skyline beyond the full-height ribbon windows.
    const rnd=random(908);
    for(let j=0;j<32;j++){
      const x=22+rnd()*31,top=(rnd()-.62)*10;
      const z=-54+3.5*j;
      const facade=box(g,[0xc0d0d6,0x98abb7,0xb1c2c7][j%3],x,top-14,z,5,28,4);
      if(mode==='workshop'){
        for(let k=0;k<20;k++)box(g,0x68879a,x-2.51,top-.56-k*.89,z,.07,.48,3.75);
        for(let k=-1;k<=1;k++)box(g,facade.material,x-2.56,top-9,z+k*1.01,.06,18,.11);
      }
    }
    for(const v of [-1,1]){
      box(g,led,0,3.99,v*5.95,16,.037,.089);
      box(g,edge,0,.12,-6.69,17.8,.24,.067);
      for(let i=0;i<7;i++)box(g,isLab?edge:wood,v*(5+i*.53),3.96,1,.134,.26,15.9);
      box(g,led,3.96*v,4.014,1,.11,.035,15.94);
      if(!isLab) {
        plant(scene,6.5*v,0,-5.4,2.55);
        plant(scene,7.66*v,0,2.52,2.03);
      }
    }
    for(const z of mode==='workshop'?[-3,0,4.87]:[-3,0,3]) {
      box(g,edge,0,3.42,z,5.8,.079,.12);
      box(g,led,0,3.369,z,5.72,.025,.113);
      for(const x of [-2.63,2.63])line(K,g,edge,[x,3.45,z],[x,4.15,z],.011);
    }
    fill(K,1,3.46,1,isLab?0x73e3ff:0xffe0c5,isLab?1.05:.34,11);
    shadow(scene,0,.012,-6.4,18,2,.24);
    return g;
  }
  function table(K,g,x,z,w,d,m=K.wood,h=.76) {
    const {box,scene,shadow}=K;
    box(g,m,x,h-.059,z,w,.118,d,.054);
    for(const a of [-1,1])box(g,0x4b4d4a,x+a*(w*.5-.19),h*.46,z,.083,h*.92,d*.77,.029);
    shadow(scene,x,.016,z,w*1.52,d*1.64,.43);
  }
  function worker(K,g,x,z,yaw,i,pose='work') {
    const {box,cyl,group,person,scene}=K;
    const seat=group(g,x,0,z);
    seat.rotation.y=yaw;
    cyl(seat,0x434849,0,.24,0,.053,.077,.42);
    cyl(seat,0x444443,0,.062,0,.235,.264,.05);
    box(seat,0x606867,0,.45,0,.52,.129,.49,.058);
    box(seat,0x606867,0,.729,-.209,.52,.62,.103,.05).rotation.x=-.14;
    const shirts=[0x986141,0xe7d7b5,0x32616f,0x8b9c8b,0xc49f5e,0x374963,0x8e5751,0xd9cccc];
    person(scene,x,0,z,{yaw,style:i%4,shirt:shirts[i%8],height:1.67+i%3*.052,seated:true,pose});
    K.shadow(scene,x,.018,z,1.12,1.09,.36);
    return seat;
  }
  function monitor(K,g,map) {
    K.box(g,0x6a7276,0,.835,.781,.063,.22,.077);
    K.box(g,0x2a3239,0,1.11,.747,.716,.427,.064,.024);
    K.box(g,0x8e9797,0,.782,.486,.413,.027,.157,.01);
    picture(g,map,0,1.11,.709,.676,.383).rotation.y=PI;
  }
  function design(K) {
    const {scene,box,mat,label,person,group,screen,wood}=K;
    const g=room(K,'office'), blueprint=plan();
    for(const s of [-1,1]){
      for(const z of [-2.58,.05,2.68]){
        table(K,g,s*3.31,z,3.26,1.1);
        for(const j of [-1,1]){
          const i=(z+3)*2|0;
          const workerGroup=worker(K,g,s*3.31+j*.779,z+.79,PI,i+(j+s+3));
          monitor(K,workerGroup,j>0?screen:blueprint);
        }
      }
      for(let i=0;i<14;i++)box(g,wood,s*(3.93+i*.337),2,-6.53,.136,4,.24);
    }
    box(g,mat(0xded2bd),0,2,-6.43,7.52,3.67,.18,.065);
    const motto=label(scene,'让好创意，走进日常。',0,2.12,-6.299,5.59,.73,'#493526');
    const caption=label(scene,'M I N G J I N G    /    D E S I G N',0,2.77,-6.298,2.68,.22,'#725736');
    fill(K,0,3.24,-5.04,0xffefd4,.56,4.7);
    const boards=group(g,-5.66,0,-4.61);
    boards.rotation.y=PI*.39;
    box(boards,wood,0,1.77,-.14,4.77,3.54,.23,.1);
    for(const [i,text] of ['空间布局','住宅设计','庭院设计'].entries()){
      const x=1.46*(i-1);
      box(boards,wall,x,1.81,0,1.351,2.33,.09,.044);
      label(boards,text,x,2.56,.064,1.01,.27,'#4c413a');
      if(i===2){
        box(boards,wood,x,1.17,.24,1.28,.08,.51);
        K.plant(boards,x-.25,1.21,.23,.83);
        K.plant(boards,x+.24,1.21,.22,.52);
      }else picture(boards,i?screen:blueprint,x,1.76,.06,1.25,.88);
    }
    const guide=group(scene);
    const host=person(guide,0,0,0,{pose:'hold',shirt:0x5a827b,style:2});
    const tab=group(guide,0,1.168,.39);
    tab.rotation.x=-.13;
    box(tab,0x25292f,0,0,0,.474,.327,.037,.018);
    picture(tab,screen,0,0,.021,.438,.293);
    for(const s of [-1,1]){
      K.sphere(tab,0xe8ad82,.237*s,-.034,-.015,.035,.062,.048);
      K.sphere(tab,0xe8ad82,.224*s,-.018,.027,.019,.043,.017).rotation.z=.45*s;
    }
    host.userData.mount.attach(tab);
    lightRoom(K,g);
    return (p,t,aspect)=>{
      const narrow=clamp((1.4-aspect)/.94);
      const a=ease(p),b=ease((p-1)*1.63);
      // 平板特写时淡出后墙文字，避免近景人物把文字切成两半。
      caption.material.opacity=motto.material.opacity=ease((Math.abs(p-1)-.13)/.52);
      host.userData.walk((7*a+3*b)*PI,Math.min(1,Math.sin(PI*a)*4+Math.sin(PI*b)*4));
      guide.position.set(-1.05*(1-a)+1.23*b,0,-2.9+3.18*a+.76*b);
      guide.visible=p<1.64;
      guide.rotation.y=.27*(1-a)-.46*b;
      track(K,p,[
        [1.36-1.26*narrow,1.88,6.47,-1.52+1.56*narrow,1.4,-1.7,58+13*narrow],
        [0,1.452,1.98+.19*narrow,.035*narrow,1.274-.055*narrow,.46,44+8*narrow],
        [0,1.78,-.94+2.07*narrow,.26*narrow,2,-6.3,49+40*narrow],
        [-1,1.67,-3.65,-5.56,1.77,-4.61-.24*narrow,53+43*narrow]
      ]);
      if(p>.59&&p<1.37)return tab;
    };
  }
  function tech(K){
    const {scene,group,box,cyl,sphere,mat,label,person}=K;
    const g=room(K,'lab');
    const alloy=mat(0xbccedc,{roughness:.29,metalness:.21}),black=mat(0x172432);
    const visor=mat(0x142539,{roughness:.17,metalness:.35,emissive:0x041423});
    const glow=light(0x6afcff),white=light(0xe2fcff);
    const field=canvas(1024,512,(c,w,h)=>{
      c.fillStyle='#0b2236'; c.fillRect(0,0,w,h);
      c.strokeStyle='#2a475d';
      for(let i=0;i<50;i++){
        c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24,h);c.stroke();
        c.beginPath();c.moveTo(0,i*24);c.lineTo(w,i*24);c.stroke();
      }
      c.strokeStyle='#65cdff';
      for(let i=0;i<32;i++){
        c.beginPath();
        for(let x=0;x<w;x+=4)c.lineTo(x,265+3*i+92*cos(x*.012+i*.045)*sin(x*.008+i*.034));
        c.stroke();
      }
      c.fillStyle='#bbfbff'; c.font='24px monospace'; c.fillText('M I N G J I N G     /     L A B',64,74);
      for(let x=0;x<61;x++) c.fillRect(62+x*15,452,x%6===0?3:1,x%6===0?16:8);
    });
    box(g,black,0,2.12,-6.41,7.6,3.77,.31,.16);
    picture(g,field,0,2.12,-6.244,7.13,3.51);
    const orbits=[];
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        box(g,alloy,s*(4.3+j*.71),2,-6.4,.56,4,.42,.18);
        box(g,glow,s*(4.3+j*.71),2,-6.15,.024,3.51,.053);
      }
      for(const z of [-3.77,.19,3.67]){
        const x=s*3.78;
        cyl(g,black,x,.45,z,1.06,.67,.86,42);
        cyl(g,alloy,x,.921,z,1.19,1.19,.128,56);
        ring(g,glow,x,.925,z,1.19,.026);
        ring(g,glow,x,.985,z,.82,.018);
        cyl(g,visor,x,.998,z,.76,.76,.032,42);
        const nucleus=group(scene,x,1.76,z);
        const core=mesh(nucleus,new T.IcosahedronGeometry(.398,1),new T.MeshBasicMaterial({color:0xaaf7ff,wireframe:true}));
        sphere(nucleus,visor,0,0,0,.298);
        ring(nucleus,glow,0,0,0,.57,.012).rotation.x=.18;
        ring(nucleus,white,0,0,0,.663,.009).rotation.y=.72;
        core.rotation.x=.57;
        orbits.push(nucleus);
        K.shadow(scene,x,.016,z,3.54,3.48,.55);
      }
      box(g,glow,1.61*s,.026,-.46,.042,.013,12.68);
      box(g,glow,2.07*s,3.97,-.51,.069,.015,12.67);
      const frame=group(g,5.79*s,1.92,-1.88);
      frame.rotation.y=-s*PI*.4;
      box(frame,black,0,0,0,3.04,1.64,.09,.044);
      picture(frame,field,0,0,.049,2.94,1.52);
      person(scene,s*5.05,0,-1.18,{style:s+1,yaw:1.7*s,shirt:0xcde0ec,pose:'explain'});
    }
    const guide=group(scene);
    const host=person(guide,0,0,0,{pose:'hold',shirt:0xcbdde9,style:3});
    const headset=group(guide,0,1.184,.393);
    const band=ring(headset,alloy,0,.032,-.108,.179,.026);
    band.scale.y=.73;
    box(headset,alloy,0,.012,.012,.439,.192,.183,.079);
    box(headset,visor,0,.01,.063,.425,.184,.138,.067);
    box(headset,glow,0,.066,.135,.247,.007,.008,.003);
    for(const s of [-1,1]){
      sphere(headset,0xe8ad82,.235*s,-.027,-.034,.038,.062,.059);
      sphere(headset,0xe8ad82,.222*s,-.012,.034,.023,.051,.019).rotation.z=.34*s;
      sphere(headset,black,.153*s,.003,.126,.021,.021,.009);
      sphere(headset,white,.153*s,.005,.135,.006);
      box(headset,alloy,.218*s,.014,-.015,.039,.094,.138,.019);
    }
    host.userData.mount.attach(headset);
    fill(K,-1,2,2.8,0xcae9ff,.72,6.1);
    lightRoom(K,g);
    return(p,t,aspect)=>{
      const n=clamp((1.37-aspect)/.94);
      const a=ease(p);
      host.userData.walk(6*a*PI,Math.min(1,Math.sin(PI*a)*4));
      guide.position.set(-1.18*(1-a),0,-2.2+a*2.44);
      guide.rotation.y=.42*(1-a);
      orbits.forEach((v,i)=>{
        v.rotation.set(t*.37+i,t*.47,i*.3);
        v.position.y=1.79+.12*sin(i+t);
      });
      track(K,p,[
        [.64,1.72,6.87,-.48,1.59,-2.41,62+n*12],
        [0,1.404,1.91+.13*n,.024*n,1.286-.069*n,.64,43+n*12]
      ]);
      if(p>.54)return headset;
    };
  }
  function creative(K) {
    const {scene,group,box,mat,sphere,cyl,label}=K;
    const g=room(K,'meet');
    const rose=light(0xffb688),ink=mat(0x323237);
    label(scene,'明 境 创 意',0,2.76,-6.703,3.1,.62);
    table(K,g,0,-.54,2.19,7.34);
    box(g,ink,0,.766,-.54,.155,.016,6.24,.006);
    box(g,rose,0,.779,-.54,.045,.014,6.14);
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const k=2*i+(s<0?1:0),z=1.94-1.61*i;
        worker(K,g,1.42*s,z,-PI*.5*s+s*.12*sin(k),k,['work','explain','idle','work'][k%4]);
        const book=group(g,.748*s,.779,z);
        book.rotation.y=s*1.51+.18*sin(k*17);
        box(book,[0x80a49c,0xc97669,0xe8ba79,0xedebe0][i],0,0,0,.383,.028,.27,.014);
        box(book,0xf8f5ef,.012,.017,0,.327,.013,.24);
        cyl(book,0xd9ddd6,.31,.069,0,.049,.045,.155);
        cyl(book,0x66442a,.31,.15,0,.043,.043,.004);
        if(i%2===1)box(book,ink,0,.131,-.116,.375,.25,.025,.012).rotation.x=-.26;
        else line(K,book,ink,[-.14,.038,.118],[.125,.038,.018],.012);
      }
    }
    const balloon=[];
    const colors=[0xffb084,0x9addd2,0xffdd7e,0xb197d9,0xfa8a87,0x8fcfee,0xbdd873,0xedb2a9];
    for(let i=0;i<8;i++){
      const side=i%2?-1:1,z=1.94-Math.floor(i/2)*1.61,y=2.14+[.06,.17,.57,-.39,-.33,.49,.35,.04][i];
      const b=group(scene,side*(i%4<2?1.27:1.72),y,z);
      const accent=light(colors[i]);
      const globe=mat(colors[i],{transparent:true,opacity:.14,depthWrite:false,roughness:.16});
      sphere(b,globe,0,0,0,.424);
      sphere(b,accent,side*.028,-.52,0,.038);
      sphere(b,globe,-.013,-.43,0,.062);
      ring(b,accent,0,0,0,.419,.008).rotation.x=0;
      const idea=group(b);
      if(i===0){
        // A little planet and a moon.
        sphere(idea,0xb56739,0,0,0,.185);
        ring(idea,accent,0,0,0,.31,.037).rotation.set(1.14,0,.12);
        sphere(idea,0xffce98,.197,.192,.033,.045);
      } else if(i===1){
        // An open book with illuminated pages.
        for(const s of [-1,1]){
          const leaf=group(idea,.133*s,0,0); leaf.rotation.y=.44*s;
          box(leaf,accent,0,0,0,.3,.36,.048,.022);
          for(let j=0;j<5;j++)box(leaf,ink,0,.103-.046*j,.03,j===4?.09:.2,.017,.008);
        }
      } else if(i===2){
        sphere(idea,accent,0,.055,0,.174);
        for(let j=0;j<4;j++)cyl(idea,ink,0,-.119-j*.036,0,.088,.078,.029);
      } else if(i===3){
        for(let j=0;j<4;j++)mesh(idea,new T.OctahedronGeometry(.145),accent,.133*sin(j*PI/2),.133*cos(j*PI/2));
      } else if(i===4){
        for(const s of [-1,1])sphere(idea,accent,s*.096,.06,0,.13,.13,.11);
        cyl(idea,accent,0,-.076,0,.206,.01,.288,4);
      } else if(i===5){
        box(idea,accent,0,0,0,.36,.28,.13,.04);
        sphere(idea,ink,0,0,.08,.097,.097,.046);
        box(idea,accent,.085,.17,0,.075,.04,.08);
      } else if(i===6){
        for(let j=0;j<7;j++)box(idea,accent,.073*(j-3),0,0,.048,.42*Math.abs(cos(j*1.2))+.028,.071,.022);
      } else model(K,idea,0,-.14,0,.37);
      balloon.push({b,idea,y});
    }
    lightRoom(K,g);
    return (p,t,aspect)=>{
      const n=clamp((1.34-aspect)/.91);
      balloon.forEach(({b,idea,y},i)=>{
        b.position.y=y+.084*sin(t*1.41+i*1.7);
        idea.rotation.set(.18*sin(t+i),.36*cos(t*.71+i),.18*sin(t*.83+i));
      });
      track(K,p,[
        [.46,1.862,5.98+1.09*n,0,1.46,-.95,51+n*27],
        [-.45,2.36,3.93+.45*n,-1.25,2.23,1.74,43+n*8]
      ]);
    };
  }
  function education(K){
    const {scene,group,box,mat,wood,label,person,screen,shadow}=K;
    const g=room(K,'workshop'),drawing=plan();
    const frame=mat(0x273036), paper=mat(0xf9f6ed);
    // Two study benches flank a continuous demonstration table.
    table(K,g,0,1.12,4.88,1.67);
    for(let i=0;i<4;i++){
      const sheet=box(g,paper,-1.1,.798+.012*i,1.11,1.45,.012,.87,.005);
      sheet.rotation.y=(3-i)*.041;
    }
    picture(g,drawing,-1.1,.847,1.11,1.41,.846).rotation.x=-PI/2;
    line(K,g,0x49352b,[-.32,.791,.64],[-.24,.791,1.41],.021);
    line(K,g,0xbe7d37,[-.235,.792,.73],[-.163,.792,1.35],.016);
    model(K,g,1.01,.76,1,1.23);
    fill(K,.16,2.35,2.65,0xffefdc,.68,4.1);
    shadow(scene,1.02,.78,1,2.66,1.72,.41);
    for(const s of [-1,1]){
      table(K,g,s*4.62,1.04,1.53,6.56);
      for(let i=0;i<4;i++){
        const z=-1.28+1.55*i;
        const seat=worker(K,g,s*5.62,z,-PI*.5*s,i+(s>0?4:0));
        const pad=group(seat,0,.816,.522);
        pad.rotation.x=.22;
        box(pad,frame,0,0,0,.526,.051,.358,.024);
        picture(pad,i%2?drawing:screen,0,.028,0,.49,.316).rotation.x=-PI/2;
        line(K,pad,frame,[.29,0,-.146],[.28,0,.141],.013);
      }
    }
    for(const s of [-1,1]){
      const sampleColors=[0xd2cabe,0x676554,0x707a76,0xd0ab88,0x774833,0xc3b199,0x49372f,0xa3988a];
      for(let j=0;j<4;j++) {
        for(let i=0;i<6;i++) {
          box(g,(i+j)%4===0?wood:sampleColors[(i+3*j)%8],s*(3.45+i*.776),.67+j*.779,-6.46,.691,.675,.121,.018);
        }
        box(g,wood,5.46*s,.279+j*.779,-6.41,4.82,.043,.4);
      }
    }
    // 评图桌另一侧是讲解席，保留开向大屏的视线。
    person(scene,-1.96,0,-.014,{pose:'explain',yaw:.39,style:3,shirt:0x906749});
    shadow(scene,-1.96,.009,0,.91,.68,.47);
    worker(K,g,2.71,1.1,-PI/2,3,'explain');
    worker(K,g,-2.71,.95,PI/2,5);
    const penDisplay=group(g,-1.945,.816,.687);
    penDisplay.rotation.x=-.21;
    box(penDisplay,frame,0,0,0,.552,.045,.323,.022);
    picture(penDisplay,drawing,0,.025,0,.51,.29).rotation.x=-PI/2;
    box(g,wood,0,1.99,-6.55,5.94,3.88,.26,.115);
    box(g,frame,0,2,-6.33,5.41,2.98,.198,.092);
    const display=picture(scene,screen,0,2,-6.212,5.27,2.836);
    label(scene,'明境教育    /    设计工坊',0,3.711,-6.39,2.62,.231);
    lightRoom(K,g);
    return (p,t,aspect)=>{
      const n=clamp((1.4-aspect)/.98);
      if(p<=2)track(K,(p+1)*2,[
        [.71,2.4,7.61,0,1.34,-1.44,58+48*n],
        [-1.76,1.62,4.83,-1.82,1.32,.12,47+27*n],
        [-.88,2.861+n*.16,2.48+n*.58,-.76-.19*n,.804,1.119,52+n*22],
        [.09,2.24+n*.53,3.39+n*.87,0,1.03,1.05,54+n*26],
        [1.96,1.978,3.59+n*1.36,1.01,1.266,1.03,47+n*20],
        [2.18,2.36,3.33,-3.65,1.23,-1.39,63+n*13],
        [0,1.793,-.67+n*.83,.32*n,1.942,-6.31,50+n*47]
      ]);
      else {
        // Follow the same eye line around to the glazing, then lift above the skyline.
        const a=ease((p-2)*1.6),b=ease((p-2.35)/.65);
        const theta=a*1.545;
        const eye=[7.49*b,1.793+.52*b,-.67+n*.83-2.21*b];
        const start=fitAngle(50+n*47,aspect);
        K.view(eye,[eye[0]+sin(theta)*5.64+.32*n*(1-a),eye[1]+.149+2.05*b,eye[2]-cos(theta)*5.64],start*(1-a)+58*a);
      }
      if(p>1.78&&p<2.25)return display;
    };
  }
  Object.assign(window.MJScenes,{arrival,design,tech,creative,education});
})();
