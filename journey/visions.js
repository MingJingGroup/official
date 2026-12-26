// The headset, listening rooms and film studio share a small set of stage lights and scenic flats.
(() => {
  'use strict';
  const T = window.THREE;
  const PI = Math.PI, tau = PI*2, {sin, cos} = Math;
  const mix = (a,b,u) => a+(b-a)*u;
  const clamp = u => Math.max(0, Math.min(1,u));
  const smooth = u => (u = clamp(u), u*u*(3-2*u));
  function tools(K) {
    let n = 7459;
    const rnd = () => (n = n*16807%2147483647)/2147483647;
    const lights = new Map();
    function flat(color) {
      if (!lights.has(color)) lights.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
      return lights.get(color);
    }
    function mesh(parent,geometry,material,x,y,z) {
      const item = new T.Mesh(geometry,material);
      item.position.set(x,y,z);
      parent.add(item);
      return item;
    }
    function paint(w,h,fn) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      fn(canvas.getContext('2d'),w,h);
      return new T.CanvasTexture(canvas);
    }
    function card(parent,x,y,z,w,h,map,alpha=true) {
      const mat = new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide});
      return mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    }
    function sky(parent,z,y,w,h,colors,fn) {
      const map = paint(2048,1024,(c,w,h)=>{
        const g=c.createLinearGradient(0,0,0,h);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        c.fillStyle=g; c.fillRect(0,0,w,h);
        if(fn) fn(c,w,h);
      });
      const panel = card(parent,0,y,z,w,h,map,false);
      panel.material.fog = false;
      return panel;
    }
    let halo;
    function glow(parent,x,y,z,size,color,a=.6) {
      if (!halo) halo=paint(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        [1,.56,.18,.045,0].forEach((v,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+v+')'));
        c.fillStyle=g; c.fillRect(0,0,128,128);
      });
      const node=new T.Sprite(new T.SpriteMaterial({
        map:halo,color,blending:T.AdditiveBlending,transparent:true,opacity:a,depthWrite:false
      }));
      node.position.set(x,y,z);
      node.scale.set(size,size,1);
      parent.add(node);
      return node;
    }
    function ring(parent,m,x,y,z,r,d=.01,angle=0) {
      const obj = mesh(parent,new T.TorusGeometry(r,d,6,72),m,x,y,z);
      obj.rotation.x = angle;
      return obj;
    }
    function line(parent,m,from,to,r) {
      const a=new T.Vector3(...from), b=new T.Vector3(...to), mid=a.clone().lerp(b,.5);
      const node = K.cyl(parent,m,mid.x,mid.y,mid.z,r,r,a.distanceTo(b),8);
      node.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      return node;
    }
    function light(parent,x,y,z,color,i,rad) {
      const lamp=new T.PointLight(color,i,rad,2);
      lamp.position.set(x,y,z); parent.add(lamp);
      return lamp;
    }
    function dust(parent,color,count,w,h,d,size) {
      const pos = [];
      for (let i=0;i<count;i++) pos.push(w*(rnd()-.5),h*rnd(),d*(rnd()-.5));
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      const node = new T.Points(geo,new T.PointsMaterial({color,size,transparent:true,opacity:.75,depthWrite:false}));
      parent.add(node);
      return node;
    }
    return {rnd,flat,mesh,paint,card,sky,glow,ring,line,light,dust};
  }
  function childhood(K) {
    const {scene,group,person,shadow,sun,hemi,renderer}=K;
    const {rnd,flat,glow,dust,paint,mesh,line}=tools(K);
    const V=(...p)=>new T.Vector3(...p);
    const time={value:0},direction=V(-.105,.182,-1).normalize();
    scene.background=new T.Color(0xf6c889);
    scene.fog=new T.FogExp2(0xedaf77,.049);
    sun.position.copy(direction).multiplyScalar(19);sun.color.set(0xffce8a);sun.intensity=3.65;
    hemi.color.set(0xc5ddff);hemi.groundColor.set(0xf9ab74);hemi.intensity=.79;
    const before={enabled:renderer.shadowMap.enabled,autoUpdate:renderer.shadowMap.autoUpdate};
    renderer.shadowMap.enabled=renderer.shadowMap.autoUpdate=true;
    sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-2,near:.4,far:35});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00016;sun.shadow.normalBias=.011;

    // 高云随风飘移，远山按真实深度遮挡。高光与人物的投影共用日照方向。
    const noise=paint(256,256,c=>{
      const im=c.createImageData(256,256);
      for(let i=0;i<im.data.length;i+=4){
        im.data[i]=rnd()*255;im.data[i+1]=rnd()*255;im.data[i+2]=rnd()*255;im.data[i+3]=255;
      }
      c.putImageData(im,0,0);
    });
    noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=T.LinearFilter;
    const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
      uniforms:{cloud:{value:noise},time,sunDir:{value:direction}},
      vertexShader:`varying vec3 world;
        void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec3 world;
        uniform float time;
        uniform vec3 sunDir;
        uniform sampler2D cloud;
        float shape(vec2 uv){return texture2D(cloud,uv/256.).r;}
        void main(){
          vec3 ray=normalize(world-cameraPosition);
          float d=length(sunDir-ray);
          vec3 c=mix(vec3(1.,.756,.486),vec3(.236,.412,.614),smoothstep(.034,.54,ray.y));
          c+=vec3(.32,.043,.03)*exp(-6.*abs(.18-ray.y));
          vec2 p=ray.xz*vec2(3.,6.)/(.16+max(0.,ray.y))+vec2(14.+time*.015,19.);
          float vapour=.487*shape(p)+.26*shape(p*2.13)+.132*shape(p*4.61)+.081*shape(p*8.95)+.04*shape(p*21.);
          vec3 mist=mix(vec3(1.,.817,.608),vec3(.42,.32,.4),smoothstep(.44,.75,vapour));
          c=mix(c,mist,smoothstep(.42,.63,vapour)*smoothstep(.025,.33,ray.y));
          c+=vec3(1.,.71,.35)*(.51*exp(-d*6.2)+.27*exp(-d*24.));
          c=mix(c,vec3(1.,.999,.946),1.-smoothstep(.032,.034,d));
          gl_FragColor=vec4(c,1.);
        }`});
    mesh(scene,new T.SphereGeometry(300,36,24),sky,0,0,0).renderOrder=-5;
    const halo=glow(scene,-6.3,10.92,-60,37,0xffba66,.29);
    halo.material.fog=false;
    for(let j=0;j<5;j++){
      const dist=14+12*j,ridge=new T.PlaneGeometry(dist*5,22,1150,1);
      const attr=ridge.attributes.position;
      for(let i=0;i<1151;i++){
        const x=attr.getX(i)/dist;
        attr.setY(i,dist*(.013*j+.029+sin(x*6.2+j)*.035+cos(x*14.87+j*5.7)*.012+cos(x*39+j*2)*.006+rnd()*.003));
      }
      const edge=new T.MeshBasicMaterial({color:[0x705947,0xa56451,0xbb7261,0xda8864,0xf5ab71][j],fog:false});
      mesh(scene,ridge,edge,0,-.14,-dist);
    }

    function elevation(x,z){
      const edge=Math.min(1,Math.max(0,(Math.abs(x)-.83)*.91));
      return edge*(.091+.084*sin(x*3.1)+.048*sin(x*2.+z*2.42)+.061*cos(z*.997))-.078*Math.max(0,-z-2.5);
    }
    const soil=paint(512,512,(c,w,h)=>{
      c.fillStyle='#9d7949';c.fillRect(0,0,w,h);
      for(let i=0;i<22000;i++){
        c.fillStyle=i%2?'#eec87e33':'#2b190b32';c.fillRect(w*rnd(),h*rnd(),1.+rnd()*4,1.+rnd()*2);
      }
    });
    soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(15,15);
    const meadow=new T.PlaneGeometry(36,26,140,123);meadow.rotateX(-PI/2);
    const dirt=meadow.attributes.position;
    for(let i=0;i<dirt.count;i++)dirt.setY(i,elevation(dirt.getX(i),dirt.getZ(i)));
    meadow.computeVertexNormals();
    mesh(scene,meadow,K.mat(0xb3a987,{map:soil,bumpMap:soil,bumpScale:.003}),0,-.006,0).receiveShadow=true;

    // 近景野草为有弯曲的三角叶片。摇动幅度取决于叶尖距根部的高度。
    const blades=[],colors=[],grassUV=[],triangles=[];
    function ear(x,y,z,h,w,theta,bend,color,flower=false){
      const i=blades.length/3,dx=w*sin(theta),dz=w*cos(theta);
      const hue=new T.Color(color).multiplyScalar(.78+rnd()*.41);
      for(const [k,v] of [[-1,0],[1,0],[-.69,.62],[.69,.62],[0,1]]){
        blades.push(x+k*dx+bend*v*v,y+h*v,z+k*dz+v*bend*.29);
        grassUV.push(v,v*h);
        const intensity=flower?1:.21+.95*v;
        colors.push(hue.r*intensity,hue.g*intensity,hue.b*intensity);
      }
      triangles.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
    }
    for(let i=0;i<18650;i++){
      const x=22*(rnd()-.5),z=6-rnd()*15;
      const margin=Math.abs(x-.234*sin(.78*z))-.61-.178*rnd();
      if(margin<-.14||(margin<0&&rnd()>.24))continue;
      const y=elevation(x,z)-.03;
      const h=(.18+.27*rnd()+.11*sin(x*2.3+z))*Math.max(.22,smooth(margin+.2));
      const tint=[0x9ba245,0xb6ad4d,0xc78c36,0xecbe53,0x827938][i%5];
      for(let k=0;k<4;k++)ear(x,y,z,h*(.75+.49*rnd()),.006+rnd()*.0095,rnd()*PI,h*(rnd()-.41),tint);
      if(i%6===1)ear(x,y+h*.82,z,.27*h,.013,rnd()*PI,h*.051,0xffd48a,true);
    }
    for(const s of [-1,1]){
      for(let i=0;i<720;i++){
        const x=(.68+3*rnd())*s,z=-5+7*rnd();
        if((Math.abs(z)<.59&&Math.abs(x)<1.02)||Math.abs(x-.234*sin(.78*z))<.79)continue;
        const h=elevation(x,z)+.18+rnd()*.4,r=.012+.012*rnd();
        ear(x,elevation(x,z),z,h-elevation(x,z),.005,rnd(),0,0x6a681e);
        for(let j=0;j<5;j++)ear(x+r*cos(j*tau/5),h,z+r*sin(j*tau/5),r,r*.62,j*tau/5,r*cos(j*tau/5),i%3===1?0xffce48:0xffedc2,true);
      }
    }
    const grass=new T.BufferGeometry();
    grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));
    grass.setAttribute('uv',new T.Float32BufferAttribute(grassUV,2));
    grass.setAttribute('color',new T.Float32BufferAttribute(colors,3));grass.setIndex(triangles);
    const stalks=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    stalks.onBeforeCompile=s=>{
      s.uniforms.breeze=time;
      s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        transformed.x+=uv.y*(.126*sin(.86*position.x+1.36*position.z+breeze*1.7)+.041*sin(3.75*position.z+2.4*breeze));`);
    };
    mesh(scene,grass,stalks,0,0,0);
    const striations=paint(512,512,c=>{
      c.fillStyle='#37261a';c.fillRect(0,0,512,512);
      for(let i=0;i<9000;i++){
        const x=rnd()*512,y=rnd()*512;
        c.strokeStyle=i%2?'#9d784426':'#160a0471';c.lineWidth=rnd()*5;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*4-2,y+rnd()*69);c.stroke();
      }
    });
    const bark=K.mat(0xe7dfd2,{map:striations,bumpMap:striations,bumpScale:.03,roughness:.93}),wood=group();
    const leafMap=paint(256,256,c=>{
      for(let i=0;i<17;i++){
        const a=i*2.39,l=64+47*rnd(),dx=l*sin(a),dy=l*cos(a);
        c.strokeStyle='#614130';c.lineWidth=2;
        c.beginPath();c.moveTo(128,128);c.lineTo(128+dx,128+dy);c.stroke();
        for(let m=0;m<15;m++){
          const p=rnd(),side=2*rnd()-1;
          c.fillStyle=['#babd74','#f3cb88','#b7aa93','#799363','#d7c875'][m%5];
          c.beginPath();c.ellipse(128+dx*p+17*side,128+dy*p+13*rnd(),7+rnd()*11,3+rnd()*4,a+m*.4,0,tau);c.fill();
        }
      }
    });
    const foliage=new T.MeshBasicMaterial({map:leafMap,side:T.DoubleSide,alphaTest:.43,vertexColors:true});
    foliage.onBeforeCompile=s=>{
      s.uniforms.breeze=time;
      s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        transformed.y+=.025*uv.y*sin(position.x*3.7+position.z+breeze*1.8);
        transformed.x+=.038*uv.y*cos(position.x+position.y*1.9+breeze*1.3);`);
    };
    const leaves=[],hues=[],uv=[],indices=[];
    function canopy(x,y,z,size,hue){
      const angle=PI*rnd(),s=sin(angle),c=cos(angle),i=leaves.length/3;
      const shift=rnd()-.5;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        leaves.push(x+size*c*u,y+(v*.72+u*shift)*size,z+size*s*u);
        uv.push((u+1)/2,(v+1)/2);
        hues.push(hue.r*(1+v*.32),hue.g*(1+v*.32),hue.b*(1+v*.32));
      }
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    function branch(a,b,r,n){
      const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
      K.cyl(wood,bark,mid.x,mid.y,mid.z,r*.61,r,axis.length()+r*.47,7)
        .quaternion.setFromUnitVectors(V(0,1,0),axis.clone().normalize());
      if(n===0){
        const tint=new T.Color(0x202f26).lerp(new T.Color(0xdba942),rnd()**2*.76);
        for(let i=0;i<6;i++)canopy(b.x+rnd()*.57-.29,b.y+.47*rnd(),b.z+rnd()*.59-.31,.32+rnd()*.39,tint);
      }else{
        for(let i=0;i<3;i++){
          const a=(rnd()*.61+i)*2.095+n*1.47+(b.x<0?.41:-.57);
          const v=axis.clone().multiplyScalar(.4+.22*rnd()).add(V(sin(a),.13+rnd()*.53,cos(a)).multiplyScalar(.14+r*3.32));
          branch(b,b.clone().add(v),r*.59,n-1);
        }
      }
    }
    for(const side of [-1,1]){
      const x=side*3.14;
      branch(V(x,-.1,-.71),V(x*.87,1.52,-.98),.207,4);
      branch(V(x*1.53,-.17,-4.98),V(x*1.46,1.36,-5.1),.16,3);
      for(let j=0;j<17;j++){
        const x=side*(2.5+.95*j),z=-6-rnd()*5;
        for(let i=0;i<34;i++)canopy(x+1.6*rnd()-.8,.93*rnd()-.32+sin(x)*.39,z+rnd(),.4+.57*rnd(),new T.Color(0x45381f).lerp(new T.Color(0x9a8c32),rnd()));
      }
    }
    // 边缘的小枝与小径两侧的野花。
    for(const s of [-1,1]){
      for(let i=0;i<13;i++){
        const x=(2.47+rnd()*1.23)*s,z=-.78-rnd();
        branch(V(2.732*s+(.5-rnd())*.12,1.52,-.98),V(x-s*.46,2.74+rnd()*.68,z+.32),.027,2);
      }
    }
    K.merge(wood);
    const leafGeometry=new T.BufferGeometry();
    for(const [id,array,k] of [['position',leaves,3],['uv',uv,2],['color',hues,3]])leafGeometry.setAttribute(id,new T.Float32BufferAttribute(array,k));
    leafGeometry.setIndex(indices);mesh(scene,leafGeometry,foliage,0,0,0);
    // 风筝的四块绸面和两条尾带都是三维几何，绳线和飘带与手的位置联动。
    const kite=group(scene,.87,2.49,-1.93);
    const spars=[V(0,.356,0),V(.365,.054,-.045),V(0,-.52,0),V(-.365,.054,-.045)];
    const anchor=V(0,.054,.064),orange=flat(0xd45627),cream=flat(0xffdf95);
    for(let i=0;i<4;i++){
      const g=new T.BufferGeometry().setFromPoints([anchor,spars[i],spars[(i+1)%4]]);
      mesh(kite,g,i%2===0?orange:cream,0,0,0);
      line(kite,flat(0x994228),anchor.toArray(),spars[i].toArray(),.004);
    }
    const tails=[orange,cream].map(m=>{
      const tape=new T.PlaneGeometry(.027,1,1,23);
      mesh(kite,tape,m,0,0,0);
      return tape.attributes.position;
    });
    const hand=V(.314,.89,.06);
    const thread=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:19},()=>V(0,0,0))),new T.LineBasicMaterial({color:0x845130,transparent:true,opacity:.71}));
    thread.frustumCulled=false;scene.add(thread);
    const family=group(),aHand=[-.314,.89,.06],bHand=hand.toArray();
    person(family,-.682,.005,0,{height:1.79,shirt:0x4d6e83,pants:0x3b3840,style:1,yaw:PI-.21,handLeft:aHand});
    person(family,.676,.005,.046,{height:1.669,shirt:0xe6a659,pants:0x4a3627,style:2,yaw:PI+.25,handRight:bHand});
    person(family,0,.005,.124,{child:true,height:1.12,shirt:0xd75234,pants:0x7b4732,style:1,yaw:PI,handRight:[-.343,.871,.058],handLeft:[.344,.872,.058]});
    family.traverse(o=>{
      if(o.material?.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true;
    });
    for(const x of [-.68,0,.68])shadow(family,x,.002,.04,.717,.43,.76);
    const pollen=dust(scene,0xffe7a1,222,9,3.8,4,.009);
    const update=(p,t,a)=>{
      time.value=t;
      const portrait=Math.max(0,1/a-.73);
      kite.position.x=.561+.135*sin(t*.66)-.157*portrait;kite.position.y=2.716+.122*sin(t*.85);
      kite.rotation.set(.13*sin(.71*t),-.32+.1*cos(t*.86),-.33+.21*cos(1.28*t));
      const tip=kite.localToWorld(anchor.clone()),points=thread.geometry.attributes.position;
      for(let i=0;i<points.count;i++){
        const v=i/(points.count-1),sag=sin(v*PI)*.092;
        points.setXYZ(i,mix(hand.x,tip.x,v)-sag*.35,mix(hand.y,tip.y,v)-sag,mix(hand.z,tip.z,v));
      }
      points.needsUpdate=true;
      tails.forEach((tail,j)=>{
        for(let i=0;i<tail.count;i++){
          const u=Math.floor(i/2)/23,d=u*8.35-t*3.33+j;
          tail.setXYZ(i,-.031*u+.094*u*sin(d)+.024*(i%2),-.51-u*(.57-j*.17),-.09*u*cos(d));
        }
        tail.needsUpdate=true;
      });
      pollen.position.set(sin(.14*t),.17*sin(.54*t),-.6);
      K.view([.225*sin(.25*t),1.042+.048*sin(.42*t),4.38-.53*smooth(t/4.1)+1.33*portrait],[0,1.26+portrait*.089,-.12],46.7);
    };
    update.dispose=()=>{noise.dispose();sun.shadow.dispose();Object.assign(renderer.shadowMap,before)};
    return update;
  }

  function arcade(K) {
    const {scene,group,box}=K;
    const {flat,ring,glow,dust}=tools(K);
    scene.background=new T.Color(0x071125);
    scene.fog=new T.FogExp2(0x172749,.056);
    const hull=group(),laser=flat(0x65eee3), violet=flat(0xab75f9);
    K.hemi.color.set(0x8eaeff);K.hemi.groundColor.set(0x272060);
    for(let j=0;j<18;j++){
      const z=3-j*2.7;
      box(hull,0x192642,0,-.095,z,10,.16,2.69);
      box(hull,0x111a30,0,6.1,z,10,.16,2.69);
      for(const s of [-1,1]){
        box(hull,0x132237,5*s,3,z,.2,6,2.68);
        box(hull,0x253350,4.77*s,3,z,.34,5.9,.55);
        box(hull,j%3?laser:violet,4.58*s,3,z,.034,4.4,.094);
        box(hull,0x334261,3.9*s,.6,z,2.3,.33,.52).rotation.z=s*.78;
        box(hull,0x334261,3.9*s,5.32,z,2.3,.33,.52).rotation.z=-s*.78;
        box(hull,laser,3.82*s,5.2,z+.27,1.75,.035,.028).rotation.z=-s*.78;
        for(const d of [1.16,2.93]){
          box(hull,d>2?violet:laser,d*s,.004,z,.025,.01,d>2?2.65:1.1);
          box(hull,0x364666,d*s,5.97,z,.55,.05,2.6);
        }
        if(j%3===1)glow(scene,4.37*s,3,z,5.2,0x677eff,.51);
      }
      box(hull,0x263d5c,0,.001,z,5.8,.012,.025);
    }
    const gate=group(scene,0,2.83,-16);
    for(let i=0;i<3;i++) ring(gate,i%2?laser:violet,0,0,-i*.4,2.55-i*.29,.024);
    for(let i=0;i<48;i++) box(gate,i%4?laser:violet,sin(tau*i/48)*2.17,cos(tau*i/48)*2.17,-.05,.04,i%4?.11:.28,.04).rotation.z=-tau*i/48;
    glow(scene,0,2.83,-15,9,0x486ffe,.4);
    K.merge(hull);K.merge(gate);
    const motes=dust(scene,0x80dff7,180,9,6,18,.025);
    return (p,t,a)=>{
      motes.position.z=-10+sin(t*.55);
      gate.rotation.z=t*.18;
      K.view([0,2.63+.035*sin(2*t),3],[0,2.76,-15],a<.8?77:57);
    };
  }

  function future(K) {
    const {scene,group,box,cyl,person,shadow,sun,hemi,renderer,mat}=K;
    const {flat,glow,ring,line,light,rnd,paint,mesh}=tools(K);
    const V=(...v)=>new T.Vector3(...v),metal=mat(0x41515b,{metalness:.53,roughness:.33});
    const enamel=mat(0xe07726,{metalness:.32,roughness:.43}),carbon=mat(0x161f27,{metalness:.32});
    const brass=mat(0xa76836,{metalness:.5,roughness:.35}),silver=mat(0x93a4ae,{metalness:.55,roughness:.27});
    const cyan=flat(0xb2ffff),amber=flat(0xffb450);
    // 共用的低空日照方向。云、幕墙反光和人物轮廓始终匹配，包括拖动视角时。
    const direction=V(-.212,.112,-1).normalize(),clock={value:0};
    sun.position.copy(direction).multiplyScalar(14);sun.color.set(0xffb474);sun.intensity=2.55;
    hemi.color.set(0xc8dfff);hemi.groundColor.set(0x877369);hemi.intensity=.89;
    const soft=new T.DirectionalLight(0xffdbbb,.435);soft.position.set(-9,8,4);scene.add(soft);
    const original={enabled:renderer.shadowMap.enabled,autoUpdate:renderer.shadowMap.autoUpdate};
    renderer.shadowMap.enabled=renderer.shadowMap.autoUpdate=true;
    sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-2,near:.2,far:32});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00019;sun.shadow.normalBias=.009;
    scene.background=new T.Color(0xffcb92);scene.fog=new T.FogExp2(0xe7956c,.0095);
    const noise=paint(256,256,(c,w,h)=>{
      const im=c.createImageData(w,h);
      for(let i=0;i<im.data.length;i+=4){
        im.data[i]=rnd()*255;im.data[i+1]=rnd()*255;im.data[i+2]=rnd()*255;im.data[i+3]=255;
      }
      c.putImageData(im,0,0);
    });
    noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=T.LinearFilter;
    const atmo=`
      uniform sampler2D fogNoise;
      uniform vec3 lightDir;
      uniform float seconds;
      varying vec3 wp;
      float grain(vec2 uv){return texture2D(fogNoise,uv/256.).x;}
      float terrain(vec2 uv){
        vec2 m=uv*1.8;
        return .51*grain(m)+.265*grain(m*2.28)+.13*grain(m*4.7)+.067*grain(m*10.)+.028*grain(m*22.);
      }
      vec3 sunset(vec3 ray){
        float a=max(dot(lightDir,ray),.0);
        vec3 tint=mix(vec3(.42,.45,.60),vec3(.95,.40,.202),pow(a,4.));
        vec3 air=mix(tint,vec3(.083,.22,.34),smoothstep(.03,.52,ray.y));
        return air+vec3(1.,.63,.28)*(.19*pow(a,19.)+.29*pow(a,97.)+.57*pow(a,700.));
      }`;
    const uniforms={fogNoise:{value:noise},lightDir:{value:direction},seconds:clock};
    const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,
      vertexShader:'varying vec3 wp; void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
      fragmentShader:atmo+`
      void main(){
        vec3 v=normalize(wp-cameraPosition);
        vec2 region=v.xz*vec2(2.2,6.3)/(.17+max(-.02,v.y))+vec2(46.1+seconds*.022,12.8);
        float n=terrain(region)+.1*terrain(region*8.);
        float v0=terrain(region*1.83+vec2(.0,.09))*.21;
        float alpha=smoothstep(.51,.72,n+.13*v0)*smoothstep(-.01,.14,v.y);
        vec3 rim=mix(vec3(.76,.36,.216),vec3(1.22,.73,.37),pow(max(0.,dot(v,lightDir)),8.));
        vec3 vapour=mix(rim,vec3(.115,.126,.21),smoothstep(.46,.85,n+v0*.57+v.y*.17));
        float r=distance(v,lightDir);
        vec3 air=mix(sunset(v),vapour,alpha*.9);
        air+=vec3(1.,.64,.32)*(.32*exp(-r*12.)+1.54*(1.-smoothstep(.014,.023,r))+.51*exp(-r*28.));
        float mountains=-.004+.088*terrain(vec2(atan(v.z,v.x)*5.,.2));
        air=mix(vec3(.63,.35,.32)+.10*exp(-r*4.),air,smoothstep(mountains-.004,mountains,v.y));
        gl_FragColor=vec4(air,1.);
      }`});
    mesh(scene,new T.SphereGeometry(395,36,24),sky,0,0,0).renderOrder=-3;
    // 远景整片城区用一次实例化绘制。玻璃的反射取自观察方向，楼板和内灯使用米制坐标。
    const towers=new T.ShaderMaterial({uniforms,
      vertexShader:`
        varying vec3 wp,wallNormal;
        varying vec2 grid;varying float seed;
        void main(){
          vec4 p=instanceMatrix*vec4(position,1.);
          wp=p.xyz;wallNormal=normalize(mat3(instanceMatrix)*normal);
          grid=uv*vec2(length(instanceMatrix[abs(normal.x)>.5?2:0].xyz),instanceMatrix[1].y)/vec2(.246,.507);
          seed=instanceMatrix[3].x+instanceMatrix[3].z;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:atmo+`
        varying vec3 wallNormal;varying vec2 grid;varying float seed;
        void main(){
          vec3 ray=normalize(wp-cameraPosition),r=reflect(ray,wallNormal);
          float dist=distance(wp,cameraPosition);
          vec2 id=floor(grid),uv=fract(grid);
          vec3 pix=texture2D(fogNoise,(id+floor(seed*21.)+.5)/256.).rgb;
          vec3 zone=texture2D(fogNoise,(floor(grid/vec2(4.,1.))+ceil(seed*2.)+.5)/256.).rgb;
          float glint=pow(max(dot(r,lightDir),.0),320.);
          vec3 glass=vec3(.06,.10,.15)+sunset(r)*(.25+zone.b*.17+pix.r*.10);
          float reflected=grain(vec2(4.,floor(r.x*19.+seed)));
          glass*=.5+.5*smoothstep(.065+.31*reflected,.09+.32*reflected,r.y);
          float frame=smoothstep(.011,.052,min(uv.x,1.-uv.x))*smoothstep(.065,.14,min(uv.y,1.-uv.y));
          float depth=smoothstep(.1,.3,uv.y)*(.62+.32*step(.16,uv.x));
          float inlay=step(.89,uv.y)*step(.34,pix.b)*step(uv.x,.91);
          float curtain=step(.29,pix.g)*step(fract(uv.x*7.0),.21);
          float ornament=fract(seed*21.61);
          float facing=clamp(.16+abs(wallNormal.x)*.9,.0,1.);
          vec3 room=mix(vec3(.61,.86,1.),vec3(1.23,.75,.37),step(.3,zone.r))*(.36+.75*pix.g);
          glass+=vec3(.14,.084,.02)*step(.67,ornament)*uv.y;
          glass+=vec3(.04,.08,.13)*step(ornament,.28);
          glass=mix(glass,room*(depth+.95*inlay-.1*curtain),step(.81,zone.b+.10*pix.b)*step(.29,pix.g));
          glass*=.84+.21*grain(vec2(id.x*8.97,seed))+.13*grain(vec2(id.y*7.,seed));
          vec3 b=mix(vec3(.067,.08,.117),glass,frame)*(.76+.21*pix.r);
          b+=vec3(.95,.55,.29)*facing*(.12+.08*pix.r+.36*glint);
          if(uv.y>.94||mod(id.y+seed,17.)<1.)b*=.54;
          if(mod(id.x,9.)<1.&&uv.x<.24)b=vec3(.26,.27,.29);
          if(ornament<.22&&mod(id.x,4.)<1.)b*=vec3(.58,.62,.75);
          if(ornament>.79&&mod(id.y,8.)<.8)b=vec3(.55,.52,.49)*(.39+facing*.54);
          if(mod(id.x+seed,23.)<1.&&ornament>.6)b=vec3(.82,.58,.39)*step(.7,uv.x)+.12;
          b*=.62+.38*smoothstep(-5.,12.,wp.y);
          b+=vec3(1.,.8,.42)*glint*.67;
          float haze=1.-exp(-dist*.0065*max(.38,1.-wp.y*.014));
          vec3 mist=mix(vec3(.32,.35,.46),vec3(1.,.52,.25),pow(max(dot(ray,lightDir),0.),24.));
          float flare=exp(-distance(ray,lightDir)*5.8);
          gl_FragColor=vec4(mix(b,mist,haze)+vec3(.52,.182,.046)*flare,1.);
        }`});
    const city=group(),blocks=new T.InstancedMesh(new T.BoxGeometry(),towers,600);
    scene.add(blocks);blocks.frustumCulled=false;
    const anchor=new T.Object3D();let count=0;
    function tower(x,z,w,h,d,turn){
      anchor.position.set(x,h*.5-43,z);anchor.rotation.y=turn;anchor.scale.set(w,h,d);
      anchor.updateMatrix();blocks.setMatrixAt(count++,anchor.matrix);
    }
    function cluster(x,z,w,y,turn){
      const d=w*(.65+.35*rnd()),height=43+y;
      tower(x,z,w,height,d,turn);
      if(y<1)return;
      tower(x,z,w*.72,height+.61+w*.31,d*.79,turn);
      const crown=group(city,x,y,z);
      crown.rotation.y=turn;
      for(const j of [-1,1]){
        box(crown,metal,w*j*.44,-.4,0,.22,2.3,d*.91);
        box(crown,rnd()>.4?amber:cyan,w*j*.44,-.42,.48*d,.085,2.15,.09);
        for(let k=0;k<3;k++){
          box(crown,metal,.495*w*j,-k*8-1,0,.21,.28,d*1.02);
          box(crown,metal,0,-k*8-1,.495*d*j,w,.28,.21);
        }
      }
      if(rnd()>.28){
        const l=2+5*rnd();
        cyl(crown,metal,.1*w,l*.5,0,.024,.16,l,6);
        box(crown,flat(0xff5644),.1*w,l,0,.15,.14,.15);
      }
    }
    // 海湾留出完整的水面和日落视线。远岸沿弧形推进，近岸改为错落的平台、设备与码头。
    for(let j=0;j<7;j++)for(let i=-14;i<=14;i++){
      const x=i*13+rnd()*7+2,z=-108-j*24+Math.abs(x)*.34-rnd()*12;
      const aperture=Math.abs(x/(-z)+.212);
      let y=(rnd()**2*.28-.059)*(-z);
      if(aperture<.13)y=Math.min(y,-z*rnd()*.052);
      cluster(x,z,4+rnd()*8,y,rnd()*.91-.47);
    }
    for(const side of [-1,1]){
      for(let i=0;i<40;i++){
        const x=side*(15+rnd()*43),z=-9-rnd()*62;
        if(Math.abs(x/z)<.42)continue;
        cluster(x,z,3+rnd()*4,-6+rnd()**3*16,rnd()*.45);
      }
      for(let i=0;i<28;i++){
        const x=side*(14.3+rnd()*5+i*.305),z=-14-i*1.76;
        const y=-9+rnd()**2*5;
        tower(x,z,4,43+y,2.3,.067);
        box(city,metal,x,y,z,4,.086,2.32);
        for(let j=0;j<3;j++){
          box(city,silver,x+rnd()-.5,y+.134,z+rnd()-.5,.42,.27,.53);
          box(city,amber,x+.6*j-1.71,y-.29,z+1.15,.23,.042,.05);
        }
      }
    }
    const landmarks=[[-21,-29,7,17,.41],[18,-33,8,10,-.32],[-17,-33,4.4,8,.23],[34,-18,9,22,-.45],[-32,-10,9,9,-.28],[9.1,-43,5.72,12,.28],[26,-67,7.65,18,.22]];
    for(const [x,z,w,y,r] of landmarks){
      cluster(x,z,w,y,r);
      const top=group(city,x,y,z);top.rotation.y=r;
      for(let i=0;i<21;i++){
        const offset=w*(i/20-.5);
        box(top,i%5?metal:silver,offset,-10.5,w*.504,.033,22,.052);
        if(i%5===0)box(top,metal,offset,-10.5,w*.487,.12,22,w*.14);
      }
      for(let i=0;i<8;i++){
        box(top,metal,0,-.76-i*3.56,w*.49,w+.07,.095,w*.14);
        box(top,i%3?amber:cyan,0,-.83-i*3.56,w*.568,w-.14,.026,.016);
      }
      for(let i=0;i<6;i++){
        const h=3.5+i%3;
        line(top,silver,[i*.24,0,0],[i*.24,h,0],.043);
        box(top,metal,i*.24,h-.25,0,.14,.41,.138);
      }
      // 悬挂阳台、种植槽、空调机箱与塔冠。
      for(let i=0;i<22;i++)for(const side of [-1,1]){
        const level=-.74-i*.83,offset=(.47+.027*sin(i*.52))*w*side;
        box(top,carbon,offset,level,0,w*.236,.098,w*.95);
        box(top,metal,offset+side*w*.109,level+.1,0,.068,.157,w*.95);
        for(let j=0;j<4;j++){
          box(top,j===0?amber:metal,offset,level+.096,j*.217*w-.4*w,w*.176,.15,.114);
          if(j===2&&i%3===0)box(top,flat(0x31463b),offset+side*w*.087,level+.18,0,.27,.21,1.3);
        }
      }
      if(x!==9.1)continue;
      const neon=paint(160,960,c=>{
        c.fillStyle='#132735';c.fillRect(0,0,160,960);
        c.fillStyle='#71ddd5';c.font='bold 122px sans-serif';c.textAlign='center';
        c.fillText('明',80,191);c.fillText('境',80,340);
        for(let i=0;i<19;i++)c.fillRect(48,410+i*26,64,3+i*.78);
        c.fillStyle='#06042155';
        for(let i=0;i<960;i+=5)c.fillRect(0,i,160,1);
      });
      mesh(top,new T.PlaneGeometry(.89,5.34),new T.MeshBasicMaterial({map:neon}),-w*.276,-3.3,w*.585);
    }
    const sea=mesh(scene,new T.PlaneGeometry(490,405),new T.ShaderMaterial({
      uniforms,vertexShader:'varying vec3 wp; void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
      fragmentShader:atmo+`
        void main(){
          vec3 d=normalize(wp-cameraPosition);
          float range=distance(wp,cameraPosition);
          vec2 waves=wp.xz*vec2(.91,5.)+vec2(.31,.75)*seconds;
          float n=terrain(waves)*.72+.28*terrain(waves*2.3+seconds*.36);
          float sun=exp(-abs(d.x-lightDir.x+.09*(n-.5))*15.);
          float road=grain(vec2(floor(d.x*150.+n*5.),.8));
          vec3 c=mix(vec3(.04,.15,.22),vec3(.44,.42,.59),n);
          c+=vec3(.91,.41,.18)*sun*(.12+smoothstep(.4,.65,n)*2.1);
          c*=mix(.64,1.,road);
          c+=vec3(.96,.65,.25)*smoothstep(.52,.68,road)*step(.61,n);
          gl_FragColor=vec4(mix(c,vec3(.65,.39,.32),smoothstep(59.,180.,range)),1.);
        }`
    }),0,-9.15,-85);
    sea.rotation.x=-PI/2;
    // 斜拉桥和双向移动的车流。
    const crossing=group(city,-7,-4.42,-48);
    crossing.rotation.y=.237;
    box(crossing,carbon,0,0,0,52,.276,1.52);
    const steel=mat(0x554742,{roughness:.91,metalness:.035});
    for(const side of [-1,1]){
      box(crossing,silver,0,.13,side*.754,52,.11,.095);
      for(const i of [-1,1]){
        const x=i*10.73;
        box(crossing,metal,x,-2.7,.37*side,.57,5.57,.46);
        line(crossing,silver,[x,.1,side*.81],[x,7.26,.16*side],.153);
        box(crossing,flat(0xff4747),x,7.23,.16*side,.24,.085,.24);
        for(let j=1;j<=10;j++){
          const a=[x,3.85+j*.32,side*(.443-.027*j)];
          for(const r of [-1,1])line(crossing,steel,a,[x+r*(1.96+j*.817),.17,side*.74],.026);
        }
      }
      for(let i=-23;i<24;i++){
        box(crossing,metal,i,.46,.7*side,.025,.63,.024);
        box(crossing,amber,i,.78,.67*side,.037,.045,.107);
      }
    }
    crossing.updateWorldMatrix(true,false);
    const cars=new T.InstancedMesh(new T.BoxGeometry(.17,.049,.085),new T.MeshBasicMaterial(),82);
    scene.add(cars);cars.frustumCulled=false;
    for(let i=0;i<cars.count;i++)cars.setColorAt(i,new T.Color(i%2?0xff451c:0xffec9f));
    function traffic(t){
      for(let i=0;i<cars.count;i++){
        const sign=i%2?1:-1;
        anchor.position.set(((i*23.581+sin(i)*.24+t*sign*2.53)%51+51)%51-25.5,.24,.33*sign);
        anchor.rotation.set(0,0,0);anchor.scale.setScalar(1);anchor.updateMatrix();
        cars.setMatrixAt(i,anchor.matrix.premultiply(crossing.matrixWorld));
      }
      cars.instanceMatrix.needsUpdate=true;
    }
    K.merge(city);
    // 城际摆渡机与远处的航道共用同一套几何，前后不同速度强调纵深。
    blocks.count=count;
    const shuttle=group();
    const hull=mat(0x52606b,{metalness:.44,roughness:.29});
    const canopy=mat(0x132333,{metalness:.45,roughness:.22});
    K.sphere(shuttle,hull,0,0,0,1.218,.224,.382);
    K.sphere(shuttle,canopy,.14,.095,0,.915,.21,.351);
    box(shuttle,carbon,-.07,-.128,0,1.54,.15,.631,.062);
    box(shuttle,metal,-.24,.208,0,.79,.158,.475,.079);
    for(const side of [-1,1]){
      const wing=group(shuttle,0,.045,side*.55);wing.rotation.y=side*-.33;
      box(wing,hull,0,0,0,.67,.086,1.11,.042);
      box(wing,carbon,-.399,.224,.47*side,.313,.51,.083,.035).rotation.z=.57;
      box(wing,flat(side>0?0x90ffcd:0xff5a37),-.512,.433,.47*side,.136,.061,.087);
      for(const sign of [-1,1]){
        const x=sign*.58;
        line(wing,carbon,[x,0,.167*side],[0,0,0],.068);
        cyl(wing,hull,x,0,.167*side,.236,.154,.196,24);
        cyl(wing,carbon,x,.097,.167*side,.188,.188,.022,24);
        cyl(wing,cyan,x,-.107,.167*side,.132,.122,.019,24);
        box(shuttle,carbon,x,-.074,.322*side,.334,.139,.098,.029);
        box(shuttle,amber,x,-.067,.378*side,.29,.027,.013);
      }
      line(shuttle,silver,[.61,.21,side*.21],[.81,.047,side*.258],.018);
      box(shuttle,cyan,.969,-.023,.193*side,.098,.054,.082,.016);
      box(shuttle,flat(0xff4816),-.95,-.044,.213*side,.15,.033,.076);
    }
    K.merge(shuttle);
    const fleet=Array.from({length:12},(_,i)=>{
      const ship=i?shuttle.clone():shuttle;
      if(i)scene.add(ship);
      ship.scale.setScalar(i?.87+rnd()*.98:.89);
      ship.rotation.y=(i%2?PI:0)+.52;
      if(i%3===0)glow(ship,-.94,.01,.165,.68,0xff6139,.77);
      return {ship,y:i?2.45+rnd()*8:4.17,z:i?-22-rnd()*20:-12,
        rate:(i%2?-1:1)*(i?2+rnd()*4:2.35),offset:i?rnd()*58-29:-12.36};
    });
    // 露台铺装：独立金属压条，排水槽，烤漆边线和带粗糙度的复合面层。
    const ground=paint(1024,1024,(ctx,w,h)=>{
      ctx.fillStyle='#79818a';ctx.fillRect(0,0,w,h);
      for(let i=0;i<62000;i++){
        ctx.fillStyle=i%2?'#26313619':'#e4f0f01a';
        const t=i<1000?12:1.4;
        ctx.fillRect(rnd()*w,rnd()*h,t*rnd(),t*rnd());
      }
      for(let i=0;i<530;i++){
        ctx.fillStyle=i%2?'#131a1918':'#e3e2dd16';
        ctx.fillRect(rnd()*w,rnd()*h,5+rnd()*73,.6);
      }
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        ctx.save();ctx.translate(i*256,j*256);
        ctx.strokeStyle='#1c2932';ctx.lineWidth=2;ctx.strokeRect(0,0,256,256);
        ctx.strokeStyle='#e1e8c796';ctx.lineWidth=1;ctx.strokeRect(2,2,252,252);
        for(const x of [11,245])for(const y of [11,245]){
          ctx.beginPath();ctx.arc(x,y,2.2,0,tau);ctx.fillStyle='#455561';ctx.fill();
        }
        ctx.restore();
      }
    });
    ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.repeat.set(4,2.5);
    const flooring=mat(0x9daaba,{map:ground,bumpMap:ground,bumpScale:.006,roughness:.49,metalness:.17});
    const floor=mesh(scene,new T.PlaneGeometry(16,10),flooring,0,0,2);
    floor.rotation.x=-PI/2;floor.receiveShadow=true;
    // 保留实际人物、机甲和栏杆的视差。倒视相机绘制露台、城市与天空，跳过海面和地板自身。
    const prior=scene.onBeforeRender,eye=new T.PerspectiveCamera(),gaze=V(),vp=new T.Matrix4();
    const portrait=K.camera.aspect<.84;
    const reflection=new T.WebGLRenderTarget(portrait?320:640,portrait?576:360,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    scene.onBeforeRender=(engine,world,camera)=>{
      if(camera!==K.camera||camera.position.y<=.03)return;
      const target=engine.getRenderTarget(),shadows=engine.shadowMap.autoUpdate;
      eye.position.copy(camera.position);eye.position.y*=-1;
      camera.getWorldDirection(gaze);gaze.y*=-1;
      eye.lookAt(gaze.add(eye.position));eye.projectionMatrix.copy(camera.projectionMatrix);
      eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      eye.updateMatrixWorld();vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
      floor.visible=sea.visible=false;engine.shadowMap.autoUpdate=false;
      try{
        engine.setRenderTarget(reflection);
        engine.render(world,eye);
      }finally{
        engine.setRenderTarget(target);
        engine.shadowMap.autoUpdate=shadows;floor.visible=sea.visible=true;
      }
    };
    flooring.roughness=.61;
    flooring.onBeforeCompile=s=>{
      s.uniforms.mirrorVP={value:vp};s.uniforms.mirror={value:reflection.texture};
      s.uniforms.wetNoise={value:noise};
      s.vertexShader='uniform mat4 mirrorVP; varying vec4 puddle; varying vec2 tile;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        puddle=mirrorVP*modelMatrix*vec4(position,1.);tile=position.xy;`);
      s.fragmentShader='uniform sampler2D mirror,wetNoise; varying vec4 puddle; varying vec2 tile;\n'+s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
        float damp=texture2D(wetNoise,tile*vec2(.009,.013)).x+.34*texture2D(wetNoise,tile*.082).x;
        float drops=texture2D(wetNoise,tile*vec2(.54,1.77)).r-.5;
        vec2 ripples=vec2(.001,.005)*drops;
        vec2 uvMirror=.5+puddle.xy/puddle.w*.5+ripples;
        vec3 reflected=texture2D(mirror,uvMirror).rgb;
        vec3 sheen=texture2D(mirror,uvMirror+vec2(.0,.006)).rgb+texture2D(mirror,uvMirror-vec2(.0,.006)).rgb;
        float water=smoothstep(.32,.69,damp+.08*drops);
        outgoingLight=mix(outgoingLight*.76,reflected*.78+.11*sheen,.16+water*.41);
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
    };
    const railings=group();
    // 雨水附着的护栏随视线变化，侧视时的玻璃高光更强。
    const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
      vertexShader:`varying vec3 wp;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,fragmentShader:atmo+`
      void main(){
        vec3 ray=normalize(wp-cameraPosition);
        vec2 m=wp.xy*27.;
        vec2 cell=floor(m);
        vec3 seed=texture2D(fogNoise,(cell+.5)/256.).rgb;
        vec2 droplet=(fract(m)-seed.rg)*vec2(1.,.83);
        float d=length(droplet);
        float rain=(1.-smoothstep(.009,.09,d))*step(.66,seed.b);
        float glare=pow(max(0.,dot(ray,lightDir)),14.);
        float edge=pow(1.-abs(ray.z),2.);
        vec3 c=mix(vec3(.16,.38,.48),vec3(.77,.64,.46),glare)+rain*.84;
        gl_FragColor=vec4(c,.11+.35*edge+rain*.46);
      }`});

    const rail=group(railings,0,0,-2.98);
    mesh(rail,new T.PlaneGeometry(15,.88),glass,0,.53,0);
    for(let i=-6;i<=6;i++){
      const x=(i+.5)*1.24;
      box(rail,metal,x,.51,0,.051,1.02,.094);
      box(rail,silver,x,.77,.052,.025,.33,.021);
      box(rail,carbon,x,.098,0,.22,.19,.21);
      box(rail,amber,x,.081,.111,.117,.021,.011);
    }
    for(let i=0;i<2;i++){
      box(rail,carbon,0,i?.99:.045,0,15,.05,.151);
      box(rail,silver,0,i?1.027:.081,0,15,.024,.156);
    }
    for(const side of [-1,1]){
      box(railings,metal,side*2.39,0,1.4,.38,.029,8.7);
      for(let i=0;i<102;i++)box(railings,carbon,side*2.39,.016,-2.8+i*.078,.29,.009,.032);
      for(let i=0;i<24;i++)box(railings,amber,side*1.95,.005,-2.62+i*.385,.047,.01,.24).rotation.y=side*.69;
      box(railings,silver,side*1.69,0,1.5,.063,.009,8.8);
      const pier=group(railings,side*3.19,0,-.2);
      box(pier,carbon,0,2.9,0,.35,5.8,.66);
      box(pier,silver,-.18*side,2.8,0,.055,5.6,.33);
      box(pier,flat(0xffdda9),0,2,.346,.06,2.65,.018);
      for(let j=0;j<9;j++)box(pier,metal,0,.1+j*.062,0,.43,.042,.76);
      for(let j=0;j<2;j++){
        const beam=group(pier,0,1.7,j?1.17:-1.17);beam.rotation.x=j?-.63:.63;
        box(beam,metal,0,0,0,.157,4.05,.22);
        for(let k=-1;k<=1;k+=2)box(beam,carbon,0,0,k*.119,.212,4.11,.037);
      }
    }
    const team=group();
    // 小型检修工作灯和嵌入式线路盒。
    for(const side of [-1,1]){
      const kit=group(railings,side*2.64,.021,-2.236);
      kit.rotation.y=side*-.21;
      box(kit,metal,0,.153,0,.61,.306,.426,.026);
      box(kit,carbon,0,.288,0,.624,.08,.444,.022);
      box(kit,metal,0,.333,0,.633,.056,.451,.024);
      box(kit,cyan,0,.248,.226,.162,.012,.007);
      box(kit,carbon,0,.127,.219,.219,.056,.009);
      for(let j=0;j<8;j++)box(kit,silver,(j-3.5)*.022,.129,.224,.011,.029,.008);
      for(const s of [-1,1]){
        box(kit,metal,s*.236,.155,.213,.041,.289,.03);
        box(kit,enamel,s*.236,.278,.239,.049,.102,.021);
      }
      cable(kit,carbon,[[.26,.156,.226],[.37,.023,.31],[.87,.021,1.14],[side*.662,.026,2.23]],.017);
      shadow(kit,0,0,0,1.11,.877,.75);
    }
    K.merge(railings);
    const flare=glow(scene,direction.x*132,direction.y*132,-132,76,0xffa75e,.57);
    flare.material.fog=false;
    const tracer=glow(scene,direction.x*132,direction.y*132,-132,12,0xffa473,.27);
    tracer.material.fog=false;tracer.scale.set(73,1.2,1);
    const flecks=tools(K).dust(team,0xffe9af,140,7,3,4,.005);
    // 带扫描头、减速关节、外露线束和分指夹爪的双足工程助手。局部 Z 指向面部。
    const bot=group(team,.89,0,-.24);bot.scale.setScalar(1.065);
    bot.rotation.y=-1.03;
    const base=group(bot),chest=group(bot,0,.96,0),head=group(chest,0,.505,.024);
    function cable(g,m,points,r=.008){
      const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
      return mesh(g,new T.TubeGeometry(curve,20,r,7,false),m,0,0,0);
    }
    function joint(g,x,y,z,r){
      for(const [m,l,f] of [[carbon,2.31,.95],[metal,2.0,1.1],[silver,1.87,1.13],[carbon,1.54,1.27],[brass,1.04,1.32],[metal,.68,1.38]]){
        cyl(g,m,x,y,z,r*l*.5,r*l*.5,2*r*f,24).rotation.z=PI/2;
      }
      for(let j=0;j<6;j++)for(const s of [-1,1]){
        cyl(g,metal,x+s*r*1.15,y+.839*r*sin(tau*j/6),z+.839*r*cos(tau*j/6),.082*r,.082*r,.1*r,6).rotation.z=PI/2;
      }
    }
    function segment(g,start,end,w,h,m){
      const va=V(...start),vb=V(...end),center=va.clone().lerp(vb,.5);
      const piece=box(g,m,center.x,center.y,center.z,w,va.distanceTo(vb),h,w*.182);
      piece.quaternion.setFromUnitVectors(V(0,1,0),vb.sub(va).normalize());
    }
    // 机甲板金按不同高度的截面放样。四角冲压、边缘掉漆，暗色接缝保留机械层次。
    const scuffs=paint(512,512,(c,w,h)=>{
      c.fillStyle='#ed932a';c.fillRect(0,0,w,h);
      for(let i=0;i<5700;i++){
        const x=rnd()*w,y=rnd()*h,chip=i<112;
        c.fillStyle=chip?'#282726ad':i%2?'#180f0221':'#feecbf39';
        c.fillRect(x,y,rnd()*(chip?17:3)+.3,rnd()*(chip?4:3)+.3);
      }
      for(let i=0;i<560;i++){
        c.beginPath();const x=rnd()*w,y=rnd()*h;c.moveTo(x,y);
        c.lineTo(x+29*rnd(),y+17*(rnd()-.5));
        c.strokeStyle=i%3?'#63351377':'#ffefd889';c.lineWidth=1.2*rnd();c.stroke();
      }
      for(let i=0;i<8;i++)for(let k=0;k<42;k++){
        c.fillStyle='#433522bc';c.fillRect(i*64+rnd()*14-7,rnd()*h,3*rnd(),15*rnd());
      }
      const shade=c.createLinearGradient(0,0,0,512);
      for(const [t,col] of [[0,'#fff1b268'],[.09,'#6d380a11'],[.76,'#5e2c0e1c'],[1,'#1b1a18b3']])shade.addColorStop(t,col);
      c.fillStyle=shade;c.fillRect(0,0,w,h);
    });
    enamel.map=scuffs;enamel.color.setHex(0xffbf82);enamel.bumpMap=scuffs;enamel.bumpScale=.0016;
    function armor(g,x,y,z,w,h,d,m,tilt=0){
      const pos=[],tex=[],idx=[];
      const profile=[[0,.71],[.072,.85],[.236,.93],[.79,1],[.952,.836],[1,.738]];
      const bevel=[[-.58,1],[.58,1],[1,.63],[1,-.59],[.65,-1],[-.66,-1],[-1,-.59],[-1,.63]];
      for(let j=0;j<profile.length;j++){
        const [v,ratio]=profile[j];
        for(let i=0;i<=8;i++){
          const [u,k]=bevel[i%8];
          pos.push(u*ratio*w*.5,h*v,k*ratio*d*.5);tex.push(i/8,v);
          if(i&&j){
            const n=j*9+i;
            idx.push(n-10,n-9,n,n-10,n,n-1);
          }
        }
      }
      const last=(profile.length-1)*9;
      for(let i=1;i<7;i++)idx.push(0,i+1,i,last,last+i,last+i+1);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geo.setIndex(idx);
      const stamp=geo.toNonIndexed();stamp.computeVertexNormals();geo.dispose();
      const body=mesh(g,stamp,m,x,y,z);body.rotation.x=tilt;
      return body;
    }
    function marking(g,text,x,y,z,w,h,sign=1){
      const tag=K.label(g,text,x,y,z,w,h,'#f3e7c9','#19262b','900 128px monospace');
      tag.rotation.y=sign*PI/2;
    }
    box(base,metal,0,.807,0,.312,.151,.235,.04);
    for(let i=0;i<7;i++)cyl(base,i===4?brass:i%2?carbon:metal,0,.87+.02*i,0,.104,.104,.02);
    for(const s of [-1,1]){
      const x=s*.142,hip=s*.119,z=s*.115;
      const k=[x,.459,.063+z*.51],a=[x,.122,z-.06],p=[hip,.79,0];
      for(const [pt,r] of [[p,.078],[k,.074],[a,.06]])joint(base,...pt,r);
      segment(base,p,k,.118,.111,metal);
      segment(base,k,a,.098,.074,silver);
      armor(base,x,.514,k[2],.196,.23,.182,enamel,-.165);
      armor(base,x,.141,z+.011,.153,.25,.178,enamel,.27);
      for(let j=0;j<4;j++){
        box(base,carbon,x+.094*s,.582+.014*j,k[2]-.016,.012,.008,.098);
        box(base,carbon,x,.042,z+.12-.067*j,.168,.016,.029);
      }
      for(let j=0;j<=2;j++)cable(base,j===0?brass:carbon,
        [[hip,.811,-.07],[x+.121*s,.683,-.067-j*.02],[x+.092*s,.515,k[2]-.075-j*.014],[x,.44,k[2]-.067]],.008);
      line(base,silver,[x+.07*s,.42,k[2]-.04],[x+.07*s,.146,z-.08],.016);
      line(base,carbon,[x+.07*s,.39,k[2]-.04],[x+.07*s,.26,z-.05],.023);
      armor(base,x,.046,z+.092,.162,.078,.19,enamel,.19);

      for(const o of [-1,1]){
        line(base,metal,[x+.034*o,.384,k[2]-.049],[x+.034*o,.133,z-.106],.019);
        line(base,brass,[x+.034*o,.365,k[2]-.054],[x+.034*o,.252,z-.057],.023);
      }
      cable(base,carbon,[[hip,.839,-.078],[x,.675,-.125],[x,.47,k[2]-.062]],.016);
      box(base,carbon,x,.032,z,.156,.056,.303,.022);
      box(base,metal,x,.069,z+.018,.14,.046,.283,.012);

      box(base,brass,x,.066,z+.159,.062,.015,.012);
      shadow(bot,x,0,z,.52,.79,.91);
    }
    armor(base,0,.721,.067,.339,.133,.187,metal,.022);
    for(const s of [-1,1]){
      const x=.142*s,z=.115*s;
      armor(base,x,.417,.125+z*.51,.173,.117,.086,metal,-.16);
      for(let i=0;i<4;i++)box(base,carbon,x,.196+i*.026,z+.133,.127,.009,.019).rotation.x=.27;
      box(base,carbon,x,.079,z+.178,.117,.018,.012);
      for(let j=0;j<3;j++)box(base,silver,x+.076*s,.217+j*.024,z+.05,.008,.009,.047).rotation.x=-.3;
      segment(base,[x,.34,z+.108],[x,.411,z+.123],.122,.039,carbon);
      marking(base,'07',x+.091*s,.662,.043+z*.51,.063,.039,s);
    }
    box(chest,carbon,0,.219,0,.345,.37,.225,.054);
    box(chest,metal,0,.345,0,.58,.12,.175,.026);
    armor(chest,0,.197,.047,.527,.247,.301,enamel,.03);
    armor(chest,0,.166,.039,.451,.074,.285,metal,.016);
    armor(chest,0,.396,.024,.44,.067,.29,carbon,.029);
    for(let i=0;i<8;i++){
      box(chest,metal,0,.211+i*.016,.187,.128,.009,.012);
      box(chest,silver,0,.145+i*.028,-.211,.124,.009,.014);
    }
    box(chest,carbon,0,.24,-.164,.269,.345,.099,.018);
    for(const s of [-1,1]){
      const x=s*.154;
      for(let j=0;j<6;j++){
        const x1=s*(.088+j*.017);
        box(chest,j%2?carbon:silver,x1,.277,.186,.011,.038,.011).rotation.z=-s*.34;
      }
      box(chest,carbon,x,.348,.197,.133,.041,.021,.004);
      box(chest,amber,x,.348,.209,.104,.012,.006);
      for(let k=0;k<5;k++)box(chest,metal,s*.124,.03+.032*k,.066,.106,.022,.092).rotation.z=-s*.129;
      for(let i=0;i<3;i++)cable(chest,i?carbon:brass,[[s*.11,-.041,-.046],[s*(.182+i*.018),.084,-.084],[s*.214,.235,-.071]],.009);
      // 背架、储能瓶、防滚架与供电线缆。
      cyl(chest,metal,x,.233,-.219,.072,.074,.312);
      for(let i=0;i<5;i++)cyl(chest,i%2?carbon:enamel,x,.118+i*.061,-.219,.076,.076,.025);
      cyl(chest,silver,x,.399,-.219,.029,.066,.053);
      cable(chest,carbon,[[x,.417,-.219],[x,.478,-.227],[x*.49,.438,-.18],[0,.38,-.154]],.015);
      cable(chest,silver,[[x,.054,-.09],[x,.047,-.293],[x,.36,-.313],[x,.445,-.145]],.012);
    }
    marking(chest,'M-07',.259,.313,.061,.119,.066);
    for(let j=0;j<6;j++)cyl(chest,j%2?metal:carbon,0,.424+j*.022,0,.077,.077,.019);
    // 更低的单片多传感器面罩，侧置测距仪和一侧通信天线。
    armor(head,0,-.018,.008,.234,.194,.253,carbon,.057);
    armor(head,0,.063,-.015,.306,.141,.296,enamel,.01);
    box(head,carbon,0,.086,.115,.283,.121,.109,.029);
    box(head,metal,0,.161,.155,.289,.021,.062,.006).rotation.x=.122;
    for(const [m,r,z] of [[metal,.059,.159],[silver,.051,.17],[carbon,.047,.18],[cyan,.037,.19],[metal,.034,.197],[carbon,.029,.205],[cyan,.017,.21]]){
      cyl(head,m,-.013,.08,z,r,r,.011,36).rotation.x=PI*.5;
    }
    glow(head,-.013,.08,.22,.225,0x58dfff,.51);
    for(const s of [-1,1]){
      joint(head,s*.109,.081,-.024,.053);
      for(let j=0;j<4;j++)box(head,carbon,s*.148,.149,-.082+j*.026,.008,.029,.01).rotation.x=.33;
      for(let i=0;i<3;i++)box(head,carbon,s*.084,.207,-.045+i*.033,.022,.005,.018);
      box(head,metal,s*.084,.092,.171,.057,.052,.024,.008);
      box(head,s>0?amber:cyan,s*.084,.098,.185,.039,.009,.007);
      cable(head,carbon,[[s*.062,-.012,-.079],[s*.077,.027,-.142],[s*.11,.078,-.09]],.008);
    }
    cyl(head,carbon,.105,.145,-.101,.017,.025,.114);
    line(head,carbon,[.105,.18,-.101],[.105,.337,-.149],.005);
    cyl(head,amber,.105,.336,-.149,.005,.006,.012);
    for(let i=0;i<4;i++)box(head,metal,0,.009+i*.009,.133,.083,.006,.016);
    const armJoints=[];
    for(const s of [-1,1]){
      const arm=group(chest,s*.32,.344,0),wrist=group(arm,0,-.326,-.068);
      const hand=group(wrist,0,0,.282);
      joint(arm,0,0,0,.079);
      armor(arm,0,-.021,0,.245,.156,.284,enamel,-.06);
      armor(arm,0,-.053,0,.236,.049,.277,carbon,-.06);
      marking(arm,'07',.123*s,.044,.017,.096,.065,s);
      for(let j=0;j<5;j++)box(arm,carbon,0,.017+j*.013,.139-j*.001,.127,.005,.012);
      for(let k=0;k<3;k++){
        const x=(.096-k*.018)*s;
        cable(arm,k===0?brass:carbon,[[x,-.028,-.023],[x,-.154,-.12],[x,-.273,-.155],[.04*s,-.289,-.06]],.009);
      }
      armor(arm,0,-.241,-.011,.137,.16,.097,metal,.19);
      segment(arm,[0,-.072,0],[0,-.253,-.064],.099,.103,metal);
      for(const i of [-1,1])line(arm,silver,[.054*i,-.041,.022],[.054*i,-.252,-.027],.016);
      cable(arm,carbon,[[.044,-.067,-.022],[.043,-.211,-.139],[.011,-.291,-.08]],.012);
      joint(wrist,0,0,0,.061);
      box(wrist,metal,0,0,.158,.095,.074,.224,.018);
      armor(wrist,0,0,.169,.128,.126,.209,enamel,.09);
      for(let k=0;k<4;k++)box(wrist,carbon,.067*s,.015,.122+k*.018,.007,.057,.009).rotation.x=.4;
      cable(wrist,brass,[[0,.022,.023],[0,.08,.111],[0,.058,.223],[0,.017,.248]],.007);
      box(wrist,silver,0,.114,.103,.091,.01,.019);
      for(let k=0;k<2;k++)line(wrist,silver,[k*.047-.023,-.044,.05],[k*.047-.023,-.044,.238],.01);
      joint(hand,0,0,0,.037);
      box(hand,carbon,0,0,.07,.09,.059,.092,.011);
      for(let i=0;i<4;i++){
        const x=.022*i-.033;
        box(hand,silver,x,.013,.131,.016,.023,.069,.004);
        box(hand,metal,x,.005,.18,.016,.018,.043,.004).rotation.x=.47;
        box(hand,brass,x,.005,.159,.017,.011,.016);
      }
      segment(hand,[.04,-.013,.059],[.07,-.047,.105],.022,.022,silver);
      armJoints.push({arm,wrist,hand,s});
    }
    // 每个活动关节之内合批，避免合并骨骼层级。
    function batch(g){const keep=g.children.filter(o=>o.isGroup);keep.forEach(o=>o.visible=false);K.merge(g);keep.forEach(o=>o.visible=true)}
    for(const g of [base,head,chest,...armJoints.flatMap(a=>[a.arm,a.wrist,a.hand])])batch(g);
    // 两位伙伴面前是环形楼宇的动态剖面，投影由六层玻璃与结构线组成。
    const table=group(team,0,0,-.49),proof=group(scene,0,1.085,-.49);
    for(const [y,r,h,m] of [[.023,.37,.045,carbon],[.058,.31,.041,silver],[.45,.12,.76,metal],[.816,.272,.14,carbon],[.89,.39,.058,metal],[.923,.35,.014,cyan],[.934,.34,.013,carbon]]){
      cyl(table,m,0,y,0,r,r,h,56);
    }
    for(let i=0;i<12;i++)box(table,brass,.123*sin(i*tau/12),.45,.123*cos(i*tau/12),.007,.67,.009);
    for(let i=0;i<64;i++){
      const a=i*tau/64;
      const marker=box(table,i%3?metal:cyan,.391*sin(a),.89,.391*cos(a),.016,.026,.006);
      marker.rotation.y=a;
      const pin=box(table,i%4?metal:amber,.336*sin(a),.942,.336*cos(a),.005,.004,.022);
      pin.rotation.y=a;
    }
    for(let i=0;i<4;i++){
      const arm=group(table);
      arm.rotation.y=i*tau/4-.71;
      segment(arm,[.102,.379,0],[.271,.118,0],.053,.058,metal);
      segment(arm,[.102,.559,0],[.254,.769,0],.051,.056,brass);
      joint(arm,.252,.119,0,.035);
    }
    shadow(scene,0,.004,-.49,1.44,1.18,.89);
    K.merge(table);
    const ion=new T.MeshBasicMaterial({color:0x3ee4ff,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false});
    const outline=flat(0x8beaff);
    for(let i=0;i<6;i++){
      const r=.273-i*.008,y=i*.059;
      mesh(proof,new T.CylinderGeometry(r,r,.051,48,1,true,-1.96,5.56),ion,0,y,0);
      ring(proof,outline,0,y+.017,0,r,.0021,PI/2);
    }
    for(let j=0;j<36;j++){
      const theta=j*tau/36;
      line(proof,outline,[sin(theta)*.276,-.022,cos(theta)*.276],[sin(theta)*.232,.315,cos(theta)*.232],.00108);
    }
    // 环形楼宇的核心筒、室内模块和屋顶天线。
    for(let i=0;i<6;i++){
      const h=i*.056;
      for(let j=0;j<10;j++){
        const a=j*tau/10;
        const slab=box(proof,i===2&&j%2===0?amber:cyan,.18*sin(a),h,.18*cos(a),.049,.009,.029);
        slab.rotation.y=a;
      }
      ring(proof,cyan,0,h,0,.092,.002,PI/2);
    }
    for(const s of [-1,1])line(proof,cyan,[s*.037,0,0],[s*.037,.382,0],.0024);
    K.merge(proof);
    glow(scene,0,1.096,-.5,1.45,0x17bcec,.42);
    light(scene,-.09,1.36,-.29,0x3acbff,1.43,1.9);
    const human=group(team,-.717,.005,.1);
    const traveler=person(human,0,0,0,{pose:'walk',shirt:0x243c4b,pants:0x2f3642,yaw:PI});
    shadow(human,0,.001,.079,.74,.63,.78);
    for(const g of [team,railings])g.traverse(o=>{
      if(!o.material?.isMeshStandardMaterial||o.material.transparent)return;
      o.receiveShadow=o.castShadow=true;
    });
    // 金属表面反射天空和落日。和粒子、玻璃共用同一个太阳方向。
    for(const m of [enamel,brass,metal,carbon,silver]){
      m.onBeforeCompile=shader=>{
        shader.uniforms.lightDir=uniforms.lightDir;
        shader.fragmentShader='uniform vec3 lightDir;\n'+shader.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
          vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          vec3 image=mix(vec3(.10,.12,.14),vec3(.45,.68,.92),smoothstep(.03,.5,reflected.y));
          image+=vec3(1.6,.75,.35)*pow(max(0.,dot(reflected,lightDir)),18.);
          outgoingLight+=image*(.057+.51*pow(edge,2.)+metalness*.2);
          gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
      };
    }
    function update(p,t,a){
      clock.value=t;
      traffic(t);
      const u=smooth(t/3.65),vertical=Math.max(0,1/a-.72);
      // 竖幅向右取景，给楼层导航留出空间，移动太阳时同步更新轮廓光、光晕和地面投影。
      direction.set(-.212+.079*vertical,.112,-1).normalize();
      sun.position.copy(direction).multiplyScalar(14);
      flare.position.copy(direction).multiplyScalar(132);
      tracer.position.copy(flare.position);
      window.MJActing.walk(traveler,human,q=>[0,1.94-1.8*q,PI-.706*smooth((q-.71)/.29)],5,t/3.35);
      flecks.position.y=.09*sin(t*.72);flecks.rotation.y=t*.026;
      flare.material.opacity=.225+.025*cos(t);
      chest.rotation.y=.076*sin(t*.82);
      head.rotation.y=.051-.23*sin(t*.64);
      head.rotation.x=.137*cos(t*.61)+.166;
      for(const {arm,wrist,hand,s} of armJoints){
        const pointing=s<0;
        arm.rotation.x=(pointing?-.76:-.16)+.041*sin(t*.81+s);
        arm.rotation.z=s*.19;
        wrist.rotation.x=(pointing?.43:.59)+.14*sin(t*.97+s);
        hand.rotation.x=(pointing?.13:.24)+.09*sin(t*1.42+s);
        hand.rotation.z=.07*cos(t*.76)-.14;
      }
      proof.rotation.y=.23*t;proof.position.y=1.088+.014*sin(t*1.5);
      for(const {ship,y,z,rate,offset} of fleet){
        ship.position.x=((t*rate+offset+46)%92+92)%92-46;
        ship.position.set(ship.position.x,y+sin(t*.71+y)*.16,z-.2*ship.position.x);
        ship.rotation.z=.055*sin(t+y);ship.rotation.x=.11*cos(t*.57+y);
      }
      K.view([-.74+.27*u+.17*sin(t*.32),1.55+.20*u,5.41-1.43*u+vertical*2.49],
        [-.085+.149*vertical,1.216+vertical*.16,-.54],42.5+2.5*vertical);
    }
    update.dispose=()=>{
      scene.onBeforeRender=prior;reflection.dispose();sun.shadow.dispose();noise.dispose();
      Object.assign(renderer.shadowMap,original);
    };
    return update;
  }
  function care(K) {
    const {scene,group,cyl,box,person,plant,shadow,wood,sphere}=K;
    const {flat,glow,ring,light,paint,card,dust,rnd,mesh,line}=tools(K);
    scene.background=new T.Color(0x372b31);
    const shell=group(), lounge=group(), standing=group(),lecture=group(scene,8.6,0,0);
    // 软包、地毯和抹灰分别使用麻纱纹、结绒与细颗粒。
    const weave=paint(512,512,(c,w,h)=>{
      c.fillStyle='#e7d7be';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=2){
        c.fillStyle=y%4?'#693c2029':'#fff9ee54';c.fillRect(0,y,w,1);
        for(let x=y%4;x<w;x+=5){
          c.fillStyle=rnd()<.5?'#5b371b31':'#fff9de94';c.fillRect(x,y,2,1+rnd()*3);
        }
      }
    });
    weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(2,2);
    const cloth=color=>K.mat(color,{map:weave,bumpMap:weave,bumpScale:.00061,roughness:.97});
    const fabric=cloth(0xe1c7a4),piping=cloth(0xb19775),velvet=cloth(0x92a69e);
    const iron=K.mat(0x44362a,{metalness:.52,roughness:.36});
    const brass=K.mat(0xc19457,{metalness:.51,roughness:.34});
    const walnut=K.mat(0x865546,{map:wood.map,roughness:.41});
    const lamp=light(scene,-1.5,2.7,-1.79,0xffdea2,0,6.55);
    const shade=flat(0xffe0a5);
    const floorMap=paint(1536,1024,(c,w,h)=>{
      for(let i=0;i<52;i++){
        for(let x=-255*rnd();x<w;x+=256){
          c.fillStyle=['#aa7e62','#997358','#b48769','#966e54'][i%4];c.fillRect(x,20*i,256,21);
          c.globalAlpha=.54;c.drawImage(wood.map.image,x,i*20,256,20);c.globalAlpha=1;
          c.strokeStyle='#3c2d2169';c.lineWidth=.91;c.strokeRect(x,20*i,256,20);
        }
      }
    });
    floorMap.anisotropy=8;
    const floor=K.mat(0xbd9a81,{map:floorMap,bumpMap:floorMap,bumpScale:.0019,roughness:.54});
    box(shell,floor,3,-.09,3.46,27,.18,13.2);
    const plaster=cloth(0xe0d2c5);
    const ceiling=box(scene,plaster,3,4.665,3.46,27,.148,13.52);
    box(shell,plaster,2.94,2.3,-3.27,3.84,4.6,.18);
    box(shell,plaster,-5.41,2.3,-3.27,1,4.6,.18);
    box(shell,plaster,-1.92,4.23,-3.27,6,.74,.18);
    box(shell,plaster,-1.92,.144,-3.27,6,.288,.18);
    box(shell,plaster,-5.41,2.3,2.62,.14,4.6,11.8);
    box(shell,0x70513b,2.95,2,-3.16,3.5,4,.12);
    for(let i=0;i<18;i++)box(shell,walnut,1.29+.19*i,1.98,-3.02,.08,4,.14);
    // 窗洞、近树、远景层次各异，沿窗走动时随视点产生视差。
    const windowPane=card(scene,-4.95,1.872,-18.5,30,15,K.garden?.image?.width?K.garden:null,false);
    const garden=group();
    const bark=K.mat(0x796a55),leaf=K.mat(0x759747,{side:T.DoubleSide,roughness:.94});
    const lime=K.mat(0xa4b860,{side:T.DoubleSide});
    const tip=new T.PlaneGeometry(1,1,2,4),a=tip.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i);
      a.setXYZ(i,x*(.036+cos(y*PI)),y,.22*x*x+.31*y*y);
    }
    tip.computeVertexNormals();
    for(const [x,z,sign] of [[-6.67,-4.84,1],[1.576,-5.39,-1]]){
      const tree=group(garden,x,0,z);
      cyl(tree,bark,0,2.786,0,.041,.121,5.572);
      for(let i=0;i<11;i++){
        const y=1.89+2.13*rnd(),dx=sign*(.36+1.51*rnd()),dz=rnd()-.5;
        const rise=.197+.828*rnd();
        line(tree,bark,[0,y,0],[dx,y+rise,dz],.014);
        for(let j=0;j<6;j++){
          const k=.46+.54*rnd(),sx=dx*k,sy=y+rise*k,sz=dz*k,dy=.056+.5*rnd(),lz=rnd()-.5;
          line(tree,bark,[sx,sy,sz],[sx+.23*sign,sy+dy,sz+lz],.006);
          for(let l=0;l<8;l++){
            const ratio=.28+l*.104;
            const o=mesh(tree,tip,l%3?leaf:lime,sx+.23*sign*ratio+.056*sin(l*3.5),sy+dy*ratio,sz+lz*ratio);
            o.rotation.set(rnd()*2,rnd()*2,l*2.93);o.scale.set(.059,.13+rnd()*.096,.187);
          }
        }
      }
    }
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    // 从两侧树冠间看见林地，窗口的细枝在植栽资源缺失时仍然保留。
    if(window.MJFlora){
      const elm=window.MJFlora.orchard(K,garden);
      elm(-5.5,-1.1,-7.6,7,1.1);
      elm(-1.48,-.82,-9.62,7.95,.87);
      elm(2,-1.6,-8.3,6.67,1.15);
    }
    K.merge(garden);
    const glass=K.mat(0x9bbaba,{opacity:.075,transparent:true,depthWrite:false,metalness:.28,roughness:.14});
    mesh(scene,new T.PlaneGeometry(5.9,3.55),glass,-1.92,2.071,-3.05);
    // 薄纱后一道金色轮廓，避免背光把人物压成剪影。
    const glint=glow(scene,-2.146,2.095,-3.46,1.37,0xffdda9,.69);
    const beam=glow(scene,-2.122,2.009,-3.47,6.11,0xffcd7b,.195);
    const windowLight=light(scene,-1.981,2.435,-2.501,0xffcf97,2.81,6.78);
    for(let i=0;i<6;i++){
      const x=-4.91+i*1.19;
      box(shell,iron,x,2.08,-3.04,.046,3.65,.124);
      box(shell,brass,x,2.08,-2.97,.012,3.62,.018);
    }
    for(const y of [.29,2.99,3.86])box(shell,iron,-1.92,y,-3.02,6.07,.057,.15);
    box(shell,wood,-1.92,.315,-2.91,6.19,.09,.42);
    for(const x of [-4.51,.874]){
      const folds=new T.PlaneGeometry(1,3.812,72,12),a=folds.attributes.position;
      for(let i=0;i<a.count;i++){
        const u=a.getX(i),y=a.getY(i),q=u*47+sin(y*1.33+u)*.65;
        a.setXYZ(i,u*(.9-.059*y),y+.016*cos(q),.068*cos(q)+.019*sin(q*2));
      }
      folds.computeVertexNormals();mesh(shell,folds,fabric,x,1.98,-2.786);
    }
    // 几层松散的薄纱，透过折面仍可看清户外轮廓。
    const veil=K.mat(0xfbf0d8,{transparent:true,opacity:.29,side:T.DoubleSide,roughness:.97,depthWrite:false});
    for(const x of [-3.948,.291]){
      const surface=new T.PlaneGeometry(.97,3.79,72,11),pos=surface.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i);
        pos.setXYZ(i,x*(1-.093*y),y,.081*sin(43*x+.42*cos(y+x))+.014*cos(x*92));
      }
      surface.computeVertexNormals();
      mesh(shell,surface,veil,x,2,-2.897);
    }
    const celadon=K.mat(0x93b6a7,{roughness:.23});
    function vase(g,x,y,z,s){
      const pot=group(g,x,y,z);pot.scale.setScalar(s);
      const shape=[[.001,0],[.098,0],[.136,.069],[.143,.118],[.131,.175],[.057,.253],[.041,.273],[.041,.318],[.032,.318],[.029,.29]];
      mesh(pot,new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),32),celadon,0,0,0);
      ring(pot,brass,0,.316,0,.039,.003,PI/2);
      for(let i=0;i<5;i++){
        const a=i*2.4,x=.27*sin(a),z=.22*cos(a),y=.52+.26*rnd();
        line(pot,walnut,[0,.296,0],[x,y,z],.006);
        for(let j=0;j<7;j++){
          const k=.36+.10*j;
          const sprig=mesh(pot,tip,j%2?leaf:lime,x*k+.018*sin(j*2.8),.299+(y-.299)*k,z*k);
          sprig.scale.set(.056,.123,.13);sprig.rotation.set(rnd(),rnd()*2,(j%2?1:-1)*(.76+rnd()*.43));
        }
      }
    }
    box(lounge,walnut,2.435,.58,-2.438,2.14,1.03,.588,.013);
    box(lounge,wood,2.435,1.099,-2.438,2.218,.049,.66,.012);
    for(let i=0;i<4;i++){
      const x=1.654+i*.521;
      box(lounge,wood,x,.596,-2.126,.512,.897,.039);
      box(lounge,brass,x,.895,-2.091,.132,.018,.022);
      box(lounge,i%2?velvet:piping,2.697,1.142+.049*i,-2.426,.362,.043,.247).rotation.y=.11*sin(i);
    }
    vase(lounge,1.872,1.125,-2.429,1.31);
    shadow(scene,2.435,.002,-2.318,3.806,1.987,.49);
    light(scene,2.511,2.19,-1.988,0xffb876,1.09,3.122);
    // 铜骨纸灯与木柜互相呼应。
    for(let i=0;i<3;i++){
      const x=2.253+.458*i,y=2.528+sin(i*3.8)*.339,z=-1.926;
      cyl(shell,iron,x,(y+4.6)/2,z,.006,.006,4.6-y);
      sphere(shell,shade,x,y,z,.176,.231,.176);
      for(let j=-5;j<=5;j++)ring(shell,brass,x,y+j*.041,z,.176*Math.sqrt(1-(j*.041/.231)**2),.003,PI/2);
      for(const s of [-1,1])cyl(shell,brass,x,y+s*.229,z,.052,.052,.028);
      glow(scene,x,y,z+.166,.957,0xedac68,.247);
    }
    const sun=glow(scene,-1.28,2.61,-2.72,5.4,0xffc77a,.27);
    const rug=paint(1024,1024,(c,w,h)=>{
      c.fillStyle='#a9876c';c.fillRect(0,0,w,h);
      c.translate(512,512);
      for(let i=0;i<505;i++){
        c.beginPath();c.arc(0,0,i,0,tau);
        c.strokeStyle=i%2?'#ffebc844':'#4c32212a';c.stroke();
      }
      for(let i=0;i<132;i++){
        c.rotate(tau/132);c.strokeStyle='#f1d9b4aa';c.lineWidth=2;
        c.beginPath();c.moveTo(-9,466);c.lineTo(0,478);c.lineTo(9,466);c.lineTo(0,454);c.closePath();c.stroke();
      }
    });
    const carpet=K.mat(0xcfc4ba,{map:rug,bumpMap:rug,bumpScale:.00047,roughness:1});
    cyl(lounge,carpet,0,.011,0,2.36,2.36,.018,64).scale.z=.69;
    for(const r of [2.1,2.19]) ring(lounge,fabric,0,.023,0,r,.012,PI*.5).scale.y=.69;
    for(const [x,z,h] of [[-3.19,.3,1.81],[2.93,-.69,1.35],[-1.87,-2.46,.82]]) plant(lounge,x,0,z,h);
    // 弧形单椅从缝线连续放样，后背向两侧收低成扶手。
    const linen=cloth(0xe1cbb2),honey=cloth(0xd2ad88),purl=cloth(0xf4dfc4);
    const visitors=[];
    function chair(x,z,yaw,cloth){
      const g=group(lounge,x,.019,z);
      g.rotation.y=yaw;
      const r=.398,extent=2.206;
      const profile=[[.302,.22],[.332,.20],[.386,.203],[.411,.23],[.44,.66],[.453,.949],[.448,.986],[.424,1],[.369,1],[.344,.979],[.328,.942],[.299,.498],[.299,.241],[.302,.22]];
      function section(u,v){
        const a=(u*2-1)*extent;
        const side=smooth((Math.abs(a)-.27)/1.75);
        const [radius,b]=profile[v];
        const rounding=smooth((Math.abs(a)-2.025)/.181);
        const y=.2+(b-.2)*(1.09-.529*side)-.029*rounding;
        const rr=radius+rounding*(r-radius)*.61;
        return V(rr*sin(a),y,-rr*cos(a)+.012);
      }
      const surface=new T.PlaneGeometry(1,1,72,profile.length-1);
      const pos=surface.attributes.position,uv=surface.attributes.uv;
      for(let i=0;i<pos.count;i++){
        const u=i%73/72,v=Math.floor(i/73);
        const p=section(u,v);
        pos.setXYZ(i,p.x,p.y,p.z);uv.setXY(i,u*3,v/11);
      }
      surface.computeVertexNormals();
      cloth.side=T.DoubleSide;
      mesh(g,surface,cloth,0,0,0);
      const profilePts=Array.from({length:profile.length-1},(_,i)=>section(0,i));
      const face=new T.Shape(profilePts.map(p=>new T.Vector2(p.x,p.y)));
      const cap=new T.ShapeGeometry(face);
      const vertices=cap.attributes.position;
      for(let i=0;i<vertices.count;i++)vertices.setZ(i,.012-vertices.getX(i)*cos(-extent)/sin(-extent));
      cap.computeVertexNormals();
      for(const scale of [-1,1])mesh(g,cap,cloth,0,0,0).scale.x=scale;
      for(const v of [6,9]){
        const seam=new T.CatmullRomCurve3(Array.from({length:45},(_,i)=>section(i/44,v)));
        mesh(g,new T.TubeGeometry(seam,60,.0036,5,false),purl,0,0,0);
      }
      cyl(g,walnut,0,.112,.015,.362,.308,.184,54);
      ring(g,brass,0,.068,.015,.331,.008,PI/2);
      cyl(g,cloth,0,.243,.015,.404,.383,.124,62);
      const base=mesh(g,new T.LatheGeometry([[.003,.249],[.296,.254],[.333,.278],[.351,.312],[.349,.369],[.314,.414],[.211,.429],[.003,.433]].map(p=>new T.Vector2(...p)),52),cloth,0,0,.013);
      base.scale.set(1.084,1,1.133);
      ring(g,purl,0,.354,.014,.351,.004,PI/2).scale.set(1.084,1.133,1);
      shadow(lounge,x,.027,z,1.83,1.35,.61);
    }
    function seat(x,z,yaw,shirt,pants,style,cloth,height,handLeft,handRight){
      chair(x,z,yaw,cloth);
      const g=group(scene,x,.016,z);
      g.rotation.y=yaw;
      const who=person(g,0,0,0,{style,shirt,pants,height,seated:true,handLeft,handRight});
      const head=who.children.filter(node=>node.isBone)[2];
      const discussion=who.userData.discussion={lean:0,turn:0,tilt:0};
      visitors.push({who,head,discussion,handLeft,handRight});
    }
    // 双膝间距与桌缘分开，座位朝向正在倾听的人。
    seat(-1.214,.269,2.238,0x414744,0xc6b395,1,honey,1.8,[-.095,.717,.428],[.139,.718,.452]);
    seat(.028,-.799,-.153,0xfff3da,0xf2dfc4,2,linen,1.725,[-.061,.725,.338],[.053,.711,.333]);
    seat(1.213,.291,-2.246,0x667c72,0xcbb899,3,honey,1.707,[-.094,.556,.337],[.072,.565,.332]);
    cyl(lounge,wood,0,.49,.27,.536,.536,.054,40);
    ring(lounge,brass,0,.474,.27,.536,.004,PI/2);
    vase(lounge,-.047,.517,.121,.483);
    const wax=K.mat(0xf8d7a4,{emissive:0x58461c,roughness:.32});
    for(const [x,z,h] of [[-.225,.267,.105],[-.162,.344,.067]]){
      cyl(lounge,wax,x,.518+h/2,z,.043,.043,h);
      cyl(lounge,brass,x,.524,z,.046,.046,.012);
      sphere(lounge,shade,x,.534+h,z,.006,.019,.006);
      glow(scene,x,.525+h,z,.263,0xffb259,.384);
    }
    light(scene,-.171,.744,.29,0xffab49,.41,1.147);
    for(let i=0;i<28;i++)cyl(lounge,walnut,.195*sin(tau*i/28),.261,.27+.195*cos(tau*i/28),.014,.019,.417,8);
    cyl(lounge,0x743d2c,0,.25,.27,.157,.24,.48,28);
    shadow(scene,0,.034,.27,1.21,1.04,.35);
    for(const [x,z] of [[-.34,.28],[.24,.13],[.29,.46]]){
      cyl(lounge,celadon,x,.572,z,.057,.044,.117,28);
      ring(lounge,celadon,x+.055,.573,z,.034,.006);
      ring(lounge,brass,x,.632,z,.054,.002,PI/2);
      shadow(lounge,x,.518,z,.219,.187,.46);
      cyl(lounge,0x8f512e,x,.633,z,.048,.041,.003,20);
    }
    box(lounge,0xfff0de,-.04,.535,.42,.245,.032,.17,.01).rotation.y=.19;
    box(lounge,0x5b8c80,-.04,.552,.42,.252,.012,.174).rotation.y=.19;
    // 前景靠窗边几使近景与谈话区在移动时有不同视差。
    const side=group(lounge,-1.552,0,2.047);
    cyl(side,wood,0,.727,0,.485,.481,.079,54);
    cyl(side,walnut,0,.352,0,.268,.308,.704,38);
    vase(side,-.091,.767,.122,1.51);
    for(let j=0;j<2;j++)box(side,j?0x643e2e:0xd0ac79,.245,.786+j*.038,-.141,.228,.036,.292,.007).rotation.y=j*.238;
    cyl(side,wax,.248,.816,.168,.051,.051,.096);
    sphere(side,shade,.248,.878,.168,.008,.024,.008);
    glow(scene,-1.304,.867,2.215,.345,0xffac6c,.398);
    K.merge(shell);K.merge(lounge);
    const pollen=dust(scene,0xffe8b3,210,6.9,3.5,3.6,.011);

    // The adjoining lecture hall is separated by a full-height timber threshold.
    box(standing,0x362a24,4.17,2.4,-1.2,1.06,4.8,4.3);
    for(let i=0;i<7;i++) box(standing,wood,3.68+.154*i,2.35,.97,.081,4.7,.15);
    box(lecture,0x231c20,0,2.4,-2.13,8.4,4.8,.25);
    box(lecture,0x463028,0,.089,-1,8.4,.17,2.7,.025);
    box(lecture,shade,0,.115,.36,8.1,.018,.023);
    for (const s of [-1,1]) {
      for(let i=0;i<11;i++) box(lecture,walnut,s*(2.03+i*.179),2.1,-1.84,.088,4.2,.23);
      for(let i=0;i<3;i++){
        box(lecture,shade,s*(2.09+i*.71),2.1,-1.927,.05,4.17,.03);
      }
      plant(lecture,s*2.68,.58,-1.22,1.49);
    }
    const hero=group(scene,7.53,.18,-.67);
    const gesture=[.41,1.32,.24];
    const speaker=person(hero,0,0,0,{yaw:.31,shirt:0x414d51,pants:0x31303d,style:0,
      pose:'explain',handLeft:[-.194,1.056,.302],handRight:gesture});
    const lecturePose=speaker.userData.discussion={lean:.03,turn:0,tilt:0};
    const teacherHead=speaker.children.filter(node=>node.isBone)[2];
    box(hero,walnut,0,.469,.35,.64,.933,.41,.052);
    box(hero,wood,0,.957,.32,.795,.078,.54,.028);
    box(hero,0xf6d8ac,0,1.01,.295,.42,.019,.27,.006);
    for(const s of [-1,1])box(hero,shade,.24*s,.48,.565,.012,.79,.013);
    light(scene,7.4,3.23,.86,0xffdfbd,.851,4.23);
    for(const s of [-1,1]){
      const table=group(lecture,s*1.47,0,1.67);
      box(table,walnut,0,.76,0,1.62,.097,.52,.012);
      for(const k of [-1,1])box(table,0x553629,k*.66,.38,0,.09,.76,.4);
      person(table,s*.15,0,.51,{shirt:s===1?0xac714b:0x37516a,seated:true,yaw:PI,style:s===1?2:1});
      box(table,wood,s*.15,.65,.87,.68,.53,.08,.033);
      box(table,wood,s*.15,.415,.51,.6,.056,.67,.02);
      box(table,brass,.082,.838,.096,.012,.012,.206).rotation.y=.17;
      cyl(table,celadon,-.462,.868,.026,.052,.034,.119);
      shadow(table,0,.003,.359,2.09,1.331,.44);
      box(table,0xe2cb9e,0,.82,.07,.44,.024,.29,.01);
    }
    // 讲堂背板以木、铜和深色织物分层，盘面的外框固定，内盘独立旋转。
    const backdrop=cloth(0x39343a);
    box(lecture,backdrop,0,2.147,-1.957,4.151,4.27,.044);
    box(lecture,walnut,0,3.918,-1.845,8.387,.17,.242);
    box(lecture,shade,0,3.817,-1.816,7.731,.018,.031);
    for(const s of [-1,1]){
      box(lecture,walnut,s*4.157,2.28,1.911,.187,4.609,8.39);
      box(lecture,brass,s*1.937,2.082,-1.863,.035,3.595,.023);
      box(lecture,walnut,s*2.676,.356,-1.257,.636,.386,.569,.014);
      box(lecture,wood,s*2.676,.562,-1.257,.681,.039,.604);
      light(scene,8.6+s*2.482,2.511,-1.571,0xffb15e,1.721,3.039);
      shadow(lecture,s*2.676,.178,-1.257,1.66,1.08,.51);
    }
    const center=group(lecture,.37,1.96,-1.921);
    cyl(center,walnut,0,0,.023,1.576,1.576,.066,96).rotation.x=PI/2;
    cyl(center,backdrop,0,0,.061,1.501,1.501,.021,96).rotation.x=PI/2;
    for(const r of [1.494,1.532,1.577])ring(center,brass,0,0,.069,r,.011);
    for(let i=0;i<64;i++){
      const t=tau*i/64;
      sphere(center,brass,1.514*sin(t),1.514*cos(t),.071,.009);
    }
    const mic=group(hero,.273,.981,.398);
    cyl(mic,iron,0,.013,0,.048,.062,.026);
    line(mic,iron,[0,.019,0],[0,.259,-.073],.007);
    line(mic,iron,[0,.259,-.073],[-.131,.357,-.23],.007);
    sphere(mic,backdrop,-.14,.369,-.24,.025,.027,.049).rotation.y=.586;
    shadow(hero,0,.002,.374,1.62,1.006,.47);
    for(let i=0;i<3;i++)box(hero,i===1?celadon:walnut,-.244,1.016+i*.023,.345,.221,.022,.271).rotation.y=.038*i;
    box(hero,brass,0,.516,.558,.062,.131,.015);
    shadow(lecture,0,.002,.369,7.686,.737,.299);
    K.merge(standing);K.merge(lecture);K.merge(hero);
    const dial=group(scene,8.97,1.96,-1.794);
    const gold=flat(0xe9bb79);
    for(const radius of [.79,1.25,1.29,1.44])ring(dial,gold,0,0,.018,radius,.007);
    for(let i=0;i<96;i++){
      const theta=tau*i/96;
      box(dial,gold,1.36*sin(theta),1.36*cos(theta),.015,.009,i%4?.041:.103,.012).rotation.z=-theta;
    }
    // 乾兑离震坤艮坎巽, read from the inner line outward.
    [7,3,5,1,0,4,2,6].forEach((pattern,i)=>{
      const arc=group(dial); arc.rotation.z=i*PI*.25;
      for(let j=0;j<3;j++){
        const radius=.919+.114*j;
        if((pattern>>j)&1) box(arc,gold,0,radius,0,.46,.068,.03);
        else for(const s of [-1,1]) box(arc,gold,s*.134,radius,0,.189,.068,.03);
      }
    });
    K.merge(dial);
    const mark=paint(768,768,c=>{
      c.translate(384,384);
      function dot(x,y,r,fill) { c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill(); }
      const ink='#15202b',paper='#f7e4b6';
      dot(0,0,371,paper);dot(0,0,363,ink);
      c.beginPath();c.arc(0,0,363,-PI/2,PI/2);c.fillStyle=paper;c.fill();
      dot(0,-181.5,181.5,paper);dot(0,181.5,181.5,ink);
      dot(0,-181.5,51,ink);dot(0,181.5,51,paper);
    });
    const yin=card(scene,8.97,1.96,-1.72,2.79,2.79,mark);
    const aura=glow(scene,8.97,1.96,-1.86,4.4,0xd57824,.34);
    const gray=new T.Color(0xabbada),warm=new T.Color(0xffeed7);
    const key=K.sun;
    key.position.set(-5.71,4.57,-8.6);
    key.castShadow=true;
    const mapSize=Math.min(K.renderer.capabilities.maxTextureSize,2048);
    key.shadow.mapSize.set(mapSize,mapSize);
    Object.assign(key.shadow.camera,{left:-5.1,right:5.1,top:5.1,bottom:-5.1,near:.1,far:34});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.0002;key.shadow.normalBias=.015;
    K.renderer.shadowMap.enabled=true;
    K.renderer.shadowMap.autoUpdate=false;
    K.renderer.shadowMap.needsUpdate=true;
    scene.traverse(o=>{
      if(o.isMesh&&o.material?.isMeshStandardMaterial){
        o.receiveShadow=true;
        o.castShadow=o.material!==floor&&o!==ceiling;
      }
    });
    light(scene,.18,1.96,.767,0xffe3c8,1.03,4.18);
    // 以秒为单位编排每个动作的起势、到位、停留和回落。时间由导览统一控制。
    function hold(time,start,peak,release,end){
      return smooth((time-start)/(peak-start))-smooth((time-release)/(end-release));
    }
    function nod(time,start){
      const t=time-start;
      return hold(t,0,.22,.26,.52)-.19*hold(t,.34,.55,.59,.76);
    }
    function converse(time,light){
      const t=time%14;
      const [left,guide,right]=visitors;
      // 先低头想一下，向咨询师解释，停顿后再补一句。掌心先抬起，再向外送。
      const open=hold(t,.47,1.14,2.84,3.61),emphasis=hold(t,1.57,1.86,2.13,2.65);
      const add=hold(t,2.14,2.62,2.86,3.37),reply=hold(t,7.16,7.93,10.68,11.54);
      const think=hold(t,4.77,5.39,6.3,6.89)+hold(t,11.48,12.23,12.68,13.42);
      const look=hold(t,.09,.55,3.38,4.18);
      left.head.rotation.set(.167-.097*look+.16*think+.116*nod(t,4.26)+.091*nod(t,9.66)-.064*light,
        -.034+.095*look-.577*reply,-.029-.062*think+.042*emphasis,'YXZ');
      left.discussion.turn=.058*hold(t,.29,.89,3.58,4.53)-.243*hold(t,7.45,8.29,10.88,11.85);
      left.discussion.lean=.113+.143*hold(t,.41,1.13,3.13,4.17)+.083*think+.053*reply;
      left.discussion.tilt=-.041*open+.051*reply;
      left.discussion.eyeX=-1.14*hold(t,7.04,7.17,7.62,8.07)+.89*hold(t,10.57,10.76,10.92,11.58);
      left.discussion.eyeY=-.21-1.39*think;
      const reach=hold(t,.69,1.31,2.68,3.32);
      left.handLeft[0]=-.108-.077*open+.111*emphasis;
      left.handLeft[1]=.589+.37*open-.084*emphasis+.033*add;
      left.handLeft[2]=.357+.114*reach+.04*emphasis;
      left.handRight[0]=.104+.078*add;
      left.handRight[1]=.596+.238*add;
      left.handRight[2]=.38+.074*add;

      // 咨询师先倾听和点头，再回应。递出话题时，眼、头和肩依次转向另一位来访者。
      const invite=hold(t,5.55,6.76,10.37,11.66);
      const attend=hold(t,.84,1.97,3.36,4.3)+hold(t,7.49,8.34,10.24,10.97);
      const answer=hold(t,3.63,4.38,5.36,6.17)+.73*hold(t,10.97,11.77,12.39,13.26);
      const offer=hold(t,5.97,6.73,7.14,7.96);
      guide.head.rotation.set(.04+.144*nod(t,1.82)+.081*nod(t,2.48)+.129*nod(t,9.12)+.058*answer,
        -.618+1.457*invite,.051-.125*attend-.059*invite,'YXZ');
      guide.discussion.turn=-.226+.537*hold(t,5.84,7.07,10.69,12.03);
      guide.discussion.lean=.069+.155*attend+.07*answer;
      guide.discussion.tilt=.032-.073*invite;
      guide.discussion.eyeX=-.43+.94*hold(t,5.37,5.74,10.22,10.52);
      guide.discussion.eyeY=-.12;
      guide.handLeft[0]=-.062-.127*answer;
      guide.handLeft[1]=.587+.298*answer-.072*hold(t,4.73,5.01,5.12,5.68);
      guide.handLeft[2]=.344+.091*answer;
      guide.handRight[0]=.055+.129*offer;
      guide.handRight[1]=.576+.283*offer;
      guide.handRight[2]=.355+.074*offer;

      // 右侧先听左侧说话，视线经桌面落回咨询师，短暂点头后接话。
      const across=hold(t,.39,1.16,3.31,4.12);
      const down=hold(t,3.32,3.68,3.93,4.46)+hold(t,10.09,10.66,11.49,12.18);
      const respond=hold(t,7.76,8.39,9.38,10.16),settle=hold(t,8.63,9.04,9.37,9.9);
      right.head.rotation.set(.146-.069*light+.21*down+.145*nod(t,6.91)-.071*respond+.084*nod(t,12.27),
        -.054+.667*across,.039-.084*respond-.06*down,'YXZ');
      right.discussion.turn=-.061+.237*hold(t,.65,1.53,3.59,4.57);
      right.discussion.lean=.196+.057*down-.099*respond+.069*settle;
      right.discussion.tilt=.047*respond-.034*across;
      right.discussion.eyeX=.83*hold(t,.22,.46,3.11,3.76);
      right.discussion.eyeY=-.17-1.51*down;
      right.handRight[0]=.072+.052*respond;
      right.handRight[1]=.565+.284*respond-.082*settle;
      right.handRight[2]=.332+.117*respond;
    }
    function teach(time){
      const t=time%9.7,look=hold(t,.16,.99,3.72,4.59),turn=hold(t,.48,1.44,3.94,4.95);
      const point=hold(t,.81,1.48,3.55,4.44),trace=hold(t,2.24,2.86,3.38,3.98);
      const notes=hold(t,5.04,5.65,6.16,6.85),explain=hold(t,6.85,7.49,8.15,9.08);
      teacherHead.rotation.set(.052-.163*look+.42*notes+.098*nod(t,8.17),.015+.694*look-.26*explain,-.056*turn,'YXZ');
      speaker.rotation.y=.154+.643*turn;
      lecturePose.turn=.057+.247*turn-.132*explain;
      lecturePose.lean=.028+.097*notes+.057*explain;
      gesture[0]=.229+.403*point+.089*explain;
      gesture[1]=1.093+.315*point+.147*trace+.206*explain;
      gesture[2]=.301-.207*point+.126*explain;
    }
    let lastPose=-1,lastShadow=-1;
    const update=(p,t,a)=>{
      const u=smooth(p),v=smooth(p-1),w=smooth(p-2);
      const lesson=v>.48;
      if((Math.abs(t-lastShadow)>.113||lastPose!==p)){
        lastShadow=t;
        if(lesson){
          key.position.set(3.7,8.1,4.51);
          key.target.position.set(8.6,0,0);
        }else{
          key.position.set(-5.71,4.57,-8.6);
          key.target.position.set(0,0,0);
        }
        key.target.updateMatrixWorld();
        K.renderer.shadowMap.needsUpdate=true;lastPose=p;
      }
      const pad=Math.max(0,1/a-1);
      K.hemi.color.copy(gray).lerp(warm,u);
      K.hemi.groundColor.set(0x9a7965);
      K.hemi.intensity=.614+.131*u;
      K.sun.color.set(lesson?0xffebd3:0xffda9b);
      K.sun.intensity=lesson?.51:.73+.64*u;
      windowLight.intensity=1.37+u*1.11;
      glint.material.opacity=.233+.198*u;
      beam.material.opacity=.059+.097*u;
      lamp.intensity=.201+u*.438;
      if(!windowPane.material.map&&K.garden?.image?.width){
        windowPane.material.map=K.garden;
        windowPane.material.needsUpdate=true;
      }
      windowPane.material.color.copy(gray).lerp(warm,u).multiplyScalar(.891+u*.144);
      shade.color.copy(gray).lerp(warm,u);
      sun.material.opacity=.027+u*.091;
      pollen.material.opacity=u*.58;pollen.position.x=sin(.56*t)*.28;
      converse(t,u);
      teach(t);
      dial.rotation.z=t*.14;dial.scale.setScalar(1-.17*w);
      gold.color.set(0xffcb76).multiplyScalar((1-w)*(.92+.08*sin(t*3)));
      dial.visible=w<.997;
      yin.material.opacity=w;yin.rotation.z=-t*.67;yin.scale.setScalar(.38+.62*w);
      aura.material.opacity=.25+.08*sin(1.26*t);
      const narrow=clamp((1.48-a)/.97);
      const lens=37.2+6.8*narrow;
      const reach=Math.max(4.436-.934*u,(2.17-.126*u)/(a*Math.tan(lens*PI/360)));
      K.view([mix(-.899+1.195*u,8.62,v),mix(1.303-.04*u+.211*narrow,1.71,v),mix(reach,4.24+pad*3.14,v)],
        [mix(-.09,8.6+.164*clamp(pad),v),mix(.87+.034*u,1.61,v),mix(-.135,-1.4,v)],mix(lens,45+3*clamp(pad),v));
    };
    update.dispose=()=>{key.shadow.dispose();K.renderer.shadowMap.autoUpdate=true};
    return update;
  }
  // Three miniature sets are filmed by the same virtual camera. The cut is made
  // in the viewfinder, and the last take stays live during the tracking shot.
  function moonBridge(K,F,stage) {
    const {group,box,cyl,sphere,person}=K;
    const {sky,rnd,flat,line,glow,light}=F;
    const set=group(stage), red=flat(0xe63c25), gold=flat(0xffbe62);
    const wood=0x411c26, roof=0x172132;
    sky(stage,-24,6,77,39,['#111936','#264572','#bc6479','#fbac83','#304169'],(c,w,h)=>{
      for(let i=0;i<240;i++) {
        c.fillStyle='rgba(252,209,144,.71)';c.fillRect(rnd()*w,rnd()*h*.65,1.7,1.7);
      }
      const moon=c.createRadialGradient(935,494,68,935,494,246);
      moon.addColorStop(0,'#fddcb876');moon.addColorStop(1,'#f1b08300');
      c.fillStyle=moon;c.fillRect(620,180,640,640);
      c.fillStyle='#ffeac0'; c.beginPath();c.arc(935,494,77,0,tau);c.fill();
      for(let i=0;i<72;i++){
        c.fillStyle='rgba(255,205,182,.23)';
        c.beginPath();c.ellipse(w*rnd(),356+rnd()*223,15+142*rnd(),1+4*rnd(),-.012,0,tau);c.fill();
      }
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=w;x+=2) c.lineTo(x,561+i*34+62*sin(x*.015+i*6)+26*sin(.038*x+i*1.9)+23*sin(.021*x-i*.71)+6*rnd());
        c.lineTo(w,h);c.fillStyle=['#915877','#744967','#453b5d','#283352'][i];c.fill();
      }
    });
    box(set,0x152042,0,-.34,-5,43,.12,38);
    for(let i=0;i<91;i++) {
      const x=(i%2?-1:1)*(.89+rnd()*4),z=-rnd()*10+2;
      box(set,i%4?0x573e53:flat(0xd37259),x,-.271,z,.12+rnd()*.97,.01,.029);
    }
    for(let i=0;i<23;i++) box(set,wood,0,.035,5-i*.43,2.5,.12,.418);
    // Tiered roofs, with the ridge line turning up at each corner.
    function eaves(parent,x,y,z,r) {
      cyl(parent,roof,x,y,z,r*.22,r,.68*r,4).rotation.y=PI*.25;
      const width=r*.707;
      box(parent,wood,x,y-.34*r,z,2*width,.083,width*2);
      for(const s of [-1,1]){
        line(parent,roof,[x+s*.79*width,y-.29*r,z+width],[x+s*1.26*width,y-.21*r,z+width],.083);
        line(parent,wood,[x+s*.72*width,y-.38*r,z+width],[x+s*1.17*width,y-.27*r,z+width],.039);
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<7;i++) {
        const z=4.69-1.45*i;
        box(set,wood,1.164*s,.46,z,.145,.82,.146);
        box(set,0xaa7542,1.164*s,.886,z,.184,.087,.184);
        if(i%2!==0)continue;
        cyl(set,wood,2.61*s,1.92,z,.161,.198,4);
        box(set,wood,3.8*s,3.57,z,3.49,.263,.511);
        const x=s*2.02;
        line(set,wood,[x,3.55,z],[x,2.98,z],.026);
        sphere(set,red,x,2.67,z,.221,.33,.221);
        for(const y of [2.364,2.973]) cyl(set,gold,x,y,z,.141,.14,.054);
        cyl(set,red,x,2.215,z,.011,.039,.25);
        glow(stage,x,2.64,z+.243,1.84,0xff4e14,.69);
      }
      for(const y of [.38,.725])box(set,wood,s*1.167,y,.4,.106,.093,8.91);
      for(let i=0;i<3;i++) eaves(set,s*4.05,4.6,2.52-i*3.9,2.63);
    }
    for(let i=0;i<5;i++) {
      const y=i*.94-.08,r=2.19-.22*i;
      box(set,wood,3.43,y,-11,r,.963,r);
      for(let j=-2;j<=2;j++)box(set,gold,3.43+j*r*.17,y,-10.98+r*.5,r*.09,.38,.024);
      eaves(set,3.43,y+.95,-11,r);
    }
    cyl(set,roof,3.43,5.48,-11,.021,.081,1.61);
    person(set,0,.111,-.21,{yaw:PI,height:1.68,pants:0x44243c,shirt:0x9b1c29,hair:0x231d2c,style:2});
    cyl(set,0xb42529,0,.642,-.21,.153,.484,.994,24);
    cyl(set,0x4b1724,0,1.081,-.21,.237,.228,.109);
    cyl(set,0xb9844c,0,1.819,-.21,.069,.51,.226);
    cyl(set,0x452431,0,1.712,-.21,.52,.52,.027);
    light(stage,-.79,2.4,1.4,0xff9454,1.76,5);
    K.merge(set);
    const petals=group(stage);
    for(let i=0;i<100;i++){
      const o=sphere(petals,i%3?0xfca994:0xd23d3e,rnd()*10-5,rnd()*6-1.7,rnd()*7-4,.043,.012,.023);
      o.rotation.set(rnd()*2,rnd()*3,rnd()*4);
    }
    K.merge(petals);
    return (cam,t)=>{
      petals.rotation.z=-.26*t;petals.position.y=.28*cos(t);
      cam.position.set(.39*sin(t*.32),1.08+.073*cos(t*.55),5.01+.39*cos(.52*t));
      cam.lookAt(0,1.43,-.2);
    };
  }

  function orbital(K,F,stage) {
    const {group,sphere,cyl,box}=K;
    const {sky,rnd,flat,glow,ring,mesh,paint,dust}=F;
    sky(stage,-39,0,110,68,['#030212','#100f2a','#31183b','#0e143a','#070c1b'],(c,w,h)=>{
      for(let i=0;i<108;i++){
        const x=rnd()*w,y=h*.8-x*.32+150*(rnd()-.5),r=54+131*rnd();
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,i%3?'#704d9427':'#e9895d34');g.addColorStop(1,'#70289300');
        c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
      }
      for(let i=0;i<4000;i++) {
        const v=.55+1.53*rnd();
        c.fillStyle=i%3?'#9fb0de':'#f8d9c0';c.fillRect(rnd()*w,rnd()*h,v,v);
      }
    });
    dust(stage,0xe6e1ff,1700,65,47,32,.027).position.set(0,-23,-19);
    const planet=group(stage,2.59,1.91,-9.3);
    planet.rotation.z=.364;
    const marble=paint(512,512,(c,w,h)=>{
      const colors=['#c57960','#cf8963','#814765','#c88b83','#c399a2','#dbafa1','#a4778f'];
      for(let y=0;y<h;y++) {
        c.fillStyle=colors[Math.floor(3.1+1.85*sin(y*.079)+.68*cos(y*.29)+rnd()*.97)];
        c.fillRect(0,y,w,1);
      }
    });
    sphere(planet,K.mat(0xffffff,{map:marble}),0,0,0,3.23);
    const rings=group(planet);rings.rotation.x=1.32;
    for(let i=0;i<18;i++){
      if(i===11 || i===12)continue;
      const rad=3.93+i*.151;
      mesh(rings,new T.RingGeometry(rad,rad+.035+rnd()*.097,128),flat([0x674566,0xe6b096,0xa66e82][i%3]),0,0,0);
    }
    glow(stage,-4.55,1.67,-9.1,13,0xff9862,.81);
    glow(stage,-4.55,1.67,-9.09,3.1,0xffefc8,.99);
    sphere(stage,flat(0xfff3e4),-4.55,1.67,-9.24,.235);
    const horizon=group(stage,0,-20.94,-5.6);
    sphere(horizon,0x244171,0,0,0,18.4);
    ring(horizon,flat(0x85beff),0,0,0,18.52,.053);
    const ship=group(stage),body=group(ship), ceramic=K.mat(0xb4bdcc,{roughness:.45,metalness:.28});
    sphere(body,ceramic,0,0,0,1.07,.217,.265);
    sphere(body,0x121d3d,.31,.128,0,.414,.159,.206);
    const engine=flat(0xa6fbff);
    for(let i=-4;i<=4;i++)box(body,0x1a2948,i*.09,-.057,.253,.044,.08,.035);
    for(const s of [-1,1]){
      box(body,ceramic,-.28,0,s*.558,.59,.104,1.08).rotation.y=-s*.53;
      box(body,0xed5d31,-.75,.04,s*.958,.675,.087,.185);
      cyl(body,0x22283a,-.819,.05,s*.711,.105,.157,.717,14).rotation.z=-PI*.5;
      cyl(body,engine,-1.181,.05,s*.711,.129,.118,.051,14).rotation.z=-PI*.5;
      glow(ship,-1.232,.046,s*.711,.88,0x55efff,.89);
      sphere(body,engine,-1.47,.05,s*.711,.407,.042,.042);
    }
    K.merge(body);
    ship.rotation.set(.33,-.42,.16);
    return (cam,t)=>{
      ship.position.set(-.31+.69*sin(t*.52),-.27+.13*cos(t),.04+.59*cos(.39*t));
      ship.rotation.x=.38+.22*sin(.62*t);
      planet.rotation.z=.38+.056*sin(.21*t);
      cam.position.set(.72*cos(.249*t),.52,4.97);
      cam.lookAt(0,.136,0);
    };
  }

  function forum(K,F,stage) {
    const {cyl,box,group,sphere,person}=K;
    const {sky,flat,glow,ring,line,mesh,dust}=F;
    const set=group(stage);
    sky(stage,-36,0,98,62,['#3770a2','#6ba1bd','#ffdb97','#f9ae69','#7e5642']);
    sphere(stage,flat(0xfff3c5),3.08,5.86,-16,1.9);
    glow(stage,3.08,5.86,-13.96,10,0xffbe77,.68);
    const ivory=0xd7b082, limestone=0xb28c66;
    box(set,limestone,0,-.207,0,33,.36,46);
    for(let j=0;j<14;j++) for(let i=-4;i<=4;i++)
      box(set,(j+i)%2?ivory:0xd0a279,i*1.81,-.048,6-1.26*j,1.785,.076,1.231);
    function column(parent,x,y,z,r,h){
      cyl(parent,ivory,x,y+h*.48,z,r*.87,r,h*.96,32);
      if(r>.15){
        for(let j=0;j<18;j++){
          const dx=cos(tau*j/18)*r,dz=sin(tau*j/18)*r;
          line(parent,ivory,[x+dx*.973,y+.084*h,z+dz*.973],[x+dx*.862,y+.902*h,z+dz*.862],r*.054);
        }
        for(const u of [.038,.087,.891,.932,.968])cyl(parent,ivory,x,y+h*u,z,r*1.24,r*1.25,h*.011,32);
      }
      for(const u of [.06,.91,.952])cyl(parent,limestone,x,y+h*u,z,r*1.265,r*1.183,h*.047,16);
      for(const u of [.024,.979])box(parent,ivory,x,y+h*u,z,2.72*r,h*.054,2.72*r);
    }
    for(let i=0;i<16;i++) {
      const arc=group(set);arc.rotation.y=(i-7.5)*.151;
      for(let j=0;j<2;j++){
        const y=2.44*j;
        box(arc,limestone,-.894,y+.83,-11.8,.43,1.71,1.02);
        column(arc,-.894,y,-11.17,.113,2.43);
        mesh(arc,new T.RingGeometry(.689,.93,15,1,0,PI),K.mat(ivory),0,y+1.47,-11.24);
        box(arc,ivory,0,y+2.32,-11.82,1.871,.25,1.36);
        box(arc,limestone,0,y+2.116,-11.82,1.888,.173,1.13);
      }
    }
    for(let i=0;i<5;i++)box(set,ivory,0,.126*i,-5,5.89-i*.292,.22,3.89-i*.27);
    box(set,0x7e4936,0,2.113,-5.95,4.53,3.12,2.2);
    for(let i=0;i<6;i++) column(set,-1.9+.76*i,.61,-3.914,.202,2.92);
    box(set,ivory,0,3.614,-4.61,4.81,.314,2.71);
    for(let n=0;n<31;n++)box(set,limestone,-2.26+n*.15,3.545,-3.23,.082,.098,.073);
    for(const y of [3.45,3.642,3.742])box(set,ivory,0,y,-3.211,4.89,.051,.118);
    box(set,0x422927,0,1.762,-4.805,1.26,2.36,.14);
    for(const x of [-.62,0,.62])box(set,0x89522c,x,1.74,-4.71,.045,2.39,.051);
    for(let n=0;n<5;n++)box(set,0xa57232,0,1+n*.43,-4.71,1.28,.046,.053);
    const pediment=new T.Shape();
    pediment.moveTo(-2.39,0);pediment.lineTo(0,.88);pediment.lineTo(2.39,0);pediment.closePath();
    mesh(set,new T.ShapeGeometry(pediment),K.mat(limestone,{side:T.DoubleSide}),0,3.77,-3.25);
    for(const s of [-1,1]){
      line(set,ivory,[0,4.65,-3.22],[s*2.42,3.77,-3.22],.079);
      line(set,ivory,[0,4.485,-3.22],[s*1.77,3.852,-3.22],.028);
      for(let i=1;i<9;i++){
        const x=s*(.28+.132*i);
        sphere(set,ivory,x,3.892+.012*i,-3.24,.086,.159-i*.012,.042).rotation.z=s*(.4+.069*i);
      }
      for(let j=0;j<4;j++)column(set,s*3.61,0,3.1-2.24*j,.41,5.62);
      box(set,ivory,s*3.61,5.76,.07,1.39,.42,9.15);
      line(set,0x493025,[s*2.12,3.65,.51],[s*3.64,3.65,.51],.049);
      box(set,0xa42017,s*2.6,2.688,.52,.818,1.89,.074);
      ring(set,flat(0xffc876),s*2.6,2.82,.566,.24,.027);
      for(let n=0;n<9;n++){
        const a=(n-4)*.28;
        sphere(set,0xf9c264,s*(2.6+.28*sin(a)),2.802-.28*cos(a),.569,.017,.061,.012).rotation.z=s*(a-.6);
        sphere(set,0xf9c264,s*(2.6+.28*sin(a)),2.802-.28*cos(a),.569,.017,.061,.012).rotation.z=s*(a+.67);
      }
      for(const y of [1.81,1.91,3.55])box(set,0xffba52,s*2.6,y,.568,.8,.037,.009);
      for(let i=0;i<4;i++)sphere(set,0x425236,s*(3.5+i*1.17),1.5,-6.23,.385,2.63,.55);
    }
    ring(set,K.mat(ivory),0,4.103,-3.204,.2,.03);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      sphere(set,ivory,.132*sin(a),4.103+.132*cos(a),-3.213,.018,.068,.04).rotation.z=-a;
    }
    person(set,-.69,0,.18,{yaw:2.67,height:1.81,shirt:0x653232,pants:0x4c3232});
    sphere(set,0xc18a4e,-.69,1.681,.18,.218,.221,.226);
    sphere(set,0xb02119,-.69,1.91,.18,.086,.136,.269);
    const mantle=new T.CylinderGeometry(.222,.421,1.147,72,10,true);
    const pts=mantle.attributes.position;
    for(let i=0;i<pts.count;i++){
      const a=Math.atan2(pts.getX(i),pts.getZ(i)),k=.57-pts.getY(i),fold=1+.061*cos(12*a+k);
      pts.setXYZ(i,pts.getX(i)*fold,pts.getY(i)-.014*k*cos(12*a),pts.getZ(i)*fold*.88);
    }
    mantle.computeVertexNormals();
    mesh(set,mantle,K.mat(0x97241d,{side:T.DoubleSide}),-.69,.872,.27);
    for(const y of [1.565,1.633])cyl(set,0x996027,-.69,y,.18,.228,.22,.024,32);
    for(let i=-7;i<=7;i++)sphere(set,i%2?0x9a2016:0xc53922,-.69,1.989-.0028*i*i,.18+.035*i,.066,.085,.043);
    line(set,0x663f21,[-.25,.031,.24],[-.25,2.09,.24],.023);
    cyl(set,ivory,-.25,2.168,.24,.003,.064,.27,6);
    K.shadow(stage,-.68,0,.36,1.54,.89,.46);
    K.merge(set);
    const grit=dust(stage,0xffdfaa,142,8,4,6,.012);
    return (cam,t)=>{
      grit.position.x=.32*sin(t*.33);
      cam.position.set(1.21*sin(t*.243),1.16,5.44+.26*cos(t*.73));
      cam.lookAt(0,1.828,-1.26);
    };
  }
  // 固定远景板与空间中的前景共用电影机，不对背景图片做逐帧变形。
  function filmTake(K,F,stage,plate,take){
    const {mesh,rnd,paint}=F;
    const distance=24,aspect=16/9;
    const h=2*distance*Math.tan(22*PI/180);
    const ratio=plate.image.width/plate.image.height;
    // 转头时只在底片超出画框的方向平移取景窗口，前景仍走真实相机投影。
    const geometry=new T.PlaneGeometry(Math.max(ratio,aspect)*h,Math.max(1,aspect/ratio)*h);
    const half=new T.Vector2(geometry.parameters.width,geometry.parameters.height).multiplyScalar(.5);
    const clock={value:0};
    const background=mesh(stage,geometry,new T.ShaderMaterial({
      uniforms:{film:{value:plate},halfExtent:{value:half},clock},
      vertexShader:`varying vec2 st;uniform vec2 halfExtent;
        void main(){
          st=uv;
          float d=-modelMatrix[3].z;
          vec2 room=max(halfExtent-d/vec2(projectionMatrix[0].x,projectionMatrix[1].y),vec2(0.));
          vec2 offset=clamp(-viewMatrix[2].xy*d,-room,room);
          gl_Position=projectionMatrix*vec4(position.xy+offset,-d,1.);
        }`,
      fragmentShader:`uniform sampler2D film;varying vec2 st;
        uniform float clock;
        float halo(vec2 center,float radius){
          vec2 d=(st-center)*vec2(1.777778,1.)/radius;
          return exp(-dot(d,d));
        }
        void main(){
          vec3 rgb=texture2D(film,st).rgb;
          ${take===1?`float engines=halo(vec2(.4048,.509),.033)+halo(vec2(.423,.463),.035);
          rgb+=vec3(.13,.72,1.)*engines*(.22+.074*sin(9.*clock)+.025*sin(17.*clock));`:''}
          ${take===0?`float lamps=halo(vec2(.158,.538),.052)+halo(vec2(.259,.508),.046)+halo(vec2(.9,.474),.047);
          rgb+=vec3(1.,.52,.15)*lamps*(.105+.038*sin(3.3*clock)+.012*sin(11.*clock));`:''}
          gl_FragColor=vec4(rgb,1.);
        }`
    }),0,0,-distance);
    background.frustumCulled=false;
    const motion=[];
    if(take===0){
      // 略微卷曲的花瓣逐片翻转，离镜头越近视差越大。
      const petal=new T.PlaneGeometry(1,1,4,5),a=petal.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i);
        a.setXYZ(i,x*(.15+.67*Math.sqrt(Math.max(0,1-y*y*4))),y,.47*x*x+.29*y*y);
      }
      petal.computeVertexNormals();
      const silk=K.mat(0xffbbb2,{side:T.DoubleSide,emissive:0x250c0b,roughness:.68});
      for(let i=0;i<43;i++){
        const z=1.2+10*rnd(),phase=rnd()*tau,x=(rnd()-.5)*1.65*z;
        const o=mesh(stage,petal,silk,x,0,-z);
        o.scale.setScalar(.012+rnd()*.026);
        motion.push(t=>{
          o.position.y=z*(.56-((t*.21/z+phase)%1)*1.12);
          o.position.x=x+.24*sin(t*.76+phase)+.11*cos(t*1.33+phase);
          o.rotation.set(phase+.97*t,phase+1.41*t,.57*cos(t*.41+phase));
        });
      }
    }else if(take===1){
      // 轨道碎石的轮廓、受光和角速度相互独立。
      const basalt=K.mat(0x595359,{roughness:.97});
      for(let i=0;i<19;i++){
        const geo=new T.IcosahedronGeometry(1,2),a=geo.attributes.position;
        for(let j=0;j<a.count;j++){
          const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
          const r=1+.122*sin(7*x+2*z)*cos(y*8)+.09*cos(4*x-3*y+z);
          a.setXYZ(j,r*x,r*y*.74,r*z*.87);
        }
        geo.computeVertexNormals();
        const z=2+rnd()*11,y=(.21+rnd()*.17)*z*(i%3===0?1:-1),phase=rnd();
        const body=mesh(stage,geo,basalt,0,y,-z);
        body.scale.setScalar(.008+.045*rnd());
        motion.push(t=>{
          body.position.x=z*(.86-1.72*((phase+.127*t/z)%1));
          body.rotation.set(phase+t*.18,2*i+.11*t,t*.067);
        });
      }
    }else{
      const mote=paint(64,64,c=>{
        const g=c.createRadialGradient(32,32,0,32,32,32);
        g.addColorStop(0,'#fff');g.addColorStop(.42,'#fff8');g.addColorStop(1,'#fff0');
        c.fillStyle=g;c.fillRect(0,0,64,64);
      });
      for(let j=0;j<3;j++){
        const dust=F.dust(stage,0xffdb93,55,12,6,2,.008+j*.009);
        dust.position.set(0,-3,-8+j*2.87);
        dust.material.map=mote;dust.material.opacity=.62-j*.11;
        dust.material.blending=T.AdditiveBlending;
        motion.push(t=>{
          dust.position.x=.64*sin(.22*t+j);
          dust.position.y=-3+.27*cos(.36*t+j);
          dust.rotation.z=.028*sin(.47*t+j);
        });
      }
    }
    return (cam,t)=>{
      cam.position.set(0,0,0);cam.quaternion.identity();
      clock.value=t;
      motion.forEach(move=>move(t));
    };
  }
  function cinema(K) {
    const {renderer,scene,group,box,cyl,person,plant,shadow,label}=K;
    const F=tools(K);
    const {flat,paint,card,glow,light,rnd}=F;
    const office=group(), rig=group(office),crew=group(office);
    const showTime={value:0};
    // 人物和随骨骼移动的配件独立于静态设备，防止合批后耳机停留在空中。
    function headphones(actor,boom=false){
      const bone=actor.children.filter(node=>node.isBone)[2];
      if(!bone)return;
      const phones=group(bone,0,.016,0);
      const profile=[[-.109,0],[-.103,.084],[-.064,.131],[0,.146],[.064,.131],[.103,.084],[.109,0]];
      for(const z of [-.013,.012])tube(phones,rubber,profile.map(([x,y])=>[x,y,z]),.011);
      tube(phones,alloy,profile.map(([x,y])=>[x,y-.004,0]),.008);
      for(const side of [-1,1]){
        for(const [x,r,d,m] of [[.088,.057,.027,rubber],[.106,.054,.019,panel],[.118,.043,.008,alloy],[.124,.041,.009,steel]]){
          cyl(phones,m,x*side,0,0,r,r,d,28).rotation.z=PI/2;
        }
        box(phones,amber,.13*side,0,0,.003,.006,.038);
      }
      if(boom){
        tube(phones,rubber,[[.117,-.029,.017],[.101,-.061,.11],[.043,-.055,.123]],.003);
        sphere(phones,rubber,.044,-.055,.123,.018,.009,.009);
      }
      K.merge(phones);
    }
    // 内屏的播放指针和峰值电平都在显卡上更新，仅使用一张静态轨道底图。
    function signal(parent,x,y,z,w,h,map,kind){
      const display=card(parent,x,y,z,w,h,map,false);
      display.material.customProgramCacheKey=()=>kind;
      display.material.onBeforeCompile=shader=>{
        shader.uniforms.tick=showTime;
        shader.fragmentShader='uniform float tick;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec2 st=vUv;
          float channel=floor(st.x*113.);
          float level=.57+.13*sin(tick*4.2+channel*.54)+.075*cos(tick*13.6+channel*3.);
          if(st.x>.854 && st.y<.937 && st.y>.073){
            float led=step(.19,fract(st.x*113.))*step(.22,fract(st.y*64.));
            vec3 hue=mix(vec3(.11,.82,.51),vec3(1.,.66,.24),step(.65,st.y));
            diffuseColor.rgb=vec3(.03,.085,.092)+hue*led*(.14+.86*step(st.y,level));
          }
          float cursor=.13+.71*fract(tick/13.);
          float p=1.-smoothstep(.001,.0025,abs(cursor-st.x));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.39,.13),p*step(st.y,${kind==='sound'?'.94':'.38'}));
        `);
      };
      return display;
    }
    const actors=[];
    function seat(performer){
      const head=performer.children.filter(node=>node.isBone)[2];
      if(head)actors.push({actor:performer,head});
      return performer;
    }
    // 只构建正在播放的一幕。纹理未就绪时仍可看原有三维布景。
    const sets=[moonBridge,orbital,forum].map(make=>({make}));
    function currentTake(index){
      const set=sets[index],plate=K.films?.[index];
      const ready=plate?.image?.width>0, key=ready?'film':'model';
      if(!set[key]){
        const stage=group();stage.visible=false;
        const aim=ready?filmTake(K,F,stage,plate,index):set.make(K,F,stage);
        if(!ready)stage.traverse(node=>{
          if(node.material?.isMeshStandardMaterial&&!node.material.transparent)node.castShadow=node.receiveShadow=true;
        });
        set[key]={stage,aim,useShadow:!ready&&index!==1};
      }
      return set[key];
    }
    const cam=new T.PerspectiveCamera(44,16/9,.045,120);
    // 片场占满屏幕时直接用主画布渲染，退到监视器外才启用离屏画面。
    const target=new T.WebGLRenderTarget(16,9,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const pixels=new T.Vector2();
    let active,shadowStage,monitorAt=-1,monitorTake;
    // 定向光阴影仅在切换布景时重算。剪辑室使用独立的环境光和工作灯。
    const sun=K.sun;
    sun.castShadow=true;
    const mapSize=Math.min(2048,renderer.capabilities.maxTextureSize);
    sun.shadow.mapSize.set(mapSize,mapSize);
    Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:50});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00015;
    sun.shadow.normalBias=.02;
    renderer.shadowMap.autoUpdate=false;
    const steel=0x171a23, panel=0x343b4b, strip=flat(0xffd1a1);
    const screenY=1.406, screenW=1.936, screenH=screenW*9/16;
    const footage=card(office,0,screenY,0,screenW,screenH,target.texture,false);
    footage.material.toneMapped=false;
    // 剪辑台里的素材箱、监视窗与样片海报都引用本次拍摄的底片。
    const previews=[];
    function preview(map,index,x,y,w,h){
      previews.push({map,index,x,y,w,h});
    }
    function refreshPreviews(){
      for(let i=previews.length-1;i>=0;i--){
        const {map,index,x,y,w,h}=previews[i],img=K.films?.[index]?.image;
        if(!img?.width)continue;
        const r=Math.min(img.width/w,img.height/h);
        map.image.getContext('2d').drawImage(img,(img.width-r*w)/2,(img.height-r*h)/2,r*w,r*h,x,y,w,h);
        map.needsUpdate=true;previews.splice(i,1);
      }
    }
    function editingScreen(index){
      const map=paint(640,360,(c,w,h)=>{
        c.fillStyle='#101826';c.fillRect(0,0,w,h);
        c.fillStyle='#25314a';c.fillRect(9,9,163,198);c.fillRect(180,9,449,198);
        const palette=['#f39969','#4096d2','#58c8aa','#7f70cf'];
        for(let i=0;i<20;i++){
          c.fillStyle=palette[i%4];c.fillRect(28+75*(i%2),26+17*Math.floor(i/2),48,9);
        }
        for(let j=0;j<6;j++){
          for(let x=55;x<596;){
            const w=21+82*rnd();c.fillStyle=palette[(j+1)%4];c.fillRect(x,233+j*19,w,16);x+=w+5;
          }
        }
        const sunset=c.createLinearGradient(0,17,0,194);
        sunset.addColorStop(0,'#314873');sunset.addColorStop(.63,'#ec975e');sunset.addColorStop(1,'#d24939');
        c.fillStyle=sunset;c.fillRect(248,19,308,175);
        c.fillStyle='#ffde9d';c.beginPath();c.arc(449,121,41,0,tau);c.fill();
        c.fillStyle='#171d32';c.beginPath();c.moveTo(248,194);
        for(let i=0;i<=308;i+=2)c.lineTo(248+i,161+13*cos(i*.018)+11*sin(i*.047)+4*rnd());
        c.lineTo(556,194);c.fill();
        c.fillStyle='#fd6353';c.fillRect(234+index*117,218,3,141);
        c.fillStyle='#d3d6de';c.font='9px monospace';c.fillText('00:01:24:16',356,205);
      });
      preview(map,index,248,19,308,175);
      for(let j=0;j<3;j++)preview(map,j,16,14+63*j,95,54);
      return map;
    }
    const cameraFeed=editingScreen(2);
    const walnut=K.mat(0x956a50,{map:K.wood.map,roughness:.47});
    const sealed=K.mat(0x454959,{roughness:.39,metalness:.087});
    sealed.userData.scan="slab";
    function monitor(parent,x,z,w){
      const y=screenY;
      // 监视器前框：防眩遮光沿、散热开孔、菜单键和指示灯。
      for(const s of [-1,1]){
        box(parent,chassis,x+s*(w*.5+.032),y,z+.025,.014,screenH+.092,.111);
        box(parent,panel,x,y+s*(screenH*.5+.018),z-.004,w+.047,.029,.011);
      }
      box(parent,chassis,x,y+screenH*.5+.037,z+.029,w+.089,.014,.156);
      for(let i=0;i<45;i++)box(parent,rubber,x+(i-22)*.039,y+screenH*.5+.045,z-.008,.017,.004,.041);
      for(let i=0;i<7;i++)cyl(parent,enamel,x+w*.257+i*.039,y-screenH*.5-.021,z,.009,.009,.008,12).rotation.x=PI/2;
      box(parent,alloy,x,y-screenH*.5-.023,z,.111,.006,.003);
      box(parent,steel,x,y,z-.055,w+.084,w*.5625+.093,.097,.019);
      box(parent,panel,x,1,z-.087,.106,.411,.102);
      box(parent,panel,x,.81,z+.034,w*.37,.036,.298,.016);
      box(parent,flat(0x64e8ef),x+w*.429,y-w*.281-.022,z-.003,.036,.006,.004);
    }
    const ceramic=K.mat(0xc8a98f,{roughness:.27});
    const chassis=K.mat(0x2b303a,{metalness:.45,roughness:.31});
    const enamel=K.mat(0x5b6776,{metalness:.35,roughness:.43});
    // 键盘、调色台与信号机柜共用一套烤漆和丝印色。
    const keyCaps=paint(800,224,(c,w,h)=>{
      c.fillStyle='#22232c';c.fillRect(0,0,w,h);
      const rows=['1 2 3 4 5 6 7 8 9 0 + −','Q W E R T Y U I O P [ ]','A S D F G H J K L : ; /','Z X C V B N M < > ↑ ↓ ←'];
      c.font='bold 17px monospace';
      for(let i=0;i<4;i++)for(let j=0;j<12;j++){
        const x=9+j*65,y=6+i*54;
        c.fillStyle=['#536477','#96583d','#437269','#424854'][(i*4+j)%7]||'#2a303c';
        c.fillRect(x,y,60,49);
        c.fillStyle='#f8f3e6';c.fillText(rows[i].split(' ')[j],x+22,y+29);
      }
    });
    function workstation(x,z,hero=false,style=0,yaw=0){
      const desk=group(rig,x,0,z);desk.rotation.y=yaw;
      const w=hero?3.18:2.41;
      box(desk,walnut,0,.746,.137,w,.067,1.09,.013);
      box(desk,steel,0,.689,.124,w-.16,.051,.87);
      box(desk,steel,0,.477,-.17,w-.37,.329,.047,.009);
      for(const s of [-1,1]) {
        for(const dz of [-.157,.502])box(desk,steel,s*(w/2-.17),.351,dz,.073,.704,.076);
        box(desk,steel,s*(w/2-.17),.033,.179,.076,.062,.759);
      }
      if(hero)monitor(desk,0,0,screenW);
      const off=hero?-.81:0;
      box(desk,panel,off,.808,.454,.547,.048,.177,.014);
      const keys=mesh(desk,new T.PlaneGeometry(.531,.159),mat(0xffffff,{map:keyCaps,roughness:.61}),off,.833,.454);
      keys.rotation.x=-PI/2;
      box(desk,0xc7c7bd,off+.378,.812,.457,.084,.057,.11,.024);
      if(hero)cyl(desk,ceramic,w*.417,.851,.391,.058,.047,.157);
      if(hero)cyl(desk,0x452b20,w*.417,.931,.391,.051,.049,.012);
      if(hero)F.ring(desk,ceramic,w*.417+.058,.864,.391,.037,.009,0);
      if(hero){
        // 调色台的三颗轨迹球、旋钮与传输键。
        box(desk,chassis,.26,.809,.476,.88,.061,.271,.019);
        box(desk,rubber,.26,.822,.634,.874,.058,.054,.022);
        for(let i=0;i<3;i++){
          const x=.075+i*.186;
          for(let j=0;j<22;j++){
            const angle=.57+j*.233;
            box(desk,j%5?enamel:ice,x+.082*cos(angle),.842,.494+.08*sin(angle),.006,.004,.003).rotation.y=-angle;
          }
          for(let j=0;j<7;j++)box(desk,j<2?ice:enamel,x-.062+.021*j,.842,.337,.018,.008,.028);
          for(let j=0;j<4;j++){
            const dx=x-.063+.042*j;
            cyl(desk,alloy,dx,.867,.395,.012,.013,.004);
            box(desk,rubber,dx,.87,.401,.003,.002,.01).rotation.y=j*.54;
          }
        }
        for(let j=0;j<3;j++){
          const x=.075+j*.186;
          cyl(desk,panel,x,.84,.496,.071,.079,.018,32);
          K.sphere(desk,[0x6a859e,0x7c7e84,0xad8568][j],x,.856,.496,.045,.036,.045);
          for(let i=0;i<4;i++)cyl(desk,0x586278,x-.063+.042*i,.853,.395,.013,.013,.028,12);
        }
        for(const sign of [-1,1])for(let j=0;j<4;j++)
          box(desk,j===2?strip:panel,.26+sign*.357,.847,.402+j*.045,.076,.012,.031);
      }
      box(desk,steel,off,.474,.978,.56,.11,.478,.031);
      const back=group(desk,off,.802,1.176);back.rotation.x=.162;
      box(back,steel,0,0,0,.541,.604,.084,.039);
      box(back,felt,0,.017,.022,.496,.523,.061,.028);
      box(back,rubber,0,.383,0,.348,.134,.086,.039);
      for(const s of [-1,1]){
        line(back,chassis,[.106*s,.244,0],[.106*s,.371,0],.012);
        tube(back,chassis,[[0,-.269,.085],[.148*s,-.111,.078],[.204*s,.012,.079],[.248*s,.18,.041]],.02);
        line(desk,enamel,[off+s*.282,.465,.994],[off+s*.295,.661,.974],.014);
        box(desk,rubber,off+s*.295,.66,.943,.055,.034,.291,.016);
      }
      box(back,rubber,0,-.162,.087,.077,.23,.061,.027);
      cyl(desk,steel,off,.242,.994,.054,.054,.472);
      for(let j=0;j<5;j++){
        const x=off+.288*cos(j*tau/5),z=.994+.288*sin(j*tau/5);
        F.line(desk,steel,[off,.106,.994],[x,.061,z],.025);
        cyl(desk,steel,x,.042,z,.042,.042,.045,10).rotation.z=PI/2;
      }
      const bay=group(crew,x,0,z);
      bay.rotation.y=yaw;
      const editor=seat(person(bay,off,0,.94,{yaw:PI+(hero?-.372:0),style,
        shirt:[0x246267,0xc28951,0x545978,0x58655a][style],seated:true,pose:'work'}));
      if(hero||style===2)headphones(editor);
      const cablePath=[[.322,.819,.449],[.261,.802,.265],[.051,.792,.152],[.02,.791,-.261],[-.365,.793,-.34],[-.426,.71,-.403],[-.412,.38,-.41]];
      tube(desk,rubber,cablePath.map(([u,v,r])=>[off+u,v,r]),.004);
      for(let i=0;i<2;i++){
        const dx=.35*i-.36;
        tube(desk,rubber,[[dx,1.187,-.117],[dx+.05,.838,-.308],[dx+.103,.623,-.445],[dx+.072,.381,-.418],[.105,.331,-.237]],.008);
      }
      shadow(desk,0,0,.35,w*1.5,2.54,.54);
      shadow(desk,off,0,1.01,1.29,1.06,.42);
      if(hero){
        shadow(desk,0,.78,.02,1.44,.58,.51);
        shadow(desk,off,.78,.452,.94,.38,.48);
        shadow(desk,.26,.78,.476,1.35,.53,.51);
        shadow(desk,w*.417,.78,.391,.34,.25,.55);
      }
      glow(office,x,1.29,z+.18,1.57,0x97baff,.095);
    }
    // 反弹光、吸声板纹理和金属细节都由当前布景构建。
    const {mesh,line,ring}=F;
    const {mat,sphere}=K;
    const rubber=mat(0x0e1016,{roughness:.78});
    const alloy=mat(0x93a1ac,{metalness:.32,roughness:.29});
    const amber=flat(0xffbe74),ice=flat(0x8ad7eb),red=flat(0xf45638);
    const fabric=paint(256,256,(c,w,h)=>{
      c.fillStyle='#6c6967';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=4)for(let x=y%8?2:0;x<w;x+=4){
        c.fillStyle=rnd()<.5?'#1a1616':'#312f32';c.fillRect(x,y,3,3);
      }
    });
    fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(3,5);
    const felt=mat(0xaaa6ab,{map:fabric,bumpMap:fabric,bumpScale:.0006,roughness:.96});
    const slats=mat(0x966955,{map:K.wood.map,roughness:.52});
    const ceiling=group(office);
    function tube(g,m,path,r=.009){
      const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
      return mesh(g,new T.TubeGeometry(curve,path.length*6,r,6,false),m,0,0,0);
    }
    // 沿实际光源放置低频光斑，贴合墙面和地面。深度测试保留前景遮挡。
    const spillMap=paint(256,256,c=>{
      const grad=c.createRadialGradient(128,128,0,128,128,128);
      ['#fff','#fffb','#fff6','#fff2','#fff0'].forEach((s,i)=>grad.addColorStop(i/4,s));
      c.fillStyle=grad;c.fillRect(0,0,256,256);
    });
    function spill(g,x,y,z,w,h,color,opacity,ground=false){
      const o=card(g,x,y,z,w,h,spillMap);
      o.material.color.set(color);o.material.opacity=opacity;
      o.material.blending=T.AdditiveBlending;
      if(ground)o.rotation.x=-PI/2;
      return o;
    }
    function speaker(g,x,y,z){
      const cabinet=group(g,x,y,z);
      cabinet.rotation.y=-Math.sign(x)*.21;
      box(cabinet,rubber,0,0,0,.272,.435,.262,.024);
      box(cabinet,steel,0,0,.125,.26,.413,.028,.013);
      for(const [dy,r] of [[-.059,.108],[.11,.054]]){
        cyl(cabinet,rubber,0,dy,.143,r,r,.022,40).rotation.x=PI/2;
        ring(cabinet,pale,0,dy,.159,r*.86,.003);
        cyl(cabinet,felt,0,dy,.161,r*.63,r*.811,.013,40).rotation.x=PI/2;
        sphere(cabinet,rubber,0,dy,.168,.315*r,.315*r,.018);
      }
      box(cabinet,ice,0,-.19,.143,.024,.005,.007);
    }
    const pale=mat(0x746957,{roughness:.45});
    // 剪辑员与调色师共用的主控台，监听箱、旋钮和机架按实际用途分区。
    workstation(0,0,true);
    for(const side of [-1,1]){
      speaker(rig,side*1.25,1.259,-.076);
      cyl(rig,steel,side*1.25,.924,-.076,.037,.046,.274);
      box(rig,rubber,side*1.25,.795,-.076,.295,.031,.267);
      shadow(rig,side*1.25,.78,-.076,.53,.49,.59);
      tube(rig,rubber,[[side*1.25,1.17,-.19],[side*1.263,.811,-.28],[side*.97,.793,-.389],[side*.86,.614,-.437]]);
    }
    function rack(x,z,rows,yaw){
      const rack=group(rig,x,0,z);
      rack.rotation.y=yaw;
      const h=.169*rows+.16;
      box(rack,rubber,0,h/2,0,.638,h,.634,.012);
      for(const s of [-1,1]){
        box(rack,walnut,s*.323,h/2,0,.041,h,.66);
        box(rack,pale,s*.285,h/2,.323,.017,h,.014);
      }
      for(let i=0;i<rows;i++){
        const y=.169*i+.165;
        box(rack,i%3?steel:panel,0,y,.323,.544,.16,.021);
        box(rack,rubber,-.067,y,.339,.313,.083,.021);
        for(let j=0;j<7;j++){
          box(rack,rnd()>.17?(i%3===1?ice:amber):red,-.196+j*.042,y,.351,.021,.007,.006);
          if(i%2===0)box(rack,rnd()>.4?ice:rubber,-.196+j*.042,y+.018,.35,.021,.005,.006);
        }
        for(const s of [-1,1])cyl(rack,s===1?alloy:rubber,.177+s*.038,y,.36,.029,.03,.045,16).rotation.x=PI/2;
      }
      shadow(rack,0,0,0,1.61,1.3,.64);
    }
    rack(-1.979,.033,5,.18);
    rack(1.989,-.224,6,-.38);
    // 左侧混音台，斜放的宽屏显示独立音轨与电平。
    const mixDesk=group(rig,-3.44,0,-1.2);mixDesk.rotation.y=.58;
    workstation(-3.44,-1.2,false,2,.58);
    const audioMap=paint(1024,408,(c,w,h)=>{
      c.fillStyle='#0d1721';c.fillRect(0,0,w,h);
      const palette=['#6599b1','#89a4a1','#6c96d3','#976c53','#b7895b'];
      for(let y=0;y<12;y++){
        const row=25+y*31;
        c.fillStyle=palette[y%5];c.fillRect(9,row,96,29);
        for(let i=0;i<6;i++){
          const left=113+123*i;
          if(rnd()>.8)continue;
          c.fillRect(left,row,122,29);c.fillStyle='#10212f';
          for(let j=0;j<119;j++){
            const k=(.18+rnd())*(6+5*sin(j*.04+y));c.fillRect(left+j,row+14-k,1,2*k);
          }
          c.fillStyle=palette[y%5];
        }
      }
      for(let i=0;i<15;i++){
        const level=17+rnd()*30;
        for(let j=0;j<level;j++){
          c.fillStyle=j<34?'#52bc96':'#f8ab66';c.fillRect(876+9*i,371-j*7,7,5);
        }
      }
      c.fillStyle='#ffd1b9';c.fillRect(528,5,3,h);
    });
    box(mixDesk,rubber,0,1.246,-.081,1.507,.626,.083,.016);
    box(mixDesk,panel,0,1.027,-.102,.102,.49,.103);
    signal(mixDesk,0,1.246,-.035,1.463,.582,audioMap,'sound');
    // 混音台旁独立的电平表与监听音量。
    for(let j=0;j<12;j++){
      for(let i=0;i<3;i++){
        const x=-.956+.038*j,z=.275+i*.051;
        cyl(mixDesk,i===1?enamel:chassis,x,.816,z,.014,.014,.047,12);
        box(mixDesk,i===1?amber:ice,x,.841,z,.004,.003,.012).rotation.y=i+j*.316;
      }
      box(mixDesk,rubber,-.956+.038*j,.788,.448,.012,.014,.121);
      box(mixDesk,chassis,-.956+.038*j,.804,.42+.058*rnd(),.027,.019,.048);
    }
    for(const s of [-1,1])speaker(mixDesk,s*.984,1.009,-.05);
    for(let j=0;j<11;j++){
      box(mixDesk,steel,.587+j*.038,.802,.39,.027,.039,.332);
      box(mixDesk,alloy,.587+j*.038,.836,.3+rnd()*.22,.028,.024,.042);
      box(mixDesk,j%3?amber:ice,.587+j*.038,.825,.231,.021,.006,.026);
    }
    // 隔音玻璃后是有独立纵深的录音间，暖棚与冷色返听区分开。
    const booth=group(rig,-3.973,0,-3.63);
    box(booth,steel,0,.472,0,4.59,.946,.22);
    box(booth,steel,0,3.734,0,4.59,1.114,.22);
    for(const x of [-2.26,-.903,.671,2.26]){
      box(booth,rubber,x,2.01,.061,.083,2.33,.21);
      box(booth,panel,x- .039,2.01,.163,.018,2.33,.015);
    }
    for(const y of [.92,3.144]){
      box(booth,walnut,0,y,.021,4.63,.074,.347);
      box(booth,ice,0,y-.051,.03,4.53,.017,.027);
    }
    box(booth,steel,0,1.98,-2.58,4.69,4.01,.15);
    for(let i=0;i<10;i++)box(booth,felt,i*.444-1.98,1.94,-2.43,.391,2.91,.138,.027);
    for(let i=0;i<15;i++)box(booth,panel,-1.337,1.014+i*.141,-1.967,1.415,.026,.219).rotation.x=.29;
    for(const x of [-1.35,1.08]){
      box(booth,ice,x,2.99,-1.774,1.58,.038,.091);
      spill(booth,x,2.21,-2.314,2.91,3.1,0x58bcf1,.47);
    }
    const glass=new T.MeshPhongMaterial({color:0x6baace,transparent:true,opacity:.118,depthWrite:false,shininess:86});
    mesh(booth,new T.PlaneGeometry(4.49,2.201),glass,0,2.034,.045);
    for(let i=0;i<4;i++)spill(booth,-1.97+i*1.185,2.36,.067,.78,3.114,0x8fb2c4,.089).rotation.z=-.37;
    line(booth,alloy,[.465,.095,-1],[.465,1.523,-1],.013);
    line(booth,steel,[.636,1.49,-1],[.14,2.07,-1],.023);
    cyl(booth,alloy,.138,1.918,-1,.048,.046,.214);
    ring(booth,rubber,-.005,1.847,-.965,.108,.011).rotation.y=.9;
    tube(booth,rubber,[[.138,1.974,-1],[.16,2.219,-1],[.536,1.45,-1],[.49,.62,-.892]],.008);
    const reader=person(crew,-4.269,0,-4.72,{yaw:1.32,shirt:0x827866,style:1,height:1.82,
      handLeft:[-4.235,1.64,-4.562],handRight:[-3.89,1.215,-4.91]});
    headphones(reader);
    // 录音棚的话筒、电容振膜网罩、弹簧架与朗读台。
    for(const y of [1.852,1.954])ring(booth,enamel,.138,y,-1,.079,.006,PI/2);
    for(let j=0;j<10;j++){
      const a=j*tau/10;
      line(booth,pale,[.138+.079*cos(a),1.856,-1+.079*sin(a)],[.138+.079*cos(a+.6),1.952,-1+.079*sin(a+.6)],.002);
    }
    line(booth,chassis,[.045,.072,-1.307],[.045,1.234,-1.307],.018);
    const scriptRest=group(booth,.045,1.263,-1.307);scriptRest.rotation.set(-.14,-1.23,0,'YXZ');
    box(scriptRest,steel,0,0,0,.476,.364,.023,.007);
    box(scriptRest,ceramic,0,0,.013,.403,.303,.002);
    label(booth,'录 音 中',0,3.317,.13,.59,.13,'#ff8454','#4b1216');
    glow(office,-3.97,3.317,-3.46,.87,0xff6331,.21);
    light(office,-4.56,2.68,-5.016,0x80ccff,2.13,3.58);
    // 后墙的胡桃木格栅、吸声毡、底部暗槽和顶光。
    box(rig,steel,0,2.185,-4.001,3.57,4.45,.253);
    box(rig,felt,0,2.11,-3.823,3.17,3.87,.089);
    box(rig,steel,4.268,2.091,-4.222,5.416,4.24,.201);
    for(let i=0;i<68;i++){
      const x=-1.815+.118*i;
      if(Math.abs(x)<1.182)continue;
      box(rig,i%3?slats:walnut,x,1.969,x<1.71?-3.705:-4.047,.082,3.936,.117+.026*rnd());
    }
    for(const s of [-1,1]){
      box(rig,amber,1.126*s,2.07,-3.716,.018,3.49,.022);
      spill(office,1.126*s,2.01,-3.61,.59,6.32,0xff782c,.266);
    }
    box(rig,amber,3.93,3.516,-3.966,4.28,.024,.045);
    box(rig,walnut,3.935,3.617,-3.943,4.44,.181,.237);
    spill(office,3.92,3.48,-3.935,6.79,1.77,0xff9c41,.48);
    spill(office,0,2.94,-3.761,2.71,2.78,0xffb767,.324);
    label(office,'明 境 影 视',0,2.675,-3.725,1.827,.386,'#ffeaca');
    label(office,'M I N G J I N G    F I L M',0,2.386,-3.725,1.525,.139,'#e7be85');
    // 三张样片各自只出现一次，配上独立片名和装裱。
    for(let i=0;i<3;i++){
      const x=2.393+i*1.195;
      box(rig,rubber,x,2.392,-3.874,1.048,1.536,.102,.016);
      const poster=paint(414,606,c=>{
        c.fillStyle=['#202e3b','#232323','#412819'][i];c.fillRect(0,0,414,606);
        c.fillStyle='#f3d6ad';c.font='500 28px serif';
        c.fillText(['月 下 古 桥','星 际 远 航','古 罗 马'][i],29,564);
        c.font='13px monospace';c.fillText('MINGJING',311,563);
      });
      preview(poster,i,0,0,414,509);
      const print=card(rig,x,2.392,-3.813,.961,1.424,poster,false);
      print.material.color.set(0xd5b997);
    }
    // 右侧低柜和器材陈列墙。
    box(rig,walnut,3.583,.623,-3.462,3.642,1.141,.664,.02);
    for(let i=0;i<6;i++){
      const x=2.095+i*.594;
      box(rig,slats,x,.617,-3.115,.571,1.02,.039);
      box(rig,pale,x,1.016,-3.081,.186,.016,.032);
    }
    box(rig,amber,3.583,.123,-3.114,3.604,.018,.014);
    spill(office,3.59,.006,-3,6.1,1.72,0xff8427,.41,true);
    function lens(g,x,y,z,h,r){
      cyl(g,rubber,x,y+h/2,z,r,r,h,32);
      for(const k of [.14,.19,.61,.81,.87,.93])cyl(g,k===.61?pale:panel,x,y+h*k,z,r+.004,r+.004,.008,32);
      cyl(g,alloy,x,y+.003,z,r*.93,r*.93,.014);
    }
    for(let i=0;i<6;i++)lens(rig,2.108+i*.171,1.196,-3.429,.121+.119*rnd(),.06);
    const lamp=group(rig,4.879,1.202,-3.406);
    cyl(lamp,alloy,0,.205,0,.014,.021,.41);
    cyl(lamp,pale,0,.018,0,.115,.127,.036);
    cyl(lamp,flat(0xffdb9d),0,.47,0,.165,.261,.311,40);
    glow(office,4.88,1.67,-3.11,1.577,0xffba5c,.52);
    light(office,4.853,1.624,-3.188,0xff984a,1.968,3.11);
    plant(rig,5.58,0,-2.614,2.291);
    plant(rig,-1.893,0,-2.09,1.994);
    // 带氧化铝护条、包角、锁扣和收纳把手的器材箱。
    function roadCase(x,y,z,w,h,d,rot){
      const g=group(rig,x,y,z);g.rotation.y=rot;
      box(g,rubber,0,h/2,0,w,h,d,.016);
      for(const s of [-1,1]){
        for(const k of [-1,1])box(g,pale,s*w/2,h/2,k*d/2,.025,h,.024);
        for(const dy of [.018,h*.73,h-.016]){
          box(g,alloy,0,dy,s*d/2,w,.017,.012);
          box(g,alloy,s*w/2,dy,0,.012,.017,d);
        }
        box(g,pale,s*w*.293,h*.68,d/2+.009,.081,.127,.017);
        box(g,rubber,s*w*.293,h*.68,d/2+.022,.049,.081,.014);
        for(const sy of [.024,h-.024])box(g,alloy,s*(w/2-.019),sy,d*.5-.009,.074,.061,.058,.009);
      }
      box(g,panel,0,h*.364,d*.5,.217,.103,.018);
      box(g,rubber,0,h*.364,d*.5+.018,.143,.041,.025);
      box(g,flat(0xba8246),w*.294,h*.275,d*.5+.005,.148,.038,.008).rotation.z=.048;
      shadow(g,0,0,0,w*1.59,d*1.7,.63);
      return g;
    }
    // 右侧剪辑副台。横屏核对素材和时间轴，竖屏看示波器与通道。
    const bay=group(rig,3.88,0,-1.37);bay.rotation.y=-.61;
    workstation(3.88,-1.37,false,3,-.61);
    box(bay,steel,0,1.244,-.081,1.22,.717,.076,.016);
    box(bay,panel,0,.885,-.132,.101,.208,.081);
    box(bay,steel,0,.792,-.081,.435,.023,.231,.007);
    signal(bay,0,1.244,-.039,1.176,.657,editingScreen(0),'edit');
    const side=group(bay,-.865,1.231,.071);side.rotation.y=.64;
    box(side,steel,0,0,0,.491,.763,.071,.013);
    box(side,panel,0,-.374,-.065,.075,.159,.066);
    const scopes=paint(368,572,(c,w,h)=>{
      c.fillStyle='#0c1b27';c.fillRect(0,0,w,h);
      c.strokeStyle='#425461';c.lineWidth=1;
      c.beginPath();
      for(let j=1;j<=4;j++){
        c.moveTo(171+34*j,164);c.arc(171,164,34*j,0,tau);
        c.moveTo(15,303+54*j);c.lineTo(355,303+54*j);
      }
      c.moveTo(16,164);c.lineTo(326,164);c.moveTo(171,10);c.lineTo(171,308);c.stroke();
      c.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){
        c.fillStyle=['#c9474e66','#52bd7366','#4185d966'][i];
        for(let j=0;j<1300;j++){
          const p=rnd(),x=p*103,r=144*rnd()**2,a=.48+2.09*i+rnd()*.5;
          c.fillRect(171+r*sin(a),164+r*cos(a),2,2);
          c.fillRect(19+i*111+x,474-62*sin(6*p)-28*sin(14*p+i)-62*rnd(),1,3);
        }
      }
    });
    card(side,0,0,.038,.446,.717,scopes,false);
    speaker(bay,.973,1.008,.021);
    tube(bay,rubber,[[-.88,1.023,.021],[-.795,.814,-.147],[-.703,.793,-.347],[-.611,.59,-.428]],.007);
    const paper=mat(0xece5d4,{roughness:.86});
    const editNotes=group(bay,.706,.797,.418);editNotes.rotation.y=.38;
    box(editNotes,walnut,0,0,0,.261,.023,.357);
    box(editNotes,paper,0,.013,0,.256,.013,.353);
    line(editNotes,rubber,[.061,.023,.134],[.113,.023,-.029],.007);
    for(let i=0;i<9;i++)box(editNotes,enamel,-.021,.02,-.121+.016*i,.126+.035*rnd(),.001,.002);
    shadow(bay,.706,.78,.418,.497,.45,.4);
    spill(office,3.84,1.26,-1.23,2.32,1.611,0xb4d2ff,.093);
    roadCase(5.182,.009,.43,.851,.524,.695,-.81);
    roadCase(-4.638,.009,1.61,1.027,.546,.592,.523);
    const loader=roadCase(2.291,.009,1.474,.824,.464,.551,-.379);
    for(let i=0;i<3;i++)lens(loader,i*.181-.214,.468,0,.145+i*.073,.072);
    // 前景器材车上留一块场记板。合板的转轴、色条与印字随摄影机一起透视。
    const cart=roadCase(1.13,.092,3.29,.95,.49,.63,-.51);
    for(const x of [-.394,.394])for(const z of [-.21,.21]){
      cyl(cart,rubber,x,-.046,z,.049,.049,.043,16).rotation.z=PI/2;
      box(cart,alloy,x,-.021,z,.055,.044,.083,.006);
    }
    const slate=group(cart,-.126,.496,.195);
    slate.rotation.x=-.19;
    box(slate,steel,0,.151,0,.444,.302,.018,.007);
    const markings=paint(640,374,(c,w,h)=>{
      c.fillStyle='#dfdcd1';c.fillRect(0,0,w,h);
      c.fillStyle='#13181d';c.textBaseline='middle';
      c.font='bold 54px sans-serif';c.fillText('明 境 影 视',22,49);
      c.font='bold 30px monospace';c.fillText('MINGJING',435,45);
      for(const y of [91,233,298])c.fillRect(0,y,w,4);
      for(let i=0;i<3;i++){
        if(i)c.fillRect(i*214,92,4,140);
        c.font='22px sans-serif';c.fillText(['场次','镜号','条次'][i],14+214*i,117);
        c.font='italic bold 86px serif';c.fillText(['04','03','02'][i],55+214*i,178);
      }
      c.font='27px sans-serif';c.fillText('制作组     /     摄影棚',20,269);
      c.fillText('内景     •     夜     /     彩色',20,338);
    });
    card(slate,0,.128,.0095,.433,.249,markings,false);
    const paints=[0xb74530,0xc39845,0x3f8669,0x397aac,0xd7d1ba].map(t=>mat(t));
    for(let j=0;j<2;j++){
      const bar=group(slate,-.212,.277+.047*j,0);
      bar.rotation.z=j*.21;
      box(bar,rubber,.213,0,0,.444,.045,.029,.004);
      for(let i=0;i<5;i++)box(bar,paints[i],.058+i*.084,0,.015,.034,.044,.002).rotation.z=(j?1:-1)*.51;
      cyl(bar,alloy,0,0,.017,.007,.007,.004,12).rotation.x=PI/2;
    }
    for(let j=0;j<5;j++)ring(cart,rubber,.244,.501+j*.012,.029,.131,.008,PI/2);
    tube(cart,rubber,[[.119,.543,.029],[.177,.541,.14],[.42,.546,.136],[.481,.50,.09],[.512,.172,.074],[.52,-.087,.14],[.686,-.09,.275]],.009);
    spill(office,1.13,.004,3.29,2.54,1.82,0xffc17a,.135,true);
    // 棚内悬尘只取低亮度反光，随空气缓慢漂移。
    const particles=F.dust(office,0xffce98,490,9.6,3.1,4.76,.006);
    particles.material.opacity=.26;
    particles.material.blending=T.AdditiveBlending;
    // 长绒窗帘沿真实折线放样，切断两侧墙面重复的平面反射。
    for(const side of [-1,1]){
      const curtain=new T.PlaneGeometry(9.54,4.083,250,4),p=curtain.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i);
        p.setZ(i,(.09+.025*cos(x*8))*sin(x*21)+.032*cos(x*41));
      }
      curtain.computeVertexNormals();
      mesh(rig,curtain,felt,6.154*side,2.038,.72).rotation.y=-side*PI/2;
      box(rig,steel,6.326*side,2.136,8,.157,4.28,29);
    }
    for(const s of [-1,1]){
      const sx=s===-1?-2.964:3.247, sz=s===-1?2.18:2.47;
      const stand=group(rig,sx,0,sz);
      stand.rotation.y=-s*(s===-1?2.29:2.42);
      for(let j=0;j<3;j++){
        const x=.63*cos(j*tau/3),z=.63*sin(j*tau/3);
        F.line(stand,panel,[0,1.17,0],[x,.031,z],.03);
        F.line(stand,steel,[0,.359,0],[x*.88,.166,z*.88],.014);
        cyl(stand,rubber,x,.023,z,.044,.055,.047);
      }
      cyl(stand,steel,0,.761,0,.026,.026,.884);
      cyl(stand,steel,0,1.37,0,.06,.074,.67);
      for(const y of [.36,1.18,1.414,1.533])cyl(stand,panel,0,y,0,.092,.092,.049);
      const cord=new T.CatmullRomCurve3([
        [s*.233,1.75,.17],[s*.313,1.4,.15],[s*.102,.392,.041],
        [s*.11,.054,.037],[s*.23,.003,.011],[s*.61,.003,-.46],
        [s*.43,.003,-1.53],[s*.149,.003,-2.48],[s*.14,.003,-2.99],
        [s*.14,.036,-3.13],[s*.149,.46,-3.21]
      ].map(v=>new T.Vector3(...v)));
      const cable=new T.TubeGeometry(cord,76,.009,5,false),v=cable.attributes.position;
      for(let i=0;i<v.count;i++)v.setY(i,Math.max(-.008,v.getY(i)));
      F.mesh(rig,cable,rubber,sx,0,sz);
      if(s===-1){
        const device=group(stand,0,.202,0);device.scale.setScalar(.762);
        box(device,steel,0,1.72,0,.438,.372,.561,.035);
        box(device,panel,.268,1.84,0,.105,.19,.27,.032);
        box(device,panel,0,1.72,-.316,.297,.297,.103,.02);
        for(let i=0;i<6;i++)box(device,rubber,0,1.624+i*.038,-.369,.242,.017,.023);
        for(let j=0;j<9;j++)cyl(device,j%2?0x48444a:steel,0,1.727,.303+j*.04,.148+.014*(j%2),.151,.039).rotation.x=PI/2;
        cyl(device,0x0b1321,0,1.727,.63,.143,.143,.016).rotation.x=PI/2;
        F.ring(device,K.mat(0x9a6544),0,1.727,.639,.136,.005,0);
        K.sphere(device,0x264158,0,1.727,.634,.116,.116,.029);
        K.sphere(device,0x8db4ce,.056,1.768,.656,.026,.012,.007);
        const display=group(device,0,2.135,-.033);display.rotation.y=.736;
        box(display,panel,0,0,0,.391,.243,.053,.012);
        card(display,0,0,-.029,.356,.201,cameraFeed,false).rotation.y=PI;
        for(const s of [-1,1]){
          box(device,alloy,s*.122,1.515,.185,.014,.014,.884);
          box(device,rubber,s*.207,1.724,.631,.021,.314,.104);
          box(device,steel,0,1.724+s*.158,.631,.44,.016,.13);
          for(let k=0;k<6;k++)box(device,panel,s*.224,1.697,-.204+.024*k,.022,.204,.011);
        }
        box(device,red,-.23,1.85,.066,.019,.018,.073);
        tube(device,rubber,[[-.202,1.77,-.266],[-.289,1.944,-.144],[-.217,1.983,.096],[0,2.071,.008]]);
        box(device,steel,0,1.99,0,.125,.087,.418,.02);
        box(device,flat(0xfe5832),.19,1.85,.282,.034,.031,.016);
        // 变焦镜筒、跟焦轮、侧面信息屏与液压云台操作杆。
        for(let j=0;j<50;j++){
          const a=.125+j*.053;
          const dx=-.165*sin(a),dy=1.727+.165*cos(a);
          box(device,j%5?enamel:ceramic,dx,dy,.458,.005,.004,j%5?.013:.029).rotation.z=a;
          box(device,chassis,dx,dy,.353,.007,.006,.056).rotation.z=a;
        }
        for(const [r,x,m] of [[.079,-.21,chassis],[.066,-.248,ceramic],[.049,-.272,rubber]]){
          cyl(device,m,x,1.637,.341,r,r,.047,24).rotation.z=PI/2;
        }
        box(device,rubber,-.224,1.741,.079,.016,.128,.219);
        box(device,flat(0x539bb5),-.233,1.748,.079,.004,.088,.192);
        for(let i=0;i<5;i++){
          box(device,ice,-.236,1.748,.018*i+.012,.004,.048,.01);
          cyl(device,i===0?red:panel,-.23,1.639,.036*i-.002,.013,.013,.029,14).rotation.z=PI/2;
        }
        tube(device,rubber,[[-.134,1.925,-.22],[-.271,1.963,-.235],[-.295,1.6,-.357],[-.181,1.189,-.131]],.011);
        line(device,panel,[0,1.385,0],[-.226,1.297,-.50],.026);
        line(device,rubber,[-.226,1.297,-.50],[-.291,1.24,-.721],.042);
        cyl(stand,chassis,0,1.269,0,.083,.096,.173);
      }else{
        cyl(stand,panel,0,1.967,-.043,.61,.18,.52,8).rotation.x=PI/2;
        cyl(stand,flat(0xffebcd),0,1.967,.225,.56,.56,.019,8).rotation.x=PI/2;
        cyl(stand,steel,0,1.967,-.43,.16,.155,.336,16).rotation.x=PI/2;
        box(stand,panel,0,1.775,-.416,.067,.258,.131);
        box(stand,flat(0x91d8ff),0,1.971,-.601,.159,.074,.012);
        for(let j=0;j<8;j++){
          const a=tau*j/8;
          F.line(stand,steel,[.18*sin(a),1.967+.18*cos(a),-.303],[.61*sin(a),1.967+.61*cos(a),.22],.009);
        }
        for(let i=0;i<13;i++){
          const a=i*tau/13;
          box(stand,panel,.157*sin(a),1.967+.157*cos(a),-.422,.013,.013,.196).rotation.z=-a;
        }
        for(let i=0;i<2;i++)cyl(stand,alloy,-.044+.088*i,1.887,-.609,.022,.022,.021).rotation.x=PI/2;
        tube(stand,rubber,[[.104,2.012,-.609],[.211,1.939,-.648],[.225,1.54,-.395],[.067,1.187,.013]],.012);
        glow(office,2.851,1.95,2.086,2.51,0xffcd93,.27);
        light(office,2.345,2.035,1.914,0xffcd91,1.92,4.18);
      }
      shadow(office,sx,0,sz,2.1,1.74,.46);
    }
    // 摄影师双手对位跟焦和云台，现场导演用通话耳机与剪辑员确认镜头。
    const operator=person(crew,-3.496,0,2.63,{yaw:2.07,style:1,height:1.833,
      shirt:0x697775,pants:0x32333a,handLeft:[-3.115,1.521,2.245],handRight:[-3.214,1.161,2.698]});
    headphones(operator,true);
    const opHead=operator.children.filter(o=>o.isBone)[2];
    shadow(office,-3.496,0,2.63,1.37,1.16,.55);
    const assistant=group(office,1.48,0,.96);
    const director=person(assistant,0,0,0,{yaw:-2.09,style:2,shirt:0xd19965,
      pose:'explain',handLeft:[-.129,1.091,-.365]});
    headphones(director,true);
    const directorHead=director.children.filter(o=>o.isBone)[2];
    const notes=group(assistant,-.131,1.093,-.374);notes.rotation.set(-.827,.58,.13,'YXZ');
    box(notes,steel,0,0,0,.249,.326,.022,.007);
    box(notes,paper,0,0,.014,.235,.31,.006);
    box(notes,enamel,0,.143,.02,.116,.032,.008);
    for(let i=0;i<11;i++)box(notes,panel,-.015,.102-.019*i,.018,.142+.02*rnd(),.002,.002);
    K.merge(notes);
    shadow(office,1.48,0,.96,1.36,1.11,.49);
    const studioFloor=mesh(office,new T.PlaneGeometry(23,30),sealed,0,-.01,9);
    studioFloor.rotation.x=-PI/2;
    K.reflector={mesh:studioFloor,height:-.01,strength:.78,visible:()=>office.visible};
    // 布光导轨、滑车、吊架、菲涅耳灯、遮扉与供电线。
    box(ceiling,steel,0,4.321,8,19,.191,29);
    for(let i=0;i<9;i++){
      const z=i*1.661-3.479;
      for(const dz of [-.069,.069])box(ceiling,steel,0,4.069,z+dz,13,.15,.049);
      box(ceiling,panel,0,4.018,z,13,.017,.184);
      for(const s of [-1,1])box(ceiling,panel,s*4.861,4.161,z,.12,.228,.188);
    }
    for(const x of [-4.42,-1.713,1.713,4.42]){
      box(ceiling,rubber,x,3.998,5,.098,.118,18);
      box(ceiling,panel,x,3.926,5,.169,.047,18);
      if(Math.abs(x)>3)box(ceiling,amber,x,3.891,1,.033,.017,9.57);
    }
    for(const [x,z,angle,hot] of [[-4.42,-1.338,-.61,0],[-1.713,-2.91,-.416,2],[1.713,-2.23,-.45,0],[4.42,-.47,-.75,1],[1.713,1.394,-2.16,0],[-1.713,2.65,2.58,0]]){
      const head=group(ceiling,x,3.412,z);head.rotation.y=angle;
      cyl(head,alloy,0,.278,0,.024,.024,.38);
      box(head,panel,0,.446,0,.274,.116,.347);
      box(head,steel,0,.199,0,.357,.036,.038);
      const lamp=group(head);lamp.rotation.x=.59;
      for(const side of [-1,1]){
        box(head,panel,side*.164,.084,0,.026,.269,.036);
        box(lamp,steel,side*.155,0,.254,.015,.275,.181).rotation.y=side*.52;
        box(lamp,steel,0,side*.162,.251,.276,.011,.178).rotation.x=-side*.56;
      }
      cyl(lamp,steel,0,0,0,.131,.128,.37,28).rotation.x=PI/2;
      cyl(lamp,hot===2?ice:hot?amber:panel,0,0,.19,.112,.112,.016,32).rotation.x=PI/2;
      if(hot){
        const tint=hot===2?0x74bcff:0xffb568;
        glow(lamp,0,0,.269,1.91,tint,.57);
        const streak=glow(lamp,0,0,.31,1,tint,.44);
        streak.scale.set(2.92,.053,1);
        // 从光锥表面向内积分，按视线距离与灯的截面计算悬尘散射。
        const beam=new T.ShaderMaterial({
          transparent:true,depthWrite:false,blending:T.AdditiveBlending,
          uniforms:{tint:{value:new T.Color(tint)}},
          vertexShader:`
            varying vec3 start,ray;
            void main(){
              vec4 p=modelViewMatrix*vec4(position,1.);
              start=position;
              ray=p.xyz*mat3(modelViewMatrix);
              gl_Position=projectionMatrix*p;
            }`,
          fragmentShader:`
            varying vec3 start,ray;
            uniform vec3 tint;
            void main(){
              vec3 stepRay=normalize(ray)*.16;
              vec3 p=start+.5*stepRay;
              float sum=0.;
              for(int j=0;j<12;j++){
                float progress=clamp(.5-p.y/4.6,0.,1.);
                float r=.11+.94*progress;
                float fade=1.-smoothstep(.02,1.,dot(p.xz,p.xz)/(r*r));
                sum+=fade*pow(1.-progress,2.);
                p+=stepRay;
              }
              gl_FragColor=vec4(tint,.093*sum);
            }`
        });
        mesh(lamp,new T.CylinderGeometry(.11,1.05,4.6,44,1,true),beam,0,0,2.53).rotation.x=-PI/2;
      }
      for(let i=0;i<5;i++)cyl(lamp,panel,0,0,-.161+i*.06,.14,.14,.017).rotation.x=PI/2;
      tube(head,rubber,[[0,.087,-.216],[.151,.278,-.48],[.196,.472,-.147],[.03,.445,.116]],.013);
    }
    tube(ceiling,rubber,[[-5,3.942,-1.84],[-3.673,3.681,-1.73],[-1.74,3.941,-2.12],[.1,3.729,-2.18],[1.704,3.941,-2.272],[3.14,3.731,-1.76],[4.457,3.961,-1.78]],.019);
    // 地面微弱的冷暖漫反射、两圈待用线缆与胶带走位标。
    spill(office,-3.447,.003,-.56,4.04,8.39,0x4184be,.265,true);
    spill(office,2.675,.003,1.3,2.9,6.91,0xffb567,.172,true);
    for(let i=0;i<5;i++)ring(rig,rubber,-2.117+i*.024,.011+i*.005,2.54,.314+i*.011,.009,PI/2);
    tube(rig,rubber,[[-1.788,.019,2.54],[-1.977,.016,2.189],[-2.745,.011,2.061],[-2.93,.013,2.584]],.011);
    for(const [x,z] of [[-.539,2.778],[.639,2.778],[2.035,.893]]){
      box(rig,pale,x,.002,z,.179,.003,.024);
      box(rig,pale,x,.003,z+.074,.024,.003,.154);
    }
    K.merge(rig);K.merge(ceiling);
    office.traverse(o=>{
      if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.material.transparent){
        o.receiveShadow=true;
        o.castShadow=o.parent!==ceiling&&o.material!==sealed;
      }
    });
    light(office,.09,1.61,.46,0x91d5ff,1.51,2.47);
    light(office,-3.24,2.163,-1.99,0x73b6ff,2.28,3.64);
    light(office,-2.406,2.585,3.21,0xadd6ff,2.982,4.54);
    light(office,3.64,1.716,-1.065,0xa8d3ff,.991,2.68);
    light(office,1.43,2.79,-2.69,0xff9248,2.21,4.72);
    light(office,-.57,3.059,-3.15,0xffb061,.91,2.13);
    // 片中片转入片场时要同时显示全部设备和演员。趁前三个镜头播放，
    // 每帧用几毫秒预编译不同材质，不改变演员的骨架层级或当前画面。
    const preflight=new T.Scene(),pending=[],seen=new Set();
    preflight.children.push(sun,K.hemi);
    office.traverse(node=>{
      if(node.isLight)preflight.children.push(node);
      if(node.material&&!seen.has(node.material)){
        seen.add(node.material);
        pending.push(node);
      }
    });
    function warmStudio(){
      renderer.shadowMap.enabled=true;
      const start=performance.now();
      do{
        preflight.children.push(pending.pop());
        renderer.compile(preflight,K.camera);
        preflight.children.pop();
      }while(pending.length&&performance.now()-start<3.5);
    }
    scene.background=new T.Color(0x0d1017);
    const update=(p,t,a)=>{
      if(previews.length)refreshPreviews();
      showTime.value=t;
      K.subject=footage;
      K.portrait=.45*smooth(p-2)*(1-smooth(p-3));
      const take=p<.5?0:p<1.5?1:2;
      if(p<=2&&pending.length)warmStudio();
      const cut=currentTake(take);
      const old=renderer.getRenderTarget();
      renderer.shadowMap.enabled=cut.useShadow;
      renderer.shadowMap.needsUpdate=cut.useShadow&&shadowStage!==cut.stage;
      if(cut.useShadow)shadowStage=cut.stage;
      if(active)active.visible=false;
      active=cut.stage;
      office.visible=false;
      cut.stage.visible=true;
      K.hemi.color.set([0xffdeed,0xb1c5ff,0xffede2][take]);
      K.hemi.groundColor.set([0xb78b90,0x5e5172,0xd79964][take]);
      K.hemi.intensity=[.65,.58,.61][take];
      K.sun.intensity=[.74,1.33,1.14][take];
      K.sun.color.set(take===1?0xffe3cc:0xffdb9f);
      K.sun.position.set(take===1?6:-6,5,take===1?-2:3).multiplyScalar(2.3);
      cut.aim(cam,t);
      if(p<=2){
        const aspect=K.camera.aspect=a;
        K.camera.position.copy(cam.position);K.camera.quaternion.copy(cam.quaternion);
        K.camera.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)*Math.min(1,cam.aspect/aspect));
        K.camera.updateProjectionMatrix();
        return;
      }
      renderer.getDrawingBufferSize(pixels);
      // 拉远后监视器只占画面的一部分，按投影尺寸分档，避免每帧分配新纹理。
      const portion=p>3.65?.33:p>=2.78?.65:1;
      const size=Math.min(192,Math.ceil(portion*Math.max(pixels.x/16,pixels.y/9)));
      // 远景中的片中片按电影帧率更新，主相机、人物与桌面始终跟随浏览器刷新。
      if(p<3||target.width!==size*16||monitorTake!==cut||t-monitorAt>=1/24){
        if(target.width!==size*16)target.setSize(16*size,9*size);
        renderer.setRenderTarget(target);
        renderer.render(scene,cam);
        renderer.setRenderTarget(old);
        monitorAt=t;monitorTake=cut;
      }else if(cut.useShadow)shadowStage=office;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.needsUpdate=shadowStage!==office;
      shadowStage=office;
      cut.stage.visible=false;
      office.visible=true;
      K.hemi.color.set(0xc4d6ff);K.hemi.groundColor.set(0x9296b9);K.hemi.intensity=.358;
      K.sun.position.set(-8,12,3);K.sun.color.set(0xf9e6ca);K.sun.intensity=.53;
      const zoom=smooth(p-2), retreat=smooth(p-3);
      const start=.498*Math.min(screenW/a,screenH)/Math.tan(42*PI/360);
      const medium=Math.max(3.49,4.26/a),wide=Math.max(7.74,8.723/a);
      const shift=.163*zoom*(1-retreat)*clamp((1-a)*2);
      particles.position.set(.19*sin(t*.35),.31+.092*sin(.46*t),.14+.15*cos(.26*t));
      const cue=.5+.5*cos(.9*t);
      assistant.rotation.y=.062*sin(t*1.31);
      director.userData.discussion={lean:.038+.026*cue,turn:.15-.331*cue,tilt:.014*sin(t*1.4)};
      directorHead.rotation.set(.215-.172*cue+.058*sin(t*2.33),.336-.608*cue,.024*cos(t));
      operator.userData.discussion={lean:.132+.042*sin(.963*t),turn:.082,tilt:.029*cos(t)};
      opHead.rotation.set(-.021+.099*cos(t*1.24),.153+.066*cos(.665*t),.019*sin(.86*t));
      for(let i=0;i<actors.length;i++){
        const {actor,head}=actors[i];
        const response=i===0?Math.pow(.5+.5*cos(.9*t),3):0;
        actor.userData.discussion={lean:.088+.039*cos(1.22*t+i),turn:-.22*response,tilt:.025*sin(.85*t+i)};
        head.rotation.set(.11+.126*sin(1.068*t+i)-.133*response,-.42*response+.074*cos(1.08*t+i),.014*sin(.93*t));
      }
      K.view([.492*zoom-1.65*retreat,screenY+.353*zoom+.138*retreat,
        mix(mix(start,medium,zoom),wide,retreat)],
        [shift,screenY-.126*zoom+.185*retreat,-.35*retreat],42+6*zoom+3*retreat);
    };
    update.dispose=()=>{target.dispose();sun.shadow.dispose();renderer.shadowMap.autoUpdate=true};
    return update;
  }
  Object.assign(window.MJScenes,{childhood,arcade,future,care,cinema});
})();
