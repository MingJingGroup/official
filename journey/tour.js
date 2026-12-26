(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const quiet=matchMedia('(prefers-reduced-motion: reduce)'), coarse=matchMedia('(pointer: coarse)');
  const embedded=window!==parent&&window.name==='mingjing-tour';
  const floors=['序章','明境设计','明境科技','明境咨询','明境影视','明境创意','明境教育'];
  const art=name=>'./art/'+name+'.jpg';
  const home=name=>'../dongmazhai-home/img/'+name+'.webp';
  // 编号是已分享的 #shot 链接。新增镜头用字母后缀，前进与后退按数组顺序。
  function shot(id,floor,key,title,summary,options={}){
    const src=key.includes('-still')||key.includes('-night')?home(key):art(key);
    return {id:String(id),floor,key,src,title,summary,x:.5,y:.5,...options};
  }
  const scenes=[
    shot(0,0,'threshold','走进明境','让好创意，走进日常。',{effect:'motes'}),
    shot(1,0,'courtyard','仰望中庭','晨光穿过六层回廊，落在树梢。',{y:.31}),
    shot(2,0,'landing','晨光入厅','沿着窗边的光，去看一张图纸怎样变成家。',{x:.56,effect:'motes'}),

    shot(3,1,'studio','明境设计','从住宅到庭院，我们从一家人的生活习惯画起。',{x:.38}),
    shot(4,1,'briefing','东马寨 · 原木家宅','同一个客厅，阅读与围坐的两种可能。',{action:'查看项目',y:.46}),
    shot(5,1,'B00-still','大桌围坐','两张沙发相对。吃茶、写字、聊天，都围着这张桌子。',{y:.64}),
    shot('5a',1,'A00-still','阅读起居','把长桌挪到沙发背后，客厅又多了一个读书角。',{y:.62}),
    shot('5b',1,'B00-night','一家人的夜晚','桌上的灯先亮起来，书架旁留一盏柔光。',{y:.57}),
    shot(6,1,'A04-still','从门厅到庭院','坐在檐下，把院子里的树影也留在家里。',{x:.6}),

    shot(7,2,'lab','明境科技','从小程序、网站到互动游戏，先让想法跑起来。'),
    shot(8,2,'wear','虚拟现实试验台','戴上眼镜，走过记忆、游戏与未来。',{action:'戴上眼镜',y:.38}),
    shot(9,2,'memory','童年时代','那年傍晚，风筝飞得很高，回家的路很慢。',{vr:true,effect:'motes',y:.37}),
    shot(10,2,'arcade','能量靶场','瞄准移动的光靶，连续命中赢取更高分。',{vr:true,action:'游戏开始'}),
    shot(11,2,'beyond','未来世界','和机器人伙伴一起，点亮海湾边的第一座模型。',{vr:true,x:.52}),

    shot(12,3,'tea','明境咨询','这里有一把空椅子，想从哪里说起都可以。',{effect:'motes'}),
    shot(13,3,'listen','陪伴与倾听','我们一起梳理感受。心理测评不用于医疗诊断。'),
    shot(14,3,'scholar','国学讲堂','从一幅挂画，读懂传统图案中的对称与变化。',{x:.47,y:.31}),
    shot(15,3,'ink','阴阳流转','一笔浓墨，一半留白。民俗意象仅供文化与审美参考。',{x:.486}),

    shot(16,4,'film-bridge','明境影视','第一幕　月下古桥，花落无声。',{effect:'petals'}),
    shot(17,4,'film-space','星际远航','第二幕　飞船掠过行星的光环。',{effect:'stars'}),
    shot(18,4,'film-rome','古罗马','第三幕　日光越过石柱，照亮远处的城。',{effect:'motes'}),
    shot(19,4,'edit-suite','回到剪辑台','停在这一帧，决定下一个镜头从哪里开始。',{y:.4}),
    shot(20,4,'on-set','制作现场','回到那座桥，看看镜头外的人。',{x:.54}),

    shot(21,5,'writers','明境创意','写作、剧本与内容创作，从不同的声音开始。',{x:.32}),
    shot(22,5,'script','故事落在纸上','一把伞、一座桥。把一句话画成一组分镜。'),
    shot('22a',5,'booth','听见台词','读出声来，才知道哪一句该停一停。',{x:.56,y:.37}),

    shot(23,6,'mentor','明境教育','围着一张图，和设计导师一起推敲家的尺度。',{x:.55}),
    shot(24,6,'sketch','手绘草图','沿着铅笔线，找出窗、书架和长桌的关系。'),
    shot(25,6,'maquette','纸上的家立起来了','换一个角度，看看桌椅之间能不能从容走过。'),
    shot('25a',6,'samples','把样板放到窗边','木纹、织物与石材，要在同一束光下比较。',{effect:'motes'}),
    shot(26,6,'critique','评图时间','把草图、比例模型和效果图放在一起看。',{action:'查看评图大屏',y:.33}),
    shot(27,6,'sky','让好创意，走进日常。','',{y:.4})
  ];
  const first=floors.map((_,floor)=>scenes.findIndex(s=>s.floor===floor));
  const byId=id=>scenes.findIndex(s=>s.id===String(id));
  const stamp=n=>String(n).padStart(2,'0');
  const world=$('world'), point=$('point'), modal=$('preview'), retry=$('retry');
  const copy=world.querySelector('.scene-copy');
  const stills=window.makeStills($('space'),point,quiet);
  let current=-1,pending=-1,token=0,exited=false,finishTimer,game=null;
  function buttons(host,items,handler){
    return items.map((label,i)=>{
      const b=document.createElement('button');
      b.textContent=label;b.onclick=()=>handler(i);host.append(b);return b;
    });
  }
  function select(list,index){
    list.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
  }
  const floorButtons=buttons($('floors'),floors.slice(1),i=>go(first[i+1]));
  floorButtons.forEach((b,i)=>{
    b.setAttribute('aria-label',(i+1)+'层 '+b.textContent);
    b.innerHTML='<span>'+b.textContent.slice(2)+'</span><b>'+stamp(i+1)+'</b>';
  });
  const vrButtons=buttons($('vrNav'),['童年时代','游戏世界','未来世界'],i=>go(byId(i+9)));
  function text(s){
    const {floor,id,action}=s;
    const count=(first[floor+1]||scenes.length)-first[floor],n=current-first[floor]+1;
    world.dataset.shot=id;
    world.classList.toggle('opening',!current);world.classList.toggle('vr',!!s.vr);
    world.classList.toggle('has-action',!!action);
    $('chapter').textContent=floor?'一二三四五六'[floor-1]+'层　/　'+floors[floor]:'创始人视角　/　序章';
    $('headline').textContent=s.title;$('summary').textContent=s.summary;
    $('prev').disabled=!current;
    $('shot').textContent=stamp(n)+' / '+stamp(count);
    $('bars').style.setProperty('--fraction',(100*n/count)+'%');
    const next=floors[floor+1];
    $('forward').querySelector('span').textContent=(!current?(coarse.matches?'上滑进入大楼':'向下滚动，进入大楼'):
      id==='8'?'戴上眼镜':id==='11'?'摘下眼镜，去三层':id==='26'?'走向窗边':
      n===count&&next?'前往'+next:(coarse.matches?'上滑继续':'向下滚动'));
    point.classList.toggle('start',id==='10');point.querySelector('span').textContent=action||'';
    point.hidden=!action;
    $('vrNav').hidden=!s.vr;select(vrButtons,Number(id)-9);select(floorButtons,floor-1);
    if(!quiet.matches)copy.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  }

  function preview(){
    const study=scenes[current].id==='26';
    const tabs=study?['草图','模型','效果图']:['大桌围坐','阅读起居','夜景'];
    const pictures=study?[art('sketch'),art('maquette'),home('B00-still')]:
      [home('B00-still'),home('A00-still'),home('B00-night')];
    const notes=study?[
      '先画出窗和门，再看看从进门到落座，会经过哪些家具。',
      '把平面的线条换成有厚度的桌椅，检查走动和转身的空间。',
      '借用东马寨客厅效果图，对照光线、材质与家具的比例。'
    ]:[
      '两张沙发沿长桌对坐。西侧书架和茶柜收纳书与茶具，把桌面留给全家人。',
      '把阅读长桌靠近沙发背，留出东侧的观影区。带脚轮的电视可以随时调整角度。',
      '入夜后，长桌上方的吊灯照亮桌面，书架灯带和落地灯接住周围的暗部。'
    ];
    $('category').textContent=study?'明境教育 · 示例占位':'明境设计 · 住宅案例';
    $('cardTitle').textContent=study?'明境教育 · 设计实训':'东马寨 · 原木家宅';
    $('notice').textContent=study?'草图与模型为实训示意，效果图来自明境设计案例。未发布课程或学员作品。':'效果图与模型用于查看空间关系，施工和订货前请现场复尺并由专业人员复核。';
    function show(i){
      select(choices,i);
      $('picture').src=pictures[i];
      $('picture').alt=tabs[i]+' · '+$('cardTitle').textContent;
      $('description').textContent=notes[i];
    }
    $('tabs').replaceChildren();
    const choices=buttons($('tabs'),tabs,show);
    show(study?2:0);modal.hidden=false;world.inert=true;
    modal.querySelector('article').scrollTop=0;modal.querySelector('.close').focus();
  }
  function close(){
    modal.hidden=true;world.inert=false;point.focus({preventScroll:true});
  }
  modal.querySelector('.close').onclick=$('back').onclick=close;
  modal.onclick=e=>{if(e.target===modal)close()};
  function stop(){
    if(!game)return;
    game();game=null;$('game').hidden=true;$('hud').hidden=false;
    point.focus({preventScroll:true});
  }
  $('leave').onclick=stop;
  $('continue').onclick=()=>{stop();go(byId(11))};
  point.onclick=()=>{
    if(pending>=0)return;
    const id=scenes[current].id;
    if(id==='8')go(byId(9));
    else if(id==='10'){
      $('hud').hidden=true;$('game').hidden=false;
      game=window.startRange();
      $('range').querySelector('canvas')?.focus({preventScroll:true});
    }else preview();
  };
  const send=value=>parent.postMessage(value,location.origin==='null'?'*':location.origin);
  function leave(){
    if(exited)return;
    exited=true;clearTimeout(finishTimer);
    stop();
    try{sessionStorage.setItem('mingjing:toured:1','1')}catch{}
    if(embedded)send('mj:home');
    else{
      document.body.style.transition=quiet.matches?'none':'opacity .45s';
      document.body.style.opacity=0;
      setTimeout(()=>location.replace('../index.html#home'),quiet.matches?0:450);
    }
  }
  $('skip').onclick=e=>{e.preventDefault();leave()};
  function ended(){
    $('hud').hidden=true;$('outro').hidden=false;
    if(!quiet.matches)$('outro').animate([{opacity:0},{opacity:1}],{duration:950,fill:'both'});
    finishTimer=setTimeout(leave,quiet.matches?1500:3000);
  }

  // 保留上一镜直到新图解码完成。慢请求返回时检查序号，避免倒序覆盖。
  async function go(to){
    if(exited||!modal.hidden||game||to<0||!$('outro').hidden)return;
    if(to>=scenes.length){leave();return}
    const request=++token;
    retry.hidden=true;
    pending=to;
    if(to===current){pending=-1;return}
    const scene=scenes[to];
    let timer;
    const picture=await Promise.race([stills.load(scene.src),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),12000)})]);
    clearTimeout(timer);
    if(exited||token!==request)return;
    const previous=scenes[current];
    $('loading').hidden=true;
    if(!previous&&embedded)send('mj:ready');
    if(!picture){
      retry.hidden=false;
      return;
    }
    pending=-1;current=to;
    stills.show(scene,picture,previous);
    text(scene);
    $('hud').hidden=false;
    if(current===scenes.length-1)ended();
    stills.prime([scene,scenes[to+1],scenes[to-1]]);
  }
  function advance(direction){
    go((pending<0?current:pending)+direction);
  }
  retry.children[0].onclick=()=>go(pending);
  retry.children[1].onclick=()=>advance(1);
  $('prev').onclick=()=>advance(-1);
  $('next').onclick=$('forward').onclick=()=>advance(1);

  // 同一触控板手势的惯性尾段不再翻页。新方向或停顿后开始下一次累计。
  let lastWheel=-Infinity,amount=0,direction=0,consumed=false,touch=null;
  addEventListener('wheel',e=>{
    if(!modal.hidden||game||e.ctrlKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
    e.preventDefault();
    const now=performance.now(),sign=Math.sign(e.deltaY);
    if(now-lastWheel>155||direction!==sign){
      amount=0;consumed=false;direction=sign;
    }
    lastWheel=now;
    if(consumed)return;
    amount+=Math.abs(e.deltaY)*(e.deltaMode?32:1);
    if(amount<28)return;
    consumed=true;advance(sign);
  },{passive:false});
  addEventListener('touchstart',e=>{
    touch=e.touches.length===1&&modal.hidden&&!game?e.touches[0]:null;
  },{passive:true});
  addEventListener('touchend',e=>{
    if(!touch||game||!modal.hidden)return;
    const dy=touch.clientY-e.changedTouches[0].clientY,dx=touch.clientX-e.changedTouches[0].clientX;
    touch=null;
    if(Math.abs(dy)>37&&Math.abs(dy)>Math.abs(dx))advance(Math.sign(dy));
  },{passive:true});
  addEventListener('touchcancel',()=>{touch=null});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(game)stop();else if(!modal.hidden)close();else leave();
      e.preventDefault();return;
    }
    if(game||!modal.hidden||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))advance(-1);
    else if(['ArrowDown','ArrowRight','PageDown'].includes(e.key)||e.code==='Space'&&e.target===document.body)advance(1);
    else return;
    e.preventDefault();
  });
  function visitLink(){
    const id=new URLSearchParams(location.hash.slice(1)).get('shot');
    if(!modal.hidden)close();
    stop();
    go(Math.max(0,byId(id)));
  }
  if(embedded)go(0);
  else{
    addEventListener('hashchange',visitLink);
    visitLink();
  }
})();
