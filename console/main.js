'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const labels={new:'待跟进',working:'跟进中',done:'已完成',archived:'已归档'};
  const divisions=Object.keys(Mingjing.modules),drawer=$('drawer');
  const receipt=id=>id.slice(-10).toUpperCase();
  const timestamp=t=>new Date(t).toLocaleString('zh-CN',{hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
  const element=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
  let admin='',module='',offset=0,serial=0,detail,view=0;
  function clearDetail(){
    ++view;detail=null;$('content').hidden=true;
    for(const name of ['section','title','meta','who','phone','wx','message','notice','fault','fileState'])$(name).textContent='';
    $('note').value='';$('save').disabled=false;$('download').disabled=false;
  }
  function logout(){
    ++serial;admin=module='';offset=0;
    if(drawer.open)drawer.close();
    clearDetail();
    $('key').value=$('keyFile').value='';$('stage').value='active';
    $('board').hidden=$('logout').hidden=true;$('gate').hidden=false;
    $('rows').replaceChildren();$('loginErr').textContent='';
    for(const key of ['total','pending','page','feedback'])$(key).textContent='';
    for(const el of $('modules').querySelectorAll('b'))el.textContent='';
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
  for(const [i,code] of divisions.entries()){
    const btn=element('button','');
    btn.dataset.module=code;
    btn.append(element('small','0'+(i+1)),element('span',Mingjing.modules[code]),element('b',''));
    btn.onclick=()=>{module=module===code?'':code;offset=0;refresh()};
    $('modules').append(btn);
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
    for(const btn of $('modules').children)btn.setAttribute('aria-pressed',String(module===btn.dataset.module));
    try{
      const data=await Mingjing.call({action:'list',admin,module,stage:$('stage').value,offset});
      if(ticket!==serial)return;
      if(!Array.isArray(data.rows)||!Array.isArray(data.counts))throw Error('服务响应异常，请刷新重试。');
      if(!data.rows.length&&offset){offset=0;return refresh(notice)}
      $('loginErr').textContent='';$('gate').hidden=true;$('logout').hidden=$('board').hidden=false;
      $('scope').textContent=({active:'未归档',archived:'已归档'})[$('stage').value]||'累计收件';
      $('total').textContent=data.counts.slice(0,5).reduce((a,b)=>a+b,0);
      $('pending').textContent=data.counts[5];
      divisions.forEach((_,i)=>{$('modules').children[i].lastChild.textContent=data.counts[i]});
      for(const row of data.rows){
        const b=element('button','');b.className='record';
        const subject=element('span',row.topic);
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
      $('title').textContent=row.topic;$('meta').textContent=timestamp(row.created);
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
