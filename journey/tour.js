(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const quiet=matchMedia('(prefers-reduced-motion: reduce)'), coarse=matchMedia('(pointer: coarse)');
  const floors=['序章','明境设计','明境科技','明境咨询','明境影视','明境创意','明境教育'];
  const art=name=>'./art/'+name+'.jpg';
  const caseUrl='../dongmazhai-home/';
  const sections=['home','space','digital','mind','film','creative','education'];
  // 不接收教育报名，线上咨询仅连接已有的五个业务表单。
  const topics=['design','design','tech','consult','film','creative'];
  const services={
    0:[['跳过动画，直接进入官网','../#home']],
    3:[['项目案例',caseUrl],['设计我的家','../studio/']],
    7:[['开发服务','../#digital'],['体验小花园','../#play']],
    12:[['心情手记','../#mind']],
    14:[['传统文化咨询','../#ask=tradition']],
    16:[['分镜示例','../#film']],
    20:[['视频制作咨询','../#ask=film']],
    21:[['同题试写','../#creative']]
  };
  // 编号是已分享的 #shot 链接。新增镜头用字母后缀，前进与后退按数组顺序。
  function shot(id,floor,key,title,summary,options={}){
    const src=art(key);
    return {id:String(id),floor,key,src,title,summary,x:.5,y:.5,...options};
  }
  const scenes=[
    shot(0,0,'threshold','走进明境','让好创意，走进日常。',{effect:'motes'}),
    shot(1,0,'courtyard','仰望中庭','晨光穿过六层回廊，落在树梢。',{y:.31}),
    shot(2,0,'landing','晨光入厅','沿着窗边的光，去看一张图纸怎样变成家。',{x:.56,effect:'motes'}),

    shot(3,1,'studio','明境设计','从住宅到庭院，我们从一家人的生活习惯画起。',{x:.38}),
    shot(4,1,'briefing','设计交付','从昼夜效果、家具尺寸到施工明细，都在同一份方案里。',{action:'项目案例',y:.46}),

    shot(7,2,'lab','明境科技','从小程序、应用、网站到互动游戏，先让想法跑起来。'),
    shot(8,2,'wear','虚拟现实试验台','戴上眼镜，走过记忆、游戏与未来。',{action:'戴上眼镜',y:.38}),
    shot(9,2,'memory','童年时代','那年傍晚，风筝飞得很高，回家的路很慢。',{vr:true,effect:'motes',y:.37}),
    shot(10,2,'arcade','能量靶场','瞄准移动的光靶，连续命中赢取更高分。',{vr:true,action:'游戏开始'}),
    shot(11,2,'beyond','未来世界','和机器人伙伴一起，点亮海湾边的第一座模型。',{vr:true,x:.52}),

    shot(12,3,'tea','明境咨询','从一份心理测评和报告解读开始，认识最近的自己。',{effect:'motes'}),
    shot(13,3,'listen','陪伴与倾听','我们一起梳理感受。心理测评不用于医疗诊断。'),
    shot(14,3,'scholar','国学讲堂','命理、五行与居住风水单独探讨，仅供文化与审美参考。',{x:.47,y:.31}),
    shot(15,3,'ink','阴阳流转','一笔浓墨，一半留白。民俗意象仅供文化与审美参考。',{x:.486}),

    shot(16,4,'film-bridge','明境影视','第一幕　月下古桥，花落无声。',{effect:'petals'}),
    shot(17,4,'film-space','星际远航','第二幕　飞船掠过行星的光环。',{effect:'stars'}),
    shot(18,4,'film-rome','古罗马','第三幕　日光越过石柱，照亮远处的城。',{effect:'motes'}),
    shot(19,4,'edit-suite','回到剪辑台','停在这一帧，决定下一个镜头从哪里开始。',{y:.4}),
    shot(20,4,'on-set','制作现场','从分镜、拍摄到剪辑调色，制作短视频、产品演示与品牌短片。',{x:.54}),

    shot(21,5,'writers','明境创意','写作、剧本与内容创作，从不同的声音开始。',{x:.32}),
    shot(22,5,'script','故事落在纸上','一把伞、一座桥。把一句话画成一组分镜。'),
    shot('22a',5,'booth','听见台词','读出声来，才知道哪一句该停一停。',{x:.56,y:.37}),

    ...window.MingjingCamp.map((item,i)=>shot(item.id,6,item.img,item.title,item.text,
      {effect:i===0?'motes':null})),
    shot(27,6,'sky','让好创意，走进日常。','',{y:.4})
  ];
  const first=floors.map((_,floor)=>scenes.findIndex(s=>s.floor===floor));
  const byId=id=>scenes.findIndex(s=>s.id===String(id));
  const stamp=n=>String(n).padStart(2,'0');
  const world=$('world'), point=$('point'), modal=$('contactCard'), retry=$('retry');
  const copy=world.querySelector('.scene-copy');
  const stills=window.makeStills($('space'),point,quiet);
  let current=-1,pending=-1,token=0,game=null;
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
    world.dataset.floor=floor;
    $('business').href='../#'+(floor===6&&id!=='27'?'education-'+id:id==='27'?'home':sections[floor]);
    const actions=floor===6 && id!=='27' ? [['了解活动构想','../#education-'+id]] : services[id]||[];
    $('services').replaceChildren(...actions.map(([title,href])=>{
      const link=document.createElement('a');
      link.href=href;link.textContent=title;
      if(!current){link.id='skip';link.dataset.view='business'}
      return link;
    }));
    const end=id==='27';
    copy.hidden=end;
    $('outro').hidden=!end;
    if(end&&!quiet.matches)$('outro').animate([{opacity:0},{opacity:1}],{duration:850});
    $('next').setAttribute('aria-label',end?'从头浏览':'下一镜');
    world.classList.toggle('opening',!current);world.classList.toggle('vr',!!s.vr);
    world.classList.toggle('has-action',!!action);
    $('chapter').textContent=floor?'一二三四五六'[floor-1]+'层　/　'+floors[floor]:'创始人视角　/　序章';
    $('headline').textContent=s.title;$('summary').textContent=s.summary;
    $('prev').disabled=!current;
    $('shot').textContent=stamp(n)+' / '+stamp(count);
    $('bars').style.setProperty('--fraction',(100*n/count)+'%');
    const next=floors[floor+1];
    $('forward').querySelector('span').textContent=(!current?(coarse.matches?'上滑进入大楼':'向下滚动，进入大楼'):
      end?'从头浏览':id==='8'?'戴上眼镜':id==='11'?'摘下眼镜，去三层':id==='26'?'走向窗边':
      n===count&&next?'前往'+next:(coarse.matches?'上滑继续':'向下滚动'));
    point.classList.toggle('start',id==='10');point.querySelector('span').textContent=action||'';
    point.hidden=!action;
    $('vrNav').hidden=!s.vr;select(vrButtons,Number(id)-9);select(floorButtons,floor-1);
    if(!end&&!quiet.matches)copy.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  }

  function contact(){
    const scene=scenes[current];
    const floor=scene&&scene.id!=='27'?scene.floor:0;
    const topic=scene?.id==='14'||scene?.id==='15'?'tradition':topics[floor];
    const title=floor?floors[floor]:'明境';
    $('contactTitle').textContent='联系'+title;
    $('contactNote').textContent=floor===6?'周末与假期托管正在筹备，暂未开放报名。':'说说你想做的事，选一种方便的方式联系。';
    $('contactMail').href='mailto:510846302@qq.com?subject='+encodeURIComponent(title+'咨询');
    $('startHome').hidden=floor>1;
    $('inquire').href=topic?'../#ask='+topic:$('contactMail').href;
    $('inquire').textContent=topic?'在线咨询':'邮件联系';
    modal.showModal();
    modal.scrollTop=0;
  }
  $('contactBtn').onclick=$('outroContact').onclick=contact;
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.onclick=e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  };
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
    }else if(id==='4')location.assign(caseUrl);
  };
  // 保留上一镜直到新图解码完成。慢请求返回时检查序号，避免倒序覆盖。
  async function go(to){
    if(modal.open||game||to<0)return;
    if(to>=scenes.length)to=0;
    const request=++token;
    retry.hidden=true;
    pending=to;
    if(to===current){pending=-1;return}
    const scene=scenes[to];
    let timer;
    const picture=await Promise.race([stills.load(scene.src),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),12000)})]);
    clearTimeout(timer);
    if(token!==request)return;
    const previous=scenes[current];
    $('loading').hidden=true;
    if(!previous&&picture&&!quiet.matches)$('space').animate([{opacity:0},{opacity:1}],{duration:520});
    if(!picture){
      retry.hidden=false;
      return;
    }
    pending=-1;current=to;
    stills.show(scene,picture,previous);
    text(scene);
    $('hud').hidden=false;
    if(previous||location.hash)history.replaceState(null,'','#shot='+scene.id);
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
  // 切为按键或点击导航后，下一次滚动是新的手势。
  function resetWheel(){lastWheel=-Infinity}
  addEventListener('click',resetWheel);
  addEventListener('wheel',e=>{
    if(modal.open||game||e.ctrlKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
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
    touch=e.touches.length===1&&!modal.open&&!game?e.touches[0]:null;
  },{passive:true});
  addEventListener('touchend',e=>{
    if(!touch||game||modal.open)return;
    const dy=touch.clientY-e.changedTouches[0].clientY,dx=touch.clientX-e.changedTouches[0].clientX;
    touch=null;
    if(Math.abs(dy)>37&&Math.abs(dy)>Math.abs(dx))advance(Math.sign(dy));
  },{passive:true});
  addEventListener('touchcancel',()=>{touch=null});
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(modal.open)modal.close();else if(game)stop();else $('business').click();
      e.preventDefault();return;
    }
    if(game||modal.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    resetWheel();
    if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))advance(-1);
    else if(['ArrowDown','ArrowRight','PageDown'].includes(e.key)||e.code==='Space'&&e.target===document.body)advance(1);
    else return;
    e.preventDefault();
  });
  function visitLink(){
    const id=new URLSearchParams(location.hash.slice(1)).get('shot');
    if(modal.open)modal.close();
    stop();
    // 原先直接指向住宅图片的链接只定位到入口，不带访客进入案例。
    go(Math.max(0,byId(['5','5a','5b','6'].includes(id)?'4':id)));
  }
  addEventListener('hashchange',visitLink);
  visitLink();
})();
