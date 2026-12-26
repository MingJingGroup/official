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
  function geometry([count,encoded],profile,child){
    const v=new T.Vector3();
    const raw=atob(encoded), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const shorts=new Int16Array(bytes.buffer),uints=new Uint16Array(bytes.buffer);
    const p=new Float32Array(3*count),uv=new Float32Array(2*count),bones=new Uint16Array(4*count),weights=new Float32Array(4*count);
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++)p[3*i+j]=shorts[9*i+j]/15000;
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
      jaw:[.075,-.034,-.062,.018][style]+variant*.011,
      length:[-.003,.003,.002,-.004][style],
      bridge:[.004,-.002,.0005,.003][style],
      eyes:[-.026,.046,-.02,.035][style],
      cheek:[.006,.045,-.014,.023][style]-variant*.009
    };
    const cache=stages.get(K)||new Map();
    stages.set(K,cache);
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
      if(!cache.has(k))cache.set(k,geometry(model.meshes[key],face?profile:null,opts.child));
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
    const skin=part(outfit+'_skin',female?'female':'male',tone);
    skin.material.emissiveMap=skin.material.map;
    skin.material.emissive.setHex(0x1f1614);
    skin.material.addEventListener('dispose',()=>skeleton.dispose());
    const eyes=part('high-poly','high-poly',0xf7ece4,{roughness:.25,alphaTest:.48});
    if(!eyes.material.map)eyes.material.color.setHex(0x49362d);
    else eyes.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 iris = vUv - (vUv.x < .5 ? vec2(.292,.29) : vec2(.708,.704));
        diffuseColor.rgb += .68 * (1. - smoothstep(.01,.026,length(iris - vec2(-.032,.039))));
      `);
    };
    if(images.eyebrow001)part('eyebrow001','eyebrow001',0x8c7568,{side:T.DoubleSide,transparent:true,opacity:.77,depthWrite:false});
    if(images.eyelashes01)part('eyelashes01','eyelashes01',0x604036,{side:T.DoubleSide,transparent:true,opacity:.42,depthWrite:false});
    part(wig,wig,new T.Color(hair).multiplyScalar(1.42),{side:T.DoubleSide,alphaTest:.33,roughness:.6});
    if(style===1||(style===3&&seated))spectacles(bones[2],female);
    const top=part(outfit,formal||female?outfit:null,formal?0xe2eeff:shirt,{side:T.DoubleSide});
    if(female&&top.material.map)top.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        'vec3 weave = texture2D(map, vUv).rgb; diffuseColor.rgb *= .68 + dot(weave, vec3(.14,.21,.14));');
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
    function step(phase,amplitude=1){
      const a=seated?0:T.MathUtils.clamp(amplitude,0,1);
      const stride=a*Math.sin(phase);
      const hip=bones[0];
      hip.position.y=seated?.525:rest[0].y-.009-.035*stride*stride;
      hip.rotation.y=-stride*.055;
      const torso=bones[1];
      const lean=pose==='work'?.16:seated?.065:held?.016:.025*a;
      torso.rotation.set(lean,.069*stride,0,'YXZ');
      const offset=diff(hip.position,rest[0]);
      torso.position.copy(rest[1]).add(offset);
      const follow=p=>diff(p,rest[1]).applyQuaternion(torso.quaternion).add(torso.position);
      bones[2].position.copy(follow(rest[2]));
      bones[2].rotation.set(held?.105:pose==='work'?.32:seated?.055:.015,.017*stride,(style-1.5)*.024);
      mount.position.copy(follow(V(0,0,0)));
      mount.quaternion.copy(torso.quaternion);
      for(const s of [1,-1]){
        const k=s>0?3:11,sh=k+3;
        const origin=diff(rest[k],rest[0]).applyQuaternion(hip.quaternion).add(hip.position);
        const lift=.088*a*Math.max(0,s*Math.cos(phase))**2;
        const ankle=V(s*.112,rest[k+2].y+lift,seated?.42+s*.036:.233*s*stride);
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
          wrist=follow(headset?V(s*.251,1.158,.347):V(s*.241,1.125,.293));
          dir=V(s*.065,.08,1);
        }else if(explaining){
          wrist=follow(V(.336,1.232,.345));
          dir=V(.38,.31,1);
        }else if(seated){
          const working=pose==='work';
          wrist=V(.142*s,working ? .829/size : .672,working ? .37 : .306);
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
    return actor;
  }
  window.MJActors={prepare,place};
})();
