'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const bar=$('topbar'), menu=$('menuToggle'), links=Array.from($('nav').querySelectorAll('a'));
  function toggleMenu(open){
    bar.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'关闭导航':'展开导航');
    menu.querySelector('use').setAttribute('href',open?'#cross':'#menu');
  }
  menu.onclick=()=>toggleMenu(!bar.classList.contains('open'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target)&&bar.classList.contains('open'))toggleMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&bar.classList.contains('open')){toggleMenu(false);menu.focus()}
  });
  const starts={home:'0',space:'3',digital:'7',mind:'12',education:'23',creative:'21',film:'16',about:'27'};
  let campId='23';
  function highlight(){
    bar.classList.toggle('solid',scrollY>45);
    const active=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.38).pop();
    const section=active?.hash.slice(1)||'home';
    const shot=section==='education'?campId:starts[section];
    $('simple').href=shot==='0'?'./journey/':'./journey/#shot='+shot;
    for(const a of links){
      if(a===active)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  addEventListener('resize',()=>{toggleMenu(false);highlight()});
  addEventListener('scroll',highlight,{passive:true});
  highlight();
  const slides=[
    ['studio','明境设计','设计工作室'],['lab','明境科技','沉浸体验'],
    ['tea','明境咨询','咨询空间'],['camp-bridge','明境教育','纸桥实验'],
    ['writers','明境创意','创作会议'],['film-space','明境影视','星际远航']
  ];
  const path=(id,light='still')=>'./dongmazhai-home/img/'+id+'-'+light+'.webp';
  let index=0,change=0;
  // 连续切换时，等目标机位完成解码再替换，避免旧图慢请求覆盖新选择。
  async function move(delta){
    const version=++change;
    index=(index+delta+slides.length)%slides.length;
    const [id,department,place]=slides[index];
    const image=new Image();
    image.alt=department+' · '+place;
    image.src='./journey/art/'+id+'.jpg';
    try{await image.decode()}catch{
      if(version===change)$('caption').textContent='图片加载失败，请切换重试';
      return;
    }
    if(version!==change)return;
    const last=$('cover').lastElementChild;
    image.style.opacity=0;
    $('cover').append(image);
    const progress=(index+1)/slides.length*100;
    $('num').textContent=String(index+1).padStart(2,'0');
    document.querySelector('.track').style.setProperty('--progress',progress+'%');
    const name=document.createElement('strong');
    name.textContent=department;
    $('caption').replaceChildren(name,' · '+place);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{image.style.opacity=1}));
    setTimeout(()=>last.remove(),670);
  }
  $('prev').onclick=()=>move(-1);
  $('next').onclick=()=>move(1);
  let origin;
  $('home').addEventListener('touchstart',e=>{
    origin=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  $('home').addEventListener('touchend',e=>{
    if(!origin)return;
    const x=e.changedTouches[0].clientX-origin.clientX;
    const y=e.changedTouches[0].clientY-origin.clientY;
    if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.7)move(x<0?1:-1);
    origin=null;
  });
  function choices(selector,onChange){
    const buttons=document.querySelectorAll(selector+' button');
    buttons.forEach((button,i)=>button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      onChange(i,button.textContent);
    });
  }
  const scenes=[
    ['B00',$('sceneCopy').textContent],
    ['A03','写字桌靠西墙，北窗从侧面送来日光。对面的双人沙发和小圆几，给工作间隙留个换坐姿的地方。'],
    ['A13','西南卧室把窗边留给榻榻米。白天坐在窗前看书，临睡时把光留在床头。'],
    ['A04','深色火山石顺着门槛横铺，鞋柜和换鞋凳留在檐下。七级台阶走上来，就能在绿植旁歇脚。']
  ];
  let camera=0;
  choices('#scenes',async (i,label)=>{
    const target=++camera;
    const [shot,copy]=scenes[i];
    const images=['still','night'].map(mode=>{const im=new Image();im.src=path(shot,mode);return im});
    $('sceneCopy').textContent='正在载入日夜效果…';
    try{await Promise.all(images.map(im=>im.decode()))}catch{
      if(camera===target)$('sceneCopy').textContent='暂时无法加载，点击机位重试。';
      return;
    }
    if(target!==camera)return;
    ['day','night'].forEach((key,n)=>{
      $(key).src=images[n].src;
      $(key).alt='原木家宅'+label+(n?'夜景':'日景')+'设计效果';
    });
    $('sceneCopy').textContent=copy;
    $('openScene').href='./dongmazhai-home/#plan='+shot[0]+'&view='+Number(shot.slice(1));
    $('openScene').firstChild.nodeValue='查看'+label+'机位 ';
  });
  function setSplit(){
    const percent=Number($('split').value);
    $('compare').style.setProperty('--split',percent+'%');
    $('split').setAttribute('aria-valuetext','日景 '+percent+'%，夜景 '+(100-percent)+'%');
    document.querySelector('.day-tag').hidden=percent<21;
    document.querySelector('.night-tag').hidden=percent>79;
  }
  $('split').oninput=setSplit;setSplit();
  const digital=[
    [$('platformText').textContent,'预约咨询','选择时间','10:00','14:30','确认时段','A06'],
    ['iOS 与 Android 应用，围绕用户日常操作规划首页、内容、收藏、消息和个人中心。','我的灵感','住宅图集','收藏','分享','继续浏览','A01'],
    ['从品牌官网、作品集到业务管理后台，兼顾手机与电脑访问，打通内容展示和咨询入口。']
  ];
  choices('#platforms',i=>{
    const demo=digital[i];
    $('platformText').textContent=demo[0];
    document.querySelector('.mock').dataset.demo=i;
    document.querySelector('.web-sample').hidden=i!==2;
    document.querySelector('.dashboard').hidden=i===2;
    document.querySelector('.phone').setAttribute('aria-hidden',String(i===2));
    if(i===2)return;
    $('mockTitle').textContent=demo[1];$('mockBody').textContent=demo[2];$('mockAction').textContent=demo[5];
    document.querySelectorAll('.choices span').forEach((s,n)=>s.textContent=demo[n+3]);
    document.querySelector('.phone img').src=path(demo[6],'thumb');
  });
  const sample=$('sample');
  const reports=[
    [sample.firstChild.textContent,sample.lastChild.textContent],
    ['什么时候想停一停？','回想昨天最忙的那段时间。你当时更想安静一会儿，还是想出去走走？给今天的自己留一点空隙。'],
    ['想跟谁说声谢谢？','想想最近让你感到被理解的一句话。可以先写进自己的手记，等你愿意的时候再分享。']
  ];
  choices('.topics',i=>{
    sample.firstChild.textContent=reports[i][0];
    sample.lastChild.textContent=reports[i][1];
  });
  {
  choices('#frames',(i,label)=>{
    $('shot').src=$('frames').children[i].querySelector('img').src;
    $('shot').alt=label;$('shotNo').textContent=label;
  });
  const copy=[
    $('copySample').innerText,
    '内景　客厅　傍晚\n门锁响了。小满把桌上的书往自己这边挪了挪。\n「爸，今天坐我旁边。」',
    '小时候觉得家里的桌子太长，伸直胳膊也够不到那盘糖醋鱼。后来回家吃饭，鱼总在我手边。',
    '傍晚的社区书店\n先借一张长桌，约街坊带一本书来聊聊。散场前请每个人写下想读的下一本书，试着约定下次见面的时间。\n再看大家愿不愿意回来，哪些书值得上架。'
  ];
  const defaultTopic=$('sampleTopic').textContent;
  choices('#editions',i=>{
    const idea=$('ideaTab').getAttribute('aria-pressed')==='true';
    $('sampleTopic').textContent=idea?'创业想法示例　/　社区书店':defaultTopic;
    $('copySample').textContent=copy[i];
    starts.creative=idea?'22b':'21';
    if(idea||location.hash==='#creative-idea')history.replaceState(null,'',idea?'#creative-idea':'#creative');
    highlight();
  });
  // 从服务项确定板块，切换服务时不带走其他板块的描述与同意状态。
  const topics={
    '室内外设计':['design','房屋类型、面积、现状，想先解决什么问题？'],
    'IT 服务':['tech','想开发小程序、App、网站还是后台？主要给谁使用？'],
    '疗愈小游戏':['tech','想做什么玩法？计划在哪个平台发布？'],
    '心理测评':['consult','想了解哪些测评或报告？请先简单描述服务需求。'],
    '命理、五行与风水':['consult','想了解居住布局、五行意象还是传统文化？请暂时不要填写生辰。'],
    '写作与剧本':['creative','想写什么，或想做一门怎样的生意？聊聊你的读者、顾客或创业想法。'],
    '视频制作':['film','视频用途、时长、发布平台、现有素材与交付时间。']
  };
  const dialog=$('consult'),form=$('enquiry'),select=$('service'),brief=$('brief');
  const drafts=new Map();
  let topic='',sending=false,last=null;
  // 对外展示新的业务范围，提交时仍传原有服务名。
  const topicLabel=title=>title==='写作与剧本'?'写作、剧本与创业想法':title;
  for(const title of Object.keys(topics))select.add(new Option(topicLabel(title),title));
  function change(title){
    if(topic)drafts.set(topic,brief.value);
    topic=select.value=title;
    const [mod,hint]=topics[title];
    $('topic').textContent=topicLabel(title);
    $('channel').textContent=(window.Mingjing?.modules[mod]||'明境')+'　/　在线咨询';
    $('toStudio').hidden=mod!=='design';
    $('sendError').textContent='';$('agree').checked=false;
    brief.value=drafts.get(title)||'';brief.placeholder=hint;
  }
  select.onchange=()=>change(select.value);
  for(const button of document.querySelectorAll('.ask'))button.onclick=()=>{
    if(sending)return;
    form.hidden=false;$('received').hidden=true;$('wechatCard').open=false;
    change(button.dataset.topic);
    dialog.showModal();dialog.scrollTop=0;
  };
  // 简约风的服务入口直接复用此处的咨询表单，只有访客提交时才发送。
  const inquiry={design:'室内外设计',tech:'IT 服务',consult:'心理测评',tradition:'命理、五行与风水',film:'视频制作',creative:'写作与剧本'};
  const camp=window.MingjingCamp;
  const tabs=camp.map((item,i)=>{
    const button=document.createElement('button');
    button.textContent=item.label;
    button.setAttribute('aria-controls','campCopy');
    button.onclick=()=>showCamp(i,true);
    $('campChoices').append(button);
    return button;
  });
  function showCamp(i,remember){
    const item=camp[i];
    campId=item.id;
    tabs.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
    $('campTitle').textContent=i?item.title:'从一张自习清单开始';
    $('campDescription').textContent=item.detail;
    $('campLabel').textContent='0'+(i+1)+'　'+item.label;
    const photo=$('campImage');
    photo.alt=item.alt;
    photo.onload=()=>{
      if(remember&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        photo.animate([{opacity:.4},{opacity:1}],{duration:420,easing:'ease-out'});
    };
    photo.src='./journey/art/'+item.img+'.jpg';
    if(remember){
      history.replaceState(null,'','#education-'+item.id);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('campCopy').animate([{opacity:.15,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:310});
    }
    highlight();
  }
  function deepLink(){
    const hash=location.hash.slice(1);
    if(hash==='creative-idea'){
      $('ideaTab').click();
      document.querySelector('.manuscript').scrollIntoView({behavior:'instant',block:'center'});
      highlight();
      return;
    }
    const activity=camp.findIndex(item=>hash==='education-'+item.id);
    if(activity!==-1){
      showCamp(activity,false);
      $('education').scrollIntoView({behavior:'instant'});
      highlight();
    }
    const key=new URLSearchParams(hash).get('ask');
    if(Object.hasOwn(inquiry,key)){
      const ask=Array.from(document.querySelectorAll('.ask')).find(b=>b.dataset.topic===inquiry[key]);
      if(!ask)return;
      const section=ask.closest('section[id]');
      history.replaceState(null,'','#'+section.id);
      section.scrollIntoView({behavior:'instant'});
      ask.click();
    }
  }
  showCamp(0,false);
  addEventListener('hashchange',deepLink);
  deepLink();
  form.onsubmit=async event=>{
    event.preventDefault();
    if(sending)return;
    const phone=$('tel').value.trim(),wechat=$('wx').value.trim(),message=brief.value.trim();
    const fail=(field,text)=>{$('sendError').textContent=text;$(field).focus()};
    if(!message)return fail('brief','请简要说说你的需求。');
    if(!phone&&!wechat)return fail('tel','请留一个手机号或微信号。');
    if(phone&&!/^(?:(?:\+?86)?1\d{10}|\+\d{7,15})$/.test(phone.replace(/[\s()-]/g,'')))return fail('tel','请检查手机号。');
    if(/\s/.test(wechat))return fail('wx','微信号中不能包含空格。');
    if(!$('agree').checked)return fail('agree','请确认资料使用说明。');
    if(!window.Mingjing)return fail('send','在线服务未加载，请刷新或选择微信联系。');
    const fields={module:topics[topic][0],topic,name:$('guest').value.trim(),phone,wechat,message,agree:true};
    const fingerprint=JSON.stringify(fields);
    if(last?.fingerprint!==fingerprint)last={request:Mingjing.requestId(),fingerprint};
    sending=true;$('sendError').textContent='';$('send').textContent='正在提交…';
    for(const el of form.elements)el.disabled=true;
    try{
      const code=await Mingjing.submit({...fields,request:last.request});
      $('received').textContent=Mingjing.modules[fields.module]+'已收到你的咨询。回执编号 '+code+'，请留意电话或微信。';
      $('received').hidden=false;form.hidden=true;form.reset();drafts.clear();topic='';last=null;
      dialog.scrollTop=0;$('close').focus();
    }catch(e){$('sendError').textContent=e.message}
    finally{
      sending=false;for(const el of form.elements)el.disabled=false;
      $('send').textContent='提交咨询';
    }
  };
  $('close').onclick=()=>{if(!sending)dialog.close()};
  dialog.oncancel=e=>{if(sending)e.preventDefault()};
  dialog.onclick=e=>{
    if(sending||e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
  }
  // 花朵用 SVG 坐标绘制，窄屏裁切后仍在手指落点开花。仅保存本页内最近 50 朵。
  const svg=(name,attrs,parent)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    Object.entries(attrs).forEach(([key,val])=>el.setAttribute(key,val));
    parent.append(el);
    return el;
  };
  for(let i=0;i<200;i++){
    const x=(i*137.5)%600,y=253+(i*i*21%163);
    svg('circle',{cx:x,cy:y,r:1+(y-250)/106,fill:i%3?'#f8edb9':'#f7c787',opacity:.7},$('seeds'));
  }
  const colors=['#fff0c4','#ffa888','#ffce5f','#fbd5cc','#eee3ff'];
  let count=0;
  function blossom(x,y,n,initial=false){
    const plant=svg('g',{transform:'translate('+x+' '+y+') scale('+(initial ? .63 : (.7+Math.random()*.55))+')'},initial?$('seeds'):$('flowers'));
    const flower=svg('g',{class:initial?'':'bloom'},plant);
    const height=Math.max(55,(320-y)/.7);
    svg('path',{d:'M0 0Q-14 32 2 '+height,stroke:'#305d36','stroke-width':3},flower);
    svg('path',{d:'M-4 40Q8 14 25 20Q21 39-4 40M-5 47Q-10 25-32 26Q-26 45-5 47',fill:'#89ae60'},flower);
    for(let i=0;i<7;i++)svg('ellipse',{cx:0,cy:-12,rx:7.5,ry:12,fill:colors[n%5],transform:'rotate('+i*360/7+')'},flower);
    svg('circle',{r:7,fill:'#b66e29'},flower);
    if($('flowers').childElementCount>50)$('flowers').firstElementChild.remove();
  }
  [69,119,165,253,332,435,482,540].forEach((x,i)=>blossom(x,264+(i*49)%65,i,true));
  $('garden').onclick=e=>{
    const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform($('meadow').getScreenCTM().inverse());
    const x=e.detail?pos.x:155+Math.random()*280,y=e.detail?pos.y:215+Math.random()*110;
    blossom(x,Math.max(30,Math.min(y,365)),count++);
    $('count').textContent='已种下 '+count+' 朵花';
  };
  $('restart').onclick=()=>{
    count=0;$('flowers').replaceChildren();$('count').textContent='轻触画面种花';
  };
})();
