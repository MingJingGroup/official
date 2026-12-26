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
      `);
      shader.fragmentShader=shared+shader.fragmentShader;
      if(kind==='lash'){
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          diffuseColor.a*=mix(.09,1.,smoothstep(-4.,.9,localFace.y));
        `);
        return;
      }
      if(kind==='iris'){
        shader.vertexShader=shared+'attribute vec4 expression;\n'+T.ShaderLib.standard.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n localFace=expression;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 d=localFace.xy-vec2(sign(localFace.x)*30.75,1.32)-mood.yz;
          float r=length(d), angle=atan(d.y,d.x);
          float spoke=.5+.26*sin(angle*48.+sin(r*4.))+.21*cos(angle*81.-r*.58);
          vec3 iris=mix(vec3(.12,.089,.066),vec3(.322,.193,.12),spoke);
          iris*=clamp(.76-.048*d.y,.4,1.)*mix(vec3(1.),vec3(.87,1.18,1.27),attentive);
          iris=mix(vec3(.038,.031,.035),iris,smoothstep(2.76,3.23,r));
          iris*=1.-.56*smoothstep(5.25,6.30,r);
          vec3 white=vec3(.54,.486,.458)*mix(.60,1.,smoothstep(0.,4.,5.-abs(localFace.y)));
          float lid=1.-.46*smoothstep(.3,4.1,localFace.y+mood.x*5.);
          diffuseColor.rgb=mix(iris,white,smoothstep(6.22,7.04,r))*lid;
          diffuseColor.a=1.;
        `).replace('#include <tonemapping_fragment>',`
          float specDot=1.-smoothstep(.25,1.10,length(d-vec2(-1.85,1.48)));
          specDot+=.45*(1.-smoothstep(.14,.61,length(d-vec2(-.64,1.49))));
          specDot+=.19*(1.-smoothstep(.12,.83,length(d-vec2(2.23,-1.8))));
          float crescent=smoothstep(.0,2.5,-d.y)*exp(-pow(abs((r-4.89)/1.52),2.));
          gl_FragColor.rgb+=diffuseColor.rgb*.14+vec3(.9,.89,.84)*specDot+vec3(.083,.047,.024)*crescent;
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
          float feather=sin(4.5*(p.x-(.36+u*.88)*p.y)+sin(p.y*2.7));
          float width=2.81-1.62*u;
          float aa=clamp(fwidth(p.y)*.64,.5,3.);
          float brow=(1.-smoothstep(width-aa,width+aa,abs(p.y-browY+.25*feather)));
          brow*=smoothstep(8.,17.,p.x)*(1.-smoothstep(36.,51.,p.x))*front;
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
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.047,.039),brow*(.79+.07*feather));
          #ifdef MJ_PORTRAIT
            // 绑定姿态的瞳距、鼻尖、嘴角标定到参考图。排除眼球、发际和耳侧，背面从不投影。
            vec2 lipDist=p*vec2(.026,.047)+vec2(0.,3.24);
            float perioral=exp(-lipDist.y*lipDist.y-pow(lipDist.x,4.));
            float offX=localFace.x*(1.32+.284*perioral);
            vec2 px=vec2(754.25+offX-.146*p.y+.19*max(localFace.z-21.,0.),
                         206.5-.12*offX-p.y*(1.22+.14*smoothstep(0.,18.,p.y)));
            vec3 sampleTone=texture2D(skinSource,(px-vec2(630.,352.))/vec2(256.,-256.)).rgb;
            float excludeEye=smoothstep(.85,1.26,length((p-vec2(31.,0.))/vec2(16.6,6.9)));
            float zone=front*smoothstep(-111.,-87.,p.y)*(1.-smoothstep(46.,67.,p.y));
            zone*=1.-smoothstep(37.,56.,p.x+max(0.,p.y-8.)*.28+perioral*11.);
            // 去掉美术分镜的侧光倾向，保留局部肤色变化与小范围阴影。
            vec3 tint=sampleTone*vec3(1.09,1.14,1.19)+vec3(.045,.034,.028);
            tint+=vec3(.102,.074,.051)*clamp(-localFace.x/38.,-1.,1.);
            tint*=mix(vec3(1.),vec3(.97,.92,.96),attentive);
            diffuseColor.rgb=mix(diffuseColor.rgb,tint,skinMix*zone*excludeEye*(.86-.22*attentive));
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
            roughnessFactor-=.156*front*exp(-gloss)+.187*lips+.049*blush;
            diffuseColor.rgb*=vec3(1.)+vec3(.034,-.006,-.002)*blush+vec3(.061,-.039,-.022)*lips;
          #endif
        `).replace('#include <tonemapping_fragment>',`
          vec3 colour=gl_FragColor.rgb;
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          colour+=diffuseColor.rgb*vec3(.226,.227,.211)*(1.-smoothstep(.08,.66,colour.r));
          colour+=rim*vec3(.082,.049,.037);
          // 接触线在嘴角处弯曲。压低合唇边缘逆光时漏出的亮线。
          float seam=1.-smoothstep(.21,1.98,abs(p.y+70.55-.223*p.x));
          seam*=front*(1.-smoothstep(20.,26.,p.x))*(1.-smoothstep(21.,24.,localFace.z));
          colour=mix(colour,min(colour,vec3(.291,.152,.135)),.83*seam);
          gl_FragColor.rgb=colour-max(colour-vec3(.72,.62,.58),vec3(0.))*.38;
          #include <tonemapping_fragment>
        `);
      }
    };
  }

  // 薄衬衫，缝线和面料高低起伏随蒙皮运动。仅近景使用导数法线，无附加通道或贴图。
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
      // 合唇的缝隙很窄，仍可能透出被照亮的颈部。在口腔内补一片暗面随头骨移动。
      const palate=new T.Mesh(new T.PlaneGeometry(.061,.026),new T.MeshBasicMaterial({color:0x441f1e}));
      palate.position.set(0,1.561,.108).sub(rest[2]);
      bones[2].add(palate);
    }
    if(images.eyelashes01){
      const lashes=part('eyelashes01','eyelashes01',0x362721,{side:T.DoubleSide,transparent:true,opacity:.56,depthWrite:false});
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
    if(female&&held)top.material.onBeforeCompile=shirtFabric;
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
    part('shoes03','shoes03',0x595457);
    K.shadow(actor,0,0,0,.79,.52,.58);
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
      // 将支撑脚的重心变化传到双肩、手腕和展示物，不让手指与道具各自漂移。
      const shift=Math.sin(.793*t)+.28*Math.sin(1.58*t+.73);
      const glance=actor.userData.glance||0,act=actor.userData.discussion;
      const lean=act?act.lean:pose==='work'?.117:seated?.031:held?.014+.042*glance:.025*a;
      torso.rotation.set(lean+.011*breath+.016*gesture,
        .069*stride+.023*gesture+(act?act.turn:shift*(held?.055:seated?.079:.023)),
        (held?.027:.013)*shift+(act?.tilt||0),'YXZ');
      const offset=diff(hip.position,rest[0]);
      torso.position.copy(rest[1]).add(offset);
      torso.position.y+=breath*.0031;
      const follow=p=>diff(p,rest[1]).applyQuaternion(torso.quaternion).add(torso.position);
      bones[2].position.copy(follow(rest[2]));
      bones[2].rotation.set(held?.105:pose==='work'?.296:seated?.055:.015,.017*stride,(style-1.5)*.024);
      mount.position.copy(follow(V(0,0,0)));
      mount.quaternion.copy(torso.quaternion);
      if(held){
        // 走近时收在胸前，停步后递出。双手和展示物使用同一个位移。
        const show=actor.userData.present||0;
        hands.position.set(.006*shift,-.086*(1-show)+.009*breath,.082*(show-1));
        if(tablet){
          mount.updateMatrix();hands.updateMatrix();
          tablet.world.multiplyMatrices(mount.matrix,hands.matrix).multiply(tablet.local);
          tablet.inverse.copy(tablet.world).invert();
        }
      }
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
          const grip=headset?V(s*.144,1.19,.335):V(s*.199,1.153,.312);
          wrist=follow(grip.add(hands.position));
          dir=headset?V(-s*.08,.061,1):V(s*.041,.034,1);
        }else if(explaining){
          wrist=follow(V(.316+.034*gesture,1.219+.062*gesture,.314+.023*attention));
          dir=V(.289+.159*gesture,.264+.24*gesture,1);
        }else if(seated){
          const working=pose==='work'||(act&&pose==='idle');
          const move=working?.016*Math.sin(t*2.86+s):.005*attention;
          wrist=V(.137*s+move,working ? .839/size+Math.abs(move)*.26 : .65,working ? .412+move : .315);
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
          if(seated){
            const roll=target?1-T.MathUtils.smoothstep(target[1],.865,1.05):Number(!explaining);
            bones[i].quaternion.premultiply(new T.Quaternion().setFromAxisAngle(d,s*1.18*roll));
          }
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
      let gaze=0;
      if(held){
        // 访客侧移时跟随其位置。只旋转视角时，人物保持注视原位置。
        actor.worldToLocal(viewer.copy(K.camera.position)).sub(head.position);
        const weight=(actor.userData.present||0)*(1-(actor.userData.glance||0));
        gaze=T.MathUtils.clamp(Math.atan2(viewer.x,viewer.z)-head.rotation.y,-.46,.46)*weight;
        head.rotation.y+=gaze*.78;
      }
      applied.copy(head.rotation);
      const period=3.87+.139*style;
      const u=(t+.633)%period;
      const blink=T.MathUtils.smoothstep(u,.025,.1)*(1-T.MathUtils.smoothstep(u,.105,.231));
      signals.set(blink,scan*(held?.25:.91)+gaze*2.2,held?-.14-3.3*(actor.userData.glance||0):-.15+.345*Math.sin(.7*t),.52+.33*Math.sin(.944*t));
    });
    return actor;
  }
  window.MJActors={prepare,place};
})();
