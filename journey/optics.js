// 探针只在材质环境变化时生成。镜头转动时由每个表面的法线和粗糙度决定反光。
window.createOptics = (renderer,invalidate) => {
  'use strict';
  const T=THREE,gl=renderer.getContext(),probes=new Map();
  const surfaces=createSurfaces(renderer,invalidate);
  let generator;
  function probe(kind){
    if(probes.has(kind))return probes.get(kind);
    const model=new T.Scene(),night=kind==='studio',day=kind==='outside';
    model.background=new T.Color(night?0x101623:day?0x748aa2:0x403936);
    const block=(x,y,z,w,h,d,tone,energy)=>{
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({
        color:new T.Color(tone).multiplyScalar(energy)
      }));
      o.position.set(x,y,z);model.add(o);
    };
    block(0,-3,0,30,.1,30,night?0x423e3b:0x715b42,night?.21:.47);
    if(day){
      block(-1,7,0,22,.1,30,0xc5e0ff,1.46);
      block(-2,3,-9,1.6,1.4,.1,0xffd591,10);
      for(let i=-6;i<=6;i++)block(i*1.45,-.95,-8,1.24,2+1.7*Math.cos(i*3),.1,0x1b232e,.85);
    }else{
      // 玻璃幕墙、窄边窗框、顶灯与暖色地板的反射，暗室给一组冷白柔光箱。
      for(let i=-3;i<=3;i++)
        block(5,1,i*1.5,.1,4.2,1.37,0xcbe6ff,night?.42:2.65);
      for(let i=-3;i<=3;i++)
        block(i*1.6,4,0,.122,.1,9,night?0xc2e2ff:0xffe8ce,5.2);
      block(-6,2,-3,.16,4,1.5,0xffcb90,2.55);
      block(1,2,6,3.6,2,.1,0xfff1da,night?.31:.94);
    }
    generator ||= new T.PMREMGenerator(renderer);
    const env=generator.fromScene(model,0,.05,30);
    model.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
    probes.set(kind,env);return env;
  }
  function prepare(stage,name){
    if(!renderer.capabilities.isWebGL2||stage.scene.environment)return;
    const kind=['cinema','tech','arcade'].includes(name)?'studio':
      ['arrival','childhood','future'].includes(name)?'outside':'daylight';
    stage.lightRig=kind;
    const env=probe(kind);
    stage.probe=env.texture;
    const tuned=new Set();
    stage.scene.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of [].concat(o.material)){
        if(!m?.isMeshStandardMaterial||m.envMap||tuned.has(m))continue;
        tuned.add(m);
        // 木饰面、墙布等哑光表面只使用场景照明，节省高分屏的逐像素探针采样。
        const metal=m.metalness||0;
        if(metal<.075&&m.roughness>.53)return;
        m.envMap=stage.probe;
        // 原站 r128 采用线性色值，保留原来照明对漫反射的贡献。
        m.envMapIntensity*=Math.min(1.1,(kind==='studio'?.13:.066)+metal*metal*.95);
        m.needsUpdate=true;
      }
    });
    surfaces.prepare(stage);
    surfaces.environment(kind,stage,generator);
  }
  function clearProbes(){
    surfaces.dispose();
    for(const env of probes.values())env.dispose();
    generator?.dispose();probes.clear();
  }
  const direct=stage=>renderer.render(stage.scene,stage.camera);
  if(!renderer.capabilities.isWebGL2)return {render:direct,prepare,dispose:clearProbes};
  const size=new T.Vector2(),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const mobile=matchMedia('(pointer:coarse)').matches;
  let target;
  const half=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
  const glow=half.clone();
  const uniforms={source:{value:null},depth:{value:null},field:{value:half.texture},halo:{value:glow.texture},
    lens:{value:new T.Vector2()},stride:{value:new T.Vector2()},clip:{value:new T.Vector2()},focus:{value:1},bloom:{value:.13},grade:{value:new T.Vector3()}};
  const vertexShader='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass=code=>new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,vertexShader,
    fragmentShader:`
      varying vec2 uv0;
      uniform sampler2D source,depth,field,halo;
      uniform vec2 stride,clip,lens;
      uniform float bloom,focus;
      uniform vec3 grade;
      float eye(vec2 uv){
        float d=texture2D(depth,uv).r;
        return clip.x/(1.-d*(1.-clip.x/clip.y));
      }
      float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    `+code
  });
  // 半分辨率计算遮蔽，两端采样抵消连续斜面。半径按视距和视场换算为米。
  const gather=pass(`
    float horizon(float z,vec2 dir,float span){
      vec2 u=vec2(z-eye(uv0+dir),z-eye(uv0-dir))/span;
      vec2 block=smoothstep(.018,.42,u)*(1.-smoothstep(1.,3.7,u));
      return max(block.x,block.y)*smoothstep(.008,.30,u.x+u.y);
    }
    void main(){
      float z=eye(uv0);
      vec2 d=.58*stride;
      vec3 c=(texture2D(source,uv0+d).rgb+texture2D(source,uv0-d).rgb
        +texture2D(source,uv0+vec2(-d.x,d.y)).rgb+texture2D(source,uv0+vec2(d.x,-d.y)).rgb)*.25;
      float ao=0.;
      if(z<42.){
        float r=clamp(.11*focus/z,2.,.029/stride.y);
        vec2 s=stride*r;
        float span=r*z/focus;
        ao=horizon(z,s*vec2(.21,.13),span*.25)+horizon(z,s*vec2(-.19,.3),span*.355)
          +horizon(z,s*vec2(.56,-.15),span*.58)+horizon(z,s*vec2(.27,.66),span*.71)
          +horizon(z,s*vec2(-.58,.72),span*.92)+horizon(z,s*vec2(.98,.36),span*1.04);
      }
      // 近距离皮肤和细小五官用材质自带的遮蔽。减弱跨过耳、发、下颌的屏幕空间采样。
      ao*=mix(.12,1.,smoothstep(1.2,4.3,z));
      gl_FragColor=vec4(c*smoothstep(.57,1.08,luma(c)),ao/6.);
    }`);
  // 低分辨率的镜头光晕只采集高光，主画面与文字不参与模糊。
  const scatter=pass(`
    void main(){
      vec3 light=texture2D(field,uv0).rgb;
      vec2 turn=vec2(.72,.695),delta=vec2(1.,0.);
      for(int i=0;i<8;i++){
        vec2 r=delta*stride*clamp(.009/stride.y,5.,22.);
        light+=texture2D(field,uv0+r).rgb+.6*texture2D(field,uv0+r*2.55).rgb;
        delta=mat2(turn.x,turn.y,-turn.y,turn.x)*delta;
      }
      gl_FragColor=vec4(light/13.8,1.);
    }`);
  const finish=pass(`
    // 只在人物特写使用后焦散景。排除较近的采样，保持发梢和手里实物的边缘。
    vec3 portrait(vec3 c){
      if(lens.y<.01)return c;
      float coc=clamp(1.-lens.x/eye(uv0),0.,1.)*lens.y;
      if(coc<.06)return c;
      vec2 radius=stride*min(14.,.006/stride.y)*coc;
      vec2 dir=vec2(.866,.5);
      vec3 total=c;
      float weight=1.;
      for(int i=0;i<16;i++){
        vec2 uv=uv0+dir*radius*sqrt((float(i)+.5)/16.);
        float w=smoothstep(lens.x,lens.x+.36,eye(uv));
        total+=texture2D(source,uv).rgb*w;
        weight+=w;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return mix(c,total/weight,smoothstep(.06,.45,coc));
    }
    void main(){
      vec2 x=vec2(stride.x,0.),y=vec2(0.,stride.y);
      vec3 c=texture2D(source,uv0).rgb;
      vec3 near=(texture2D(source,uv0+x).rgb+texture2D(source,uv0-x).rgb+
        texture2D(source,uv0+y).rgb+texture2D(source,uv0-y).rgb)*.25;
      c+=clamp((c-near)*.31,vec3(-.032),vec3(.032));
      vec4 local=texture2D(field,uv0);
      float shade=local.a;
      if(stride.x>0.00049)shade=.5*local.a+.125*(texture2D(field,uv0+2.*x).a+texture2D(field,uv0-2.*x).a+
        texture2D(field,uv0+2.*y).a+texture2D(field,uv0-2.*y).a);
      c*=1.-.54*shade*(1.-smoothstep(.36,.86,luma(c)));
      c=portrait(c);
      vec2 r=stride*7.;
      vec3 spread;
      if(stride.x<0.00049)spread=texture2D(halo,uv0).rgb*4.;
      else spread=texture2D(halo,uv0+r).rgb+texture2D(halo,uv0-r).rgb+
        texture2D(halo,uv0+vec2(-r.x,r.y)).rgb+texture2D(halo,uv0+vec2(r.x,-r.y)).rgb;
      c+=bloom*(.21*spread+.16*local.rgb);
      // 保留亮部色阶，在光源周围叠加少量水平散射。主画面仍逐像素采样。
      vec2 streak=vec2(.013,0.);
      vec3 leak=texture2D(halo,uv0+streak).rgb+texture2D(halo,uv0-streak).rgb;
      c+=grade.z*leak*vec3(.032,.038,.047);
      vec3 over=max(c-.75,vec3(0.));
      c=min(c,.75)+over/(1.+over*2.25);
      c=mix(c,c*c*(3.-2.*c),.24);
      float l=luma(c);
      c=mix(c,vec3(l),.05);
      float mids=4.*l*max(0.,1.-l);
      c+=vec3(-.012,.008,.023)*(1.-l)*grade.x+vec3(.026,.006,-.017)*l*grade.y;
      c+=mids*vec3(.018,.016,.009);
      c*=1.-.072*smoothstep(.12,.55,dot(uv0-.5,uv0-.5));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
      gl_FragColor=vec4(c+grain*.010,1.);
    }`);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),finish);
  quad.frustumCulled=false;scene.add(quad);
  const subject=new T.Vector3();
  let bypass=false;
  function render(stage){
    stage.mirror?.refresh();
    renderer.getDrawingBufferSize(size);
    if(bypass)return direct(stage);
    if(!target||size.x!==target.width||size.y!==target.height){
      target?.dispose();
      const pixels=size.x*size.y;
      const msaa=pixels<4100000&&gl.getParameter(gl.MAX_SAMPLES)>1;
      const Ctor=msaa?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget;
      const hdr=!mobile&&pixels<5500000&&gl.getExtension('EXT_color_buffer_float')
        &&(!msaa||gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.includes(4));
      target=new Ctor(size.x,size.y,{
        minFilter:T.NearestFilter,magFilter:T.NearestFilter,stencilBuffer:false,
        depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType),
        type:hdr?T.HalfFloatType:T.UnsignedByteType
      });
      target.samples=msaa?(mobile?2:4):0;
      renderer.setRenderTarget(target);
      bypass=gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE;
      renderer.setRenderTarget(null);
      if(bypass)return direct(stage);
      const divide=pixels>3900000?3:2;
      half.setSize(Math.ceil(size.x/divide),Math.ceil(size.y/divide));
      glow.setSize(Math.ceil(size.x/6),Math.ceil(size.y/6));
      uniforms.source.value=target.texture;uniforms.depth.value=target.depthTexture;
      uniforms.stride.value.set(1/size.x,1/size.y);
    }
    if(stage.subject&&stage.portrait){
      stage.subject.getWorldPosition(subject);
      uniforms.lens.value.set(stage.camera.position.distanceTo(subject)+.36,stage.portrait);
    }else uniforms.lens.value.set(0,0);
    uniforms.clip.value.set(stage.camera.near,stage.camera.far);
    uniforms.focus.value=.5*size.y*stage.camera.projectionMatrix.elements[5];
    if(stage.lightRig==='studio')uniforms.grade.value.set(1.16,.49,1.);
    else if(stage.lightRig==='outside')uniforms.grade.value.set(.63,.92,.64);
    else uniforms.grade.value.set(.58,.61,.33);
    uniforms.bloom.value=stage.lightRig==='studio' ? .18:.135;
    renderer.setRenderTarget(target);direct(stage);
    for(const m of [gather,scatter,finish]){
      quad.material=m;
      renderer.setRenderTarget(m===gather?half:m===scatter?glow:null);
      renderer.render(scene,camera);
    }
  }
  return {prepare,render,dispose(){
    target?.dispose();half.dispose();glow.dispose();
    for(const m of [gather,scatter,finish])m.dispose();
    quad.geometry.dispose();clearProbes();
  }};
};
