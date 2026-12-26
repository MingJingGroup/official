/* 本地人体模型与蒙皮，原始素材和许可见 cast/SOURCES.md。 */
(() => {
  'use strict';
  const T=window.THREE;
  const base=new URL('cast/',document.currentScript.src);
  const maps=['male','female','eyebrow001','eyelashes01','high-poly','short01','short02','short03','bob02','ponytail01','male_elegantsuit01','female_elegantsuit01','female_casualsuit01','shoes03'];
  const images={},stages=new WeakMap();
  let loading,ready=false;

  // 逐项重试，避免一张眉毛或衣料贴图失败令整层人物降级。
  async function resource(file,script=false){
    for(let i=0;i<3;i++){
      const url=new URL(file,base);
      if(i){
        await new Promise(resolve=>setTimeout(resolve,i*180));
        url.searchParams.set('retry',i);
      }
      const loaded=await new Promise(resolve=>{
        const node=script?document.createElement('script'):new Image();
        node.onload=()=>resolve(node);
        node.onerror=()=>{if(script)node.remove();resolve(null)};
        node.src=url;
        if(script)document.head.append(node);
      });
      if(loaded){
        if(script)loaded.remove();
        return loaded;
      }
    }
    return null;
  }
  function prepare(){
    if(!T)return Promise.resolve(false);
    if(loading)return loading;
    const pending=base.protocol==='file:'?[]:maps.slice();
    async function next(){
      while(pending.length){
        const name=pending.shift();
        images[name]=await resource(name+'.webp');
      }
    }
    const textures=Promise.all([next(),next(),next(),next()]);
    loading=resource('models.js',true).then(async script=>{
      if(!script||!window.MJActors.models?.[0]||!window.MJActors.models[1])return false;
      // 弱网只等待贴图一小段时间。后续镜头仍能使用迟到的纹理。
      await Promise.race([textures,new Promise(resolve=>setTimeout(resolve,3000))]);
      ready=true;
      return true;
    });
    return loading;
  }

  // 每点 18 字节。位置以 1/15000 米存储，UV、骨骼索引、权重为无符号数。
  // 童年镜头的头身比与四肢比例，同时用于网格与绑定骨骼，避免头发、衣料脱离。
  function childSize(p){
    const head=T.MathUtils.smoothstep(p.y,1.415,1.534);
    const girth=1.02+head*.29;
    p.x*=girth;p.z*=girth;
    p.y=p.y*.924+Math.max(p.y-.88,0)*.089+Math.max(p.y-1.44,0)*.283;
    return p;
  }
  function geometry([count,encoded],profile,child,key){
    const v=new T.Vector3();
    const raw=atob(encoded), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const shorts=new Int16Array(bytes.buffer),uints=new Uint16Array(bytes.buffer);
    const p=new Float32Array(3*count),uv=new Float32Array(2*count),bones=new Uint16Array(4*count),weights=new Float32Array(4*count);
    const skin=key.endsWith('_skin'),lashes=key==='eyelashes01';
    const facial=skin||lashes||key==='high-poly';
    const face=facial?new Float32Array(count*4):null;
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++)p[3*i+j]=shorts[9*i+j]/15000;
      if(face)face[4*i+2]=-100;
      // 眼球、眼睑、眉毛和头发共用同一形变场，使侧脸轮廓和五官间距保持一致。
      if(profile && p[3*i+1]>1.49){
        const {jaw,length,bridge,eyes,cheek}=profile;
        const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
        const lower=Math.exp(-Math.pow((y-1.544)/.044,2));
        const mid=Math.exp(-Math.pow((y-1.592)/.04,2));
        const orbital=Math.exp(-Math.pow((y-1.632)/.029,2));
        const front=T.MathUtils.smoothstep(z,.065,.095);
        p[3*i]=x*(1+jaw*lower+cheek*mid+eyes*orbital*front);
        p[3*i+1]=y+length*lower*front;
        p[3*i+2]=z+front*mid*bridge*Math.exp(-Math.pow(x/.016,2));
        // 眼睑、睫毛及眼球使用同一个未变形的局部坐标，单位为毫米。
        const ax=Math.abs(x)*1000,dy=y*1000-(profile.female?1630.2:1631.1);
        if(face){
          const side=profile.female?.103:.132;
          const lid=T.MathUtils.smoothstep(z,side-.005,side+.008)*
            (1-T.MathUtils.smoothstep(Math.abs(ax-31),9.5,17))*
            (1-T.MathUtils.smoothstep(Math.abs(dy),5,13));
          face.set([x*1000,dy,(z-side)*1000,lid],4*i);
          if(skin||lashes)p[3*i+1]+=lid*dy*.000076;
        }
        if(skin){
          // 放松唇峰与下巴的折角，平缓提起嘴角和颧肌。
          const mouth=Math.exp(-(((y-(profile.female?1.562:1.558))/.013)**2))*front;
          const corner=Math.exp(-(((ax-24)/11)**2));
          p[3*i+1]+=mouth*(.0016*Math.exp(-((ax/7)**2))+.00181*corner);
          p[3*i+2]-=.0015*corner*mouth;
          p[3*i]+=.0018*Math.sign(x)*mid*front;
          p[3*i+2]+=.0024*front*mid*Math.exp(-(((ax-40)/18)**2));
          if(Math.abs(x)>.068&&z<.056&&y<1.645){
            const ear=T.MathUtils.smoothstep(Math.abs(x),.068,.086);
            p[3*i]-=Math.sign(x)*.006*ear;
          }
        }
      }
      if(child)childSize(v.fromArray(p,3*i)).toArray(p,3*i);
      for(let j=0;j<2;j++)uv[2*i+j]=uints[9*i+j+3]/65535;
      for(let j=0;j<4;j++){
        bones[4*i+j]=bytes[18*i+j+10];
        weights[4*i+j]=bytes[18*i+j+14]/255;
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(p,3));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setAttribute('skinIndex',new T.BufferAttribute(bones,4));
    geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
    if(face)geo.setAttribute('expression',new T.BufferAttribute(face,4));
    geo.setIndex(new T.BufferAttribute(uints.subarray(count*9),1));
    geo.computeVertexNormals();
    return geo;
  }

  function spectacles(head,female) {
    const metal=new T.MeshStandardMaterial({color:0x332f2e,roughness:.38,metalness:.33});
    const y=female?.035:.045,z=female?.105:.104;
    function frame(points,loop=false){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop);
      head.add(new T.Mesh(new T.TubeGeometry(curve,loop?32:12,loop?.00185:.00138,6,loop),metal));
    }
    for(const s of [-1,1]){
      frame([[.009,.008],[.018,.016],[.051,.016],[.061,.01],[.053,-.014],[.031,-.018],[.015,-.012]].map(
        ([dx,dy])=>[s*dx,y+dy,z-dx*.085]),true);
      frame([[s*.059,y+.007,z-.005],[s*.074,y+.007,z-.02],[s*.077,y+.003,0],[s*.076,y-.011,-.018]]);
    }
    frame([[-.01,y+.007,z],[0,y+.01,z+.005],[.01,y+.007,z]]);
  }

  // 两侧发束从偏分线随颅骨曲面绕向鬓角，一次合并到头骨上。
  function fringe(head,pivot){
    const pos=[],rgb=[],idx=[];
    let seed=184;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const root=new T.Vector3(0,1630,5),steps=19;
    for(const s of [-1,1])for(let i=0;i<154;i++){
      const u=(i+random())/154,free=i<9;
      const lift=random()*2.3,fall=free?random()*9:random()*4.2;
      const curve=new T.CatmullRomCurve3([
        [-17+4*u-3*s+3*random(),1693+54*u,117-60*u*u-26*u],
        [s*17-11,1691+56*u-fall*.2,128-66*u*u-18*u],
        [s*45,1680+51*u-fall,114-47*u*u-13*u],
        [s*(65+5*u),1659+45*u-fall,94-45*u],
        [s*(73+9*u),1638+39*u-fall,68-35*u],
        [s*(79+4*u),1626+50*u-fall*.5,34-18*u],
        [s*71,1623+54*u,-19]
      ].map(([x,y,z])=>new T.Vector3(x,y+lift,z+lift)));
      const thickness=free?.055+random()*.085:.48+random()*.83;
      const shade=.62+random()*.73;
      for(let j=0;j<=steps;j++){
        const t=j/steps,p=curve.getPoint(t),n=p.clone().sub(root).normalize();
        const across=curve.getTangent(t).cross(n).normalize();
        const width=thickness*Math.sqrt(Math.sin(t*Math.PI)+.49*(1.-t));
        const light=shade*(.86+.22*Math.cos(t*10.+u*4));
        const k=pos.length/3;
        for(const sign of [-1,1]){
          const q=p.clone().addScaledVector(across,width*sign).multiplyScalar(.001).sub(pivot);
          pos.push(q.x,q.y,q.z);rgb.push(.096*light,.053*light,.042*light);
        }
        if(j)idx.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    head.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64})));
  }

  // 眼球着色与睑缘运动基于绑定网格。每个角色持有独立的眨眼和注视参数。
  function expression(mat,kind,signals){
    mat.customProgramCacheKey=()=>kind;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.mood={value:signals};
      const shared='uniform vec4 mood; varying vec4 localFace;\n';
      shader.vertexShader=shared+'attribute vec4 expression;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        localFace=expression;
        float opening=expression.y-.0027*pow(abs(abs(expression.x)-31.),2.);
        float upper=smoothstep(-.97,1.25,opening);
        float gate=mood.x*expression.w;
        transformed.y+=gate*mix(.00155,-.0087,upper);
        transformed.z+=gate*upper*.0016;
        float corner=(abs(expression.x)-23.)/11.;
        float lip=(expression.y+69.)/13.;
        transformed.y+=mood.w*.00165*exp(-corner*corner-lip*lip)*smoothstep(-1.,7.,expression.z);
      `);
      shader.fragmentShader=shared+shader.fragmentShader;
      if(kind==='lash')return;
      if(kind==='iris'){
        shader.vertexShader=shared+'attribute vec4 expression;\n'+T.ShaderLib.standard.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n localFace=expression;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 d=localFace.xy-vec2(sign(localFace.x)*31.35,1.17)-mood.yz;
          float r=length(d), angle=atan(d.y,d.x);
          float spoke=.5+.26*sin(angle*48.+sin(r*4.))+.21*cos(angle*81.-r*.58);
          vec3 iris=mix(vec3(.075,.038,.026),vec3(.276,.144,.064),spoke);
          iris*=.79-.053*d.y;
          iris=mix(vec3(.018,.012,.013),iris,smoothstep(2.3,2.78,r));
          iris*=1.-.61*smoothstep(4.6,5.8,r);
          vec3 white=vec3(.63,.57,.55)*mix(.58,1.,smoothstep(0.,4.,5.-abs(localFace.y)));
          diffuseColor.rgb=mix(iris,white,smoothstep(5.87,6.68,r));
          diffuseColor.a=1.;
        `).replace('#include <tonemapping_fragment>',`
          float specDot=1.-smoothstep(.36,1.21,length(d-vec2(-1.95,1.58)));
          specDot+=.52*(1.-smoothstep(.12,.65,length(d-vec2(1.63,-1.4))));
          gl_FragColor.rgb+=diffuseColor.rgb*.16+vec3(1.,.969,.915)*specDot*.98;
          #include <tonemapping_fragment>
        `);
      }else{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float front=smoothstep(-16.,4.,localFace.z);
          vec2 p=vec2(abs(localFace.x),localFace.y);
          vec2 q=(p-vec2(39.,-25.))/vec2(22.,17.);
          float blush=exp(-dot(q,q))*front;
          q=(p-vec2(30.,-1.))/vec2(18.,7.);
          float socket=exp(-dot(q,q))*front;
          q=(p-vec2(0.,-69.))/vec2(23.,9.);
          float lips=exp(-dot(q,q))*front;
          // 眉弓与上睑的接触阴影按局部坐标绘制，发丝方向顺着眉峰变化。
          float u=clamp((p.x-9.)/46.,0.,1.);
          float browY=13.+5.1*sin(u*2.78)-1.2*u+1.4*sin(u*5.);
          float feather=sin(4.5*(p.x-.36*p.y)+sin(p.y*2.7));
          float width=2.92-1.51*u;
          float aa=clamp(fwidth(p.y)*.64,.5,3.);
          float brow=(1.-smoothstep(width-aa,width+aa,abs(p.y-browY+.25*feather)));
          brow*=smoothstep(8.,15.,p.x)*(1.-smoothstep(39.,54.,p.x))*front;
          float shadeEye=exp(-pow(abs((p.y-4.)/5.6),2.)-pow(abs((p.x-31.)/16.),4.))*front;
          // 低频肤色和毛孔分开处理，保留鼻唇与眼周原始的色差。
          vec3 skinTone=vec3(.748,.502,.394);
          diffuseColor.rgb=mix(diffuseColor.rgb,skinTone,.31*smoothstep(-97.,-25.,localFace.z)*(1.-max(socket,lips)));
          diffuseColor.rgb*=vec3(1.021,.977,.996)+blush*vec3(.095,-.074,-.048)+lips*vec3(.055,-.122,-.059);
          diffuseColor.rgb*=1.-.17*shadeEye;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.072,.037,.023),brow*(.76+.08*feather));
          #ifdef USE_MAP
            vec3 grain=fract(vec3(vUv.xyx)*vec3(4763.7,7937.3,1235.1));
            grain+=dot(grain,grain.yzx+17.17);
            diffuseColor.rgb+=.017*(fract((grain.x+grain.y)*grain.z)-.5);
          #endif
        `).replace('#include <tonemapping_fragment>',`
          vec3 colour=gl_FragColor.rgb;
          float rim=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.);
          colour+=diffuseColor.rgb*vec3(.21,.188,.16)*(1.-smoothstep(.08,.66,colour.r));
          colour+=rim*vec3(.086,.046,.032);
          gl_FragColor.rgb=colour-max(colour-vec3(.72,.62,.58),vec3(0.))*.38;
          #include <tonemapping_fragment>
        `);
      }
    };
  }

  function place(K,parent,x,y,z,opts={}){
    const {height=1.76,style=0,seated=false,yaw=0,pose='idle',shirt=0x475e73,pants=0x394457,hair=0x302629}=opts;
    if(!ready)throw new Error('人物尚未载入');
    const held=pose==='hold'&&!seated;
    const headset=held&&opts.prop==='headset';
    const female=style===2||style===3;
    const formal=!female&&style===0;
    const model=window.MJActors.models[+female];
    const outfit=female?'female_elegantsuit01':formal?'male_elegantsuit01':'male_casualsuit06';
    const wig=female?(style===2?'ponytail01':seated?'bob02':'short03'):formal?'short02':'short01';
    const variant=held?0:seated?1:2;
    const profile={
      female,
      jaw:[.075,-.034,-.062,.018][style]+variant*.011,
      length:[-.003,.003,.002,-.004][style],
      bridge:[.004,-.002,.0005,.003][style],
      eyes:[-.026,.046,-.02,.035][style],
      cheek:[.006,.045,-.014,.023][style]-variant*.009
    };
    const cache=stages.get(K)||new Map();
    stages.set(K,cache);
    if(!cache.motion){
      cache.motion=[];
      K.updateActors=t=>{for(const update of cache.motion)update(t)};
    }
    const offsetTime=(cache.motion.length*1.763+style*.509)%5;
    const signals=new T.Vector4(0,0,0,.28);
    const rest=model.joints.map(p=>opts.child?childSize(new T.Vector3(...p)):new T.Vector3(...p));
    const actor=new T.Group(),mount=K.group(actor);
    const bones=rest.map(p=>{
      const b=new T.Bone();
      b.position.copy(p);
      actor.add(b);
      return b;
    });
    actor.updateMatrixWorld(true);
    const skeleton=new T.Skeleton(bones);
    function part(key,texture,color=0xffffff,options={}){
      const face=key.endsWith('_skin')||key===wig||key==='high-poly'||key.startsWith('eye');
      const k=(opts.child?'child':'')+(face?style+'_'+variant:female?'F':'M')+key;
      if(!cache.has(k))cache.set(k,geometry(model.meshes[key],face?profile:null,opts.child,key));
      let map=null;
      if(texture&&images[texture]){
        if(!cache.has(texture)){
          const t=new T.Texture(images[texture]);
          t.needsUpdate=true;t.anisotropy=4;cache.set(texture,t);
        }
        map=cache.get(texture);
      }
      const mat=new T.MeshStandardMaterial({color,map,roughness:.83,skinning:true,...options});
      const mesh=new T.SkinnedMesh(cache.get(k),mat);
      mesh.frustumCulled=false;
      mesh.bind(skeleton,new T.Matrix4());
      actor.add(mesh);
      return mesh;
    }
    const tone=new T.Color([0xd0c8bc,0xd1b6a2,0xd9cec7,0xd3c6bb][style]||0xdacec3);
    if(opts.skin!=null)tone.lerp(new T.Color(opts.skin),.35);
    const skin=part(outfit+'_skin',female?'female':'male',tone,{roughness:.625});
    expression(skin.material,'skin',signals);
    skin.material.emissiveMap=skin.material.map;
    skin.material.emissive.setHex(0x1a1010);
    skin.material.addEventListener('dispose',()=>skeleton.dispose());
    const eyes=part('high-poly',null,0xf7ece4,{roughness:.312});
    expression(eyes.material,'iris',signals);
    if(images.eyebrow001)part('eyebrow001','eyebrow001',0x8c7568,{side:T.DoubleSide,transparent:true,opacity:.77,depthWrite:false});
    if(images.eyelashes01){
      const lashes=part('eyelashes01','eyelashes01',0x39271f,{side:T.DoubleSide,transparent:true,opacity:.63,depthWrite:false});
      expression(lashes.material,'lash',signals);
    }
    part(wig,wig,new T.Color(hair).multiplyScalar(1.88),{side:T.DoubleSide,alphaTest:.27,roughness:.49});
    if(wig==='ponytail01'&&!opts.child)fringe(bones[2],rest[2]);
    if(style===1||(style===3&&(seated||held)))spectacles(bones[2],female);
    const top=part(outfit,formal||female?outfit:null,formal?0xe2eeff:shirt,{side:T.DoubleSide});
    if(female&&top.material.map)top.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        `vec3 weave = texture2D(map, vUv).rgb;
         float threads=sin(vUv.y*3400.)*sin(vUv.x*5600.);
         diffuseColor.rgb *= .734 + dot(weave, vec3(.086,.139,.073))+.023*threads;`);
    };
    if(formal&&!top.material.map)top.material.color.setHex(shirt);
    if(formal&&top.material.map)top.material.onBeforeCompile=shader=>{
      shader.uniforms.jacket={value:new T.Color(shirt)};
      shader.uniforms.trousers={value:new T.Color(pants)};
      shader.fragmentShader='uniform vec3 jacket, trousers;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 suitColor = vUv.y > .54 ? jacket : trousers;
        diffuseColor.rgb *= mix(.56 + 2.45*suitColor, vec3(1.), smoothstep(.19,.48,diffuseColor.r));
      `);
    };
    if(!formal)part('trousers','female_casualsuit01',new T.Color(pants).lerp(new T.Color(0xffffff),.36),{side:T.DoubleSide});
    part('shoes03','shoes03',0x595457);
    K.shadow(actor,0,0,0,.79,.52,.58);
    const size=height/1.76;
    actor.position.set(x,y,z);
    actor.rotation.y=yaw;
    actor.scale.setScalar(size);
    parent.add(actor);
    actor.userData.mount=mount;

    // 所有关节在角色局部空间求解，两段式反向运动学控制膝盖与肘部的弯曲方向。
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    const diff=(a,b)=>a.clone().sub(b);
    function point(i,from,to){
      const q=bones[i].quaternion;
      bones[i].position.copy(from);
      q.setFromUnitVectors(diff(rest[i+1],rest[i]).normalize(),diff(to,from).normalize());
    }
    function reach(i,start,tip,hint){
      const a=rest[i+1].distanceTo(rest[i]),b=rest[i+2].distanceTo(rest[i+1]);
      const axis=diff(tip,start),d=Math.min(axis.length(),a+b-.0001);
      axis.normalize();
      const along=(a*a+d*d-b*b)/(2*d);
      hint.addScaledVector(axis,-hint.dot(axis)).normalize();
      const mid=start.clone().addScaledVector(axis,along).addScaledVector(hint,Math.sqrt(Math.max(0,a*a-along*along)));
      tip.copy(start).addScaledVector(axis,d);
      point(i,start,mid);
      point(i+1,mid,tip);
      bones[i+2].position.copy(tip);
    }
    let clock=0,walkPhase=0,walkWeight=0;
    function step(phase,amplitude=1){
      walkPhase=phase;walkWeight=amplitude;
      const t=clock+offsetTime;
      const breath=Math.sin(1.27*t)+.19*Math.sin(2.52*t);
      const speaking=pose==='explain';
      const gesture=speaking?Math.sin(1.53*t)*(.53+.47*Math.sin(.864*t)):0;
      const attention=.5+.5*Math.sin(.822*t);
      const a=seated?0:T.MathUtils.clamp(amplitude,0,1);
      const stride=a*Math.sin(phase);
      const hip=bones[0];
      hip.position.y=seated?.53:rest[0].y-.009-.035*stride*stride;
      hip.rotation.y=-stride*.055;
      const torso=bones[1];
      const lean=pose==='work'?.131:seated?.031:held?.016:.025*a;
      torso.rotation.set(lean+.009*breath+.016*gesture,.069*stride+.023*gesture,.013*Math.sin(.887*t),'YXZ');
      const offset=diff(hip.position,rest[0]);
      torso.position.copy(rest[1]).add(offset);
      torso.position.y+=breath*.0031;
      const follow=p=>diff(p,rest[1]).applyQuaternion(torso.quaternion).add(torso.position);
      bones[2].position.copy(follow(rest[2]));
      bones[2].rotation.set(held?.105:pose==='work'?.296:seated?.055:.015,.017*stride,(style-1.5)*.024);
      mount.position.copy(follow(V(0,0,0)));
      mount.quaternion.copy(torso.quaternion);
      for(const s of [1,-1]){
        const k=s>0?3:11,sh=k+3;
        const origin=diff(rest[k],rest[0]).applyQuaternion(hip.quaternion).add(hip.position);
        const lift=.088*a*Math.max(0,s*Math.cos(phase))**2;
        const ankle=V(s*(seated&&female?.079:.112),rest[k+2].y+lift,seated?.395+s*(.018+style*.009):.233*s*stride);
        reach(k,origin,ankle,V(.045*s,0,1));
        bones[k+2].rotation.set(lift*.9,s*.085,0);
        const shoulder=follow(rest[sh]);
        const explaining=pose==='explain'&&s===1;
        let wrist,dir;
        const target=s>0?opts.handRight:opts.handLeft;
        if(target){
          const grip=V(...target).sub(actor.position).applyQuaternion(actor.quaternion.clone().invert()).divideScalar(size);
          dir=grip.clone().sub(shoulder).normalize();
          wrist=grip.addScaledVector(dir,-.085);
        }else if(held){
          wrist=follow(headset?V(s*.238,1.178,.357):V(s*.241,1.125,.293));
          dir=headset?V(-s*.074,.097,1):V(s*.065,.08,1);
        }else if(explaining){
          wrist=follow(V(.316+.034*gesture,1.219+.062*gesture,.314+.023*attention));
          dir=V(.289+.159*gesture,.264+.24*gesture,1);
        }else if(seated){
          const working=pose==='work';
          const move=working?.016*Math.sin(t*2.86+s):.005*attention;
          wrist=V(.137*s+move,working ? .839/size+Math.abs(move)*.26 : .65,working ? .412+move : .315);
          dir=V(-s*.41,working ? -.18 : -.27,1);
        }else{
          wrist=follow(V(s*.246,.934,.058-.19*stride*s));
          dir=V(-s*.09,-1,.27-.31*stride*s);
        }
        reach(sh,shoulder,wrist,V(s*.29,-1,-.58));
        if(target)dir=V(...target).sub(actor.position).applyQuaternion(actor.quaternion.clone().invert()).divideScalar(size).sub(wrist).normalize();
        const h=sh+2;
        let joint=wrist;
        for(let i=h;i<=h+2;i++){
          const v=diff(rest[Math.min(i+1,h+2)],rest[Math.min(i,h+1)]);
          const d=dir.clone();
          if(i>h)d.x-=s*(held?(headset?.54:.98):.42)*(i-h);
          bones[i].position.copy(joint);
          bones[i].quaternion.setFromUnitVectors(v.clone().normalize(),d.normalize());
          if(seated&&!explaining)bones[i].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(d,s*1.18));
          joint=joint.clone().add(v.applyQuaternion(bones[i].quaternion));
        }
      }
    }
    actor.userData.walk=step;
    step(0,0);
    const head=bones[2],baseHead=head.rotation.clone(),applied=head.rotation.clone();
    cache.motion.push(time=>{
      if(!Number.isFinite(time))return;
      // 导览和会议已有外部机位编排，先保存它指定的朝向，避免每帧累积偏角。
      for(const key of ['x','y','z'])if(head.rotation[key]!==applied[key])baseHead[key]=head.rotation[key];
      clock=time;
      step(walkPhase,walkWeight);
      const t=time+offsetTime;
      const scan=Math.tanh(5*Math.sin(t*1.41+.52))*Math.sin(t*.73);
      const nod=Math.sin(2.54*t)*Math.pow(.5+.5*Math.sin(t*.87),4);
      if(held||seated)head.rotation.copy(baseHead);
      head.rotation.x+=.016*Math.sin(t*1.27)+nod*.053;
      head.rotation.y+=Math.sin(t*.9)*(held?.014:seated?.107:.055);
      head.rotation.z+=.018*Math.sin(t*1.126);
      applied.copy(head.rotation);
      const period=3.87+.139*style;
      const u=(t+.633)%period;
      const blink=T.MathUtils.smoothstep(u,.025,.1)*(1-T.MathUtils.smoothstep(u,.105,.231));
      signals.set(blink,scan*(held?.49:.91),-.15+.345*Math.sin(.7*t),.52+.33*Math.sin(.944*t));
    });
    return actor;
  }
  window.MJActors={prepare,place};
})();
