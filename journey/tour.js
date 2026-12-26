(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const quiet=matchMedia('(prefers-reduced-motion: reduce)'), coarse=matchMedia('(pointer: coarse)');
  const floors=['序章','明境设计','明境科技','明境咨询','明境影视','明境创意','明境教育'];
  const scenes=[
    // 楼层、场景、时间轴位置、标题、图注、互动标签
    [0,'arrival',0,'走进明境','让好创意，走进日常。'],
    [0,'arrival',1,'仰望六层光影','从这扇门出发，一起走过明境的六个空间。'],
    [0,'arrival',2,'晨光入厅','今天的第一站，是住宅与庭院设计。'],
    [1,'design',0,'明境设计','在图纸上，推敲一家人从进门到落座的每一步。'],
    [1,'design',1,'东马寨 · 原木家宅','同一个客厅，阅读与围坐的两种可能。','查看项目'],
    [1,'design',2,'设计的起点','把这句话写在墙上，也带进每一张图纸。'],
    [1,'design',3,'从室内到庭院','推敲布局、光线与材质，也让施工细节有图可查。'],
    [2,'tech',0,'明境科技','小程序、应用与网站开发，探索新的互动体验。'],
    [2,'tech',1,'虚拟现实试验台','戴上眼镜，走过记忆、游戏与未来。','戴上眼镜'],
    [2,'childhood',0,'童年时代','长大以后，依然记得那天的晚霞。'],
    [2,'arcade',0,'能量靶场','瞄准移动的光靶，连续命中赢取更高分。','游戏开始'],
    [2,'future',0,'AI 未来世界','与机器人伙伴并肩，把想法变成作品。'],
    [3,'care',0,'明境咨询','有些心事，可以慢慢说。'],
    [3,'care',1,'陪伴与倾听','这里呈现的是陪伴的过程。心理测评不用于医疗诊断。'],
    [3,'care',2,'国学讲堂','从八卦的排列，读传统图案里的秩序。'],
    [3,'care',3,'阴阳流转','民俗意象仅作文化与审美参考。'],
    [4,'cinema',0,'明境影视','第一幕 · 月下古桥'],
    [4,'cinema',1,'星际远航','第二幕 · 太空科幻'],
    [4,'cinema',2,'古罗马','第三幕 · 石柱间的光影'],
    [4,'cinema',3,'镜头之外','把视线从片中世界拉回剪辑台。'],
    [4,'cinema',4,'制作现场','从分镜到剪辑，共同完成一部影片。'],
    [5,'creative',0,'明境创意','写作、剧本与内容创作，从不同的声音开始。'],
    [5,'creative',1,'一桌灵感','让每个人脑海中的画面，在这里相遇。'],
    [6,'education',-1,'明境教育','走进设计实训工坊，和导师一起看图、选材、评方案。'],
    [6,'education',0,'手绘草图','设计实训演示 · 在手绘草图中找空间关系。'],
    [6,'education',1,'从纸面到立体','转动视角，用比例模型检查尺度与动线。'],
    [6,'education',2,'评图时间','对照模型与效果图，讨论光线、材质和家具。','查看评图大屏'],
    [6,'education',3,'让好创意，走进日常。','']
  ];
  const last=scenes.length-1, first=floors.map((_,f)=>scenes.findIndex(s=>s[0]===f));
  const stamp=n=>String(n).padStart(2,'0');
  const img=(id,variant='still')=>'../dongmazhai-home/img/'+id+'-'+variant+'.webp';
  const world=$('world'), point=$('point'), copy=world.querySelector('.scene-copy');
  const modal=$('preview'), vr=i=>i>=9&&i<=11;
  const buttons=(host,items,handler)=>{
    host.replaceChildren();
    return items.map((label,i)=>{
      const b=document.createElement('button');
      b.textContent=label;b.onclick=()=>handler(i);host.append(b);return b;
    });
  };
  function select(list,index){
    list.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
  }
  const floorButtons=buttons($('floors'),floors.slice(1),i=>go(first[i+1]));
  floorButtons.forEach((b,i)=>{
    b.setAttribute('aria-label',(i+1)+'层 '+b.textContent);
    b.innerHTML='<span>'+b.textContent.slice(2)+'</span><b>'+stamp(i+1)+'</b>';
  });
  const vrButtons=buttons($('vrNav'),['童年时代','游戏世界','未来世界'],i=>go(9+i));
  const T=window.THREE;
  const embedded=window!==parent&&window.name==='mingjing-tour';
  let stage,update,renderer,optics,picture,focusObject;
  let current=0,local=0,motion=null,elapsed=0,lastFrame=0,frame,dirty=true,cutting=false,destroyed=false;
  let game=null,finishTimer,garden,films,drag,yaw=0,pitch=0;
  const held=new Set(),walking={x:0,z:0,step:0};
  function center(){
    held.clear();
    yaw=pitch=walking.x=walking.z=walking.step=0;
    drag=null;dirty=true;
  }
  const canWalk=()=>current<16||(current>=19&&current<last);
  function move(dt){
    if(!held.size||!canWalk()||motion||cutting)return;
    const forward=+held.has('KeyW')-held.has('KeyS'),right=+held.has('KeyD')-held.has('KeyA');
    if(!forward&&!right)return;
    // 近景缩短步幅，避免穿过展品。
    const radius=[4,8,19,24,25].includes(current)?.39:[0,9,12,13,22,26].includes(current)?.8:1.65;
    const step=Math.min(.044,dt)*Math.min(1.75,radius*1.36)/Math.hypot(right,forward);
    const x=walking.x+(right*Math.cos(yaw)-forward*Math.sin(yaw))*step;
    const z=walking.z+(forward*Math.cos(yaw)+right*Math.sin(yaw))*step;
    const k=Math.min(1,radius/Math.max(.00001,Math.hypot(x,z)));
    walking.step+=Math.hypot(x*k-walking.x,z*k-walking.z);
    walking.x=x*k;walking.z=z*k;
    dirty=true;
  }
  // 只在接近影视层时才取电影背景板，整次参观共享纹理。
  function loadFilms(){
    if(!films)films=['bridge','space','rome'].map(name=>
      new T.TextureLoader().load('./art/film-'+name+'.jpg',()=>{dirty=true}));
  }
  function text(i){
    const [floor,,pos,title,desc,action]=scenes[i];
    const count=(first[floor+1]||scenes.length)-first[floor],n=i-first[floor]+1;
    world.dataset.shot=i;
    center();
    $('explore').hidden=!canWalk();
    world.classList.toggle('opening',!i);world.classList.toggle('vr',vr(i));
    $('chapter').textContent=floor?'一二三四五六'[floor-1]+'层　/　'+floors[floor]:'创始人视角　/　序章';
    $('headline').textContent=title;$('summary').textContent=desc;
    $('prev').disabled=!i;
    $('shot').textContent=stamp(n)+' / '+stamp(count);$('bars').style.setProperty('--fraction',(100*n/count)+'%');
    $('forward').querySelector('span').textContent=(!i?(coarse.matches?'上滑进入大楼':'向下滚动，进入大楼'):
      i===last?'进入官网':i===8?'戴上眼镜':i===11?'摘下眼镜，去三层':i===last-1?'走向窗边':n===count?'前往'+floors[floor+1]:(coarse.matches?'上滑继续':'向下滚动'));
    point.classList.toggle('start',i===10);point.querySelector('span').textContent=action||'';
    point.hidden=!action;point.style.left=point.style.top='';
    $('vrNav').hidden=!vr(i);select(vrButtons,i-9);select(floorButtons,floor-1);
    if(!quiet.matches)copy.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:550,easing:'ease-out'});
  }
  function preview(){
    held.clear();
    const study=scenes[current][1]==='education';
    const tabs=study?['草图','模型','效果图']:['大桌围坐','阅读起居','夜景'];
    const labels=['留意门窗和过道，在纸上标出从入户到客厅的路线。','用比例模型检查桌椅间距和转身空间。','把自然光、局部照明与家具放在一起，比较最终的视觉感受。'];
    $('category').textContent=study?'明境教育 · 示例占位':'明境设计 · 住宅案例';
    $('cardTitle').textContent=study?'明境教育 · 设计实训':'东马寨 · 原木家宅';
    $('notice').textContent=study?'实训方向与作品示例，借用明境设计案例说明评图过程。未发布课程或学员作品。':'效果图与模型用于查看空间关系，施工和订货前请现场复尺并由专业人员复核。';
    function sceneImage(phase){
      const save=local;
      local=phase;draw();
      const data=$('space').toDataURL('image/png');
      local=save;draw();
      return data;
    }
    function show(i){
      select(choices,i);
      $('picture').src=study?(i===2?img('B00'):sceneImage(i)):[img('B00'),img('A00'),img('B00','night')][i];
      $('picture').alt=tabs[i]+' · '+$('cardTitle').textContent;
      $('description').textContent=study?labels[i]:[
        '两张沙发沿长桌对坐。西侧书架和茶柜收纳书与茶具，把桌面留给全家人。',
        '把阅读长桌靠近沙发背，留出东侧的观影区。带脚轮的电视可以随时调整角度。',
        '入夜后，长桌上方的吊灯照亮桌面，书架灯带和落地灯接住周围的暗部。'
      ][i];
    }
    const choices=buttons($('tabs'),tabs,show);
    show(study?2:0);modal.hidden=false;world.inert=true;
    modal.querySelector('article').scrollTop=0;modal.querySelector('.close').focus();
  }
  function close(){
    modal.hidden=true;world.inert=false;point.focus({preventScroll:true});dirty=true;
  }
  modal.querySelector('.close').onclick=$('back').onclick=close;
  modal.onclick=e=>{if(e.target===modal)close()};
  function stop(){
    if(!game)return;
    game();game=null;$('game').hidden=true;$('hud').hidden=false;dirty=true;
    point.focus({preventScroll:true});
  }
  $('leave').onclick=stop;
  $('continue').onclick=()=>{stop();go(11)};
  point.onclick=()=>{
    if(current===8)go(9);
    else if(current===10){
      $('hud').hidden=true;$('game').hidden=false;
      held.clear();game=window.startRange();
      $('range').querySelector('canvas')?.focus({preventScroll:true});
    }else preview();
  };
  // 点击模型本身也能打开资料。热区跟随镜头，以世界坐标投影定位。
  const projected=T&&new T.Vector3();
  function anchor(){
    if(point.hidden||current===10||!focusObject)return;
    // 按钮跟随机位和人物站位，避免呼吸造成点击时目标抖动。点实物仍使用移动中的网格。
    (stage.hotspot||focusObject).getWorldPosition(projected).project(stage.camera);
    point.style.left=Math.max(20,Math.min(79,(projected.x+1)*50))+'%';
    point.style.top=Math.max(28,Math.min((current===4||current===8)&&stage.camera.aspect>1?68:56,(1-projected.y)*50))+'%';
  }
  // 水平拖动在实时场景内自由环顾。触屏保留竖直滑动切镜，双击回正。
  const canvas=$('space');
  canvas.onpointerdown=e=>{
    if(motion||cutting||game||!e.isPrimary||e.button!==0)return;
    dragged=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id||motion||cutting)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if(!dragged&&(Math.hypot(x,y)<7||(e.pointerType==='touch'&&Math.abs(y)>Math.abs(x))))return;
    dragged=true;touch=null;
    const limit=(v,r)=>Math.max(-r,Math.min(r,v));
    yaw=limit(drag.yaw+x/innerWidth*1.25,.52);
    pitch=limit(drag.pitch+y/innerHeight*.85,.30);
    dirty=true;
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.ondblclick=center;
  canvas.onclick=e=>{
    if(point.hidden||!focusObject||game||!modal.hidden||dragged)return;
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},stage.camera);
    if(ray.intersectObject(focusObject,true).length)point.click();
  };
  function release(){
    if(stage){stage.released=true;stage.mirror?.dispose()}
    update?.dispose?.();
    stage?.dispose();
    update=stage=focusObject=null;
    if(renderer)renderer.shadowMap.enabled=false;
  }
  function leave(){
    if(destroyed)return;
    destroyed=true;
    clearTimeout(finishTimer);cancelAnimationFrame(frame);
    // 即使设备丢失上下文或资源已释放，跳过按钮仍要能返回官网。
    try{
      stop();release();optics?.dispose();picture?.dispose();
      garden?.dispose();films?.forEach(t=>t.dispose());renderer?.dispose();
    }
    catch(error){console.warn('清理游览资源时遇到问题',error)}
    try{sessionStorage.setItem('mingjing:toured:1','1')}catch{}
    if(embedded)parent.postMessage('mj:home',location.origin==='null'?'*':location.origin);
    else{
      document.body.style.transition=quiet.matches?'none':'opacity .45s';
      document.body.style.opacity=0;
      setTimeout(()=>location.replace('../index.html#home'),quiet.matches?0:450);
    }
  }
  $('skip').onclick=e=>{e.preventDefault();leave()};
  function resize(){
    const w=innerWidth,h=innerHeight;
    if(!renderer||!w||!h)return;
    // 按物理像素绘制。以总像素而非窗口宽度约束超大屏显存。
    const ratio=Math.min(Math.max(1,devicePixelRatio),2.5,Math.sqrt(8847360/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    if(stage)stage.camera.aspect=w/h;
    dirty=true;
  }
  function set(i){
    release();
    stage=window.makeStage(renderer,picture);
    stage.garden=garden;
    if(scenes[i][0]===3||scenes[i][0]===4)loadFilms();
    stage.films=films;
    stage.camera.aspect=innerWidth/innerHeight;
    update=window.MJScenes[scenes[i][1]](stage);
    optics.prepare(stage,scenes[i][1]);
    local=scenes[i][2];elapsed=0;lastFrame=0;dirty=true;
    stage.scene.traverse(o=>{
      if(!o.material || !o.material.map || o.material.map.isRenderTargetTexture)return;
      o.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    });
  }
  function draw(){
    focusObject=update(local,quiet.matches?4.2:elapsed,stage.camera.aspect);
    const cam=stage.camera;
    if(walking.x||walking.z){
      const forward=cam.getWorldDirection(projected);
      forward.y=0;forward.normalize();
      cam.position.x+=-forward.z*walking.x+forward.x*walking.z;
      cam.position.z+=forward.x*walking.x+forward.z*walking.z;
      if(!quiet.matches)cam.position.y+=.012*Math.sin(10*walking.step);
    }
    if(yaw||pitch){
      stage.camera.rotateY(yaw);stage.camera.rotateX(pitch);
    }
    if(stage.scene.userData.breeze)stage.scene.userData.breeze.value=quiet.matches?0:elapsed;
    stage.reducedMotion=quiet.matches;
    stage.updateActors?.(quiet.matches?4.2:elapsed);
    optics.render(stage);
    anchor();
    dirty=false;
  }
  function ended(){
    if(current!==last||destroyed)return;
    $('hud').hidden=true;$('outro').hidden=false;
    if(!quiet.matches)$('outro').animate([{opacity:0},{opacity:1}],{duration:950,fill:'both'});
    finishTimer=setTimeout(leave,quiet.matches?1300:2700);
  }
  function go(to){
    if(destroyed||!modal.hidden||game||cutting||to<0||to===current||!$('outro').hidden)return;
    if(to>last){leave();return}
    const from=current,same=scenes[from][1]===scenes[to][1];
    current=to;
    motion=null;point.hidden=true;clearTimeout(finishTimer);
    if(same||quiet.matches){
      if(!same){try{set(to)}catch(err){failure(err);return}}
      // 先停稳再把道具递到眼前。正向和倒放共用同一落脚时间线。
      const transition=Math.min(from,to);
      const duration=quiet.matches?0:to===last?1900:to<=2?2050:
        transition===3?2360:transition===7?2210:transition===4?1570:
        to===17||to===18?420:to===19||to===20?1720:1260;
      if(duration){
        motion={start:performance.now(),duration,from:local,to:scenes[to][2]};
        if(to===17||to===18)$('cut').animate([{opacity:0},{opacity:.86,offset:.48},{opacity:0}],{duration});
      }else local=scenes[to][2];
      dirty=true;text(to);
      if(motion)point.hidden=true;
      if(!duration&&to===last)ended();
      return;
    }
    cutting=true;
    const lift=Math.sign(scenes[to][0]-scenes[from][0]);
    // 跨层时视点向上或向下移，进入头显时改用合拢的光圈。
    if(lift&&vr(from)===vr(to)){
      $('space').animate([{transform:'none'},{transform:'translateY('+lift*7+'%)'}],{duration:315,easing:'ease-in'});
    }
    world.classList.toggle('fitting',vr(from)!==vr(to));
    world.classList.add('cutting');
    setTimeout(()=>{
      if(destroyed)return;
      try{
        set(to);text(to);draw();
        requestAnimationFrame(()=>{
          world.classList.remove('cutting');
          if(lift&&vr(from)===vr(to)){
            $('space').animate([{transform:'translateY('+(-lift*7)+'%)'},{transform:'none'}],{duration:400,easing:'ease-out'});
          }
          setTimeout(()=>{cutting=false;world.classList.remove('fitting')},320);
        });
      }catch(err){failure(err)}
    },315);
  }
  function tick(now){
    if(destroyed)return;
    frame=requestAnimationFrame(tick);
    const dt=lastFrame?Math.min(.18,(now-lastFrame)/1000):0;
    lastFrame=now;
    if(!modal.hidden||document.hidden||!stage||(game&&!dirty))return;
    move(dt);
    if(!dirty&&!motion&&(quiet.matches||game))return;
    elapsed+=dt;
    if(motion){
      const f=Math.max(0,Math.min(1,(now-motion.start)/motion.duration));
      local=motion.from+(motion.to-motion.from)*f;
      if(f===1){
        motion=null;point.hidden=!scenes[current][5];
        if(current===last)ended();
      }
    }
    try{draw()}catch(err){failure(err)}
  }
  function failure(err){
    console.error('游览加载失败',err);
    $('loading').hidden=false;
    $('loading').querySelector('p').textContent='当前设备无法显示三维场景，即将进入官网。';
    cancelAnimationFrame(frame);setTimeout(leave,1250);
  }
  let wheelAt=-1000,amount=0,lastWheel=0,touch=null,dragged=false;
  addEventListener('wheel',e=>{
    if(!modal.hidden||e.ctrlKey)return;
    e.preventDefault();
    const now=performance.now();
    if(now-lastWheel>150||Math.sign(amount)!==Math.sign(e.deltaY))amount=0;
    lastWheel=now;
    if(motion||cutting||game||now-wheelAt<680)return;
    amount+=e.deltaY*(e.deltaMode?30:1);
    if(Math.abs(amount)<38)return;
    wheelAt=now;go(current+Math.sign(amount));amount=0;
  },{passive:false});
  addEventListener('touchstart',e=>{
    dragged=false;
    touch=e.touches.length===1&&modal.hidden&&!game?e.touches[0]:null;
  },{passive:true});
  addEventListener('touchend',e=>{
    if(!touch||game||!modal.hidden)return;
    const dy=touch.clientY-e.changedTouches[0].clientY,dx=touch.clientX-e.changedTouches[0].clientX;
    touch=null;
    if(Math.abs(dy)>37&&Math.abs(dy)>Math.abs(dx)){dragged=true;go(current+Math.sign(dy))}
  },{passive:true});
  addEventListener('touchcancel',()=>{touch=null});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(game)stop();else if(!modal.hidden)close();else leave();
      e.preventDefault();return;
    }
    if(game||!modal.hidden||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(canWalk()&&/^Key[WASD]$/.test(e.code)){
      held.add(e.code);e.preventDefault();return;
    }
    if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))go(current-1);
    else if(['ArrowDown','ArrowRight','PageDown'].includes(e.key)||e.code==='Space'&&e.target===document.body)go(current+1);
    else return;
    e.preventDefault();
  });
  $('prev').onclick=()=>go(current-1);
  $('next').onclick=$('forward').onclick=()=>go(current+1);
  addEventListener('keyup',e=>held.delete(e.code));
  addEventListener('blur',()=>held.clear());
  addEventListener('resize',resize);
  addEventListener('pageshow',()=>{dirty=true});
  document.addEventListener('visibilitychange',()=>{dirty=true;lastFrame=0});
  $('space').addEventListener('webglcontextlost',()=>leave());
  async function init(){
    renderer=new T.WebGLRenderer({canvas:$('space'),antialias:devicePixelRatio<1.8,powerPreference:'high-performance',stencil:false});
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    optics=window.createOptics(renderer,()=>{dirty=true});
    picture=new T.TextureLoader().load(img('B00'),()=>{dirty=true});
    const gardenLoaded=new Promise(resolve=>{
      garden=new T.TextureLoader().load('../dongmazhai-home/img/garden.jpg',resolve,undefined,()=>resolve());
    });
    // 只让可交互的骨骼人物进入游览。关键资源不可用时仍能进入官网。
    let timer;
    const ready=await Promise.race([
      Promise.all([window.MJActors?.prepare(),Promise.race([gardenLoaded,new Promise(r=>setTimeout(r,1800))])]).then(([ok])=>ok),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(false),11500)})
    ]);
    clearTimeout(timer);
    if(destroyed)return;
    if(!ready){
      $('loading').querySelector('p').textContent='人物资源未能载入，即将进入官网。';
      setTimeout(leave,1200);
      return;
    }
    const direct=Number(new URLSearchParams(location.hash.slice(1)).get('shot'));
    if(!embedded&&Number.isInteger(direct)&&direct>0&&direct<last)current=direct;
    resize();set(current);text(current);draw();
    $('hud').hidden=false;$('loading').hidden=true;
    if(embedded)parent.postMessage('mj:ready',location.origin==='null'?'*':location.origin);
    frame=requestAnimationFrame(tick);
  }
  init().catch(failure);
})();
