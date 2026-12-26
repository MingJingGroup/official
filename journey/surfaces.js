// 明境材质库。贴图由不同楼层共用，仅在第一次看见对应材质时请求。
window.createSurfaces=function(renderer,invalidate){
  'use strict';
  const T=THREE,base='./surfaces/',textures=new Map(),probes=new Map();
  let disposed=false;
  const hdrSource={daylight:'studio_country_hall',studio:'blue_photo_studio',outside:'industrial_sunset_02'};
  const palette={wood:'wood_table_001',slab:'concrete_floor_02',lime:'plastered_wall_04'};
  function sample(name,part){
    const key=palette[name]+'_'+part+'_1k.jpg';
    if(textures.has(key))return textures.get(key);
    const normal=part==='nor_gl';
    const tex=new T.DataTexture(new Uint8Array(normal?[128,128,255,255]:[128,128,128,255]),1,1);
    tex.needsUpdate=true;
    const result={value:tex};
    textures.set(key,result);
    new T.TextureLoader().load(base+key,map=>{
      if(disposed){map.dispose();return}
      map.wrapT=map.wrapS=T.RepeatWrapping;
      map.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
      result.value.dispose();result.value=map;invalidate();
    },undefined,()=>{ /* 无网络时保留中性法线和程序纹理。 */ });
    return result;
  }
  // 本地三张等距柱状 Radiance 文件均为正向 X、反向 Y，逐行拆解 RGBE 分量。
  function radiance(buffer){
    const src=new Uint8Array(buffer);
    const header=new TextDecoder().decode(src.subarray(0,512));
    const line=/-Y (\d+) \+X (\d+)\n/.exec(header);
    if(!line||line[1]!=='512'||line[2]!=='1024')throw Error('不支持的环境贴图');
    const w=1024,h=512,half=T.DataUtils.toHalfFloat;
    const data=new Uint16Array(w*h*4);
    const scan=new Uint8Array(4*w);
    let p=line.index+line[0].length;
    for(let y=0;y<h;y++){
      if(src[p++]!==2||src[p++]!==2||src[p++]!==4||src[p++]!==0)throw Error('扫描线损坏');
      for(let i=0;i<scan.length;){
        const n=src[p++],count=n>128?n-128:n;
        if(!n||i+count>scan.length)throw Error('压缩数据不完整');
        if(n>128)scan.fill(src[p++],i,i+count);
        else{scan.set(src.subarray(p,p+count),i);p+=count}
        i+=count;
      }
      for(let x=0;x<w;x++){
        const k=((h-1-y)*w+x)*4,exp=2**(scan[3*w+x]-136);
        for(let c=0;c<3;c++)data[k+c]=half(Math.min(46,scan[w*c+x]*exp));
        data[k+3]=0x3c00;
      }
    }
    const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
    tex.mapping=T.EquirectangularReflectionMapping;
    tex.minFilter=tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  function environment(kind,stage,generator){
    if(location.protocol==='file:'||!renderer.capabilities.isWebGL2)return;
    if(!probes.has(kind)){
      probes.set(kind,fetch(base+hdrSource[kind]+'.hdr').then(async response=>{
        if(!response.ok)return;
        const buffer=await response.arrayBuffer();
        if(disposed)return;
        const map=radiance(buffer);
        try{return generator.fromEquirectangular(map)}finally{map.dispose()}
      }).catch(()=>null));
    }
    probes.get(kind).then(capture=>{
      if(disposed||stage.released||!capture)return;
      const source=stage.probe;
      stage.probe=capture.texture;
      stage.scene.traverse(item=>{
        if(item.isMesh)for(const m of [].concat(item.material)){
          if(m?.envMap===source)m.envMap=stage.probe;
        }
      });
      invalidate();
    });
  }
  // 在世界尺度上铺设扫描材质。方向由面的主轴确定，合批后木方与墙板仍保持连续。
  function surface(material,kind,mirror){
    const maps=kind&&{
      mjBase:sample(kind,'diff'),mjNormal:sample(kind,'nor_gl'),
      ...(kind==='lime'?{}:{mjRough:sample(kind,'rough')})
    };
    const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-surface-'+kind+(mirror?'-mirror':'');
    material.onBeforeCompile=function(shader,...args){
      previous.call(this,shader,...args);
      const v='varying vec3 mjPoint; varying vec3 mjAxis;\n';
      shader.vertexShader=v+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        mat4 mjFrame=modelMatrix;
        #ifdef USE_INSTANCING
          mjFrame=mjFrame*instanceMatrix;
        #endif
        mjPoint=(mjFrame*vec4(transformed,1.)).xyz;
        mjAxis=abs(normalize(mat3(mjFrame)*objectNormal));`);
      shader.fragmentShader=v+shader.fragmentShader;
      if(kind){
        Object.assign(shader.uniforms,maps);
        const timber=kind==='wood',stone=kind==='slab';
        shader.fragmentShader='uniform sampler2D mjBase,mjNormal,mjRough;\n'+shader.fragmentShader
          .replace('#include <map_fragment>',`
            #include <map_fragment>
            vec2 mjST=mjAxis.y>max(mjAxis.x,mjAxis.z)?mjPoint.xz:
              (mjAxis.z>mjAxis.x?mjPoint.xy:mjPoint.zy);
            mjST=${timber?'mjST.yx*vec2(1.32,.57)':'mjST*.43'};
            vec3 mjDetail=texture2D(mjBase,mjST).rgb;
            vec2 mjSlope=texture2D(mjNormal,mjST).xy*2.-1.;
            float mjWear=${kind==='lime'?'.51':'texture2D(mjRough,mjST).r'};
            diffuseColor.rgb *= ${timber?'clamp(vec3(.45,.42,.39)+mjDetail*vec3(2.25,4.45,6.35),.32,1.47)':
              stone?'(.60+.79*mjDetail)': '(.66+.57*mjDetail)'};
          `)
          .replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            roughnessFactor=clamp(roughnessFactor+.34*(mjWear-.55),.18,1.);
          `)
          .replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            vec3 mjTangent=cross(dFdy(vViewPosition),normal)*dFdx(mjST.x)+cross(normal,dFdx(vViewPosition))*dFdy(mjST.x);
            vec3 mjBinormal=cross(dFdy(vViewPosition),normal)*dFdx(mjST.y)+cross(normal,dFdx(vViewPosition))*dFdy(mjST.y);
            float mjInv=inversesqrt(max(1e-17,max(dot(mjTangent,mjTangent),dot(mjBinormal,mjBinormal))));
            normal=normalize(normal-(mjTangent*mjSlope.x+mjBinormal*mjSlope.y)*mjInv*${stone?'.48':'.69'});
          `);
      }
      if(!mirror)return;
      Object.assign(shader.uniforms,mirror.uniforms);
      shader.fragmentShader='uniform sampler2D mjReflection;uniform mat4 mjMatrix;uniform float mjGloss;\n'+shader.fragmentShader
        .replace('#include <tonemapping_fragment>',`
          vec4 mjUV=mjMatrix*vec4(mjPoint,1.);
          vec2 at=mjUV.xy/max(.01,mjUV.w)*.5+.5;
          float viewY=abs(normalize(cameraPosition-mjPoint).y);
          float fresnel=.21+.79*pow(1.-viewY,3.);
          vec2 delta=vec2(.0016,.0072)*(.21+roughnessFactor);
          at+=${kind?'mjSlope*.017':'vec2(.0)'};
          vec3 reflected=texture2D(mjReflection,at).rgb*.32;
          reflected+=.19*(texture2D(mjReflection,at+delta).rgb+texture2D(mjReflection,at-delta).rgb);
          delta*=vec2(-1.86,2.32);
          reflected+=.15*(texture2D(mjReflection,at+delta).rgb+texture2D(mjReflection,at-delta).rgb);
          float k=mjGloss*fresnel*smoothstep(.65,.97,mjAxis.y)*${kind?'clamp(1.26-.5*mjWear,.56,1.1)':'1.'};
          gl_FragColor.rgb=mix(gl_FragColor.rgb,reflected,k*.70)+reflected*k*.21;
          #include <tonemapping_fragment>
        `);
    };
    material.needsUpdate=true;
  }
  // 平面反射用真实镜像视锥，斜近裁剪面裁掉台面或地板以下的物体。
  function reflector(K,desc){
    const {mesh,height,strength}=desc;
    const mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(2,2);
    const n=new T.Vector3(0,1,0),dir=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
    const projection=new T.Matrix4(),size=new T.Vector2();
    const uniforms={mjReflection:{value:target.texture},mjMatrix:{value:projection},mjGloss:{value:0}};
    const prev=new T.Matrix4();
    let last=-1000;
    function refresh(){
      const cam=K.camera;
      if(!mesh.visible||cam.position.y<=height+.04||(desc.visible&&!desc.visible())){
        uniforms.mjGloss.value=0;
        return;
      }
      cam.updateMatrixWorld();
      const t=performance.now();
      const moved=!prev.equals(cam.matrixWorld);
      if(t-last<(moved?21:112)&&uniforms.mjGloss.value)return;
      prev.copy(cam.matrixWorld);last=t;
      renderer.getDrawingBufferSize(size);
      const ratio=Math.min(.46,832/Math.max(size.x,size.y));
      target.setSize(Math.ceil(size.x*ratio),Math.ceil(size.y*ratio));
      mirror.position.copy(cam.position);mirror.position.y=2*height-cam.position.y;
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);
      mirror.lookAt(cam.getWorldDirection(dir).reflect(n).add(mirror.position));
      mirror.updateMatrixWorld();mirror.projectionMatrix.copy(cam.projectionMatrix);
      projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      plane.set(n,-height-.008).applyMatrix4(mirror.matrixWorldInverse);
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      const e=mirror.projectionMatrix.elements;
      q.set(Math.sign(clip.x)/e[0],Math.sign(clip.y)/e[5],-1,(1+e[10])/e[14]);
      clip.multiplyScalar(2/clip.dot(q));
      e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
      mesh.visible=false;renderer.shadowMap.autoUpdate=false;
      try{renderer.setRenderTarget(target);renderer.render(K.scene,mirror)}
      finally{renderer.setRenderTarget(old);mesh.visible=true;renderer.shadowMap.autoUpdate=auto}
      uniforms.mjGloss.value=strength;
    }
    return {uniforms,refresh,dispose:()=>target.dispose()};
  }
  function prepare(K){
    if(!renderer.capabilities.isWebGL2||location.protocol==='file:')return;
    if(K.reflector)K.mirror=reflector(K,K.reflector);
    const seen=new Set();
    K.scene.traverse(node=>{
      const m=node.material;
      if(!m?.isMeshStandardMaterial||seen.has(m)||node.isSkinnedMesh)return;
      seen.add(m);
      const kind=m.userData.scan||(m.map&&m.map===K.wood.map?'wood':null);
      const mirror=K.reflector?.mesh.material===m?K.mirror:null;
      if(kind||mirror)surface(m,kind,mirror);
    });
  }
  function dispose(){
    disposed=true;
    for(const t of textures.values())t.value.dispose();
    for(const p of probes.values())p.then(x=>x?.dispose());
  }
  return {prepare,environment,dispose};
};
