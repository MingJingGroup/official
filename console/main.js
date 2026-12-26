'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const labels={new:'待跟进',working:'跟进中',done:'已完成',archived:'已归档'};
  const drawer=$('drawer');
  const departments=['design','tech','consult','education','creative','film'];
  // 收件接口按固定顺序返回五个计数，末项是待跟进。官网展示顺序与它无关。
  const countOrder=['design','tech','consult','film','creative'];
  const counters=new Map();
  const departmentName=code=>code==='education'?'明境教育':Mingjing.modules[code];
  const topicLabel=topic=>topic==='写作与剧本'?'写作、剧本与创业想法':topic;
  if(['localhost','127.0.0.1','[::1]'].includes(location.hostname))$('localNotice').hidden=false;
  const receipt=id=>id.slice(-10).toUpperCase();
  const timestamp=t=>new Date(t).toLocaleString('zh-CN',{hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
  const element=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
  let admin='',module='',offset=0,serial=0,detail,view=0;
  function clearDetail(){
    ++view;detail=null;$('content').hidden=true;
    for(const name of ['section','title','meta','who','phone','wx','message','notice','fault','fileState'])$(name).textContent='';
    $('note').value='';$('save').disabled=false;$('download').disabled=false;
  }
  let epoch=0,start=0,query='';
  function tab(users){
    ++epoch;
    $('users').hidden=!users;$('inboxView').hidden=users;
    $('usersTab').setAttribute('aria-pressed',String(users));$('inboxTab').setAttribute('aria-pressed',String(!users));
    $('people').replaceChildren();$('searchUsers').reset();query='';start=0;
    for(const id of ['registered','blocked','userCount','userMsg'])$(id).textContent='';
    if(users)loadMembers();
  }
  async function memberCall(data){
    const r=await fetch('https://fc-mp-80ef50b6-4838-4618-a67a-e60b50667633.next.bspapp.com/mingjing-member-v1',{
      method:'POST',redirect:'error',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...data,admin}),signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error(r.status===401?'管理员验证失败，请重新登录。':'操作失败，请刷新重试。');
    return r.json()
  }
  function button(title,fn){
    const b=element('button',title);b.onclick=fn;return b
  }
  function person(m,ticket){
    const row=element('div','');row.className='person';
    function cell(title,value){
      const d=element('div','');d.append(element('small',title),element('span',value||'暂无记录'));row.append(d)
    }
    const id=m.id;
    cell((m.disabled?'已停用':'正常')+' · '+id,m.email||(m.mask?m.mask+' · 待重新验证':'邮箱待重新验证'));
    cell('注册时间',timestamp(m.created));cell('最近登录',m.last&&timestamp(m.last));
    const tools=element('div',''),history=element('div','');history.className='history';history.hidden=true;
    async function show(offset){
      history.replaceChildren('正在读取…');
      try{
        const data=await memberCall({action:'memberHistory',id:m.id,offset});
        if(ticket!==epoch)return;
        history.replaceChildren(element('b','下载请求 · '+data.count+' 条'),element('small','按文件发起次数统计，整包会产生多条记录，不代表保存成功。'));
        for(const item of data.rows)history.append(element('p',timestamp(item.created)+'　'+item.file));
        if(offset)history.append(button('上一页',()=>show(offset-20)));
        if(offset+20<data.count)history.append(button('下一页',()=>show(offset+20)))
      }catch{history.textContent='记录读取失败，请收起后重试。'}
    }
    const toggle=button('下载记录',()=>{
      history.hidden=!history.hidden;toggle.textContent=history.hidden?'下载记录':'收起记录';
      if(!history.hidden)show(0)
    });
    const change=button(m.disabled?'恢复账号':'停用账号',async()=>{
      if(!confirm((m.disabled?'恢复账号后需重新登录':'停用后将无法登录和下载，原会话失效')+'。确认操作会员 '+id+'？'))return;
      change.disabled=true;
      try{
        await memberCall({action:'memberStatus',id:m.id,disabled:!m.disabled});
        if(ticket===epoch)loadMembers(m.disabled?'已恢复账号':'已停用账号')
      }catch{if(ticket===epoch)$('userMsg').textContent='未确认变更结果，请重新查询。';change.disabled=false}
    });
    if(!m.disabled)change.className='warn';
    tools.append(toggle,change);row.append(tools,history);return row
  }
  async function loadMembers(notice=''){
    const ticket=++epoch;
    $('people').replaceChildren();$('userMsg').textContent='正在读取…';$('userCount').textContent='';
    $('prevUsers').disabled=$('nextUsers').disabled=true;
    try{
      const data=await memberCall({action:'members',email:query,status:$('filterUsers').value,offset:start});
      if(ticket!==epoch)return;
      if(!data.rows.length&&start){start=0;return loadMembers(notice)}
      $('registered').textContent=data.total;$('blocked').textContent=data.disabled;
      $('userMsg').textContent=notice||(!data.count?'没有匹配的注册用户。':'');
      $('userCount').textContent='共 '+data.count+' 人 · 第 '+(start/20+1)+' 页';
      $('people').replaceChildren(...data.rows.map(m=>person(m,ticket)));
      $('prevUsers').disabled=!start;$('nextUsers').disabled=start+20>=data.count
    }catch{if(ticket===epoch)$('userMsg').textContent='用户读取失败，请重新查询或登录。'}
  }
  $('usersTab').onclick=()=>tab(true);$('inboxTab').onclick=()=>tab(false);
  $('resetUsers').onclick=()=>tab(true);
  $('searchUsers').onsubmit=e=>{e.preventDefault();query=$('lookup').value.trim();start=0;loadMembers()};
  $('filterUsers').onchange=()=>$('searchUsers').requestSubmit();
  $('prevUsers').onclick=()=>{start=Math.max(0,start-20);loadMembers()};
  $('nextUsers').onclick=()=>{start+=20;loadMembers()};
  function logout(){
    tab(false);
    ++serial;admin=module='';offset=0;
    if(drawer.open)drawer.close();
    clearDetail();
    $('key').value=$('keyFile').value='';$('stage').value='active';
    $('board').hidden=$('logout').hidden=true;$('gate').hidden=false;
    $('rows').replaceChildren();$('loginErr').textContent='';
    for(const key of ['total','pending','page','feedback'])$(key).textContent='';
    for(const counter of counters.values())counter.textContent='';
  }
  $('logout').onclick=logout;
  window.addEventListener('pagehide',logout);
  $('pick').onclick=()=>$('keyFile').click();
  $('keyFile').onchange=async()=>{
    const file=$('keyFile').files[0];if(!file)return;
    $('key').value='';$('keyFile').value='';
    try{
      if(file.size>100)throw Error();
      const token=(await file.text()).trim();
      if(!/^[a-zA-Z0-9_-]{43}$/.test(token))throw Error();
      $('key').value=token;$('loginErr').textContent='';$('enter').focus();
    }catch{$('loginErr').textContent='请选择本机的管理员密钥 TXT 文件。'}
  };
  $('login').onsubmit=async e=>{
    e.preventDefault();
    admin=$('key').value.trim();$('key').value='';
    $('enter').disabled=$('pick').disabled=true;$('loginErr').textContent='正在验证…';
    await refresh();
    $('enter').disabled=$('pick').disabled=false;
  };
  for(const [id,title] of Object.entries(labels)){
    $('stage').add(new Option(title,id));$('state').add(new Option(title,id));
  }
  for(const [i,code] of departments.entries()){
    const name=departmentName(code);
    $('departmentNames').append(element('span',name.slice(2)));
    const card=element(code==='education'?'a':'button','');
    card.append(element('small','0'+(i+1)),element('span',name));
    if(code==='education'){
      // 教育没有线上收件，另开官网页，保持控制台会话及当前筛选。
      card.href='../#education';card.target='_blank';card.rel='noopener noreferrer';
      card.setAttribute('aria-label','明境教育，查看官网电话、微信和邮件联系渠道（新窗口）');
      card.append(element('em','电话 · 微信 · 邮件 ↗'));
    }else{
      const counter=element('b','');
      counters.set(code,counter);
      card.dataset.module=code;
      card.append(counter);
      card.onclick=()=>{module=module===code?'':code;offset=0;refresh()};
    }
    $('modules').append(card);
  }
  $('all').onclick=()=>{module='';offset=0;refresh()};
  $('stage').onchange=()=>{offset=0;refresh()};
  $('prev').onclick=()=>{offset=Math.max(0,offset-20);refresh()};
  $('next').onclick=()=>{offset+=20;refresh()};
  $('refresh').onclick=()=>refresh();
  // 筛选器连续切换时只接受最后一次查询，退出登录后丢弃未完成的返回。
  async function refresh(notice=''){
    const ticket=++serial;
    $('feedback').textContent='正在读取…';$('rows').replaceChildren();
    $('prev').disabled=$('next').disabled=true;$('page').textContent='';
    $('heading').textContent=Mingjing.modules[module]||'全部收件';
    $('all').setAttribute('aria-pressed',String(!module));
    for(const btn of $('modules').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(module===btn.dataset.module));
    try{
      const data=await Mingjing.call({action:'list',admin,module,stage:$('stage').value,offset});
      if(ticket!==serial)return;
      if(!Array.isArray(data.rows)||!Array.isArray(data.counts)||data.counts.length!==countOrder.length+1||
         !data.counts.every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('服务响应异常，请刷新重试。');
      if(!data.rows.length&&offset){offset=0;return refresh(notice)}
      $('loginErr').textContent='';$('gate').hidden=true;$('logout').hidden=$('board').hidden=false;
      $('scope').textContent=({active:'未归档',archived:'已归档'})[$('stage').value]||'累计收件';
      const counts=data.counts.slice(0,countOrder.length);
      $('total').textContent=counts.reduce((a,b)=>a+b,0);
      $('pending').textContent=data.counts[countOrder.length];
      countOrder.forEach((code,i)=>{counters.get(code).textContent=counts[i]});
      for(const row of data.rows){
        const b=element('button','');b.className='record';
        const subject=element('span',topicLabel(row.topic));
        subject.append(element('small',receipt(row.id)+(row.size?'　·　ZIP':'')));
        const badge=element('span',labels[row.stage]);badge.className='badge '+row.stage;
        b.append(element('span',timestamp(row.created)),element('span',Mingjing.modules[row.module]),subject,
          element('span',row.name||'未留称呼'),badge,element('span','›'));
        b.onclick=()=>openDetail(row.id);$('rows').append(b);
      }
      $('feedback').textContent=notice||(!data.total?'当前筛选条件下还没有收件。':'');
      $('page').textContent=(data.total?(offset+1)+' – '+(offset+data.rows.length)+' / ':'')+data.total+' 条';
      $('prev').disabled=!offset;$('next').disabled=offset+data.rows.length>=data.total;
    }catch(e){
      if(ticket!==serial)return;
      if(e.status===401||$('board').hidden){logout();$('loginErr').textContent=e.message}
      else $('feedback').textContent=e.message;
    }
  }
  $('close').onclick=()=>drawer.close();
  drawer.onclose=clearDetail;
  async function openDetail(id){
    clearDetail();const ticket=view;
    $('title').textContent='正在读取…';drawer.showModal();drawer.scrollTop=0;
    try{
      const row=await Mingjing.call({action:'detail',id,admin});
      if(view!==ticket||!drawer.open)return;
      detail=row;
      $('section').textContent=Mingjing.modules[row.module]+'　/　'+receipt(id);
      $('title').textContent=topicLabel(row.topic);$('meta').textContent=timestamp(row.created);
      $('who').textContent=row.name||'未留称呼';$('phone').textContent=row.phone||'—';$('wx').textContent=row.wechat||'—';
      $('message').textContent=row.message||'详见住宅需求包。';
      $('note').value=row.note;$('state').value=row.stage;$('attachment').hidden=!row.size;
      $('notice').textContent=(row.personal?'含生辰及住宅资料。':'含私人图纸。')+'仅用于本次设计，请核验附件来源后打开。';
      $('download').textContent='下载 ZIP　'+(row.size/1048576).toFixed(2)+' MB';
      $('content').hidden=false;
    }catch(e){if(view===ticket){$('title').textContent='未能打开';$('fault').textContent=e.message}}
  }
  $('follow').onsubmit=async e=>{
    e.preventDefault();if(!detail||$('save').disabled)return;
    const {id,stamp}=detail,ticket=view;
    $('save').disabled=true;$('fault').textContent='';
    try{
      const res=await Mingjing.call({action:'update',id,admin,stamp,stage:$('state').value,note:$('note').value});
      if(ticket!==view)return;
      if(!res.saved)throw Error('未能确认保存。');
      drawer.close();refresh('跟进记录已保存。');
    }catch(e){if(ticket===view){$('fault').textContent=e.message;$('save').disabled=false}}
  };
  $('download').onclick=async()=>{
    if(!detail)return;
    const ticket=view,{id,size}=detail;
    $('download').disabled=true;$('fileState').textContent='正在获取需求包…';
    try{
      const chunks=[];
      let fetched=0;
      async function get(part){
        if(view!==ticket)throw Error('已关闭');
        const chunk=await Mingjing.call({action:'download',id,part,admin});
        if(view!==ticket)throw Error('已关闭');
        chunks[part]=Uint8Array.from(atob(chunk.data),v=>v.charCodeAt(0));
        $('fileState').textContent='正在下载 '+(++fetched)+' / '+chunk.total;
        return chunk.total;
      }
      const total=await get(0);
      await Mingjing.pieces(total-1,i=>get(i+1));
      if(view!==ticket)return;
      const zip=new Blob(chunks,{type:'application/zip'});
      if(zip.size!==size)throw Error('文件不完整，请重试。');
      const a=document.createElement('a');a.href=URL.createObjectURL(zip);a.download='明境设计-'+receipt(id)+'.zip';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      $('fileState').textContent='已生成下载文件。';
    }catch(e){if(ticket===view)$('fileState').textContent=e.message}
    finally{if(ticket===view)$('download').disabled=false}
  };
})();
