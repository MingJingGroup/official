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
  function track(K,p,frames,continuous=false) {
    const i = Math.min(frames.length-2,Math.max(0,Math.floor(p))), t=clamp(p-i);
    // 外景路线在肩旁与门口各过一次中间机位。匹配两段速度，只在停留镜头减速。
    const v = frames[i].map((x,k)=>{
      const end=frames[i+1][k];
      let value=x+(end-x)*ease(t);
      if(continuous){
        if(i%2===1)value+=(end-frames[i-1][k])*.5*t*(1-t)*(1-t);
        else value-=(frames[i+2][k]-x)*.5*t*t*(1-t);
      }
      return value;
    });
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
  function veneer(wood) {
    // 纵切木纹。年轮在节疤周围绕行，深浅纤维沿同一条流线延伸。
    const rnd=random(216);
    wood.map=canvas(1024,512,(c,w,h)=>{
      c.fillStyle='#d9ad81';c.fillRect(0,0,w,h);
      const knots=[[292,146],[751,386]];
      for(let i=-20;i<800;i++){
        const y=i*.69;
        c.beginPath();
        for(let x=0;x<=w;x+=8){
          let v=y+2.3*sin(.012*x+.041*y)+1.2*sin(.005*x-.073*y);
          for(const [cx,cy] of knots){
            const d=(x-cx)/113,f=(y-cy)/38;
            v+=(y-cy)*.63*Math.exp(-d*d-f*f);
          }
          c.lineTo(x,v+rnd()*.62);
        }
        c.strokeStyle=i%3===0?'rgba(255,232,169,.24)':'rgba(107,53,23,'+(.034+.114*rnd())+')';
        c.lineWidth=.35+1.18*rnd();c.stroke();
      }
    });
    wood.roughness=.54;
  }
  // Build a contiguous curved strip. UVs stay aligned at panel seams across floors.
  function ribbon(g,m,a,b,depthA,yA,depthB,yB) {
    const pos=[],uv=[],idx=[];
    const steps=Math.ceil((b-a)*48);
    for(let i=0;i<=steps;i++) {
      const t=a+(b-a)*i/steps;
      for(const [dep,y] of [[depthA,yA],[depthB,yB]]) {
        pos.push((31+dep)*sin(t),y,(17+dep)*cos(t)-17);
        uv.push(t*18, y===yA?0:1);
      }
      if(i) idx.push(i*2-2,i*2,i*2+1,i*2-2,i*2+1,i*2-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return mesh(g,geo,m);
  }
  // 天空与玻璃共用方向坐标。外部全景由漫游播放器持有，只有后备贴图在这里释放。
  function facadeGlass(K) {
    const rnd=random(821);
    const panorama=K.garden?.image?.width?K.garden:null;
    const sky=panorama||canvas(1024,512,(c,w,h)=>{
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
    const environment=`
      uniform sampler2D sky;
      vec3 surroundings(vec3 v){
        vec2 uv=vec2(.50+.49*sin(atan(v.x,v.z)*1.60),.424+asin(clamp(v.y,-1.,1.))*.305);
        return texture2D(sky,uv).rgb;
      }`;
    if(panorama){
      const dome=mesh(K.scene,new T.SphereGeometry(380,40,24),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,uniforms:{sky:{value:sky}},
        vertexShader:`varying vec3 ray;
          void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform sampler2D sky;varying vec3 ray;
          void main(){
            vec3 v=normalize(ray);
            vec2 uv=vec2(.46+atan(v.x,-v.z)*.156,.514+.296*asin(clamp(v.y,-1.,1.)));
            vec3 horizon=texture2D(sky,uv).rgb;
            float glow=max(0.,dot(v,normalize(vec3(.81,.73,-1.))));
            vec3 skyColor=mix(horizon*vec3(.9,.95,.97),vec3(.98,.83,.64),.36*pow(glow,4.));
            skyColor+=vec3(1.,.79,.43)*(.35*pow(glow,17.)+1.25*pow(glow,230.)+4.*pow(glow,4200.));
            gl_FragColor=vec4(skyColor,1.);
          }`
      }));
      dome.renderOrder=-50;
    }else K.sky();
    const glass=new T.ShaderMaterial({
      uniforms:{sky:{value:sky},trees:{value:null}},transparent:true,depthWrite:false,
      vertexShader:`varying vec3 normalWorld, pos; varying vec2 coord;
        void main(){
          normalWorld=normalize(mat3(modelMatrix)*normal);
          vec4 p=modelMatrix*vec4(position,1.);
          pos=p.xyz; coord=uv; gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:environment+`varying vec3 normalWorld,pos; varying vec2 coord;
        uniform sampler2D trees;
        vec4 treeLine(vec3 pos,vec3 dir){
          // 在门前绿带截取反射光线，镜头移动时各层玻璃有独立的位移。
          vec2 hit=pos.xy+dir.xy*(14.5-pos.z)/max(.15,dir.z);
          vec2 uv=vec2(.5-hit.x/68.,hit.y/22.);
          vec4 t=texture2D(trees,uv);
          return t*smoothstep(0.,.08,min(uv.x,1.-uv.x))*
            smoothstep(0.,.032,min(uv.y,1.-uv.y))*smoothstep(.12,.4,dir.z);
        }
        void main(){
          vec3 dir=normalize(pos-cameraPosition);
          #ifdef PORTAL
          vec3 v=reflect(dir,normalize(normalWorld));
          vec4 t=treeLine(pos,v);
          vec3 reflected=mix(surroundings(v),t.rgb,.86*t.a);
          gl_FragColor=vec4(reflected*vec3(.85,.90,.86),.17+.25*abs(dir.x));
          #else
          float floorID=max(0.,floor((pos.y-5.87)/3.84)+1.);
          float id=floor(coord.x)+floorID*81.;
          vec2 st=fract(coord);
          float edge=min(st.x,1.-st.x), seal=min(edge,min(st.y,1.-st.y)*2.);
          // 钢化玻璃在四角固定，每块板的挠度、倾角和镀膜透射率略有不同。
          vec2 bow=(st-.5)*(.012+.008*cos(id*17.))*(.65+st.y*(1.-st.y));
          vec3 n=normalize(normalWorld + vec3(bow+.006*vec2(sin(id*1.9),cos(id*7.6)),0.));
          vec3 v=reflect(dir,n);
          vec4 crown=treeLine(pos,v);
          vec3 skyTint=surroundings(v)*vec3(.55,.70,.73);
          vec3 col=mix(skyTint,crown.rgb*vec3(1.2,1.1,.94),crown.a*.79);
          float warmth=max(0.,dot(v,normalize(vec3(.72,.32,.64))));
          col+=vec3(1.,.76,.42)*pow(warmth,5.)*.32;
          float f=pow(1.-abs(dot(dir,n)),3.);
          float coating=sin(id*2.31)*.042+.036*cos(id*7.36);
          float strength=.41+.36*f+coating+.146*step(1.,floorID)+crown.a*.128;
          float shade=.47+.53*smoothstep(0.,.34,1.-st.y);
          shade*=.76+.24*smoothstep(0.,.105,st.y);
          col*=shade*(.79+.21*smoothstep(0.,.055,edge));
          float sun=max(0.,dot(v,normalize(vec3(.76,.37,.65))));
          col+=vec3(1.,.81,.53)*(.49*pow(sun,40.)+.81*pow(sun,400.));
          float pane=smoothstep(.008,.019,seal);
          gl_FragColor=vec4(mix(vec3(.045,.079,.085),col,pane),mix(.94,strength,pane));
          #endif
        }`
    });
    if(!panorama)glass.addEventListener('dispose',()=>sky.dispose());
    return glass;
  }
  // 低频矿物纹、细颗粒和板缝在一次上传中完成，避免重复图案占满一整块墙面。
  function limestone(tile=false) {
    const rnd=random(48);
    const size=tile?1024:512;
    const map=canvas(size,size,(c,w,h)=>{
      const pixels=c.createImageData(w,h),data=pixels.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4;
        const a=y+.18*x+9*sin(x*.023)+2*sin(x*.152)+2*sin(y*.14);
        const layer=3*sin(a*.17)+6*sin(a*.034)+1.7*sin(a*1.6);
        const value=226+layer+(rnd()-.5)*24-(rnd()<.015?rnd()*54:0);
        data[i]=value+4;data[i+1]=value+1;data[i+2]=value-4;data[i+3]=255;
      }
      c.putImageData(pixels,0,0);
      if(tile)for(let y=0;y<8;y++)for(let x=0;x<4;x++){
        c.fillStyle='rgba(75,69,64,'+(rnd()*.095)+')';
        c.fillRect(x*256,y*128,256,128);
        c.strokeStyle='#fff8ef';c.strokeRect(x*256+1,y*128+1,254,126);
        c.strokeStyle='#71695e';c.lineWidth=1.5;c.strokeRect(x*256,y*128,256,128);
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  // 优先使用 Blender 立体树，数据不可用时用裁剪叶簇维持室外景观。
  function orchard(K,base) {
    if(window.MJFlora)return window.MJFlora.orchard(K,base);
    const rnd=random(932);
    const leaf=canvas(256,256,c=>{
      for(let i=0;i<22;i++){
        const a=rnd()*2*PI,r=35+rnd()*74;
        c.beginPath();c.moveTo(128,147);c.lineTo(128+r*cos(a),128+r*sin(a));
        c.strokeStyle='#74614a';c.lineWidth=1.5;c.stroke();
        for(let j=0;j<18;j++){
          const b=a+rnd()*1.2-.6,l=r*(.4+.6*rnd());
          const x=128+l*cos(b),y=128+l*sin(b);
          c.fillStyle=['#9a9682','#fffeaf','#daddb5','#737b63','#e7eacc','#a5ae75'][j%6];
          c.beginPath();c.ellipse(x,y,5+rnd()*8,2+rnd()*3,b+rnd()*3,0,PI*2);c.fill();
        }
      }
    });
    const foliage=new T.MeshBasicMaterial({map:leaf,vertexColors:true,alphaTest:.34,side:T.DoubleSide});
    const bark=K.mat(0x534133);
    return (x,y,z,h,w=1) => {
      const tree=K.group(base,x,y,z);
      tree.scale.set(h*w,h,h*w);
      const pos=[],uv=[],rgb=[],idx=[];
      function tuft(cx,cy,cz,r) {
        const n=pos.length/3;
        const angle=rnd()*PI,tilt=rnd()*.8-.4;
        const lightness=clamp((cy-.57)*1.69+(.6*rnd()-.14)-.81*cx+.26*cz);
        const color=new T.Color(0x263d2c).lerp(new T.Color(0xc3bd5a),lightness*lightness);
        for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          pos.push(cx+a*r*cos(angle),cy+b*r*.69+a*r*tilt,cz+a*r*sin(angle));
          uv.push((a+1)/2,(b+1)/2);rgb.push(...color.clone().multiplyScalar(1+.28*b).toArray());
        }
        idx.push(n,n+1,n+2,n,n+2,n+3);
      }
      const lean=rnd()*.084-.042;
      line(K,tree,bark,[0,0,0],[lean,.328,0],.017,.011);
      line(K,tree,bark,[lean,.328,0],[lean-.045,.65,0],.012,.005);
      for(let j=0;j<16;j++){
        const a=j*2.4+rnd()*.64,r=.15+rnd()*.19,sy=.33+j*.019;
        const end=[r*sin(a),sy+.13+rnd()*.24,r*cos(a)];
        const mid=[end[0]*.51+lean,sy+.037+rnd()*.097,end[2]*.62];
        line(K,tree,bark,[lean-.14*(sy-.33),sy,0],mid,.007,.004);
        line(K,tree,bark,mid,end,.0045,.001);
        for(let k=0;k<14;k++)tuft(end[0]+(rnd()-.5)*.18,end[1]+(rnd()-.5)*.16,end[2]+(rnd()-.5)*.18,.071+rnd()*.099);
      }
      const geo=new T.BufferGeometry();
      for(const [id,array,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(id,new T.Float32BufferAttribute(array,n));
      geo.setIndex(idx);
      const crown=mesh(tree,geo,foliage);
      crown.castShadow=true;
      // r128 的默认深度材质会把叶簇投成矩形，阴影通道需同样裁剪透明像素。
      crown.customDepthMaterial=new T.MeshDepthMaterial({
        depthPacking:T.RGBADepthPacking,map:leaf,alphaTest:.52,side:T.DoubleSide
      });
      geo.addEventListener('dispose',()=>crown.customDepthMaterial.dispose());
      K.shadow(K.scene,x-.22*h,.014,z+.15*h,h*1.36,h*.85,.46);
    };
  }
  // 同一花池的成簇麦冬、细叶芒和花穗合成一批，不用球体替代灌木。
  function borderPlanting(parent,x,z,r,seed) {
    if(window.MJFlora)return window.MJFlora.border(parent,x,z,r,seed);
    const rnd=random(seed),pos=[],colors=[],idx=[];
    for(let i=0;i<(Math.abs(x)>12?65:170);i++){
      const a=i*2.39996,rad=Math.sqrt(rnd())*r*.86;
      const cx=cos(a)*rad,cz=sin(a)*rad;
      const h=.14+(.75-rad/r*.52)*rnd();
      const yellow=rnd()<.21;
      for(let j=0;j<21;j++){
        const b=j*2.4+rnd(),dx=cos(b),dz=sin(b);
        const k=pos.length/3,w=.015+.018*rnd(),l=h*(.51+rnd()*.67);
        const extent=l*(.39+.42*rnd());
        const shade=yellow?0xb5aa68:0x748247;
        const tip=new T.Color(j%7===0&&yellow?0xf7ddb1:shade).multiplyScalar(.62+rnd()*.76);
        pos.push(cx-w*dz,0,cz+w*dx,cx+w*dz,0,cz-w*dx,
          cx+dx*extent*.37-w*dz,.8*l,cz+dz*extent*.37+w*dx,
          cx+dx*extent*.37+w*dz,.8*l,cz+dz*extent*.37-w*dx,
          cx+dx*extent,l,cz+dz*extent);
        colors.push(.09,.14,.065,.08,.12,.07,...tip.toArray(),...tip.toArray(),...tip.multiplyScalar(1.43).toArray());
        idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(idx);
    mesh(parent,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),x,.44,z);
  }
  // 从站内标志的两段屋脊起线，嵌入墙面的铜字和内侧灯槽分层。
  function marque(K,host,alloy,glow) {
    const path=[[3,43],[3,23],[20,6],[37,23],[37,43],[3,43],[16,43],[16,23],[33,6],[50,23],[50,43],[37,43]];
    for(const [m,z,r] of [[glow,-12.484,.019],[alloy,-12.45,.013]]){
      const pos=([x,y])=>[(x-26.5)*.015,3.007+(24.5-y)*.015,z];
      for(let i=1;i<path.length;i++){
        if(i===6)continue;
        line(K,host,m,pos(path[i-1]),pos(path[i]),r);
      }
      line(K,host,m,pos([26.5,43]),pos([26.5,28]),r);
      K.sphere(host,m,...pos([45,8]),.052,.052,r);
    }
  }
  function arrival(K) {
    const {scene,group,mat,box,cyl,label,plant,shadow,wood}=K;
    const g=group(scene), lobby=group(scene);
    const rnd=random(272), marble=limestone(), paving=limestone(true);
    const porcelain=mat(0xeeeae3,{side:T.DoubleSide,roughness:.36,metalness:.09});
    const edge=mat(0xd3cabd,{side:T.DoubleSide,roughness:.29,metalness:.32});
    const bronze=mat(0x594b3e,{side:T.DoubleSide,roughness:.36,metalness:.27});
    const brass=mat(0xd9b174,{roughness:.31,metalness:.29});
    const stone=mat(0xb9ac98,{map:marble}), ivory=mat(0xfff6e8,{map:marble}), dark=mat(0x162226);
    const lamp=light(0xffefc1), glass=facadeGlass(K);
    const soffit=mat(0x997757,{side:T.DoubleSide}), ceiling=mat(0x544d45,{side:T.DoubleSide});
    const shape=(m,da,ya,db,yb)=>ribbon(g,m,-PI/2,PI/2,da,ya,db,yb);
    K.sun.position.set(24,12,7);
    K.sun.color.setHex(0xffdb9a);
    K.sun.target.position.set(0,0,13);
    scene.add(K.sun.target);
    K.hemi.color.setHex(0xdaebff);
    K.hemi.intensity=.62;
    veneer(wood);wood.color.setHex(0xb99e8b);
    paving.repeat.set(15,12);
    const floor=mesh(g,new T.PlaneGeometry(96,76.8),mat(0xe1ded6,{map:paving,roughness:.38}));
    floor.rotation.x=-PI/2;
    floor.receiveShadow=true;
    floor.material.userData.scan='slab';
    K.reflector={mesh:floor,height:0,strength:.46};
    const jamb=mat(0x273136,{roughness:.35,metalness:.32});
    const shades=[mat(0xc4bba9),mat(0x776960),mat(0x536063)];
    for(let i=0;i<6;i++){
      const hi=5.87+i*3.84,lo=i?hi-3.84:0;
      const lip=i===0?1.47:1.55+.25*cos(i*1.15);
      // Continuous eaves, shadow joints, slim aluminium caps and recessed light.
      if(i)shape(ceiling,-11,hi-.38,0,hi-.38);
      shape(soffit,0,hi-.38,lip,hi-.38);
      for(let j=1;j<8;j++)shape(bronze,j*lip/8,hi-.394,j*lip/8+.017,hi-.394);
      shape(lamp,.065,hi-.392,.112,hi-.392);
      shape(bronze,lip-.08,hi-.38,lip,hi-.32);
      shape(edge,lip,hi-.32,lip+.016,hi-.28);
      shape(porcelain,lip+.016,hi-.28,lip+.016,hi+.085);
      shape(bronze,lip+.016,hi+.085,lip,hi+.114);
      shape(porcelain,lip,hi+.114,lip,hi+.13);
      shape(edge,lip,hi+.13,lip-.14,hi+.22);
      if(i) shape(dark,-1.2,lo+.2,0,lo+.2);
      // 实体立梃、窗台压板和细金属盖板。竖缝与玻璃 UV 保持同一间距。
      const base=i?lo+.15:0;
      for(let j=-28;j<=28;j++){
        if(!i&&Math.abs(j)<3)continue;
        const a=j/18,x=31*sin(a),z=17*cos(a)-17,b=Math.atan2(17*sin(a),31*cos(a));
        box(g,jamb,x,(base+hi-.38)/2,z-.044,.074,hi-.38-base,.178).rotation.y=b;
        box(g,edge,x+.05*sin(b),(base+hi-.38)/2,z+.05*cos(b),.032,hi-.38-base,.018).rotation.y=b;
      }
      if(i===0){
        for(const [a,b] of [[-PI/2,-.1667],[.1667,PI/2]]) {
          ribbon(g,glass,a,b,0,.12,0,hi-.39);
          ribbon(g,bronze,a,b,.08,0,.08,.15);
          ribbon(g,edge,a,b,.054,4.13,.054,4.172);
        }
      } else {
        shape(glass,0,lo+.16,0,hi-.39);
        shape(dark,-7,lo,-7,hi-.38);
        shape(edge,-6,lo+.13,.2,lo+.13);
        shape(bronze,.05,lo+.125,.05,lo+.274);
        shape(edge,.055,lo+.273,.055,lo+.306);
        shape(jamb,.016,hi-.54,.016,hi-.38);
        shape(edge,.041,hi-.98,.041,hi-.945);
      }
      for(let j=-20;j<=20;j++){
        const a=j*.074;
        if(!i)continue;
        const x=28*sin(a),z=14*cos(a)-17;
        if(j%3===0)cyl(g,stone,x,lo+1.92,z,.19,.19,3.84,24);
        if(j%5===1)box(g,wood,x,lo+1.95,z,2,3.7,.15).rotation.y=a;
        if(j%3!==0)box(g,lamp,x,hi-.57,z+.75,.051,.03,2.23).rotation.y=a;
        // 遮阳百叶、靠窗栏板和分散在幕墙后的壁洗灯。透过玻璃可见不同房间的纵深。
        if(Math.abs(j+i)%5<2){
          for(let q=-3;q<=3;q++){
            const b=a+q*.0103;
            box(g,bronze,26.2*sin(b),lo+1.89,12.2*cos(b)-17,.127,3.48,.23).rotation.y=a+.48;
          }
        }
        if(rnd()>.36){
          const b=a+.028;
          box(g,wood,25.6*sin(a),lo+1.83,11.6*cos(a)-17,1.86,3.32,.12).rotation.y=a;
          box(g,lamp,25.9*sin(b),lo+2,11.9*cos(b)-17,.044,2.66,.065).rotation.y=a;
        }
        if(j%4===0)box(g,lamp,x,lo+1.71,z+.48,.36,.18,.22);
        if(rnd()<.17){
          const h=.66+rnd()*1.62;
          box(g,shades[i%3],x,hi-.42-h/2,z+1.55,1.83,h,.04).rotation.y=a;
          box(g,bronze,x,hi-.42-h,z+1.55,1.84,.026,.053).rotation.y=a;
        }
        if(Math.abs(j%4)===2) {
          box(g,stone,x,lo+.82,z+1.25,1.94,.11,.82);
          box(g,dark,x,lo+1.14,z+1.25,.68,.38,.1);
        }
      }
    }
    // Ground-floor portal and sliding frameless doors.
    const door=new T.ShaderMaterial({
      defines:{PORTAL:1},uniforms:glass.uniforms,transparent:true,depthWrite:false,
      vertexShader:glass.vertexShader,fragmentShader:glass.fragmentShader
    });
    const lit=new T.MeshBasicMaterial({color:new T.Color(1.33,1.06,.73)});
    const rib=mat(0xb08658,{roughness:.32,metalness:.41});
    stone.userData.scan='lime'; ivory.userData.scan='lime';
    window.installAtrium(K,lobby,{bronze,brass,rib,wood,lit,stone,pearl:ivory,dark:jamb});
    for(const s of [-1,1]) {
      box(g,bronze,5.13*s,2.725,-.17,.135,5.45,.35);
      box(g,brass,5.13*s,2.725,.015,.038,5.45,.022);
      box(g,jamb,s*2.95,2.1,0,.092,4.23,.2);
      box(g,door,s*4.04,2.105,-.075,2.17,4.21,.043);
      box(g,door,s*2.247,2.105,0,1.39,4.21,.043);
      box(g,bronze,s*1.568,2.1,0,.047,4.2,.1);
      box(g,bronze,s*2.26,.048,0,1.4,.096,.06);
      box(g,brass,s*2.26,1.062,.049,1.4,.02,.017);
      // 紧靠门洞的蜂窝金属回风口及嵌灯槽。
      for(let i=0;i<15;i++)box(g,bronze,s*(4.75+.014*i),2.1,.049,.009,4.2,.095);
    }
    box(g,door,0,3.91,.11,3.12,.64,.04);
    box(g,bronze,0,3.544,.14,3.18,.093,.18);
    box(g,dark,0,4.248,0,10.28,.09,.24);
    box(g,door,0,5.2,-.06,10.28,.52,.04);
    label(scene,'明 境   M I N G J I N G',0,4.745,3.95,4.82,.50,'#fff4c4');
    const doors=[-1,1].map(s=>{
      const d=group(scene);
      box(d,door,0,1.752,.12,1.57,3.504,.042);
      box(d,bronze,-s*.77,1.76,.14,.04,3.5,.053);
      for(const y of [.048,3.458])box(d,jamb,0,y,.14,1.57,.089,.078);
      for(const y of [.81,1.89])box(d,bronze,-s*.58,y,.19,.044,.044,.14);
      cyl(d,brass,-s*.58,1.36,.253,.021,.021,1.36);
      box(d,ivory,0,1.062,.16,1.52,.02,.018);
      return d;
    });
    const grove=group(scene);
    const tree=orchard(K,grove);
    for(const s of [-1,1]){
      for(let k=0;k<14;k++)box(lobby,wood,s*10,2.72,-3-k*.79,.27,5.44,.25);
      box(lobby,lit,s*3.79,5.44,-8.6,.042,.04,15.5);
      cyl(lobby,stone,s*3.16,.266,-9.1,.344,.264,.532,36);
      cyl(lobby,0x463831,s*3.16,.532,-9.1,.327,.327,.016,36);
      ring(lobby,brass,s*3.16,.532,-9.1,.338,.014);
      tree(s*3.16,.536,-9.1,2.08,.78);
      shadow(scene,s*3.16,.008,-9.1,1.16,1.1,.61);
      plant(scene,4.1*s,0,-1,2.2);
      for(const z of [-6,-8]) {
        box(lobby,stone,5.8*s,.44,z,2.05,.6,1.35,.23);
        box(lobby,ivory,5.8*s,.92,z-.45,2.04,.6,.36,.16);
      }
    }
    box(lobby,mat(0xe7dfd4),0,5.69,-11,54,.4,22);
    for(let j=-28;j<=28;j++){
      box(lobby,wood,j*.37,5.451,-5.52,.348,.071,10.97);
    }
    for(const x of [-3.54,-2.94,2.94,3.54]){
      for(const z of [-6,-8.52,-11.02]){
        cyl(lobby,bronze,x,5.37,z,.069,.09,.09);
        cyl(lobby,lit,x,5.319,z,.059,.059,.014);
      }
    }
    box(lobby,bronze,0,2.75,-13,26,5.5,.4);
    box(lobby,ivory,0,2.75,-12.7,7.47,5.48,.35);
    for(let i=-3;i<=3;i++)box(lobby,stone,i*1.06,2.7,-12.52,.009,5.4,.007);
    for(const s of [-1,1]){
      box(lobby,lit,s*3.69,2.75,-12.49,.023,5.36,.065);
      box(lobby,ivory,s*3.625,2.75,-12.49,.091,5.4,.079);
    }
    box(lobby,bronze,0,.085,-12.48,7.47,.17,.064);
    marque(K,lobby,bronze,lit);
    label(scene,'明 境    M I N G J I N G',0,2.222,-12.47,4.25,.56,'#553516');
    box(lobby,jamb,.89,1.33,-10.03,.72,.41,.045,.019);
    box(lobby,bronze,.89,1.33,-10,.709,.398,.033,.016);
    box(lobby,brass,.89,1.31,-9.98,.079,.015,.007);
    box(lobby,bronze,.89,1.07,-10,.294,.013,.213,.006);
    box(lobby,bronze,.89,1.15,-9.98,.048,.18,.052);
    plant(scene,-1.52,1.05,-10.12,.62);
    box(lobby,stone,-.72,1.078,-9.98,.46,.054,.312);
    box(lobby,ivory,-.72,1.12,-9.98,.456,.044,.308).rotation.y=.12;
    fill(K,0,3.4,-7.8,0xffdfab,.89,7.4);
    for(const x of [-2.53,2.53])fill(K,x,3.18,-11.33,0xffd697,.88,5.3);
    shadow(scene,0,.015,-9.9,6.7,2.81,.54);
    shadow(scene,0,.014,-11.96,19,3.86,.34);
    for(const sign of [-1,1]){
      for(const z of [-7.76,-2.23])shadow(scene,sign*4.61,.009,z,2.12,2.12,.55);
      const seating=group(lobby,sign*5.79,0,-7);
      cyl(seating,bronze,0,.383,0,.34,.23,.71,40);
      cyl(seating,wood,0,.752,0,.498,.484,.052,56);
      plant(seating,.12,.782,0,.44);
      shadow(scene,sign*5.79,.018,-7,1.98,2.11,.51);
    }
    shadow(scene,0,.009,1.04,15,8,.44);
    tree(-10.4,0,21.8,12.4,1.08);
    tree(11.15,0,21.5,13.7,1.13);
    for(const s of [-1,1]){
      box(g,jamb,3.84*s,.012,18,.058,.022,36);
      box(g,brass,3.76*s,.014,18,.016,.024,36);
      for(const [x,z,h,r] of [[9.84,16.11,6.95,3.02],[10.43,10.1,7.36,3.54],[8.34,3.65,5.24,2.48],[17,-1.7,9,3.9],[13.9,6.62,6.3,2.65],[23,4.21,9,4.12]]){
        cyl(g,bronze,s*x,.043,z,r*.97,r*.97,.086,64);
        cyl(g,stone,s*x,.239,z,r,r,.31,64);
        cyl(g,ivory,s*x,.412,z,r+.034,r+.034,.073,64);
        cyl(g,0x34472b,s*x,.451,z,r*.948,r*.948,.016,64);
        ring(g,bronze,s*x,.45,z,r*.955,.018);
        shadow(scene,s*x,.021,z,2.8*r,2.8*r,.54);
        tree(s*x,.47,z,h,.95+.17*rnd());
        borderPlanting(g,s*x,z,r,Math.round(10000*rnd()));
      }
      for(let j=0;j<5;j++){
        const z=3+j*3;
        cyl(g,jamb,s*4.36,.28,z,.069,.079,.56);
        cyl(g,brass,s*4.36,.512,z,.072,.072,.013);
        cyl(g,lamp,s*4.36,.586,z,.058,.058,.079);
        cyl(g,jamb,s*4.36,.646,z,.074,.074,.055);
        shadow(scene,s*4.36,.017,z,.63,.5);
      }
    }
    // 阳光透过树枝的高亮由深度测试遮挡，镜头走进门厅时光斑自然退出画面。
    const sunlight=canvas(256,256,c=>{
      const gradient=c.createRadialGradient(128,128,0,128,128,127);
      for(const [r,a] of [[0,1],[.045,.98],[.083,.52],[.18,.23],[.48,.071],[1,0]])
        gradient.addColorStop(r,'rgba(255,200,110,'+a+')');
      c.fillStyle=gradient;c.fillRect(0,0,256,256);
    });
    const gleam=new T.Sprite(new T.SpriteMaterial({map:sunlight,color:new T.Color(1.69,1.24,.89),
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    gleam.position.set(13.04,12.03,12.43);
    gleam.scale.setScalar(8.75);scene.add(gleam);
    const founder=K.person(scene,-.49,0,28.55,{yaw:PI-.05,height:1.8,style:0,shirt:0x233143,pants:0x232931,pose:'walk'});
    K.merge(g); K.merge(lobby); K.merge(grove);
    // 一次性采集立面外的真实树阵。树木单独使用一个图层，避免拍到幕墙自身。
    const width=K.camera.aspect<.9?1024:2048;
    const target=new T.WebGLRenderTarget(width,Math.round(width*22/68));
    const capture=new T.OrthographicCamera(-34,34,22,0,.1,36);
    capture.position.set(0,0,1.02);capture.lookAt(0,0,10);capture.layers.set(2);
    grove.traverse(o=>o.layers.enable(2));
    for(const l of [K.hemi,K.sun])l.layers.enable(2);
    const renderer=K.renderer,prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    try{
      renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);
      renderer.render(scene,capture);
    }finally{
      renderer.setRenderTarget(prior);
      renderer.setClearAlpha(alpha);
    }
    glass.uniforms.trees.value=target.texture;
    glass.addEventListener('dispose',()=>target.dispose());
    // 立体枝叶按实际光向投到入口，场景存续期间只更新一次。
    K.renderer.shadowMap.enabled=true;
    K.sun.castShadow=true;
    const shade=K.sun.shadow;
    shade.mapSize.setScalar(K.camera.aspect<.9?1024:2048);
    Object.assign(shade.camera,{left:-18,right:18,top:16,bottom:-16,near:1,far:63});
    shade.camera.updateProjectionMatrix();
    shade.autoUpdate=false;shade.needsUpdate=true;shade.normalBias=.014;shade.bias=-.00011;
    floor.geometry.addEventListener('dispose',()=>shade.dispose());
    for(const part of [g,lobby,grove])part.traverse(o=>{
      if(!o.material?.isMeshStandardMaterial||o.material.transparent||o===floor)return;
      o.castShadow=true;
      o.receiveShadow=true;
    });
    return (p,t,aspect)=>{
      const narrow=clamp((1.3-aspect)/.86);
      const opening=ease((p-1.25)/.46);
      doors.forEach((d,i)=>d.position.x=(i?1:-1)*(.792+opening*1.61));
      // 视线从右肩旁掠过，人物始终在镜头横向安全距离之外。
      window.MJActing.walk(founder,founder,q=>[
        -.49+.12*narrow-.39*q,28.55-.43*narrow-1.16*q,PI+.20+.12*q
      ],3,p*1.8);
      founder.visible=p<.39;
      gleam.material.opacity=(1-ease(p*1.75))*(.84+.02*sin(t*.9));
      K.sun.intensity=1.68-1.29*opening;
      track(K,p*2,[
        [0,1.26+.29*narrow,30.68,0,6.35,0,52+narrow*14],
        [-.04,1.68,23.85,0,8.14,0,59+narrow*14],
        [0,1.64,11.7+narrow*2.1,0,10.79-narrow*1.31,0,75+narrow*10],
        [0,1.63,6.25,0,2.92,0,60+narrow*18],
        [0,1.56,-1.17+narrow*.92,0,2.56,-10,58+narrow*19]
      ],true);
      // 建筑移轴，用更宽的垂直取景容纳挑檐，保留前景透视。
      K.camera.projectionMatrix.elements[9]=(.335-.12*narrow)*(1-ease(p));
      K.camera.projectionMatrixInverse.copy(K.camera.projectionMatrix).invert();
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
    const {box,wood,mat,cyl}=K;
    const b=K.group(g,x,y,z);
    b.scale.setScalar(scale);
    // 评图桌与书架上的同一座双层沙盘。近看时，玻璃后能看到楼梯、家具和灯带。
    const card=mat(0xece7d9),metal=mat(0x393a37,{metalness:.47,roughness:.35});
    const pane=mat(0x94bfd5,{transparent:true,opacity:.22,depthWrite:false,roughness:.15,metalness:.27});
    const warm=mat(0xb88e57,{emissive:0x301709}), ivory=mat(0xf7f2db), glow=light(0xffda8a);
    const detailed=scale>.5;
    box(b,wood,0,.03,0,1.62,.06,.89,.012);
    box(b,metal,0,.062,0,1.57,.007,.84);
    box(b,card,0,.069,0,1.55,.011,.82);
    for(let i=0;i<4;i++)box(b,card,-.12,.08+i*.013,.36-i*.044,.34,.014,.058);
    for(let i=0;i<2;i++){
      const w=i?.81:1.16,h=i?.295:.342,base=i?.467:.12,mid=base+h/2;
      box(b,ivory,0,base-.02,-.036,w+.1,.039,.537);
      box(b,wood,0,base,-.055,w,.009,.478);
      box(b,warm,0,mid,-.278,w,h,.014);
      box(b,card,-w*.405,mid,-.042,.193,h,.481);
      box(b,card,0,base+h,-.03,w+.114,.027,.563);
      box(b,metal,0,base+h-.017,-.03,w+.07,.009,.537);
      box(b,glow,0,base+h-.024,.143,w-.072,.007,.005);
      box(b,pane,0,mid,.177,w,h,.003);
      box(b,pane,w*.5,mid,-.049,.003,h,.452);
      const units=i?5:7;
      for(let j=0;j<=units;j++)box(b,metal,w*(j/units-.5),mid,.178,.008,h,.013);
      for(let j=0;j<8;j++)box(b,wood,w*.5-.024-j*.034,mid,.201,.011,h,.043);
      for(let j=1;j<=3;j++)box(b,metal,w*.5,mid,.178-.15*j,.01,h,.01);
      if(!detailed)continue;
      for(let j=0;j<6;j++)box(b,metal,-w*.405,base+.02+.051*j,.2,.193,.0015,.003);
      box(b,ivory,.062,base+.037,-.13,.29,.065,.102);
      box(b,ivory,.062,base+.08,-.17,.29,.086,.028);
      for(let j=-1;j<=1;j++)box(b,card,.062+.094*j,base+.075,-.118,.091,.021,.077);
      cyl(b,wood,.054,base+.048,.036,.066,.066,.018);
      cyl(b,metal,.054,base+.021,.036,.012,.012,.043);
      cyl(b,metal,.054,base+h-.057,.036,.0015,.0015,.102);
      cyl(b,glow,.054,base+h-.112,.036,.015,.033,.019);
      if(!i){
        for(let j=0;j<13;j++)box(b,wood,-.357+.026*j,base+.013+j*.025,-.172,.029,.011,.105);
        line(K,b,metal,[-.36,base,-.17],[-.046,base+.307,-.17],.007);
        for(let j=0;j<6;j++)box(b,card,.32,.082,.396-.033*j,.41,.01,.029);
      }
    }
    if(detailed){
      box(b,metal,0,.783,-.026,.86,.007,.5);
      for(let j=0;j<15;j++)box(b,wood,.345+j*.016,.517,-.011,.01,.11,.422);
      for(let j=0;j<5;j++)box(b,metal,.582,.561,-.191+j*.095,.005,.19,.005);
      box(b,metal,.582,.657,-.001,.006,.006,.39);
    }
    // 微缩景观与门外是同一种榉树。庭院里保留排水边、种植池和玻璃栏板。
    const rnd=random(181);
    if(detailed){
      const gravel=mat(0x8e8977);
      for(let side of [-1,1]){
        const x=.675*side;
        box(b,gravel,x,.077,-.046,.172,.008,.618);
        box(b,metal,x+.088*side,.086,-.046,.004,.027,.62);
        box(b,metal,x,.086,-.353,.176,.027,.005);
        for(let i=0;i<9;i++){
          box(b,card,x,.087,.22-i*.063,.137,.011,.052);
        }
      }
      box(b,metal,0,.798,-.282,.882,.019,.008);
      box(b,metal,0,.798,.223,.882,.019,.008);
      for(let side of [-1,1]){
        box(b,metal,side*.44,.798,-.03,.01,.019,.514);
        box(b,metal,side*.516,.478,-.025,.161,.014,.456);
        box(b,pane,side*.516,.57,.214,.16,.17,.005);
        box(b,metal,side*.516,.657,.214,.161,.006,.007);
        box(b,pane,side*.587,.57,-.009,.004,.17,.45);
        box(b,wood,side*.585,.659,-.009,.012,.009,.459);
      }
      for(let i=0;i<11;i++){
        box(b,wood,.509,.491,-.235+i*.042,.14,.007,.038);
      }
      for(const i of [-1,1]){
        const x=.697*i,z=i>0?.282:.32;
        box(b,wood,x,.091,z,.15,.028,.131);
        box(b,gravel,x,.106,z,.14,.004,.122);
        if(window.MJFlora?.miniature){
          window.MJFlora.miniature(b,x,.108,z,i>0?.43:.55,i*1.22);
          K.shadow(b,x,.109,z,.145,.12,.48);
        }
      }
    }
    // 以细分三角叶片沿小径排布苔草，远景沙盘沿用简化支叶。
    const pos=[],colors=[],idx=[];
    function clump(x,y,z,h,tint) {
      for(let i=0;i<16;i++){
        const n=pos.length/3,a=i*2.4,dx=.005*cos(a),dz=.005*sin(a);
        const r=rnd()*5,top=y+h*(.48+rnd()*.55);
        pos.push(x-dz,y,z+dx,x+dz,y,z-dx,x+r*dx,top,z+r*dz);
        colors.push(.11,.13,.056,.12,.14,.05,.64*tint,.7*tint,.28*tint);
        idx.push(n,n+1,n+2);
      }
    }
    for(const side of [-1,1]){
      if(detailed)for(let j=0;j<29;j++)clump(side*(.62+rnd()*.11),.094,-.31+.48*rnd(),.03+.038*rnd(),rnd()*.55+.45);
      if(!detailed||!window.MJFlora?.miniature){
        for(let j=0;j<12;j++)clump(side*(.63+.104*rnd()),.075,.236*rnd(),.096+.13*rnd(),rnd()*.49+.51);
      }
    }
    const blades=new T.BufferGeometry();
    blades.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    blades.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    blades.setIndex(idx);blades.computeVertexNormals();
    mesh(b,blades,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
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
    // 人物的骨骼网格独立于家具。静止的与会者投到桌面和座椅，移动助手不留下冻结的影子。
    K.scene.traverse(node=>{
      if(node.isSkinnedMesh&&node.parent.userData.atDesk){
        node.receiveShadow=node.castShadow=true;
      }
    });
    g.traverse(o=>{
      if(!o.material?.isMeshStandardMaterial)return;
      o.receiveShadow=true;
      o.castShadow=o.geometry.type!=='PlaneGeometry';
    });
  }
  function room(K,mode) {
    const {box,group,wood,mat,scene,plant,shadow}=K;
    const g=group(scene),isLab=mode==='lab',isMeet=mode==='meet';
    const edge=mat(isLab?0x7391a6:0x68594d,{metalness:.21,roughness:.34});
    const led=light(isLab?0xa3f8ff:warm);
    const plaster=mat(isLab?0x3c546d:wall,{map:limestone(),roughness:.89});
    plaster.userData.scan='lime';
    g.userData.finish=plaster.map;
    if(!isLab){
      const weave=canvas(128,128,(c,w,h)=>{
        c.fillStyle='#eee9df';c.fillRect(0,0,w,h);
        for(let i=0;i<128;i+=3){
          c.fillStyle=i%2?'#5f625d61':'#81665051';c.fillRect(i,0,1,128);c.fillRect(0,i,128,1);
        }
      });
      weave.wrapS=weave.wrapT=T.RepeatWrapping;
      weave.repeat.set(3,3);
      g.userData.cloth=mat(0x838e89,{map:weave,roughness:.96});
      veneer(wood);
    }
    K.sky();
    K.hemi.color.setHex(isLab?0xb3ccff:0xe8efff);
    K.hemi.intensity=isLab?.42:.51;
    K.hemi.groundColor.setHex(isLab?0x99bad0:0xefcbac);
    if(!isLab){
      K.sun.color.setHex(0xffe7c5);
      // 在窗外放一层只向阴影缓冲写入的枝叶。桌椅与人共享太阳方向。
      const leaves=canvas(1024,512,c=>{
        const randomLeaf=random(615);
        c.fillStyle='white';
        for(let n=0;n<92;n++){
          const x=randomLeaf()*1024,y=randomLeaf()*512;
          for(let f=0;f<46;f++){
            const d=randomLeaf()*46,a=randomLeaf()*PI*2, l=2+randomLeaf()*6;
            c.beginPath();c.ellipse(x+cos(a)*d,y+sin(a)*d,l,l*.42,a,0,PI*2);c.fill();
          }
        }
      });
      const filter=new T.MeshBasicMaterial({map:leaves,alphaTest:.45,colorWrite:false,depthWrite:false,side:T.DoubleSide});
      const canopy=mesh(scene,new T.PlaneGeometry(18,8),filter,9.1,3.5,2);
      canopy.rotation.y=-PI/2;
      canopy.castShadow=true;
    }
    K.sun.position.set(16,6.32,4.2);
    K.sun.intensity=isLab?.28:.81;
    wood.color.setHex(0xd2c2b5);
    const paving=limestone(true);
    paving.repeat.set(3.5,3.1);
    const floor=mesh(g,new T.PlaneGeometry(18,16),mat(isLab?0x637f93:0xccc5bc,{
      map:paving,roughness:isLab?.28:.43,metalness:isLab?.26:.03
    }),0,0,1);
    floor.rotation.x=-PI/2;
    floor.material.userData.scan='slab';
    K.reflector={mesh:floor,height:0,strength:isLab?.54:.29};
    floor.geometry.addEventListener('dispose',()=>K.sun.shadow.dispose());
    box(scene,mat(isLab?0x304251:0xe6ddd3),0,4.24,1,18,.31,16);
    if(mode==='office'){
      // 转角窗直接连通庭院，枝叶与窗框投在同一片地面。
      box(g,plaster,-3.25,2,-6.85,11.5,4.1,.21);
      for(let j=0;j<=4;j++){
        const x=2.5+1.55*j;
        box(g,edge,x,2,-6.78,.068,4.15,.17);
        box(g,wood,x-.036,2,-6.71,.019,4.15,.051);
      }
      for(const y of [.21,3.28,3.98])box(g,edge,5.6,y,-6.78,6.2,.064,.158);
      box(g,wood,5.64,.12,-6.68,6.23,.22,.41);
      box(g,wood,2.38,2,-6.66,.25,4,.34);
      box(g,0x647643,8,-.09,-11,15,.14,8.5);
      const tree=orchard(K,g);
      for(const [x,z,h] of [[3.8,-10,5.5],[6,-12,4.2],[7.76,-9.8,6.8],[10.8,-12,5.6],[11,-7,4.2],[12,-3,6.5]])tree(x,-.58,z,h,1.08);
      for(let j=0;j<15;j++)borderPlanting(g,2.7+j*.57,-7.78-.4*sin(j*9),.67,312+j);
    }else box(g,isMeet?wood:plaster,0,2,-6.85,18,4.1,.21);
    box(g,plaster,-8.75,2,1,.29,4.1,16);
    for(let j=0;j<31;j++)box(g,isLab?edge:wood,-8.45,2,-6.5+j*.5,.31,4.1,.11);
    for(let j=0;j<11;j++)box(g,edge,8.71,2,-6.78+1.54*j,.14,4.2,.074);
    for(const y of [.12,3.75])box(g,edge,8.71,y,1,.18,.12,16);
    // 幕墙之外的庭院随实景镜头改变可视方向。顶层保留开阔的天空。
    if(K.garden?.image?.width&&mode!=='workshop'){
      const view=mesh(scene,new T.SphereGeometry(92,56,28),
        new T.MeshBasicMaterial({map:K.garden,side:T.BackSide,depthWrite:false}),0,-4,0);
      view.rotation.y=.85;view.renderOrder=-5;
    }else {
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
    }
    for(const v of [-1,1]){
      box(g,led,0,3.99,v*5.95,16,.037,.089);
      box(g,edge,0,.12,-6.69,17.8,.24,.067);
      for(let i=0;i<7;i++)box(g,isLab?edge:wood,v*(5+i*.53),3.96,1,.134,.26,15.9);
      box(g,led,3.96*v,4.014,1,.11,.035,15.94);
      if(!isLab) {
        for(const z of [-4.5,-1.5,1.5,4.5]){
          K.cyl(g,edge,v*3.52,4.071,z,.081,.081,.026,12);
          K.cyl(g,led,v*3.52,4.052,z,.056,.056,.016,12);
        }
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
    box(g,m,x,h-.038,z,w,.076,d,.023);
    box(g,0x363738,x,h-.09,z,w-.17,.038,d-.17);
    for(const a of [-1,1])box(g,0x4b4d4a,x+a*(w*.5-.19),h*.46,z,.083,h*.92,d*.77,.029);
    shadow(scene,x,.016,z,w*1.52,d*1.64,.43);
  }
  function worker(K,g,x,z,yaw,i,pose='work') {
    const {box,cyl,group,person,scene}=K;
    const seat=group(g,x,0,z);
    seat.rotation.y=yaw;
    cyl(seat,0x434849,0,.24,0,.053,.077,.42);
    cyl(seat,0x444443,0,.062,0,.235,.264,.05);
    box(seat,g.userData.cloth,0,.45,0,.52,.129,.49,.058);
    box(seat,g.userData.cloth,0,.729,-.209,.52,.62,.103,.05).rotation.x=-.14;
    const shirts=[0x986141,0xe7d7b5,0x32616f,0x8b9c8b,0xc49f5e,0x374963,0x8e5751,0xd9cccc];
    person(scene,x,0,z,{yaw,style:i%4,shirt:shirts[i%8],height:1.67+i%3*.052,seated:true,pose}).userData.atDesk=true;
    K.shadow(scene,x,.018,z,1.12,1.09,.36);
    return seat;
  }
  function monitor(K,g,map) {
    K.box(g,0x6a7276,0,.835,.781,.063,.22,.077);
    K.box(g,0x2a3239,0,1.11,.747,.716,.427,.064,.024);
    K.box(g,0x8e9797,0,.782,.486,.413,.027,.157,.01);
    picture(g,map,0,1.11,.709,.676,.383).rotation.y=PI;
  }
  // 挂绳沿领口、肩峰和衬衫表面走线，和手持物共用上身骨架。
  function badge(K,host,bandColor){
    const mount=host.userData.mount;
    const strap=K.mat(bandColor,{roughness:.84,side:T.DoubleSide});
    const metal=K.mat(0xc5b598,{roughness:.27,metalness:.81});
    for(const side of [-1,1]){
      const path=new T.CatmullRomCurve3([[.068,1.437,-.051],[.084,1.479,.008],[.09,1.467,.066],[.087,1.433,.084],
        [.083,1.395,.1],[.067,1.344,.132],[.044,1.295,.148],[.004,1.233,.155]].map(([x,y,z])=>new T.Vector3(x*side,y,z)));
      const ribbon=new T.PlaneGeometry(.011,1,1,40);
      const pos=ribbon.attributes.position;
      for(let i=0;i<=40;i++){
        const p=path.getPoint(i/40),t=path.getTangent(i/40);
        for(let j=0;j<2;j++){
          const w=.011*(j-.5);
          pos.setXYZ(i*2+j,p.x+w*Math.hypot(t.y,t.z),p.y+w*t.x,p.z);
        }
      }
      ribbon.computeVertexNormals();
      mesh(mount,ribbon,strap);
    }
    const zip=K.group(mount,0,1.228,.155);
    K.box(zip,metal,0,0,0,.021,.013,.006,.002);
    ring(zip,metal,0,-.013,0,.008,.0015).rotation.x=0;
    const card=canvas(320,200,c=>{
      c.fillStyle='#f9f4e7';c.fillRect(0,0,320,200);
      c.fillStyle='#323f3d';c.font='500 32px sans-serif';c.fillText('明境  MINGJING',30,74);
      c.fillStyle='#bb8f56';c.fillRect(30,98,69,6);
      c.fillStyle='#545957';c.font='23px sans-serif';c.fillText('访客接待',30,154);
    });
    K.box(zip,strap,0,-.05,0,.096,.062,.004,.002);
    picture(zip,card,0,-.05,.0023,.091,.057);
  }
  function design(K) {
    const {scene,box,mat,label,person,group,screen,wood}=K;
    const g=room(K,'office'), blueprint=plan();
    const ink=mat(0x212c32),paper=mat(0xfbead1),latte=mat(0xae7854),gold=mat(0xd9ac6b,{metalness:.46,roughness:.37});
    const rnd=random(657);
    wood.bumpMap=wood.map;wood.bumpScale=.003;
    K.sun.position.set(13,6.2,-11);
    K.sun.color.setHex(0xffdaa2);K.sun.intensity=1.24;
    // 桌下线槽和电缆延伸至屏幕后侧，书、图纸与色卡按各人工作内容分组。
    function station(x,z,k){
      const desk=group(g,x,.76,z);
      const sign=k%2?1:-1;
      box(desk,ink,0,-.17,-.281,1.515,.085,.133);
      const spine=new T.CatmullRomCurve3([[0,.393,-.009],[.14,.179,-.197],[.114,.021,-.548],[.03,-.141,-.569],[0,-.18,-.28]].map(v=>new T.Vector3(...v)));
      mesh(desk,new T.TubeGeometry(spine,22,.006,6),ink);
      box(desk,ink,.019,.011,.413,.374,.022,.153,.007);
      for(let i=0;i<13;i++)for(let j=0;j<4;j++)box(desk,0x565961,(i-6)*.026,.025,.365+j*.03,.023,.007,.026);
      K.sphere(desk,ink,.284,.021,.416,.034,.025,.052);
      if(k%3===0)model(K,desk,-.53*sign,0,-.117,.226);
      else {
        const swatches=group(desk,-.48*sign,0,-.223);
        for(let i=0;i<6;i++){
          const x=(i%3-1)*.115,z=.143*Math.floor(i/3);
          box(swatches,[wood,latte,ink,gold,paper,g.userData.cloth][i],x,.014,z,.105,.028,.135,.003);
        }
      }
      for(let j=0;j<2+k%4;j++){
        const volume=group(desk,sign*.519,.022+.042*j,-.207);volume.rotation.y=rnd()*.47-.24;
        box(volume,[latte,g.userData.cloth,ink][j%3],0,0,0,.27,.041,.354,.004);
        box(volume,paper,.004,0,.006,.265,.029,.348);
      }
      const print=group(desk,-sign*.493,.006,.286);print.rotation.y=rnd()*.56-.28;
      box(print,paper,0,0,0,.38,.008,.257);
      picture(print,blueprint,0,.005,0,.347,.213).rotation.x=-PI/2;
      K.cyl(desk,paper,sign*.479,.071,.18,.055,.047,.142);
      K.cyl(desk,ink,sign*.479,.143,.18,.046,.044,.003);
      for(let j=0;j<6;j++)line(K,desk,j%2?gold:ink,[sign*.479,.035,.18],[sign*.479+(rnd()-.5)*.127,.183+rnd()*.056,.18+(rnd()-.5)*.101],.006);
      if(k%4===0)K.plant(desk,.653,0,-.462,.469);
    }
    // 展墙下方陈列工作模型和材料册。
    const feature=group(g,-1.54,0,0);
    box(feature,wood,0,.361,-5.84,6.83,.698,.684,.024);
    for(let i=0;i<10;i++)box(feature,latte,-3.055+i*.679,.364,-5.488,.671,.635,.032,.008);
    box(feature,ink,0,.726,-5.84,6.84,.041,.716,.016);
    for(const s of [-1,1]){
      model(K,feature,s*1.47,.749,-5.83,.566);
      K.plant(feature,2.86*s,.749,-5.83,.68);
      for(let j=0;j<12;j++)box(feature,[ink,paper,g.userData.cloth,latte][j%4],s*(.29+j*.053),.886,-5.74,.049,.26+rnd()*.062,.25);
      for(const z of [-2.58,.05,2.68]){
        table(K,g,s*3.31,z,3.26,1.1);
        for(const j of [-1,1]){
          const i=(z+3)*2|0;
          station(s*3.31+j*.779,z,i+(s+1)*2+(j+1)/2);
          const workerGroup=worker(K,g,s*3.31+j*.779,z+.79,PI+.062*sin(i*7+j+s),i+(j+s+3));
          monitor(K,workerGroup,j>0?screen:blueprint);
        }
      }
      if(s<0)for(let i=0;i<10;i++)box(g,wood,-5.43-i*.337,2,-6.53,.136,4,.24);
    }
    box(feature,mat(0xf1e1ce,{map:g.userData.finish}),0,2,-6.43,7.52,3.67,.18,.065);
    // 窗边一列材料书和样板，立面止于标语外侧。
    const shelf=group(g,1.807,0,-6.1),bookLamp=light(0xffdf9a);
    const titles=[ink,latte,paper,wood,g.userData.cloth],placeBook=random(190);
    for(const x of [-.425,.425])box(shelf,wood,x,2.304,0,.036,3.128,.418);
    box(shelf,wood,0,2.304,-.193,.862,3.128,.045);
    for(let row=0;row<7;row++){
      const y=.798+.493*row;
      box(shelf,wood,0,y,0,.83,.029,.424);
      box(shelf,bookLamp,0,y-.021,.142,.79,.007,.013);
      if(row===6)continue;
      if(row===3){K.plant(shelf,-.08,y+.018,.015,.394);continue}
      let x=row%2?-.348:-.093;
      for(let i=0;i<(row%2?9:7);i++){
        const w=.037+placeBook()*.038,h=.227+.129*placeBook(),z=placeBook()*.028;
        box(shelf,titles[(i+row)%5],x+w*.5,y+.016+h*.5,z,w,h,.266);
        box(shelf,gold,x+w*.5,y+.061,z+.134,w-.009,.008,.003);
        x+=w+.003;
      }
      if(row%2===0)for(let i=0;i<3;i++){
        const book=box(shelf,titles[(row+i+2)%5],-.248,y+.038+i*.046,.016,.258,.042,.252);
        book.rotation.y=placeBook()*.17;
      }
    }
    const motto=label(scene,'让好创意，走进日常。',-1.54,2.12,-6.299,5.59,.73,'#493526');
    const caption=label(scene,'M I N G J I N G    /    D E S I G N',-1.54,2.77,-6.298,2.68,.22,'#725736');
    fill(K,0,3.24,-5.04,0xffefd4,.56,4.7);
    const boards=group(g,-6.11,0,-4.21);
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
    const host=person(guide,0,0,0,{pose:'hold',shirt:0xf6edd6,style:2});
    badge(K,host,0x244b43);
    const tab=group(host.userData.hands,0,1.18,.39);
    K.hotspot=group(guide,.078,1.153,.393);
    tab.rotation.x=-.13;
    box(tab,gold,0,0,0,.388,.271,.016,.007);
    box(tab,ink,0,0,.007,.386,.269,.007,.003);
    picture(tab,screen,0,0,.011,.36,.24);
    K.sphere(tab,0x465060,0,.127,.011,.003,.003,.001);
    for(const x of [-.144,-.109])box(tab,gold,x,.136,0,.024,.003,.006,.001);
    const head=host.children.filter(node=>node.isBone)[2];
    K.subject=head;
    fill(K,-.018,2.18,2.08,0xffebd2,.82,3.17);
    fill(K,1.29,2.25,-.47,0xffcf82,1.82,3.65);
    lightRoom(K,g);
    return (p,t,aspect)=>{
      const narrow=clamp((1.4-aspect)/.94);
      const a=ease(p),b=ease((p-1)*1.63);
      // 平板特写时淡出后墙文字，避免近景人物把文字切成两半。
      caption.material.opacity=motto.material.opacity=ease((Math.abs(p-1)-.13)/.52);
      window.MJActing.guide(host,guide,p,t,false);
      guide.visible=p<1.64;
      K.portrait=a*(1-b);
      track(K,p,[
        [1.25-1.11*narrow,1.64,6.41,-.87+.5*narrow,1.42,-1.7,54+15*narrow],
        [-.72,1.545,1.95+.14*narrow,.095+.141*narrow,1.349-.054*narrow,.6,36+11*narrow],
        [-1.54,1.78,-.94+2.07*narrow,-1.54+.26*narrow,2,-6.3,49+40*narrow],
        [-1.54,1.67,-2.67,-6.11,1.77,-4.21-.24*narrow,55+43*narrow]
      ]);
      if(p>.59&&p<1.37)return tab;
    };
  }
  function tech(K){
    const {scene,group,box,cyl,sphere,mat,label,person}=K;
    const g=room(K,'lab');
    const alloy=mat(0xbccedc,{roughness:.29,metalness:.21}),black=mat(0x172432);
    const visor=mat(0x141e2e,{roughness:.095,metalness:.8,envMapIntensity:1.85});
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
    const arms=[],steel=mat(0x678094,{metalness:.49,roughness:.33});
    // 用带关节、供电软管与定位镜头的扫描台代替装饰性悬浮球。
    for(const s of [-1,1]){
      const rack=group(g,s*4.93,0,-6.1);
      box(rack,black,0,1.93,0,2.19,3.85,.864,.08);
      for(let j=0;j<21;j++){
        box(rack,steel,0,.21+j*.167,.456,1.94,.136,.061);
        for(let u=0;u<9;u++)box(rack,black,-.823+u*.142,.21+j*.167,.491,.092,.079,.009);
        for(let u=0;u<4;u++)box(rack,(j+u)%4?glow:white,.735+.051*u,.211+j*.167,.49,.017,.041,.018);
      }
      for(const z of [-3.77,.19,3.67]){
        const x=s*3.68,base=group(g,x,0,z);
        box(base,black,0,.425,0,1.87,.83,1.83,.068);
        box(base,steel,0,.88,0,2.04,.099,1.994,.033);
        box(base,glow,0,.805,0,1.89,.017,1.847);
        for(let j=0;j<17;j++)box(base,steel,-.756+.091*j,.421,.918,.016,.503,.016);
        cyl(base,black,-s*.295,.965,0,.492,.498,.076,48);
        ring(base,glow,-s*.295,1.004,0,.452,.008);
        const head=group(scene,x+s*.542,.938,z);
        cyl(head,steel,0,.14,0,.191,.223,.25);
        const joints=[[0,.254,0],[s*.16,.835,.013],[-s*.637,.957,.027],[-s*.816,.666,0]];
        for(let j=0;j<joints.length;j++){
          const [a,h,d]=joints[j],r=.137-.019*j;
          cyl(head,black,a,h,d,r,r,.249,28).rotation.x=PI/2;
          for(const q of [-1,1]){
            cyl(head,alloy,a,h,d+q*.132,r*.79,r*.79,.047,24).rotation.x=PI/2;
            cyl(head,steel,a,h,d+q*.157,r*.49,r*.49,.015,24).rotation.x=PI/2;
          }
          if(j>0)line(K,head,alloy,joints[j-1],joints[j],r*.95,r*.86);
        }
        const cable=new T.CatmullRomCurve3(joints.map(([a,h,d])=>new T.Vector3(a,h+.14,d+.101)));
        mesh(head,new T.TubeGeometry(cable,37,.018,8),black);
        cyl(head,visor,-s*.816,.574,0,.066,.075,.135);
        cyl(head,glow,-s*.816,.501,0,.058,.058,.013);
        K.merge(head);
        arms.push(head);
        const test=group(g,x-s*.294,1.127,z);
        test.rotation.y=z*s*.39;
        if(z<0){
          cyl(test,alloy,0,.095,0,.11,.11,.431,32);
          for(let j=0;j<6;j++)ring(test,steel,0,.091+.033*j,0,.112,.009);
        }else{
          box(test,alloy,0,0,0,.466,.213,.245,.082);
          box(test,visor,0,.016,.085,.45,.171,.174,.077);
          for(const q of [-1,1])sphere(test,steel,q*.153,0,.169,.025,.025,.014);
        }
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
    const host=person(guide,0,0,0,{pose:'hold',shirt:0x617388,style:3,prop:'headset'});
    badge(K,host,0x213347);
    const headset=group(host.userData.hands,0,1.2,.405);
    // 贴脸一侧是软垫，前侧是分层曲面玻璃。中间底边跟随鼻梁抬高。
    function shell(material,width,h,depth,z){
      const geo=new T.SphereGeometry(1,88,48);
      const points=geo.attributes.position;
      const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.61);
      for(let i=0;i<points.count;i++){
        const u=round(points.getX(i)),v=round(points.getY(i));
        const bridge=Math.exp(-u*u*18)*Math.max(0,-v)*.018;
        points.setXYZ(i,u*width,h*v+bridge,z+depth*round(points.getZ(i))-.038*u*u);
      }
      geo.computeVertexNormals();
      mesh(headset,geo,material);
    }
    const felt=mat(0x242527,{roughness:.92});
    shell(felt,.116,.061,.031,-.011);
    shell(alloy,.124,.059,.029,.021);
    shell(black,.122,.057,.029,.027);
    shell(visor,.12,.055,.03,.03);
    // 弧形顶带沿头部曲率接回后枕，内外衬独立受光。
    const arch=new T.CatmullRomCurve3([[0,.045,-.012],[0,.106,-.077],[0,.099,-.167],[0,.015,-.22]].map(v=>new T.Vector3(...v)));
    const strap=new T.TubeGeometry(arch,36,.004,16);
    strap.scale(4.3,1,1);
    mesh(headset,strap,felt);
    const headband=ring(headset,felt,0,.015,-.109,.107,.012);
    headband.scale.set(1.04,1.13,.53);
    for(const side of [-1,1]){
      const grip=group(headset,.119*side,0,-.021);
      box(grip,alloy,0,0,0,.022,.047,.072,.01);
      box(grip,black,side*.006,0,-.023,.015,.038,.08,.007);
      const inset=group(headset,side*.086,-.006,.033);
      inset.rotation.y=side*.664;
      for(const [x,y,r] of [[0,.013,.008],[.001,-.01,.005]]){
        K.sphere(inset,black,x,y,0,r,r,.004);
        ring(inset,alloy,x,y,.001,r,.0008).rotation.x=0;
        K.sphere(inset,white,x-.002,y+.002,.003,r*.18,r*.15,.001);
      }
      for(let i=0;i<14;i++)box(headset,black,side*(.021+i*.004),.058,.019-i*.001,.0017,.001,.008);
    }
    box(headset,glow,0,.039,.056,.031,.0012,.001);
    K.hotspot=group(guide,-.094,1.17,.396);
    headset.rotation.x=-.193;
    const head=host.children.filter(node=>node.isBone)[2];
    K.subject=head;
    cyl(g,steel,0,.015,2.281,1.274,1.29,.031,72);
    ring(g,glow,0,.034,2.281,1.193,.009);
    K.sun.position.set(16,4.26,-3.52);K.sun.intensity=.64;
    fill(K,1.31,2.24,1.25,0xffdbbb,.62,3.1);
    fill(K,-1.05,1.95,-.23,0x5edaff,1.43,3.92);
    lightRoom(K,g);
    return(p,t,aspect)=>{
      const n=clamp((1.37-aspect)/.94);
      const a=ease(p);
      window.MJActing.guide(host,guide,p,t,true);
      K.portrait=a;
      arms.forEach((arm,i)=>{arm.rotation.y=.39*sin(t*.86+i*2.8)});
      track(K,p,[
        [.64,1.72,6.87,-.48,1.59,-2.41,62+n*12],
        [.62,1.549,1.826+.14*n,-.091+.126*n,1.37-.056*n,.24,34+n*13]
      ]);
      if(p>.54)return headset;
    };
  }
  function creative(K) {
    const {scene,group,box,mat,sphere,cyl,label,shadow,wood,person,plant,sun,hemi}=K;
    const g=group(scene),outdoors=group(scene),rnd=random(8715),tau=PI*2;
    const brass=mat(0xc09254,{roughness:.32,metalness:.46});
    const black=mat(0x242829,{roughness:.51,metalness:.22}),walnut=mat(0x75503a),led=light(0xffe5b0);
    const stone=limestone(),plaster=mat(0xffeede,{map:stone,bumpMap:stone,bumpScale:.008});
    veneer(wood);
    wood.map.repeat.set(2,1);wood.map.wrapS=T.MirroredRepeatWrapping;
    wood.bumpMap=wood.map;wood.bumpScale=.0035;wood.roughness=.42;
    wood.color.setHex(0xc1a18a);
    walnut.map=wood.map;
    // 东南面的转角幕墙。窗外有近树、庭院和远处楼群三道不同的视差。
    const sky=K.sky();
    sky.material.fragmentShader=sky.material.fragmentShader.replace('-.64,.33,-.68','1.,.225,-.68');
    scene.fog=new T.FogExp2(0xfce3c3,.025);
    const grove=orchard(K,outdoors);
    for(let j=0;j<11;j++)grove(10+rnd()*8,-10,-28+3.27*j,8.9+rnd()*3.59,.77);
    // 街对面各栋楼的百叶、阳台和挑檐错开。窗洞按朝向和楼层变化。
    const windows=canvas(512,1024,(c,w,h)=>{
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#8297a5');sky.addColorStop(.41,'#e1d2b9');sky.addColorStop(.83,'#606770');
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      for(let j=0;j<16;j++)for(let i=0;i<16;i++){
        c.fillStyle=rnd()<.14?'#fffed365':'rgba(27,39,49,'+rnd()*.7+')';
        c.fillRect(i*32,j*64,31,56);
        c.fillStyle='#242832';c.fillRect(i*32,j*64,2,61);c.fillRect(i*32,j*64+5,32,3);
        c.fillStyle='#ecd3a7';c.fillRect(i*32,j*64+56,32,4);
      }
    });
    const curtainWall=mat(0xccccd9,{map:windows,metalness:.26,roughness:.39});
    for(let j=0;j<15;j++){
      const h=rnd()*13-2,x=21+rnd()*21,z=12-j*6.47;
      box(outdoors,curtainWall,x,h-11,z,6.2,22,6.3);
      box(outdoors,0x77746e,x,h+.46,z,4,.95,3.1);
      for(let k=0;k<12;k++){
        box(outdoors,0x9a9d98,x,h-1.375*k,z,6.53,.062,6.55);
        if(j%3===1)box(outdoors,0x606660,x-3.18,h-9,z-3+.54*k,.21,18,.056);
      }
    }
    // 玻璃栏杆外缘与花槽形成近景，经过窗边时随镜头产生视差。
    box(outdoors,plaster,7.6,-.26,.41,3.55,.34,13.56);
    for(let j=0;j<5;j++){
      const z=5.03-j*2.67;
      box(outdoors,black,8.81,.097,z,.55,.377,2.63);
      box(outdoors,brass,8.81,.278,z,.568,.032,2.65);
      for(let k=0;k<5;k++)grove(8.81,.29,z+k*.49-1,1+rnd()*.73,.76);
    }
    K.merge(outdoors);
    const tile=limestone(true);
    tile.repeat.set(2,2);
    const floor=mesh(g,new T.PlaneGeometry(12,14),mat(0xbab0a1,{map:tile,bumpMap:tile,bumpScale:.009}),0,0,1);
    floor.geometry.addEventListener('dispose',()=>sun.shadow.dispose());
    floor.rotation.x=-PI/2;
    box(scene,plaster,0,4.16,1,12,.3,14);
    box(g,walnut,-5.85,2,1,.31,4,14);
    // 木肋、黄铜压条与深色隔音板围合展墙，前景能看见各层收口。
    box(g,walnut,0,2,-6,12,4,.15);
    for(let j=0;j<30;j++){
      box(g,wood,2.02+j*.133,2,-5.88,.079,4,.14,.008);
      box(g,wood,-5.64,2,-5.7+j*.41,.21,4,.091,.01);
    }
    const felt=canvas(256,256,c=>{
      c.fillStyle='#d9d5ca';c.fillRect(0,0,256,256);
      for(let j=0;j<256;j++){
        c.fillStyle='rgba(57,45,33,'+rnd()*.27+')';c.fillRect(0,j,256,1);c.fillRect(j,0,1,256);
      }
    });
    felt.wrapS=felt.wrapT=T.RepeatWrapping;felt.repeat.set(5,4);
    const cloth=mat(0x28524d,{map:felt,roughness:.98});
    box(g,cloth,-.75,2.02,-5.79,5.56,3.78,.25,.035);
    label(scene,'明 境 创 意',-.5,2.41,-5.637,2.05,.43, '#ffe9be');
    box(g,brass,-.5,1.96,-5.635,.82,.013,.018);
    for(const x of [-3.52,2.02])box(g,brass,x,2.02,-5.63,.021,3.76,.02);
    box(g,wood,-.75,.45,-5.37,5.56,.88,.54,.02);
    for(let j=0;j<8;j++)box(g,walnut,-3.18+j*.696,.45,-5.085,.681,.79,.05,.008);
    for(let i=0;i<6;i++){
      const y=.32+.536*i;
      box(g,wood,-4.604,y,-5.633,2.04,.043,.55);
      box(g,led,-4.604,y-.026,-5.43,1.99,.011,.02);
      for(let j=0;j<24;j++){
        if((j+3*i)%23<6)continue;
        const h=.22+rnd()*.17;
        box(g,[0x59483c,0xb69272,0xe6d2ab,0x284543,0x754134][Math.floor(5*rnd())],-5.54+j*.08,y+.023+h/2,-5.536+rnd()*.068,.074,h,.29);
      }
    }
    for(let j=0;j<10;j++){
      const z=-6+j*1.5;
      box(g,black,5.81,2,z,.148,4.03,.061);
      box(g,brass,5.727,2,z,.01,4.03,.027);
    }
    for(const h of [.14,3.42,3.93])box(g,black,5.8,h,1,.164,.088,14);
    // 百叶的实际投影来自窗侧的三维叶片。留出几扇完全打开的透景窗。
    for(let j=0;j<9;j++){
      const z=-5.25+j*1.5, count=[13,9,14,13,5,12,11,12,7][j];
      for(let i=0;i<count;i++){
        const slat=box(g,walnut,5.66,3.834-i*.139,z,.122,.017,1.46);
        slat.rotation.z=-.17-.054*cos(j*1.7);
      }
      for(const s of [-.461,.461])line(K,g,walnut,[5.61,3.9,z+s],[5.61,3.965-.139*count,z+s],.003);
    }
    // 以窗框为起点、沿阳光入射方向布置散射带，深度测试遮住前景内的光。
    const beams=new T.BufferGeometry(),shaft=[],uv=[];
    for(let i=0;i<7;i++){
      const z=-5.24+i*1.5;
      for(const [f,h] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
        shaft.push(5.56-9*f,1.97-2.14*f+1.46*h,z+5.97*f);
        uv.push(f,h);
      }
    }
    beams.setAttribute('position',new T.Float32BufferAttribute(shaft,3));
    beams.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    mesh(scene,beams,new T.ShaderMaterial({
      blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,
      vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 tex;
        void main(){
          float v=tex.y, stripe=.76+.24*cos(v*66.);
          float power=.044*stripe*sin(3.14159*v)*pow(1.-tex.x,1.64);
          gl_FragColor=vec4(1.,.65,.3,power);
        }`
    }));
    const air=[];
    for(let i=0;i<870;i++){
      const x=7*rnd()-1.8;
      air.push(x,.93+.231*x+rnd()*1.5,rnd()*7-4);
    }
    const grains=new T.BufferGeometry();
    grains.setAttribute('position',new T.Float32BufferAttribute(air,3));
    const motes=new T.Points(grains,new T.PointsMaterial({size:.009,color:0xffdfa1,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.4}));
    scene.add(motes);
    for(let i=0;i<40;i++)box(g,walnut,-5.68+.283*i,3.926,1,.084,.159,14);
    for(const side of [-1,1]){
      const x=side*1.19;
      for(const z of [-3.54,2.76])line(K,g,black,[x,3.19,z],[x,4,z],.006);
      box(g,black,x,3.18,-.39,.09,.085,6.53,.009);
      box(g,led,x,3.135,-.39,.067,.012,6.48);
      box(g,led,x,3.159,-.39,.091,.008,6.48);
    }
    // 软木板上夹着分镜、景别测试和便笺。每张卡片均为独立纸面。
    const ivoryCard=mat(0xf1e7d3),sticker=mat(0xdfa858);
    const drafts=Array.from({length:6},(_,k)=>canvas(448,246,(c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      const pal=['#e79364','#99b1b4','#e1ba8e','#bcbbb7','#f6be68','#627e91'];
      gradient.addColorStop(0,pal[k]); gradient.addColorStop(.58,'#fff0ce');gradient.addColorStop(1,'#415e69');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
      c.fillStyle='#fff2dc';c.beginPath();c.arc(99+46*k,79+16*sin(k),34,0,tau);c.fill();
      for(let u=0;u<3;u++){
        const y=89+u*25;
        c.fillStyle=['#94785777','#59483777','#2b394888'][u];
        c.beginPath();c.moveTo(0,156);
        for(let i=0;i<=w;i+=4)c.lineTo(i,y+19*sin(i*.027+3*u+2*k)+16*cos(i*.052+u+k)+rnd()*5);
        c.lineTo(w,158);c.fill();
      }
      c.fillStyle='#29323c';
      const x=243+94*cos(k*3.6);
      c.beginPath();c.moveTo(x,77);c.lineTo(x,172);c.lineTo(x-65,172);c.fill();
      c.beginPath();c.moveTo(x+6,96);c.lineTo(x+6,172);c.lineTo(x+41,172);c.fill();
      c.fillRect(x-68,176,113,10);
      for(let i=0;i<217;i++){
        c.fillStyle=i%2?'#ffebc0a1':'#33354377';c.fillRect(w*rnd(),161+83*rnd(),5+31*rnd(),1.4);
      }
    }));
    const board=group(g,4.046,2.093,-5.683);
    box(board,brass,0,0,0,3.24,1.96,.075,.03);
    box(board,mat(0x6b5241,{map:stone}),0,0,.043,3.18,1.9,.031);
    for(let i=0;i<12;i++){
      const pinup=group(board,(i%4-1.5)*.734,.59-.597*Math.floor(i/4),.067);
      pinup.rotation.z=(rnd()-.5)*.15;
      box(pinup,ivoryCard,0,0,0,.65,.469,.008);
      if((i+Math.floor(i/4))%2){
        const frame=drafts[Math.floor(i/2)];
        mesh(pinup,new T.PlaneGeometry(.597,.32),mat(0xfff9f1,{map:frame,emissiveMap:frame,emissive:0x776454}),0,.043,.005);
      }else{
        box(pinup,black,-.076,.145,.007,.396,.027,.001);
        for(let j=0;j<7;j++){
          const w=.28+rnd()*.25;
          box(pinup,walnut,-.275+w*.5,.097-j*.032,.007,w,.012,.001);
        }
      }
      for(let j=0;j<2;j++)box(pinup,walnut,-.15,-.155-j*.034,.006,.213+.064*rnd(),.008,.001);
      cyl(pinup,brass,0,.206,.015,.013,.013,.021).rotation.x=PI*.5;
      if(i%4===1)box(pinup,sticker,.246,-.186,.014,.185,.171,.005).rotation.z=.104;
    }
    plant(g,-3.56,0,-4.29,1.89);plant(g,4.75,0,-4.28,1.64);plant(g,5.08,0,2.4,1.6);
    const library=group(g,-2.22,.91,-5.36);
    for(let j=0;j<6;j++){
      box(library,j%2?ivoryCard:black,0,.037+j*.058,0,.49,.057,.32,.011).rotation.y=.08*cos(j*5);
    }
    const recorder=group(g,1.23,.89,-5.37);
    box(recorder,black,0,.1,0,.78,.216,.363,.032);
    for(let j=0;j<16;j++)box(recorder,walnut,-.318+.028*j,.109,.187,.009,.144,.007);
    for(let j=0;j<3;j++)cyl(recorder,brass,.164+j*.074,.103,.193,.028,.028,.022).rotation.x=PI/2;
    const rug=mat(0x746961,{map:felt});
    box(g,rug,0,.011,-.33,5.2,.023,9.32);
    const dark=mat(0x42332c,{roughness:.61}),saddle=mat(0x905433,{roughness:.58});
    // 两张拼合的倒圆木板，底部退缝比桌面薄，桌边嵌一根小压条。
    box(g,dark,0,.675,-.33,1.865,.082,6.44,.04);
    box(g,brass,0,.719,-.33,1.89,.009,6.45);
    const skirt=group(g,0,.752,-.33);
    skirt.rotation.y=PI/2;
    const deskWood=wood.clone();
    deskWood.roughness=.51;
    const desktop=box(skirt,deskWood,0,0,0,6.53,.063,1.98,.027);
    K.reflector={mesh:desktop,height:.7835,strength:.21};
    for(const z of [-2.95,-.33,2.29]){
      box(g,walnut,0,.35,z,1.41,.69,.168,.063);
      box(g,brass,0,.064,z,1.33,.081,.145);
      box(g,brass,0,.785,z,.142,.008,.31,.004);
      box(g,black,0,.79,z,.118,.006,.052);
    }
    shadow(scene,0,.028,-.33,3.9,9,.7);
    const paper=mat(0xeee8d9),ceramic=mat(0xf6f1e6,{roughness:.23}),sketch=plan();
    const printed=mat(0xeee8dd,{map:sketch});
    const script=mat(0xeddbc7,{map:canvas(768,488,(c,w,h)=>{
      c.fillStyle='#f3e7d6';c.fillRect(0,0,w,h);
      c.fillStyle='#382720';c.font='bold 24px serif';c.fillText('分镜手稿    /    渡口',38,39);
      c.fillRect(34,57,692,2);
      for(let i=0;i<6;i++){
        const x=36+i%3*236,y=76+200*Math.floor(i/3);
        c.drawImage(drafts[i].image,x,y,218,121);
        c.font='bold 20px serif';c.fillText('0'+(1+i),x,y+149);
        for(let j=0;j<3;j++)c.fillRect(x+40,y+136+9*j,96+rnd()*68,3);
      }
    })});
    const heads=[],ideas=[];
    const clothes=[0x456757,0x774129,0xd3b283,0x3a4352,0x695243,0xc4c6b9];
    const skin=[0xe1d4cf,0x936442,0xd0ae95,0xc6957a,0xdaceb6,0xcbbbb1];
    const props=['explain','work','work','explain','idle','work'];
    const laptop=canvas(512,320,c=>{
      c.fillStyle='#1c2427';c.fillRect(0,0,512,320);
      c.drawImage(sketch.image,92,29,344,204);
      for(let i=0;i<77;i++){
        c.fillStyle=i%8?'#a0a4a4':'#dfae70';
        c.fillRect(13,23+i*4,13+rnd()*53,2);
        c.fillRect(450,23+i*4,rnd()*52,2);
        c.fillRect(80+4.6*i,252,3,15+rnd()*40);
      }
    });
    const laptopImage=new T.MeshBasicMaterial({map:laptop});
    const coffee=mat(0x43291d,{roughness:.13});
    for(let k=0;k<6;k++){
      const side=k%2?-1:1,z=1.66-Math.floor(k/2)*1.96+(k%2?.087:0);
      const yaw=-side*PI*.5+[.18,.12,-.18,.13,.33,-.32][k];
      const chair=group(g,1.31*side,0,z);chair.rotation.y=yaw;
      const leather=k%3?saddle:dark;
      box(chair,leather,0,.438,0,.562,.109,.562,.052);
      box(chair,leather,0,.707,-.263,.558,.54,.102,.051).rotation.x=-.19;
      for(const s of [-1,1]){
        line(K,chair,brass,[s*.27,.376,-.212],[s*.27,.66,-.226],.012);
        line(K,chair,brass,[s*.27,.66,-.226],[s*.27,.66,.123],.012);
        box(chair,leather,.27*s,.672,0,.044,.039,.385,.019);
      }
      cyl(chair,black,0,.253,0,.048,.034,.31);
      for(let i=0;i<5;i++){
        const leg=group(chair);leg.rotation.y=tau*i/5;
        line(K,leg,black,[0,.141,0],[0,.096,.29],.023);
        cyl(leg,black,0,.065,.298,.041,.041,.047,12).rotation.z=PI/2;
      }
      shadow(scene,1.31*side,.029,z,1.3,1.2,.52);
      // 手势在双臂可及范围内求解，手腕和手掌随动作连贯移动。
      const hand=k===0||k===3||k===2?[side*.91,1.054,z+side*.243]:null;
      const page=k===0||k===3||k===5?[side*.829,.867,z-side*.128]:null;
      const a=person(scene,1.31*side,0,z,{handRight:hand,handLeft:page,style:[2,0,1,3,0,2][k],shirt:clothes[k],skin:skin[k],
        hair:[0x3c2119,0x251612,0x131315,0x41211b,0x695947,0x151109][k],pose:props[k],yaw,seated:true,height:[1.7,1.79,1.74,1.61,1.84,1.66][k]});
      a.userData.atDesk=true;
      const bones=a.children.filter(node=>node.isBone);
      if(bones.length)heads.push({a,hand,page,head:bones[2],rest:bones[2].rotation.clone(),k,z,side,yaw});
      a.userData.discussion={lean:0,turn:0,tilt:0};
      const place=group(g,.661*side,.785,z);
      place.rotation.y=-yaw+PI+.11*cos(k*.7);
      shadow(scene,.67*side,.786,z,.83,.73,.61);
      // 平面设计稿、样书、铅笔和错开的咖啡杯。
      if(k===1||k===4){
        box(place,black,0,.011,0,.367,.019,.26,.009);
        const display=group(place,0,.018,-.122);display.rotation.x=-.27;
        box(display,black,0,.112,0,.369,.232,.011,.005);
        mesh(display,new T.PlaneGeometry(.355,.215),laptopImage,0,.113,.007);
        for(let i=0;i<11;i++)for(let j=0;j<4;j++)box(place,dark,i*.029-.145,.022,-.09+j*.029,.025,.005,.025);
      }else{
        box(place,k===2?saddle:cloth,0,.018,0,.407,.033,.268,.007);
        box(place,paper,0,.036,0,.392,.008,.256);
        mesh(place,new T.PlaneGeometry(.39,.245),k%2?printed:script,0,.041,0).rotation.x=-PI/2;
        line(K,place,black,[.006,.048,.097],[.152,.048,.072],.006);
        line(K,place,brass,[-.018,.048,.101],[.006,.048,.097],.001,.006);
      }
      if(k!==2&&k!==5){
        const mug=group(place,.327,.008,.033*sin(k));
        cyl(mug,k===3?dark:ceramic,0,.058,0,.046,.041,.116);
        cyl(mug,coffee,0,.1165,0,.043,.043,.002);
        ring(mug,k===3?dark:ceramic,.043,.059,0,.034,.006).rotation.x=0;
        cyl(mug,walnut,0,-.003,0,.07,.069,.009);
      }
      for(let j=0;j<3;j++){
        const sheet=group(place,-.331,.003+j*.003,.023*j);
        sheet.rotation.y=.2*sin(j+k);
        box(sheet,paper,0,0,0,.216,.002,.304);
        mesh(sheet,new T.PlaneGeometry(.192,.24),k%3?script:printed,0,.0016,0).rotation.x=-PI/2;
      }
    }
    // 长桌上的相机、样书和咖啡壶。
    const gear=group(g,.443,.786,2.56);
    gear.rotation.y=-.4;
    box(gear,black,0,.058,0,.168,.106,.076,.018);
    box(gear,dark,-.064,.061,.035,.047,.107,.042,.012);
    box(gear,black,.008,.114,0,.071,.028,.069,.011);
    const lens=mat(0x152430,{metalness:.62,roughness:.11});
    for(const x of [-.047,.062]){
      cyl(gear,black,x,.115,0,.016,.016,.019);
      cyl(gear,brass,x,.125,0,.014,.014,.003);
    }
    cyl(gear,black,0,.058,.081,.049,.045,.126,40).rotation.x=PI/2;
    for(let j=0;j<16;j++)ring(gear,j===4?brass:black,0,.058,.048+j*.006,.047,.0027).rotation.x=0;
    cyl(gear,lens,0,.058,.143,.04,.04,.006,40).rotation.x=PI/2;
    shadow(scene,.42,.787,2.56,.47,.48,.85);
    const carafe=group(g,-.08,.784,-.63);
    cyl(carafe,cloth,0,.113,0,.057,.075,.224,40);
    cyl(carafe,brass,0,.229,0,.062,.061,.015,40);
    cyl(carafe,black,0,.242,0,.056,.062,.017,40);
    const handle=new T.CatmullRomCurve3([[.038,.203],[.111,.187],[.123,.096],[.047,.043]].map(([x,y])=>new T.Vector3(x,y,0)));
    mesh(carafe,new T.TubeGeometry(handle,24,.01,8),black);
    shadow(scene,-.08,.787,-.63,.349,.299,.68);
    const book=group(g,.084,.786,.721);book.rotation.y=-.389;
    for(let j=0;j<3;j++){
      const vol=group(book,0,.025+.046*j,0);vol.rotation.y=.24*cos(j);
      box(vol,[saddle,cloth,black][j],0,0,0,.248,.046,.318,.003);
      box(vol,paper,.005,0,0,.244,.039,.311);
      for(let i=0;i<3;i++)box(vol,brass,-.126,0,-.14+.015*i,.001,.034,.006);
    }
    box(book,brass,-.034,.14,-.026,.128,.001,.007);

    const swatch=group(g,0,.786,-1.41);
    for(let i=0;i<6;i++){
      const fan=group(swatch,0,i*.004,0);
      fan.rotation.y=.34*i-.94;
      box(fan,paper,0,.002,.103,.101,.003,.236);
      box(fan,[cloth,walnut,wood,saddle,brass,plaster][i],0,.004,.122,.091,.001,.173);
    }
    cyl(swatch,brass,0,.015,0,.007,.007,.033);
    // 故事板压在长桌近端，镜头推进时越过手稿。
    for(let j=0;j<3;j++){
      const pad=group(g,-.135,.788+j*.005,2.37);
      pad.rotation.y=.17*j-.28;
      box(pad,paper,0,0,0,.54,.004,.387);
      mesh(pad,new T.PlaneGeometry(.49,.315),script,0,.0023,.005).rotation.x=-PI/2;
    }
    line(K,g,black,[-.32,.811,2.52],[.013,.811,2.46],.009);
    line(K,g,brass,[.013,.811,2.46],[.039,.811,2.455],.009,.001);
    sun.position.set(15,3.56,-9.95);sun.color.setHex(0xffce8d);sun.intensity=2.13;
    hemi.intensity=.438;hemi.color.setHex(0xc0e1ff);hemi.groundColor.setHex(0xd69e78);
    fill(K,-.37,2.08,1.871,0xffe3b2,.645,5.2);
    fill(K,-1,2.29,-3.4,0xffc688,1.34,5.1);
    lightRoom(K,g);
    // 灵感投影由三维曲面与发光扫描线共同组成，随观察角度改变明暗。
    const wave={value:0};
    function projection(material){
      material.onBeforeCompile=shader=>{
        shader.uniforms.wave=wave;
        shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          local=position;
        `);
        shader.fragmentShader='varying vec3 local; uniform float wave;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
          float rim=1.-abs(dot(normal,normalize(vViewPosition)));
          float stripe=.5+.5*sin(local.y*342.-wave*2.);
          float flare=pow(.5+.5*cos(local.y*8.-wave*2.),9.);
          gl_FragColor.rgb=.78*gl_FragColor.rgb+vec3(1.,.74,.36)*(.66*rim*rim+.21*stripe+.32*flare);
          gl_FragColor.a=1.;
          #include <tonemapping_fragment>
        `);
      };
    }
    const amber=light(0xffbe63),pearl=light(0xffefca);
    const bronze=mat(0xa97939,{emissive:0x613815,metalness:.39,roughness:.42});
    const ivory=mat(0xe6be8b,{emissive:0x653819,roughness:.5});
    const glass=mat(0x557779,{emissive:0x172d31,roughness:.35,metalness:.31});
    [ivory,glass,bronze].forEach(projection);
    const beam=canvas(128,128,(c,w,h)=>{
      const grad=c.createRadialGradient(64,64,0,64,64,62);
      grad.addColorStop(0,'#ffc14c');grad.addColorStop(.34,'#ff972e55');grad.addColorStop(1,'#f09b3000');
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
    for(let k=0;k<6;k++){
      const sign=k%2?-1:1,z=1.66-Math.floor(k/2)*1.96+.07;
      const bx=sign*[1.14,1.20,1.37,1.31,1.29,1.64][k],y=[1.89,1.86,2.49,2.48,1.79,1.79][k];
      const halo=group(scene,bx,y,z),b=group(halo);
      const glow=new T.Sprite(new T.SpriteMaterial({map:beam,transparent:true,opacity:.41,depthWrite:false,blending:T.AdditiveBlending}));
      glow.scale.setScalar(1.15);halo.add(glow);
      if(k===0){
        // 礁岛上的灯塔
        for(let i=0;i<38;i++){
          const r=rnd()*.179,a=rnd()*tau,d=.024+.054*rnd();
          const rock=mesh(b,new T.DodecahedronGeometry(d),i%4?glass:bronze,r*cos(a),-.08-r*.39,r*sin(a));
          rock.rotation.x=i;
        }
        cyl(b,ivory,0,.012,0,.042,.066,.226);
        for(const y of [-.03,.01,.05])cyl(b,bronze,0,y,0,.058-y*.1,.059-y*.1,.015);
        cyl(b,bronze,0,.124,0,.078,.078,.013);
        cyl(b,pearl,0,.171,0,.04,.04,.085);
        cyl(b,bronze,0,.238,0,.003,.068,.067);
        ring(b,amber,0,.159,0,.075,.003);
        for(let i=0;i<10;i++){
          const a=tau*i/10;
          line(K,b,bronze,[.074*cos(a),.127,.074*sin(a)],[.074*cos(a),.161,.074*sin(a)],.002);
          if(i%2===0)line(K,b,bronze,[.043*cos(a),.127,.043*sin(a)],[.043*cos(a),.218,.043*sin(a)],.003);
        }
        line(K,b,amber,[0,.25,0],[0,.31,0],.002);
      }else if(k===1){
        // 帆船的三维船体、桅杆、三角帆和拉索
        const hull=new T.Shape();
        hull.moveTo(-.251,-.087);hull.bezierCurveTo(-.193,-.19,.183,-.164,.255,-.084);
        hull.quadraticCurveTo(.043,-.113,-.251,-.087);
        const keel=mesh(b,new T.ExtrudeGeometry(hull,{depth:.072,bevelSize:.006,bevelThickness:.009,bevelSegments:3}),bronze);
        keel.position.z=-.036;
        box(b,ivory,-.13,-.082,0,.069,.027,.051);
        for(let i=0;i<12;i++)sphere(b,pearl,-.154+i*.026,-.116,.045,.004);
        for(const h of [-.16,-.183]){
          const sea=ring(b,amber,0,h,0,.238,.0015);
          sea.scale.y=.41+.2*rnd();
        }
        for(const x of [-.078,.087]){
          const h=x<0?.276:.191;
          line(K,b,bronze,[x,-.11,0],[x,h,0],.004);
          for(const s of [-1,1])line(K,b,amber,[x,h,0],[x+s*.149,-.11,0],.0017);
          const geo=new T.BufferGeometry(),v=[];
          for(let j=0;j<10;j++){
            const tip=j*.1,top=h-.027,span=top+.073;
            const knot=u=>[x+.13*(1-u),top-span*(1-u),.039*sin(PI*u)];
            v.push(x,-.072,0,...knot(tip),...knot(tip+.1));
          }
          geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();
          const sail=ivory.clone();sail.side=T.DoubleSide;projection(sail);
          mesh(b,geo,sail);
        }
      }else if(k===2){
        // 环形观测台
        sphere(b,glass,0,.007,0,.142);
        for(let i=1;i<12;i++)ring(b,bronze,0,.007+.141*cos(i*PI/12),0,.143*sin(i*PI/12),.001);
        for(let i=0;i<12;i++)ring(b,bronze,0,.007,0,.143,.001).rotation.set(0,PI*i/12,0);
        for(let j=0;j<4;j++){
          const axis=group(b);axis.rotation.set(.27+.5*j,.49*j,.37*j);
          ring(axis,j%2?amber:pearl,0,0,0,.197+j*.029,.0034);
          sphere(axis,ivory,.197+j*.029,0,0,.019+j*.008);
        }
      }else if(k===3){
        // 江畔城市的阶梯轮廓
        for(let j=0;j<28;j++){
          const x=.073*(j%7-3),z=.068*(Math.floor(j/7)-1.5),h=.071+rnd()*.4*(1-Math.abs(x)*3);
          box(b,j%3?glass:bronze,x,h/2-.18,z,.06,h,.053);
          for(let i=0;i<h-.025;i+=.046)box(b,amber,x,i-.16,z,.061,.003,.054);
        }
      }else if(k===4){
        // 木塔的飞檐、宝顶和斗拱
        for(let j=0;j<4;j++){
          const r=.239-j*.027,y=j*.102-.176;
          cyl(b,ivory,0,y,0,r*.54,r*.58,.094,8);
          cyl(b,bronze,0,y+.077,0,r*.37,r,.091,8);
          cyl(b,amber,0,y+.034,0,r,r,.008,8);
        }
        for(let i=0;i<8;i++){
          const corner=group(b);corner.rotation.y=tau*i/8;
          for(let j=0;j<4;j++){
            const x=.239-.027*j,y=.102*j-.142;
            line(K,corner,pearl,[0,y+.014,.75*x],[0,y+.038,1.05*x],.005,.001);
            line(K,corner,bronze,[0,y-.086,x*.6],[0,y,x*.6],.009);
            sphere(corner,amber,0,y+.019,1.03*x,.008);
          }
        }
        cyl(b,pearl,0,.27,0,.002,.035,.176);
      }else{
        // 蒙哥菲尔气球
        sphere(b,ivory,0,.08,0,.175,.211,.175);
        cyl(b,bronze,0,-.211,0,.062,.049,.081,8);
        for(let j=0;j<12;j++){
          const a=j*tau/12;
          let prev=[.039*cos(a),-.18,.039*sin(a)];
          for(let m=0;m<15;m++){
            const t=m*PI/14;
            const next=[.178*sin(t)*cos(a),.081-.214*cos(t),.178*sin(t)*sin(a)];
            line(K,b,j%2?amber:bronze,prev,next,.004);prev=next;
          }
        }
      }
      K.merge(b);
      const dust=[];
      for(let i=0;i<89;i++){
        const a=tau*rnd(),r=.24+rnd()*.105;
        dust.push(r*cos(a),.57*(rnd()-.5),r*sin(a));
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(dust,3));
      halo.add(new T.Points(geo,new T.PointsMaterial({size:.008,color:0xffda8a,transparent:true,depthWrite:false,opacity:.61})));
      ideas.push({halo,b,y,bx});
    }
    // 各自的观察对象取自真实座位。按身体轴限制扭转，同侧发言时只侧身倾听。
    const sight=([first,second,third,last],{side,z,yaw})=>[first,second,third,last].map(i=>{
      const mate=heads[i];
      const angle=Math.atan2(1.31*(mate.side-side),mate.z-z)-yaw;
      return Math.max(-.947,Math.min(.947,Math.atan2(sin(angle),cos(angle))));
    });
    // 右前提出主意，左中接话，右中展示草图。每个人有自己的阅读和回应时间。
    const beats=[
      {targets:[1,3,2,3],lag:0,   read:[9.93,10.37,11.48,12.05],nod:6.48,lean:.035,start:.37},
      {targets:[0,3,2,0],lag:.19, read:[2.51,3.14,4.27,5.07],nod:1.68,lean:.079},
      {targets:[0,3,5,3],lag:.51, read:[5.77,6.45,7.39,7.9],nod:4.87,lean:.102,start:8.09},
      {targets:[0,2,2,0],lag:.06, read:[11.64,12.16,12.97,13.52],nod:2.37,lean:.062,start:4.13},
      {targets:[0,3,2,5],lag:.37, read:[.44,1.15,2.86,3.43],nod:9.58,lean:-.034},
      {targets:[0,3,2,0],lag:.28, read:[6.23,6.75,8.09,8.78],nod:10.51,lean:.131}
    ];
    heads.forEach(h=>{h.look=sight(beats[h.k].targets,h)});
    function cue(t,a,b,c,d) {
      return ease((t-a)/(b-a))-ease((t-c)/(d-c));
    }
    function meeting(t) {
      const time=t%15;
      heads.forEach(({a:actor,hand,page,head,rest,k,z,side,look})=>{
        const beat=beats[k],u=time-beat.lag;
        // 移动视线后，颈部稍停，肩带和重心再过去。回看手稿时收回上身。
        const aim=clock=>{
          const a=cue(clock,.21,.98,3.33,4.19),b=cue(clock,3.33,4.19,7.37,8.29);
          const c=cue(clock,7.37,8.29,11.52,12.33),d=cue(clock,11.52,12.33,13.41,14.12);
          const study=cue(clock,...beat.read);
          return (look[0]*a+look[1]*b+look[2]*c+look[3]*d)*(1-.96*study);
        };
        const face=aim(u),torso=aim(u-.197),study=cue(u,...beat.read);
        const assent=cue(time-beat.nod,0,.19,.24,.55)-.18*cue(time-beat.nod,.39,.56,.62,.81);
        const phrase=hand?time-beat.start:0;
        const speak=cue(phrase,0,.62,2.39,3.18);
        const body=actor.userData.discussion;
        body.turn=.319*torso;
        body.lean=beat.lean+.123*cue(u-.19,...beat.read)+.084*speak+.034*assent;
        body.tilt=.027*sin(k*1.91)-.049*torso+.022*side*speak;
        body.eyeX=2.3*(aim(u+.149)-face)+.412*face;
        body.eyeY=-.19-1.92*cue(u+.115,...beat.read);
        head.rotation.set(.042+.357*study+.151*assent-.04*speak,face,
          rest.z-.037*assent-.045*side*study+.047*face,'YXZ');
        if(hand){
          // 先抬腕、强调、停住，再落回桌面的稿件。三位发言者的幅度、节奏不同。
          const lift=cue(phrase,.16,.74,2.18,2.91);
          const accent=cue(phrase,k===3?.86:1.18,k===3?1.12:1.53,1.72,2.18);
          const reach=cue(phrase,.42,.97,2.02,2.61);
          hand[0]=side*(.861+.045*lift-.116*reach+.051*accent);
          hand[1]=.877+(k===2?.128:k===3?.192:.236)*lift+(k===2?.118:-.082)*accent;
          hand[2]=z+side*(.133+(k===3?.11:-.066)*reach+.059*accent);
        }
        if(page){
          const mark=cue(u-.16,...beat.read);
          page[0]=side*(.84-.084*mark);
          page[1]=.865+.022*mark;
          page[2]=z-side*(.138-.078*mark);
        }
      });
    }
    return(p,t,aspect)=>{
      const narrow=clamp((1.42-aspect)/.96),a=ease(p);
      motes.position.set(.093*sin(.73*t),.1*sin(t*.36),.18*cos(.23*t));
      wave.value=t;
      meeting(t);
      ideas.forEach(({halo,b,y,bx},k)=>{
        halo.position.y=y-(k>=4?.12:0)*narrow+.029*sin(t*.97+k*2);
        halo.rotation.y=t*.18;
        b.rotation.y=.31*sin(t*.58+k)-halo.rotation.y+.1*k;
        halo.position.x=bx*(1-(k<2?.23:k<4?.19:.52)*narrow);
        halo.scale.setScalar((.818-.21*narrow)*ease(1.5*a-.086*k));
        halo.visible=halo.scale.x>.001;
      });
      track(K,p,[
        [-2.48+narrow*.96,1.44+.55*narrow,4.07+narrow*3.54,.86-.39*narrow,1.23,-.12,41+narrow*26],
        [-.038+narrow*.038,1.249+narrow*.57,4.238+narrow*3.16,.028*(1-narrow),1.43,-.86,49+narrow*18]
      ]);
    };
  }
  function education(K){
    const {scene,group,box,mat,wood,label,person,screen,shadow}=K;
    const g=room(K,'workshop'),drawing=plan();
    const frame=mat(0x273036), paper=mat(0xf9f6ed);
    // 窗边日光掠过数位屏。侧墙的样板、铜夹和长案用同一套材质。
    K.sun.position.set(14.8,4.29,-2.8);
    K.sun.color.setHex(0xffdfb5); K.sun.intensity=1.54;
    const brass=mat(0xe0ad70,{metalness:.56,roughness:.28});
    const linen=mat(0x9c8c74,{map:g.userData.finish});
    const board=mat(0x3b4d44),walnut=mat(0x745037,{map:wood.map});
    const sample=[wood,paper,board,linen,walnut,g.userData.cloth,brass,frame];
    const rnd=random(135);
    function kit(x,z,sign){
      const set=group(g,x,.76,z);
      set.rotation.y=.19*sign;
      // 剖开的卷纸筒、内卷纸边、黄铜镇纸和一叠材料手册。
      for(let i=0;i<2;i++){
        const X=sign*(i*.105-.052);
        const tube=mesh(set,new T.CylinderGeometry(.044,.044,.534,28,1,true),paper,X,.045,0);
        tube.rotation.x=PI/2;
        const inside=mesh(set,new T.CylinderGeometry(.039,.039,.53,28,1,true),linen,X,.045,0);
        inside.rotation.x=PI/2;
        for(const side of [-1,1]){
          const ring=mesh(set,new T.RingGeometry(.039,.044,24),paper,X,.045,side*.267);
          if(side<0)ring.rotation.y=PI;
        }
        cylWrap(set,X,.045,.059,brass);
      }
      for(let i=0;i<3;i++){
        const folio=group(set,.27*sign,.021+i*.042,.01);
        folio.rotation.y=(rnd()-.5)*.28;
        box(folio,sample[3+i],0,0,0,.238,.04,.318);
        box(folio,paper,.005,0,.004,.231,.031,.318);
        box(folio,brass,-.108,0,.156,.01,.027,.009);
      }
      K.shadow(set,.14*sign,.001,0,.81,.63,.42);
    }
    function cylWrap(set,x,y,z,m){
      K.cyl(set,m,x,y,z,.045,.045,.017,24).rotation.x=PI/2;
    }
    table(K,g,0,1.12,4.88,1.67);
    for(let i=0;i<4;i++){
      const sheet=box(g,paper,-1.1,.767+.012*i,1.11,1.45,.012,.87,.005);
      sheet.rotation.y=(3-i)*.041;
    }
    picture(g,drawing,-1.1,.81,1.11,1.41,.846).rotation.x=-PI/2;
    // 带刻度的三棱尺与削尖的铅笔，贴着图纸外沿放置。
    const rule=group(g,-.299,.765,1.13);
    rule.rotation.y=.062;
    box(rule,brass,0,.009,0,.056,.017,.799,.004);
    for(let i=-38;i<=38;i++)box(rule,frame,-.021+(i%5?0:.005),.0185,i*.01,i%5?.011:.021,.001,.001);
    for(let j=0;j<2;j++){
      const pen=group(g,-.176+.038*j,.775,1.08+j*.084);
      pen.rotation.y=-.115+j*.126;
      line(K,pen,j?frame:walnut,[0,0,-.193],[0,0,.181],.012);
      line(K,pen,paper,[0,0,.181],[0,0,.218],.012,.002);
      line(K,pen,frame,[0,0,.214],[0,0,.223],.004,.001);
      line(K,pen,brass,[0,0,-.184],[0,0,-.156],.0124);
    }
    kit(-2.18,1.54,1);kit(2.164,1.12,-1);
    const swatch=group(g,-.79,.76,1.737);
    for(let i=0;i<7;i++){
      const fan=group(swatch,0,i*.005+.003,0);
      fan.rotation.y=(i-3)*.119;
      box(fan,paper,.127,0,0,.29,.005,.066);
      box(fan,sample[i],.158,.003,0,.21,.002,.06);
    }
    K.cyl(swatch,brass,0,.019,0,.012,.012,.043);

    model(K,g,1.01,.76,1,1.23);
    fill(K,.16,2.35,2.65,0xffefdc,.68,4.1);
    shadow(scene,1.02,.78,1,2.66,1.72,.41);
    for(const s of [-1,1]){
      table(K,g,s*4.62,1.04,1.53,6.56);
      for(const z of [-1.49,.5,3.07])kit(4.39*s,z,-s);
      for(const z of [-.54,2.04]){
        const lamp=group(g,s*4.52,.76,z);
        K.cyl(lamp,frame,0,.016,0,.084,.093,.03);
        line(K,lamp,frame,[0,.032,0],[-s*.17,.43,0],.014);
        line(K,lamp,frame,[-s*.17,.43,0],[s*.14,.647,0],.014);
        K.cyl(lamp,brass,-s*.17,.43,0,.031,.031,.04).rotation.x=PI/2;
        const shade=group(lamp,s*.14,.6,0);shade.rotation.z=s*.45;
        K.cyl(shade,board,0,0,0,.043,.127,.143,32);
        K.cyl(shade,light(0xffeda9),0,-.074,0,.119,.119,.005,32);
      }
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
          const x=s*(3.45+i*.776),y=.67+j*.779;
          const id=(i+3*j)%8;
          const finish=(i+j)%4===0?wood:id%3?sample[id]:mat(sampleColors[id],{map:g.userData.finish});
          box(g,finish,x,y,-6.46,.695,.672,.109,.009);
          box(g,brass,x,y-.305,-6.4,.125,.023,.011);
          if((i+j)%5===0)for(let k=-6;k<=6;k++)box(g,walnut,x+k*.048,y+.021,-6.393,.034,.572,.036);
        }
        const y=.279+j*.779;
        box(g,walnut,5.46*s,y,-6.41,4.82,.043,.4);
        box(g,light(0xffdd9d),5.46*s,y+.027,-6.31,4.76,.009,.013);
      }
    }
    // 评图桌另一侧是讲解席，保留开向大屏的视线。
    person(scene,-1.96,0,-.014,{pose:'explain',yaw:.39,style:1,shirt:0x292828,hair:0xaaaaaa});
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
