(()=>{
'use strict';
const site=new URL('.',document.currentScript.src);
const api='https://fc-mp-80ef50b6-4838-4618-a67a-e60b50667633.next.bspapp.com/mingjing-member-v1';
const key='mj-member-v1',box=document.createElement('dialog');
box.id='mjAccount';
box.innerHTML=`<style>
[data-mj-pack]{cursor:pointer;background:#914923;color:white;border:0;border-radius:12px;padding:12px 18px;font:600 15px/1.5 system-ui;margin:6px 0}
#mjAccount{width:min(400px,92vw);margin:auto;padding:28px;border:none;border-radius:20px;background:#fffaf2;color:#263e35;box-sizing:border-box;font:15px/1.6 system-ui;text-align:left;height:auto;max-height:92dvh;overflow:auto}
#mjAccount:not([open]){display:none}#mjAccount::backdrop{background:#1c211fc2}
#mjAccount button,.mjLogin{font:inherit;border:0;background:#175746;color:white;padding:10px 14px;border-radius:12px;cursor:pointer}
#mjAccount button:disabled{opacity:.55}#mjAccount input{font:inherit;width:100%;padding:12px;border:1px solid #c3c7bd;background:white;color:#223831;border-radius:10px;box-sizing:border-box;margin:5px 0 14px}
#mjAccount h2{font:600 24px/1.5 serif;margin:14px 0;color:inherit}#mjAccount p{font:14px/1.6 system-ui;color:#59695f;margin:12px 0}
#mjAccount [hidden]{display:none}#mjAccount [data-close]{float:right;background:none;color:inherit;font-size:23px;padding:0 6px}
#mjAccount [type=submit]{width:100%}#mjAccount [role=status]{color:#945322}
.mjLogin{display:inline-block;font-size:14px;margin:8px 0}
</style><button data-close aria-label="关闭">×</button><small>明境　/　图纸资料</small><h2 id="mjTitle">登录后免费下载</h2><form><p>首次验证自动注册。完整邮箱将加密保存，供明境管理员核对账号。系统同时记录登录时间与下载记录。登录仅在本标签页有效，最长 24 小时。</p><label>邮箱<input type="email" required autocomplete="email" placeholder="请输入邮箱"></label><label>邮箱验证码</label><div style="display:flex;gap:8px;align-items:baseline"><input aria-label="邮箱验证码" style="flex:1;min-width:0" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required><button type="button" data-send>获取验证码</button></div><button type="submit">注册 / 登录</button></form><p role="status"></p><button data-out hidden>退出登录</button><a hidden style="color:#175746;text-decoration:underline">保存文件</a>`;
box.setAttribute('aria-labelledby','mjTitle');document.body.append(box);
const $=s=>box.querySelector(s),form=$('form'),[mail,code]=form.querySelectorAll('input'),send=$('[data-send]'),out=$('[data-out]'),msg=$('[role=status]'),save=$('a');
let task,busy=false,url,packing=false,stop;
const token=()=>sessionStorage.getItem(key);
function state(){form.hidden=!!token();out.hidden=!token();$('#mjTitle').textContent=token()? (packing?'整套素材 · ZIP':'会员资料 · 免费下载') : (packing?'登录后下载全部素材':'登录后免费下载');document.querySelectorAll('.mjLogin').forEach(el=>el.textContent=token()?'已登录 · 账号管理':'邮箱登录 · 免费下载')}
function release(delay=0){
 const old=url;
 url=null;save.hidden=true;save.removeAttribute('href');save.removeAttribute('download');
 if(old){
  if(delay)setTimeout(()=>URL.revokeObjectURL(old),delay);
  else URL.revokeObjectURL(old);
 }
}
box.addEventListener('close',()=>{if(!box.open)release(30000)});
function reset(){sessionStorage.removeItem(key);release();form.reset();state()}
// import 不能中止底层加载，但用户取消后不必等待它完成。
function moduleFor(path,signal){
 if(!signal)return import(new URL(path,site));
 return new Promise((resolve,reject)=>{
  const abort=()=>reject(new DOMException('已取消下载','AbortError'));
  if(signal.aborted)return abort();
  signal.addEventListener('abort',abort,{once:true});
  import(new URL(path,site)).then(resolve,reject)
    .finally(()=>signal.removeEventListener('abort',abort));
 })
}
async function request(action,data={},signal){
 const {transfer}=await moduleFor('mj-transfer.js?v=5',signal);
 const result=await transfer(api,{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action,token:token(),...data})
 },{signal,timeout:32000,format:'json',unauthorized:reset,retry:action==='file'});
 if(!result||result.error)throw Error(result?.error||'服务暂不可用');
 return result
}
async function work(fn){
 if(busy)return;busy=true;form.querySelector('[type=submit]').disabled=true;out.disabled=true;
 try{await fn()}catch(e){msg.textContent=e.name==='AbortError'?'已取消下载。':/[\u4e00-\u9fff]/.test(e.message)?e.message:'连接失败，请稍后重试。';if(!box.open)box.showModal()}
 finally{busy=false;form.querySelector('[type=submit]').disabled=false;out.disabled=false}
}
function cancelDownload(){
 if(!stop||stop.signal.aborted)return;
 msg.textContent='正在取消下载…';
 stop.abort()
}
box.oncancel=e=>{if(busy){e.preventDefault();cancelDownload()}};
$('[data-close]').onclick=()=>{if(!busy)box.close();else cancelDownload()};
send.onclick=()=>work(async()=>{
 if(!mail.reportValidity()||!mail.value)return;
 msg.textContent='正在发送…';const r=await request('send',{email:mail.value});if(!r.ok)throw Error('发送失败');
 msg.textContent='请查收邮件，验证码 5 分钟内有效。';code.focus();let n=60;send.disabled=true;send.textContent=n+' 秒';
 const timer=setInterval(()=>{send.textContent=--n+' 秒';if(!n){clearInterval(timer);send.disabled=false;send.textContent='重新发送'}},1000)
});
out.onclick=()=>work(async()=>{try{await request('logout');box.close()}finally{reset();task=null}});
form.onsubmit=e=>{e.preventDefault();work(async()=>{
 msg.textContent='验证中…';const r=await request('verify',{emailNotice:1,email:mail.value,code:code.value});
 if(!/^[a-f0-9]{64}$/.test(r.token))throw Error('验证失败');
 sessionStorage.setItem(key,r.token);form.reset();state();msg.textContent='登录成功';if(task)await task();else box.close()
})};
function open(next,all=false){
 if(busy)return;packing=all;task=next;release();msg.textContent='';state();
 if(all)msg.textContent="约 130 MB · 写实图、全景、离线看房、灯光、施工资料和家具清单。建议使用 Wi-Fi。";if(!box.open)box.showModal();if(token())work(next|| (async()=>{await request('check');msg.textContent='已登录，可免费下载资料。'}))
}
window.mjExport=fn=>open(async()=>{if(!(await request('check')).ok)throw Error('请重新登录');box.close();fn()});
for(const el of document.querySelectorAll('.mjLogin'))el.onclick=()=>open(null);
async function download(fn){
 const controller=stop=new AbortController();
 try{await fn(controller.signal)}
 finally{controller.abort();stop=null}
}
async function readFile(file,signal){
 const {guard}=await moduleFor('mj-transfer.js?v=5',signal);
 const blocks=[];let parts=1;
 for(let part=0;part<parts;part++){
  guard(signal);
  if(!packing)msg.textContent='正在准备文件… '+(part+1)+' / '+parts;
  const r=await request('file',{file,part},signal);
  guard(signal);
  const count=Number(r.parts);
  if(!Number.isSafeInteger(count)||count<1||(part>0&&parts!==count)||
     typeof r.data!=='string'||(r.part!=null&&Number(r.part)!==part))
    throw Error('文件分片信息异常，请刷新重试');
  parts=count;
  const raw=atob(r.data), bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  blocks.push(new Blob([bytes]));
 }
 guard(signal);
 const type={pdf:'application/pdf',svg:'image/svg+xml',csv:'text/csv',zip:'application/zip'}[file.split('.').pop()];
 return new Blob(blocks,{type})
}
function deliver(blob,name){
 release();url=URL.createObjectURL(blob);save.href=url;save.download=name;save.hidden=false;
 msg.textContent='文件已准备好。如未自动下载，请点击下方保存。';try{save.click()}catch{ /* 保留可点击的原生链接 */ }
}
for(const el of document.querySelectorAll('[data-mj-file]'))el.onclick=e=>{
 e.preventDefault();const file=el.dataset.mjFile;
 open(()=>download(async signal=>{
   const blob=await readFile(file,signal);
   if(!signal.aborted)deliver(blob,file==='furniture.csv'?'家具清单.csv':file)
  }))
};
// 设计手记按机位动态渲染，委托处理以便每个房间都能下载整套资料。
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-mj-pack]'))return;
 e.preventDefault();
 const name='明境-原木家宅-全套素材.zip';
 // 已登录时在原始点击栈中选择位置。登录后的异步回调使用 Blob 保存。
 const canPick=!!token()&&typeof window.showSaveFilePicker==='function';
 open(()=>download(async signal=>{
  let handle;
  if(canPick && navigator.userActivation?.isActive){
   try{handle=await window.showSaveFilePicker({suggestedName:name})}
   catch(e){if(!['SecurityError','NotAllowedError','NotSupportedError'].includes(e.name))throw e}
  }
  if(!(await request('check',{},signal)).ok){reset();throw Error('请重新登录')}
  const {build}=await moduleFor('pack.js?v=materials7',signal);
  if(signal.aborted)throw new DOMException('已取消下载','AbortError');
  const zip=await build(site,readFile,signal,t=>msg.textContent=t,handle,()=>{
   // close 开始后无法保证撤销，明确显示提交阶段。
   stop=null;msg.textContent='正在完成写入，请稍候…';
  });
  if(!zip)msg.textContent='整套素材已保存。';
  else if(!signal.aborted)deliver(zip,name)
 }),true)
});
state()
})();
