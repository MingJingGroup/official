// Blender 植栽。单株只占一个实体网格，叶片、枝条和根部共享深度及静态投影。
// 分枝保留四档，远景和触屏减少二级梢，放大留下的末梢以维持树冠覆盖。
(() => {
  'use strict';
  const T = window.THREE, data = window.MJFloraData;
  if(!T || !data)return;
  const cache = new WeakMap();
  const small = matchMedia('(pointer:coarse),(max-width:820px)').matches;
  function decode(source) {
    const text=atob(source), bytes=new Uint8Array(text.length);
    for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
    return new DataView(bytes.buffer);
  }
  const unpack=(item,i)=>item.getInt16(i,true)/4096;
  function assemble(name,level) {
    const elm=name==='elm';
    let n=0,count=0;
    const nodes=[];
    for(const [vert,tri,instances] of data[name]){
      const v=decode(vert),f=decode(tri),m=decode(instances);
      for(let offset=0;offset<m.byteLength;offset+=25){
        if(m.getUint8(offset+24)<level)continue;
        const mat=Array.from({length:12},(_,k)=>unpack(m,offset+k*2));
        const s=elm&&m.byteLength>25?1+level*.13:1;
        nodes.push({v,f,mat,s}); n+=v.byteLength/9;count+=f.byteLength/2;
      }
    }
    const xyz=new Float32Array(3*n),rgb=new Uint8Array(3*n),idx=new Uint16Array(count);
    let i=0,j=0;
    for(const {v,f,mat:m,s} of nodes){
      const base=i/3;
      for(let k=0;k<v.byteLength;k+=9){
        const x=unpack(v,k)*s,y=unpack(v,k+2)*s,z=unpack(v,k+4)*s;
        const u=m[0]*x+m[1]*y+m[2]*z+m[3];
        const h=m[4]*x+m[5]*y+m[6]*z+m[7];
        const w=m[8]*x+m[9]*y+m[10]*z+m[11];
        xyz[i]=u;xyz[i+1]=h;xyz[i+2]=w;
        // 冠心和根部阻光。冠缘的阳面留出暖黄色叶梢。
        const exposure=elm?Math.min(1,.082*h+.043*(u*u+w*w)):0;
        const light=elm?.49+.67*exposure:name==='border'?.79+.68*h:1.06;
        rgb[i]=Math.min(255,v.getUint8(k+6)*light*(.96+.16*exposure));
        rgb[i+1]=Math.min(255,v.getUint8(k+7)*light);
        rgb[i+2]=Math.min(255,v.getUint8(k+8)*light);
        i+=3;
      }
      for(let k=0;k<f.byteLength;k+=2)idx[j++]=base+f.getUint16(k,true);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
    geometry.setAttribute('color',new T.BufferAttribute(rgb,3,true));
    geometry.setIndex(new T.BufferAttribute(idx,1));
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    return geometry;
  }
  function sprout(parent,name,level,x,y,z,rotation,width,height,palette=0){
    let owner=parent;while(owner.parent)owner=owner.parent;
    if(!cache.has(owner))cache.set(owner,new Map());
    const bank=cache.get(owner);
    const key=name+level;
    if(!bank.has(key))bank.set(key,assemble(name,level));
    const interior=name==='rubber'||name==='palm';
    const tone=interior?'pot':name+':'+palette;
    if(!bank.has(tone)){
      const args={side:T.DoubleSide,vertexColors:true};
      // 室外叶面轻透光，保留明暗两面的环境色。没有透明图层或矩形投影。
      const m=interior ? new T.MeshStandardMaterial({...args,roughness:.61,emissive:0x050602})
        :new T.MeshLambertMaterial({...args,color:[0xf4f9ff,0xfbddbd,0xcbedf2][palette],emissive:0x0a1007});
      m.shadowSide=T.DoubleSide;
      // 只驱动室外枝叶。根部、室内小树与桌上沙盘不受风力影响。
      if(!interior && owner.isScene){
        const wind=owner.userData.breeze || (owner.userData.breeze={value:0});
        const grass=name==='border';
        m.customProgramCacheKey=()=>grass?'meadow':'elm';
        m.onBeforeCompile=shader=>{
          shader.uniforms.breeze=wind;
          shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            vec3 branch=(modelMatrix*vec4(position,1.)).xyz;
            float wave=dot(vec2(.37,.19),branch.xz)-breeze*1.23;
            float ripple=sin(wave)+.38*sin(3.5*wave+.87*breeze+branch.y*1.32);
            float weight=${grass?'smoothstep(.04,.59,position.y)*.043':'smoothstep(2.5,8.,position.y)*.047*step(.32,length(modelMatrix[1].xyz))'};
            vec2 breezeDir=vec2(modelMatrix[0].x,modelMatrix[2].x);
            transformed.xz+=normalize(breezeDir)*weight*ripple;
          `);
        };
      }
      bank.set(tone,m);
    }
    const tree=new T.Mesh(bank.get(key),bank.get(tone));
    tree.name='flora:'+name+':'+level;
    tree.position.set(x,y,z);tree.scale.set(width,height,width);tree.rotation.y=rotation;
    tree.castShadow=name!=='border';tree.receiveShadow=true;
    parent.add(tree);
    return tree;
  }
  function orchard(K,parent){
    return (x,y,z,h,w=1)=>{
      const near=h>10&&z>16,lobby=h<3;
      const baseLevel=near?0:y<-2||Math.abs(x)>13||h<2?3:lobby||z<0?2:1;
      const level=Math.min(3,baseLevel+(small?1:0));
      const scale=h/8.7;
      const tint=Math.abs(Math.floor(x*13+z*3))%3;
      const tree=sprout(parent,'elm',level,x,y,z,Math.sin(x*1.75+z*2.71)*5,
        scale*w*(lobby?.81:1),scale,tint);
      if(y>=0)K.shadow(K.scene,x-.14*h,.014,z+.082*h,h*1.18,h*.79,.34);
      return tree;
    };
  }
  function border(parent,x,z,r,seed){
    const jardin=r<1;
    return sprout(parent,'border',jardin?3:Math.abs(x)>12?2:small?1:0,x,jardin?0:.447,z,seed*.29,
      r*.455,jardin?.7:.86+.2*Math.sin(seed),seed%3);
  }
  function pot(parent,x,y,z,h){
    const seed=Math.abs(37*(x+parent.position.x)+19*(z+parent.position.z)+13*h);
    const name=h>1.6||seed%3<1?'rubber':'palm';
    return sprout(parent,name,0,x,y,z,seed,h,h);
  }
  function miniature(parent,x,y,z,h=.46,rotation=0){
    const scale=h/9.52;
    return sprout(parent,'elm',3,x,y,z,rotation,scale,scale);
  }
  window.MJFlora={orchard,border,pot,miniature};
})();
