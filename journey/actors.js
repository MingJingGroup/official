/* 本地人体模型与蒙皮，原始素材和许可见 cast/SOURCES.md。 */
(() => {
  'use strict';
  const T=window.THREE;
  const base=new URL('cast/',document.currentScript.src);
  const maps=['male','female','eyelashes01','short01','short02','short03','bob02','ponytail01','male_elegantsuit01','female_elegantsuit01','female_casualsuit01','shoes03'];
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
    // 独立的近景网格与烘焙阴影。弱网或资源缺失时继续使用原始蒙皮网格。
    const textures=Promise.all([next(),next(),next(),next(),resource('tailored.js',true)]);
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
  function geometry([count,encoded],profile,child,key,refine){
    // Blender 的近景上衣有单独的高密度拓扑。其余部件复用原权重和 UV，
    // 每点仅增加三个 1/8 毫米的有符号偏移，以及一个烘焙遮蔽值。
    const baked=refine&&window.MJActors.tailored?.[key];
    const tailored=Array.isArray(baked);
    if(tailored)[count,encoded]=baked;
    const shading=baked&&atob(tailored?baked[2]:baked);
    const ao=shading&&new Float32Array(count*3);
    const v=new T.Vector3();
    const raw=atob(encoded), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const shorts=new Int16Array(bytes.buffer),uints=new Uint16Array(bytes.buffer);
    const p=new Float32Array(3*count),uv=new Float32Array(2*count),bones=new Uint16Array(4*count),weights=new Float32Array(4*count);
    const skin=key.endsWith('_skin'),lashes=key==='eyelashes01';
    const facial=skin||lashes||key==='high-poly';
    const face=facial?new Float32Array(count*4):null;
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++){
        p[3*i+j]=shorts[9*i+j]/15000;
        if(ao&&!tailored)p[3*i+j]+=(shading.charCodeAt(4*i+j)<<24>>24)/8000;
      }
      if(ao){
        const occlusion=shading.charCodeAt(tailored?i:i*4+3)/255;
        const value=skin?.44+.56*occlusion:occlusion;
        ao.fill(value,3*i,3*i+3);
      }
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
        // 短发前额的发网收进发束内，转头时也不会穿出新的分缝。
        if(key==='short03'&&window.MJHair&&profile.swept){
          p[3*i+2]-=.011*T.MathUtils.smoothstep(z,.087,.124)*T.MathUtils.smoothstep(y,1.65,1.69);
        }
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
    if(ao)geo.setAttribute('color',new T.BufferAttribute(ao,3));
    if(face)geo.setAttribute('expression',new T.BufferAttribute(face,4));
    geo.setIndex(new T.BufferAttribute(uints.subarray(count*9),1));
    geo.computeVertexNormals();
    return geo;
  }

  function spectacles(head,female,near) {
    const metal=new T.MeshStandardMaterial({color:female?0x70503b:0x453930,roughness:.28,metalness:.57});
    const y=female?.035:.045,z=female?.105:.104;
    function frame(points,loop=false,radius=female?.00091:.00121){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),loop);
      head.add(new T.Mesh(new T.TubeGeometry(curve,loop?42:15,radius,6,loop),metal));
      if(near&&loop){
        const points=curve.getPoints(42);
        const center=new T.Vector3(points[0].x<0?-.034:.034,y,z+.0006);
        const fan=[];
        for(let i=0;i<points.length-1;i++)fan.push(center,points[i],points[i+1]);
        const glass=new T.MeshStandardMaterial({color:0xafd9e2,roughness:.17,transparent:true,opacity:.077,depthWrite:false,side:T.DoubleSide});
        const lens=new T.BufferGeometry().setFromPoints(fan);
        lens.computeVertexNormals();
        head.add(new T.Mesh(lens,glass));
      }
    }
    for(const s of [-1,1]){
      frame([[.009,.007],[.018,.016],[.038,.018],[.059,.013],[.06,.001],[.052,-.014],[.031,-.018],[.014,-.011]].map(
        ([dx,dy])=>[s*dx,y+dy,z-dx*.085]),true);
      frame([[s*.061,y+.007,z-.005],[s*.07,y+.007,z-.007],[s*.075,y+.007,z-.026],[s*.079,y-.001,.015],[s*.076,y-.016,-.008]]);
    }
    frame([[-.009,y+.007,z-.001],[0,y+.01,z+.003],[.009,y+.007,z-.001]]);
  }

  // 只缓存美术分镜里的局部肤色样本。近景用 256 × 256 含 mip，约 341 KiB。
  // 纹理不参与首屏就绪判断。采样或加载失败时继续使用角色自己的肤色、眉毛与五官。
  let briefing;
  function skinSample(mat){
    if(!briefing)briefing=resource('../art/briefing.jpg').then(image=>{
      if(!image||image.naturalWidth!==1536||image.naturalHeight!==1024)return null;
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d');
      if(!ctx)return null;
      ctx.drawImage(image,630,96,256,256,0,0,256,256);
      return canvas;
    });
    const source={value:null},blend={value:0};
    let disposed=false;
    mat.addEventListener('dispose',()=>{disposed=true;source.value?.dispose()});
    briefing.then(canvas=>{
      if(!canvas||disposed)return;
      source.value=new T.CanvasTexture(canvas);
      blend.value=1;
    });
    return {skinSource:source,skinMix:blend};
  }

  // 眼球着色与睑缘运动基于绑定网格。每个角色持有独立的眨眼和注视参数。
  function expression(mat,kind,signals,hero=false,focused=false,tablet=null){
    const sample=hero&&base.protocol!=='file:'?skinSample(mat):null;
    mat.customProgramCacheKey=()=>sample?'skin-assistant':kind;
    if(sample)mat.defines.MJ_PORTRAIT=1;
    if(tablet)mat.defines.MJ_TABLET=1;
    mat.onBeforeCompile=shader=>{
      if(sample)Object.assign(shader.uniforms,sample);
      shader.uniforms.mood={value:signals};
      shader.uniforms.attentive={value:+focused};
      if(tablet){
        shader.uniforms.toTablet={value:tablet.inverse};
        shader.uniforms.fromTablet={value:tablet.world};
        // 在当前平板局部坐标系内微调握姿。大拇指托住背板，四指沿正面收拢。
        shader.vertexShader='uniform mat4 toTablet,fromTablet;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
          #include <skinning_vertex>
          if(abs(position.x)>.4 && position.y<1.1){
            vec3 local=(toTablet*vec4(transformed,1.)).xyz;
            float reach=1.-smoothstep(.177,.213,abs(local.x));
            if(abs(position.x)<.451){
              local.z-=.029*reach;
            }else if(local.z>-.035){
              vec2 finger=local.yz-vec2(-.026,.028);
              finger=mat2(.897,-.441,.441,.897)*finger;
              float blend=reach*smoothstep(-.035,.004,local.z);
              local.yz=mix(local.yz,finger+vec2(-.026,.024),blend);
              local.y-=.011*reach*smoothstep(-.01,.019,local.y);
              float fingers=blend*(1.-smoothstep(.187,.214,abs(local.x)));
              local.y=mix(local.y,-.031+(local.y+.031)*.72,fingers);
              local.x+=sign(local.x)*max(.193-abs(local.x),0.)*.30*fingers;
              float gap=.012-.037*smoothstep(.193,.21,abs(local.x));
              local.z=mix(local.z,max(local.z,gap),1.-smoothstep(1.003,1.023,position.y));
            }
            transformed=(fromTablet*vec4(local,1.)).xyz;
          }
        `);
      }
      const shared='uniform vec4 mood; uniform float attentive; varying vec4 localFace;\n';
      shader.vertexShader=shared+'attribute vec4 expression;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        localFace=expression;
        #ifndef MJ_FACE_RIG
        float opening=expression.y-.0027*pow(abs(abs(expression.x)-31.),2.);
        float upper=smoothstep(-.97,1.25,opening);
        float gate=mood.x*expression.w;
        // 微笑时下睑与面颊一起上提。闭眼时恢复单独的闭合距离。
        transformed.y+=gate*mix(.00155,-.0087,upper)
            +expression.w*(1.-mood.x)*mix(.00076,-.00039,upper)*mood.w;
        transformed.z+=gate*upper*.0016;
        float side=sign(expression.x);
        float corner=(abs(expression.x)-23.)/14.;
        float lip=(expression.y+69.)/14.;
        float front=smoothstep(-1.,7.,expression.z);
        float smile=exp(-corner*corner-lip*lip)*front;
        // 放松静止时的嘴角。微笑时颧肌和眉弓也随之变化，左右略微错开。
        transformed.y+=(mood.w*.00236-.00251+side*.00039-attentive*.00242)*smile;
        transformed.x+=((mood.w-.42)*.00132-attentive*.00194)*side*smile;
        vec2 cheek=(vec2(abs(expression.x),expression.y)-vec2(36.,-31.))/vec2(15.,19.);
        vec2 arch=(vec2(abs(expression.x),expression.y)-vec2(28.,19.))/vec2(19.,8.);
        transformed.y+=mood.w*front*(.00161*exp(-dot(cheek,cheek))+
            (.00105+.00036*side)*exp(-dot(arch,arch)));
        // 实验室助手观察设备时，更专注地扬起一侧眉梢，略微收起微笑。
        transformed.y+=attentive*front*(.00189-.00076*side)*exp(-dot(arch,arch));
        #endif
      `);
      shader.fragmentShader=shared+shader.fragmentShader;
      if(kind==='lash'){
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          diffuseColor.a*=mix(.08,1.34,smoothstep(-4.,1.,localFace.y));
        `);
        return;
      }
      if(kind==='iris'){
        shader.vertexShader=shared+'attribute vec4 expression;\n'+T.ShaderLib.standard.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n localFace=expression;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 d=localFace.xy-vec2(sign(localFace.x)*(31.1+.72*attentive),1.12)-mood.yz;
          float r=length(d), angle=atan(d.y,d.x);
          // 缩小到全身景时抑制放射纹，保留虹膜暗缘和角膜反射。
          float radial=sin(angle*28.+sin(r*3.))+.7*cos(angle*49.-r*.58);
          float detail=1.-smoothstep(.36,1.5,length(fwidth(d)));
          vec3 iris=vec3(.19,.125,.081)*(.87+.17*detail*radial);
          iris*=clamp(.88-.059*d.y,.45,1.22)*mix(vec3(1.),vec3(.92,1.1,1.18),attentive);
          iris=mix(vec3(.025,.019,.022),iris,smoothstep(2.46,3.01,r));
          iris*=1.-.5*smoothstep(4.73,5.86,r);
          vec3 white=mix(vec3(.394,.32,.295),vec3(.626,.573,.529),1.-smoothstep(6.4,11.8,r));
          float lid=1.-.45*smoothstep(.2,4.1,localFace.y+mood.x*5.);
          diffuseColor.rgb=mix(iris,white,smoothstep(5.48,6.39,r))*lid;
          diffuseColor.a=1.;
        `).replace('#include <tonemapping_fragment>',`
          // 窗格高光随观察方向在眼球曲面上移动，眼睑闭合时由蒙皮遮挡。
          vec2 shine=d-.8*normal.xy;
          vec2 pane=abs(shine-vec2(-1.84,1.29));
          float specDot=1.-smoothstep(.22,1.1,mix(length(pane),max(pane.x,pane.y*1.4),.61));
          specDot+=.48*(1.-smoothstep(.08,.69,length(shine-vec2(-.38,1.27))));
          specDot+=.27*(1.-smoothstep(.12,.72,length(shine-vec2(2.23,-1.8))));
          float crescent=smoothstep(.0,2.5,-d.y)*exp(-pow(abs((r-4.72)/1.36),2.));
          float sky=smoothstep(-2.4,2.5,shine.y)*(1.-smoothstep(3.5,6.,r));
          gl_FragColor.rgb+=diffuseColor.rgb*.16+vec3(.104,.113,.146)*sky+
            vec3(1.,.98,.94)*specDot+vec3(.095,.056,.031)*crescent;
          #include <tonemapping_fragment>
        `);
      }else{
        if(sample)shader.fragmentShader='uniform sampler2D skinSource;uniform float skinMix;\n'+shader.fragmentShader;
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
          float browY=15.+4.2*sin(u*2.78)-1.2*u+.9*sin(u*5.)+attentive*(5.*u-1.7);
          float hairs=p.x-(.18+u*1.33)*(p.y-browY);
          float feather=(.69*sin(5.2*hairs+sin(3.*hairs))+.31*cos(7.46*hairs))*
            (1.-smoothstep(.31,1.74,fwidth(p.x)));
          float width=3.52-2.44*u;
          float aa=clamp(fwidth(p.y)*.64,.5,3.);
          float brow=1.-smoothstep(width*.56-aa,width*1.3+aa,abs(p.y-browY+.55*feather));
          brow*=smoothstep(6.,21.,p.x)*(1.-smoothstep(34.,51.,p.x))*front;
          float shadeEye=exp(-pow(abs((p.y-4.)/5.6),2.)-pow(abs((p.x-31.)/16.),4.))*front;
          // 低频肤色和毛孔分开处理，保留鼻唇与眼周原始的色差。
          vec3 skinTone=vec3(.697,.507,.436);
          #ifndef USE_MAP
            // 文件直开或原肤色纹理未到达时，照样保留眼窝、鼻翼与嘴唇的色阶。
            diffuseColor.rgb*=vec3(.818,.618,.53);
            vec2 lipUV=(p-vec2(0.,-69.+.105*p.x))/vec2(23.,8.);
            float tintLip=(1.-smoothstep(.62,1.27,length(lipUV)))*front;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.589,.279,.242),tintLip);
            vec2 noseUV=(p-vec2(10.,-47.))/vec2(4.,1.84);
            diffuseColor.rgb*=1.-.3*socket-.42*exp(-dot(noseUV,noseUV))*front;
          #endif
          diffuseColor.rgb=mix(diffuseColor.rgb,skinTone,.29*smoothstep(-97.,-25.,localFace.z)*(1.-max(socket,lips)));
          diffuseColor.rgb*=vec3(.976,.999,1.042)+blush*vec3(.062,-.036,-.021)+lips*vec3(.023,-.08,-.035);
          diffuseColor.rgb*=1.-.21*shadeEye;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.094,.064,.056),brow*(.73+.13*feather));
          #ifdef MJ_PORTRAIT
            // 绑定姿态的瞳距、鼻尖、嘴角标定到参考图。排除眼球、发际和耳侧，背面从不投影。
            vec2 lipDist=p*vec2(.026,.047)+vec2(0.,3.24);
            float perioral=exp(-lipDist.y*lipDist.y-pow(lipDist.x,4.));
            float offX=localFace.x*(1.32+.284*perioral);
            vec2 px=vec2(754.25+offX-.146*p.y+.19*max(localFace.z-21.,0.),
                         206.5-.12*offX-p.y*(1.22+.14*smoothstep(0.,18.,p.y)));
            vec3 sampleTone=texture2D(skinSource,(px-vec2(630.,352.))/vec2(256.,-256.)).rgb;
            float excludeEye=smoothstep(.91,1.76,length((p-vec2(31.,-2.))/vec2(16.6,8.3)));
            float zone=front*smoothstep(-111.,-87.,p.y)*(1.-smoothstep(46.,67.,p.y));
            zone*=1.-smoothstep(37.,56.,p.x+max(0.,p.y-8.)*.28+perioral*11.);
            // 去掉美术分镜的侧光倾向，保留局部肤色变化与小范围阴影。
            vec3 tint=sampleTone*vec3(1.09,1.14,1.19)+vec3(.045,.034,.028);
            tint+=vec3(.102,.074,.051)*clamp(-localFace.x/38.,-1.,1.);
            tint*=mix(vec3(1.),vec3(.97,.92,.96),attentive);
            // 口裂由唇颌形变控制，排除分镜中的静态合唇线。保留原有唇面颗粒和鼻唇沟。
            float rich=exp(-pow(abs((p.y-browY)/7.),2.));
            float intensity=mix(.799,.91,rich)-.14*attentive;
            float line=1.-smoothstep(.7,3.6,abs(p.y+68.4-.11*p.x));
            intensity*=1.-.86*line*(1.-smoothstep(17.,24.,p.x));
            diffuseColor.rgb=mix(diffuseColor.rgb,tint,skinMix*zone*excludeEye*intensity);
            vec2 bag=(p-vec2(31.,-10.5))/vec2(15.,7.);
            float underEye=exp(-dot(bag,bag))*front;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.801,.608,.529),.19*underEye);
            // 眼睑局部坐标随蒙皮变形，眼线由睫毛根部向外眦收尖。
            float lidEdge=5.06-.031*(p.x-33.)*(p.x-33.);
            lidEdge=mix(lidEdge,1.39+.19*(p.x-44.),smoothstep(42.,45.,p.x));
            float tail=smoothstep(18.,32.,p.x)*(1.-smoothstep(42.,48.,p.x));
            float liner=1.-smoothstep(.23,.85+aa,abs(p.y-lidEdge));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.069,.037,.03),.71*liner*tail*front);
            // 上唇暗面与下唇湿润的反光在说话时分别随两个唇缘走。
            float lipY=p.y+70.46-.183*p.x;
            float lowerLip=exp(-pow(abs(lipY+4.)/2.72,2.))*lips;
            float upperLip=exp(-pow(abs(lipY-2.)/3.1,2.))*lips;
            float textureLip=sin(p.x*3.1+sin(p.x*2.8)+p.y*.29);
            diffuseColor.rgb*=1.-.13*upperLip-.073*lowerLip*textureLip;
          #endif
          #ifdef USE_MAP
            vec3 grain=fract(vec3(vUv.xyx)*vec3(4763.7,7937.3,1235.1));
            grain+=dot(grain,grain.yzx+17.17);
            diffuseColor.rgb+=.016*(fract((grain.x+grain.y)*grain.z)-.5);
          #endif
        `).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          #ifdef MJ_PORTRAIT
            vec2 bridge=p*vec2(.069,.031)+vec2(0.,.94);
            float gloss=dot(bridge,bridge);
            // 鼻梁与唇缘在转头时捕捉高光，避免整张脸呈现相同的反射强度。
            roughnessFactor-=.092*front*exp(-gloss)+.118*lips+.074*lowerLip+.057*blush;
            diffuseColor.rgb*=vec3(1.)+vec3(.034,-.006,-.002)*blush+vec3(.061,-.039,-.022)*lips;
          #endif
        `).replace('#include <tonemapping_fragment>',`
          vec3 colour=gl_FragColor.rgb;
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          colour+=diffuseColor.rgb*vec3(.226,.227,.211)*(1.-smoothstep(.08,.66,colour.r));
          colour+=rim*vec3(.082,.049,.037);
          #ifdef MJ_PORTRAIT
            // 受光侧的暖色向阴面过渡，抑制阴影区域过重的褐色感。
            float soft=smoothstep(-56.,11.,localFace.z)*(1.-smoothstep(.24,.89,colour.r));
            colour+=diffuseColor.rgb*vec3(.059,.068,.082)*soft;
            colour+=vec3(.024,.02,.018)*underEye;
            colour+=vec3(.072,.046,.038)*lowerLip*(.81+.19*textureLip);
            // 额角的短发遮光柔和，眉峰外侧保留细发之间的肤色。
            float center=64.-.011*p.x*p.x-.008*pow(max(0.,p.x-38.),2.);
            float swept=43.+.36*localFace.x-.003*pow(max(0.,-localFace.x),2.)
                         -1.65*max(0.,localFace.x-43.);
            float hairline=mix(center,swept,attentive);
            float scalp=smoothstep(-44.,-7.,localFace.z)*smoothstep(-26.,9.,p.y);
            colour*=1.-scalp*(.17*smoothstep(hairline-15.,hairline+4.,p.y)+
              .63*smoothstep(hairline-3.,hairline+8.,p.y));
          #endif
          // 接触线在嘴角处弯曲。压低合唇边缘逆光时漏出的亮线。
          float seam=1.-smoothstep(.21,1.52,abs(p.y+70.46-.183*p.x));
          seam*=front*(1.-smoothstep(22.,27.,p.x))*(1.-smoothstep(21.,24.,localFace.z));
          colour=mix(colour,min(colour,vec3(.291,.152,.135)),.83*seam);
          gl_FragColor.rgb=colour-max(colour-vec3(.72,.62,.58),vec3(0.))*.38;
          #include <tonemapping_fragment>
        `);
      }
    };
  }

  // 薄衬衫，缝线和面料高低起伏随蒙皮运动。仅近景使用导数法线，无附加通道或贴图。
  // 近景上衣下保留原生翻领，去掉与立领互相穿插的两片装饰领，颈后沿向衣内收。
  function adjustCollar(g,skin){
    if(skin.userData.mjCollar)return;
    if(g.index&&g.attributes.position.count===16678){
      const index=g.index.array, clean=[];
      for(let i=0;i<index.length;i+=3){
        if(index[i]>=15824&&index[i]<16198)continue;
        clean.push(index[i],index[i+1],index[i+2]);
      }
      g.setIndex(clean);
    }
    const p=skin.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(y<1.40||y>1.50||Math.abs(x)<.041||z>.032)continue;
      const f=Math.exp(-(((Math.abs(x)-.082)/.023)**2+((y-1.456)/.029)**2+((z+.01)/.044)**2));
      p.setXYZ(i,x*(1.-.12*f),y-.012*f,z+.003*f);
    }
    p.needsUpdate=true;
    skin.computeVertexNormals();
    skin.userData.mjCollar=true;
  }

  function shirtFabric(shader){
    const varying='varying vec3 tailoring;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      // 原衣摆比腰带高约 20 毫米，前倾时会露出模型内部。
      transformed.y-=.034*(1.-smoothstep(.975,1.04,position.y));
      tailoring=transformed-vec3(0.,1.36,0.);
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 pitch=tailoring.xy*vec2(2900.,2400.);
      float threads=sin(pitch.y)*sin(pitch.x)*(1.-smoothstep(1.,3.,length(fwidth(pitch))));
      float X=abs(tailoring.x), Y=tailoring.y;
      float front=smoothstep(.025,.065,tailoring.z);
      float sleeve=smoothstep(.153,.232,X);
      float shoulder=1.-smoothstep(.02,.193,abs(Y-.048));
      // 前襟垂褶与肩线向袖口发散。不同尺度的褶纹振幅随布料受力方向变化。
      float vertical=119.*X+35.*Y+sin(19.*Y+12.*tailoring.x);
      float fold=sin(vertical+1.1*sin(vertical*.64+Y*30.))*.47+.27*sin(2.14*vertical+9.*Y);
      float arm=58.*X+Y*152.+sin(Y*44.+tailoring.x*30.);
      float wrinkle=sin(arm)+.45*sin(1.91*arm+tailoring.z*70.);
      fold=mix(fold*(.5+shoulder*.55)*smoothstep(.018,.059,X),wrinkle,sleeve);
      float placket=front*(1.-smoothstep(-.036,-.009,Y));
      float seam=placket*(1.-smoothstep(0.,.0023,abs(X-.013)));
      vec2 disk=vec2(tailoring.x-.003,mod(Y+.0665,.069)-.0345);
      float button=placket*(1.-smoothstep(.003,.0055,length(disk)));
      float cuff=1.-smoothstep(0.,.003,abs(X-.149+.046*Y));
      float height=fold*.00094+.0024*button-.00066*(seam+cuff);
      // 领口下方与挂绳两侧的软接触阴影。
      float strap=mix(.004,.083,smoothstep(-.15,.025,Y));
      float shadowBand=(1.-smoothstep(.003,.017,abs(X-strap)))*smoothstep(-.143,-.115,Y)*(1.-smoothstep(.051,.088,Y));
      float chin=exp(-X*X*131.-(Y-.07)*(Y-.07)*170.);
      diffuseColor.rgb*=1.-front*(.18*shadowBand+.17*chin);
      diffuseColor.rgb*=.782+.018*threads+.019*fold-.116*(seam+cuff)-.098*button;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 ax=cross(dy,normal),ay=cross(normal,dx);
      float det=dot(dx,ax);
      vec3 grad=dFdx(height)*ax+dFdy(height)*ay;
      normal=normalize(normal-sign(det)*grad/max(.0000001,abs(det)));
    `);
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
      swept:held&&!opts.child,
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
      const close=!opts.child&&(held||pose==='walk')&&window.MJActors.tailored?.[key];
      const k=(close?'tailored':opts.child?'child':'')+(face?style+'_'+variant:female?'F':'M')+key;
      if(!cache.has(k))cache.set(k,geometry(model.meshes[key],face?profile:null,opts.child,key,close));
      let map=null;
      if(texture&&images[texture]){
        if(!cache.has(texture)){
          const t=new T.Texture(images[texture]);
          t.needsUpdate=true;t.anisotropy=4;cache.set(texture,t);
        }
        map=cache.get(texture);
      }
      const mat=new T.MeshStandardMaterial({color,map,roughness:.83,skinning:true,vertexColors:!!close,...options});
      const mesh=new T.SkinnedMesh(cache.get(k),mat);
      mesh.frustumCulled=false;
      mesh.bind(skeleton,new T.Matrix4());
      actor.add(mesh);
      return mesh;
    }
    const tone=new T.Color([0xd0c8bc,0xd1b6a2,0xd9cec7,0xd3c6bb][style]||0xdacec3);
    if(opts.skin!=null)tone.lerp(new T.Color(opts.skin),.35);
    const skin=part(outfit+'_skin',female?'female':'male',tone,{roughness:.625});
    const tablet=held&&!headset?{
      local:new T.Matrix4().makeRotationX(-.13).setPosition(0,1.18,.39),
      world:new T.Matrix4(),inverse:new T.Matrix4()
    }:null;
    expression(skin.material,'skin',signals,held&&female,headset,tablet);
    skin.material.emissiveMap=skin.material.map;
    skin.material.emissive.setHex(0x1a1010);
    skin.material.addEventListener('dispose',()=>skeleton.dispose());
    const eyes=part('high-poly',null,0xf7ece4,{roughness:.312});
    expression(eyes.material,'iris',signals,false,headset);
    if(held&&female){
      // 贴合唇弓，在两侧沿内颊后退并抬高。侧面看张口、微笑时，暗面也能盖住口角。
      const arch=new T.PlaneGeometry(.068,.022,16,2);
      const points=arch.attributes.position;
      for(let i=0;i<points.count;i++){
        const x=points.getX(i),y=points.getY(i),curve=(x/.034)**2;
        points.setXYZ(i,x,y*(1-.48*curve*curve)+.0045*curve,-.0148*curve);
      }
      const palate=new T.Mesh(arch,new T.MeshBasicMaterial({color:0x421f1d}));
      // 两套脸型的口裂宽度和中心高度不同。
      palate.scale.x=headset?1.13:1;
      palate.position.set(0,headset?1.557:1.562,.119).sub(rest[2]);
      bones[2].add(palate);
    }
    let lashes;
    if(images.eyelashes01){
      lashes=part('eyelashes01','eyelashes01',0x362721,{side:T.DoubleSide,transparent:true,opacity:.56,depthWrite:false});
      expression(lashes.material,'lash',signals);
    }
    part(wig,wig,new T.Color(hair).multiplyScalar(1.46),{side:T.DoubleSide,alphaTest:.27,roughness:.73});
    if((wig==='ponytail01'||(wig==='short03'&&held))&&!opts.child)
      window.MJHair?.fringe(bones[2],rest[2],held,cache,wig==='short03');
    if(wig==='short02'&&pose==='walk'&&!opts.child)
      window.MJHair?.fringe(bones[2],rest[2],true,cache,false,true);
    if(female&&held)window.MJHair?.earrings(bones[2],rest[2]);
    if(style===1||(style===3&&(seated||held)))spectacles(bones[2],female,held);
    const top=part(outfit,formal||(female&&!held)?outfit:null,formal?0xe2eeff:shirt,{side:T.DoubleSide});
    if(female&&held){
      adjustCollar(top.geometry,skin.geometry);
      top.material.onBeforeCompile=shirtFabric;
    }
    else if(female&&top.material.map)top.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        `vec3 weave = texture2D(map, vUv).rgb;
         vec2 pitch=vUv*vec2(3200.,2200.);
         float threads=sin(pitch.y)*sin(pitch.x)*(1.-smoothstep(1.,3.,length(fwidth(pitch))));
         diffuseColor.rgb *= .746 + dot(weave,vec3(.023,.041,.018))+.017*threads;`);
    };
    if(formal&&!top.material.map)top.material.color.setHex(shirt);
    if(formal&&top.material.map)top.material.onBeforeCompile=shader=>{
      shader.uniforms.jacket={value:new T.Color(shirt)};
      shader.uniforms.trousers={value:new T.Color(pants)};
      const cloth='varying vec3 wool;\n';
      shader.vertexShader=cloth+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        wool=position;
      `);
      shader.fragmentShader=cloth+'uniform vec3 jacket, trousers;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 suitColor = vUv.y > .54 ? jacket : trousers;
        diffuseColor.rgb *= mix(.56 + 2.45*suitColor, vec3(1.), smoothstep(.19,.48,diffuseColor.r));
        float back=(1.-smoothstep(-.085,-.034,wool.z))*smoothstep(.8,.92,wool.y);
        float seam=1.-smoothstep(.0002,.0025,abs(wool.x));
        float pitch=wool.x*392.+wool.y*15.;
        float pinstripe=pow(.5+.5*sin(pitch),12.)*(1.-smoothstep(.65,2.3,fwidth(pitch)));
        diffuseColor.rgb*=1.+back*(.21*pinstripe-.34*seam);
      `).replace('#include <tonemapping_fragment>',`
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        gl_FragColor.rgb+=vec3(.051,.059,.07)*rim+vec3(.053,.064,.078)*back*(1.+.5*pinstripe-.48*seam);
        #include <tonemapping_fragment>
      `);
    };
    if(!formal){
      const slacks=part('trousers','female_casualsuit01',pants,{side:T.DoubleSide});
      if(slacks.material.map)slacks.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 fibres=texture2D(map,vUv).rgb;
          diffuseColor.rgb*=.31+dot(fibres,vec3(.49,.84,.33));`);
      };
    }
    const perform=held&&female?window.MJFace?.bind(skin,eyes,lashes,headset):null;
    part('shoes03','shoes03',0x595457);
    K.shadow(actor,0,0,0,.79,.52,.58);
    const contacts=held||pose==='walk' ? [1,-1].map(()=>K.shadow(actor,0,0,0,.19,.35,.43)) : null;
    const size=height/1.76;
    actor.position.set(x,y,z);
    actor.rotation.y=yaw;
    actor.scale.setScalar(size);
    parent.add(actor);
    actor.userData.mount=mount;
    const hands=held?K.group(mount):null,viewer=new T.Vector3();
    actor.userData.hands=hands;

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
    const {beat,eyes:eyeCues}=window.MJActing;
    const pivot=held?V(0,headset?1.2:1.18,headset?.405:.39):null;
    const gripRotation=new T.Quaternion();
    const easeArm=x=>T.MathUtils.smoothstep(x,0,1);
    function step(clock){
      const t=clock+offsetTime;
      const breath=.76*Math.sin(1.38*t)+.24*Math.sin(2.31*t-.3);
      const talk=(clock+offsetTime*2.7)%8.8;
      const gesture=pose==='explain'?beat(talk,.1,.85,1.83,2.2)-.74*beat(talk,3,3.93,4.72,5.61)+
        .53*beat(talk,6.52,6.91,7.21,8.2):0;
      const attention=.5+.5*Math.sin(.822*t);
      const gait=actor.userData.stride, act=actor.userData.discussion, cue=actor.userData.acting;
      const stride=gait?gait.twist*1.98:0, sway=gait?gait.sway:0;
      const shift=beat(talk,.37,1.48,3.8,4.91)-.73*beat(talk,5.3,6.24,7.36,8.52);
      const settle=cue?cue.look*(.026-.047*cue.transfer)*cue.approach:0;
      const hip=bones[0];
      hip.position.x=settle+sway*.027;
      hip.position.y=seated?.53:rest[0].y-(gait?.sink||0)-.012;
      hip.rotation.set(0,-stride*.092,sway*.034+settle*.69,'YXZ');
      // 先从两脚的支撑高度反推骨盆上限，伸膝时鞋底不会被腿长限制带离脚印。
      if(gait)for(const side of [1,-1]){
        const k=side>0?3:11,foot=gait[side];
        const socket=diff(rest[k],rest[0]).applyQuaternion(hip.quaternion);
        const length=rest[k+1].distanceTo(rest[k])+rest[k+2].distanceTo(rest[k+1])-.0015;
        const dx=hip.position.x+socket.x-foot.x,dz=socket.z-foot.z;
        const ceiling=rest[k+2].y+foot.y+Math.sqrt(Math.max(0,length*length-dx*dx-dz*dz))-socket.y;
        hip.position.y=Math.min(hip.position.y,ceiling);
        const contact=contacts?.[side>0?0:1];
        if(contact){
          contact.position.set(foot.x,.004,foot.z+.04);
          contact.rotation.set(-Math.PI/2,foot.yaw,0,'YXZ');
          contact.material.opacity=.43*(1-Math.min(1,foot.y*12));
        }
      }
      const torso=bones[1];
      const lean=act?act.lean:pose==='work' ? .117 : seated ? .031 :
        cue ? .004+.038*cue.glance+.018*cue.nod : .035*(gait?.speed||0);
      const turn=cue?cue.approach*cue.look*.105+cue.lead*.082:act?act.turn:shift*(seated?.035:.019);
      torso.rotation.set(lean+.007*breath+.016*gesture,
        (held?.046:.108)*stride+.023*gesture+turn,
        .019*sway+.008*shift+(cue?.tilt||0)*.69+(act?.tilt||0),'YXZ');
      const offset=diff(hip.position,rest[0]);
      torso.position.copy(rest[1]).add(offset);
      torso.position.y+=breath*.0031;
      const follow=p=>diff(p,rest[1]).applyQuaternion(torso.quaternion).add(torso.position);
      bones[2].position.copy(follow(rest[2]));
      bones[2].rotation.set(held?.105:pose==='work'?.296:seated?.055:.015,.017*stride,(style-1.5)*.024);
      mount.position.copy(follow(V(0,0,0)));
      mount.quaternion.copy(torso.quaternion);
      if(held){
        // 以物体中心为支点调节展示角度。先抬手再伸肘，两只手腕与道具共享刚体变换。
        const {show,look,nod,glance,offer,transfer}=cue||{show:0,look:1,nod:0,glance:0,offer:0,transfer:0};
        const lift=easeArm(show*1.57),push=easeArm((show-.13)*1.15);
        hands.rotation.set(-.31*(1-lift)-.162*glance+.053*nod+.018*breath,
          look*(.124*push-.172*(1-lift)-.055*transfer),
          look*(-.127*(1-lift)-.026*transfer+.028*glance)-.02*stride,'YXZ');
        hands.position.copy(pivot).sub(pivot.clone().applyQuaternion(hands.quaternion));
        hands.position.x+=look*(.017*push-.034*(1-push))+.007*shift;
        hands.position.y+=-.139*(1-lift)+.014*offer+.013*glance+.003*breath+(headset?.046:0)*lift;
        hands.position.z+=-.107*(1-push)+.015*offer-.017*glance;
        gripRotation.multiplyQuaternions(mount.quaternion,hands.quaternion);
        if(tablet){
          mount.updateMatrix();hands.updateMatrix();
          tablet.world.multiplyMatrices(mount.matrix,hands.matrix).multiply(tablet.local);
          tablet.inverse.copy(tablet.world).invert();
        }
      }
      for(const s of [1,-1]){
        const k=s>0?3:11,sh=k+3;
        const origin=diff(rest[k],rest[0]).applyQuaternion(hip.quaternion).add(hip.position);
        const foot=gait?.[s];
        const ankle=foot?V(foot.x,rest[k+2].y+foot.y,foot.z):
          V(s*(seated&&female?.079:.112),rest[k+2].y,seated?.395+s*(.018+style*.009):.013*s);
        reach(k,origin,ankle,V(.045*s+(foot?.yaw||0)*.34,0,1));
        bones[k+2].rotation.set(foot?.pitch||0,foot?.yaw??s*.085,0,'YXZ');
        const shoulder=follow(rest[sh]);
        if(cue){
          shoulder.z+=.016*cue.show;
          shoulder.y+=.007*cue.offer-.006*s*cue.look;
        }
        const explaining=pose==='explain'&&s===1;
        let wrist,dir;
        const target=s>0?opts.handRight:opts.handLeft;
        if(target){
          const grip=V(...target).sub(actor.position).applyQuaternion(actor.quaternion.clone().invert()).divideScalar(size);
          dir=grip.clone().sub(shoulder).normalize();
          wrist=grip.addScaledVector(dir,-.085);
        }else if(held){
          const grip=headset?V(s*.144,1.19,.335):V(s*.199,1.153,.312);
          wrist=follow(grip.applyQuaternion(hands.quaternion).add(hands.position));
          // 递物时让锁骨带肩向前，保持手腕和道具的接触点。
          const span=rest[sh].distanceTo(rest[sh+1])+rest[sh+1].distanceTo(rest[sh+2]);
          const delta=diff(wrist,shoulder),extension=delta.length()-span+.012;
          if(extension>0)shoulder.add(delta.setLength(extension));
          dir=headset?V(-s*.08,.061,1):V(s*.041,.034,1);
        }else if(explaining){
          wrist=follow(V(.316+.034*gesture,1.219+.062*gesture,.314+.023*attention));
          dir=V(.289+.159*gesture,.264+.24*gesture,1);
        }else if(seated){
          const working=pose==='work'||(act&&pose==='idle');
          const type=beat(talk,.4,.85,2.55,2.84)+beat(talk,5.1,5.4,6.91,7.2);
          const move=working?.012*Math.sin(t*4.2+s)*type+.023*beat(talk,3.15,3.89,4.13,4.77)*s:.005*attention;
          wrist=V(.137*s+move,working ? .839/size+Math.abs(move)*.26+.004*Math.sin(17*t+2*s)*type : .65,working ? .412+move : .315);
          dir=V(-s*.41,working ? -.18 : -.27,1);
        }else{
          wrist=follow(V(s*.246,.934,.058-.19*stride*s));
          dir=V(-s*.09,-1,.27-.31*stride*s);
        }
        reach(sh,shoulder,wrist,V(s*.29,-1,-.58));
        if(target&&seated){
          const forearm=diff(wrist,bones[sh+1].position).normalize();
          const lift=T.MathUtils.smoothstep(target[1],.865,1.05);
          dir.lerp(forearm,.48+.22*lift);
          dir.y=dir.y*lift-.09*(1-lift);
          dir.z=Math.max(.29,dir.z);
          dir.normalize();
        }else if(target)dir=V(...target).sub(actor.position).applyQuaternion(actor.quaternion.clone().invert()).divideScalar(size).sub(wrist).normalize();
        const h=sh+2;
        let joint=wrist;
        for(let i=h;i<=h+2;i++){
          const v=diff(rest[Math.min(i+1,h+2)],rest[Math.min(i,h+1)]);
          const d=dir.clone();
          if(i>h){
            d.x-=s*(held?(headset?.74:1.04):.42)*(i-h);
            if(held&&i===h+2)d.z=.12;
          }
          bones[i].position.copy(joint);
          bones[i].quaternion.setFromUnitVectors(v.clone().normalize(),d.normalize());
          if(held)bones[i].quaternion.premultiply(gripRotation);
          if(seated){
            const roll=target?1-T.MathUtils.smoothstep(target[1],.865,1.05):Number(!explaining);
            bones[i].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(d,s*1.18*roll));
          }
          joint=joint.clone().add(v.applyQuaternion(bones[i].quaternion));
        }
      }
    }
    step(0);
    const head=bones[2],baseHead=head.rotation.clone(),applied=head.rotation.clone();
    let lastTime=-1,lookYaw=0,lookPitch=0;
    cache.motion.push(time=>{
      if(!Number.isFinite(time))return;
      // 对话和会议由外部导演指定视线。保留其原始角度，不累积细小动作。
      for(const key of ['x','y','z'])if(head.rotation[key]!==applied[key])baseHead[key]=head.rotation[key];
      step(time);
      const t=time+offsetTime, cue=actor.userData.acting;
      const {blink,glance}=K.reducedMotion?{blink:0,glance:0}:eyeCues(time,offsetTime,held,headset,cue);
      const dt=time-lastTime;
      let eyeX=glance*.83,eyeY=-.18+.21*Math.sin(t*.86),smile=.23+.16*Math.sin(t*.54);
      if(cue){
        actor.worldToLocal(viewer.copy(K.camera.position)).sub(head.position);
        const yaw=T.MathUtils.clamp(Math.atan2(viewer.x,viewer.z),-.62,.62);
        const pitch=T.MathUtils.clamp(Math.atan2(.035-viewer.y,Math.hypot(viewer.x,viewer.z)),-.19,.23);
        // 访客移动时，眼睛先锁定目标，头部稍后跟随。手上道具始终跟随手腕。
        const follow=lastTime<0||dt>.3||dt<=0?1:1-Math.exp(-dt*9.1);
        lookYaw+=(yaw-lookYaw)*follow;
        lookPitch+=(pitch-lookPitch)*follow;
        const restYaw=.91*lookYaw*(1-cue.glance)+.105*cue.look*cue.glance;
        const roll=cue.tilt+.008*Math.sin(1.83*t);
        const down=.047+lookPitch*.45+cue.glance*.434+cue.nod*.094+.02*cue.transfer;
        head.rotation.set(down+.007*Math.sin(t*1.32),restYaw+.029*glance,roll,'YXZ');
        eyeX=T.MathUtils.clamp((yaw-restYaw)*10.7,-2.52,2.52)*(1-cue.eye)+glance*.34+cue.fixation;
        eyeY=(down-pitch)*7.6*(1-cue.eye)-3.28*cue.eye;
        smile=cue.smile;
        perform?.(blink,smile,cue.brow,cue.part,cue.look*(.24+.34*cue.nod-.35*cue.transfer));
      }else{
        if(seated||actor.userData.discussion)head.rotation.copy(baseHead);
        const gaze=actor.userData.discussion;
        eyeX=gaze?.eyeX??eyeX;
        eyeY=gaze?.eyeY??eyeY;
        const focused=!!actor.userData.discussion||!!actor.userData.focused;
        const quiet=beat((t+offsetTime*2)%9.7,.36,1.2,1.46,2.03)-.53*beat((t+offsetTime*2)%9.7,5.11,5.9,6.45,7.38);
        head.rotation.x+=.009*Math.sin(t*1.27)+(focused?.008:.041)*quiet;
        head.rotation.y+=quiet*(focused?.011:seated?.069:.041);
        head.rotation.z+=.012*Math.sin(t*.94);
      }
      applied.copy(head.rotation);
      lastTime=time;
      signals.set(blink,eyeX,eyeY,smile);
    });
    return actor;
  }
  window.MJActors={prepare,place};
})();
