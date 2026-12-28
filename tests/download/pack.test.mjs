import {test,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,openSync,writeSync,closeSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {getEventListeners} from 'node:events';
import {execFileSync} from 'node:child_process';

const root=new URL('../',import.meta.url);
const fixture=new URL('./fixture/',root);
const paths=JSON.parse(readFileSync(new URL('names.json',fixture)));
const payload=src=>{
  if(src==='index.html')return Buffer.from('<script src="./js/app.js"></script><script defer src="../member.js?v=materials4"></script>img/A00-night.webp');
  if(src==='js/app.js')return Buffer.from('const loading=new T.TextureLoader();<button data-mj-pack>下载</button>');
  if(process.env.LARGE==='1' && src.endsWith('.webp'))return Buffer.alloc(470*1024,src.charCodeAt(4));
  return Buffer.from('fixture:'+src);
};
const manifest=paths.map(([src,target,,priv])=>[src,target,
  createHash('sha256').update(payload(src)).digest('hex'),priv]);
const source=readFileSync(new URL('pack.js',root),'utf8').split('// FILE LIST')[0];
writeFileSync(new URL('pack.js',fixture),source+'// FILE LIST\nconst manifest='+JSON.stringify(manifest)+';\n');
const {build}=await import(new URL('pack.js',fixture));
// 只在测试副本中导出内部 CRC 函数，生产模块仍只公开 build。
writeFileSync(new URL('crc.js',fixture),source+'\nexport {crc32};\n');
const {crc32}=await import(new URL('crc.js',fixture));
const originalFetch=globalThis.fetch;
const memberToken='9'.repeat(64);
let c,log,events,progress,mode,active,peak,parts,downloaded,aborted,closed,readerAborts;
class Reader {
  readAsDataURL(blob){
    this.live=true;
    blob.arrayBuffer().then(b=>{
      if(!this.live)return;
      if(mode==='reader'){c.abort();return}
      this.result='data:'+blob.type+';base64,'+Buffer.from(b).toString('base64');
      this.onload();
    });
  }
  abort(){this.live=false;readerAborts++;this.onabort()}
}
globalThis.FileReader=Reader;
const stall=signal=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>{events.push('aborted');reject(signal.reason)},{once:true});
});
function json(data){return new Response(JSON.stringify(data))}
async function mock(url,init={}){
  if(init.method==='POST'){
    const {action,token,file,part}=JSON.parse(init.body);
    assert.equal(token,memberToken);
    log.push(action);
    if(mode==='401')return new Response('bad session',{status:401});
    if(action==='check'){
      if(mode==='checking')return stall(init.signal);
      return json({ok:mode!=='denied'});
    }
    assert.equal(action,'file');
    parts.push(part);
    if(mode==='part'&&part===1)return stall(init.signal);
    if(mode==='retry'&&part===1&&parts.length===2)return new Response('',{status:503});
    const data=payload(file);
    return json({parts:mode==='invalid'&&part?3:2,part,
      data:(part?data.subarray(2):data.subarray(0,2)).toString('base64')});
  }
  const src=decodeURIComponent(new URL(url).pathname.split('dongmazhai-home/')[1]);
  log.push(src);
  if(mode==='fatal')return src===paths[0][0]?new Response('',{status:404}):stall(init.signal);
  active++;peak=Math.max(peak,active);
  await new Promise(r=>setImmediate(r));active--;
  return new Response(mode==='bad'?'wrong':payload(src));
}
const privateFile=async src=>new Blob([mode==='badPrivate'?'wrong':payload(src)]);
const run=(handle,read=privateFile)=>build(root,read,c.signal,s=>progress.push(s),handle);
function sink(){
  return {async createWritable(){return {
    async write(data){
      if(mode==='disk')throw Error('disk full');
      if(mode==='writing')c.abort();
      assert.ok((data.size??data.length)<=1048576);
    },
    async abort(){aborted++},
    async close(){closed++;if(mode==='close')throw Error('commit failed')}
  }}};
}
beforeEach(()=>{
  c=new AbortController();log=[];events=[];parts=[];progress=[];mode='';
  active=peak=aborted=closed=readerAborts=0;downloaded=null;
  globalThis.fetch=mock;
});
afterEach(()=>{
  globalThis.fetch=originalFetch;
  assert.equal(getEventListeners(c.signal,'abort').length,0);
});
function verifyZip(name){
  const result=execFileSync(process.env.PYTHON||'python3',['tests/zipcheck.py',name]);
  console.log(result.toString().trim());
}
test('Blob 整包：校验 ZIP、全景、材质和离线脚本',async()=>{
  const blob=await run();
  assert.equal(blob.type,'application/zip');
  assert.equal(peak,2);assert.equal(progress.length,paths.length+1);
  writeFileSync('fallback.zip',new Uint8Array(await blob.arrayBuffer()));
  verifyZip('fallback.zip');
});
test('磁盘模式：按顺序写入、只提交一次，校验 ZIP',async()=>{
  const fd=openSync('direct.zip','w');
  const handle=sink(),w=await handle.createWritable(),check=w.write;
  w.write=async data=>{
    await check(data);
    writeSync(fd,data instanceof Blob?new Uint8Array(await data.arrayBuffer()):data);
  };
  try{assert.equal(await run({createWritable:async()=>w}),null)}finally{closeSync(fd)}
  assert.equal(closed,1);assert.equal(aborted,0);verifyZip('direct.zip');
});
test('公开 SHA 不匹配立即终止，不写完、不重试',async()=>{
  mode='bad';await assert.rejects(run(sink()),/校验失败/);
  assert.equal(log.length,2);assert.deepEqual([aborted,closed],[1,0]);
});
test('私有 SHA 不匹配也拒绝交付',async()=>{
  mode='badPrivate';await assert.rejects(run(sink()),/校验失败/);
  assert.deepEqual([aborted,closed],[1,0]);
});
test('公开 404 中断同窗口请求，保留根因',async()=>{
  mode='fatal';await assert.rejects(run(),{status:404});
  assert.deepEqual(events,['aborted']);assert.equal(log.length,2);
});
test('FileReader 期间取消会调用 abort',async()=>{
  mode='reader';await assert.rejects(run(sink()),{name:'AbortError'});
  assert.deepEqual([readerAborts,aborted,closed],[1,1,0]);
});
test('写入中取消回滚',async()=>{
  mode='writing';await assert.rejects(run(sink()),{name:'AbortError'});
  assert.deepEqual([aborted,closed],[1,0]);
});
test('写盘错误回滚，无网络重试',async()=>{
  mode='disk';await assert.rejects(run(sink()),/disk full/);
  assert.deepEqual([aborted,closed,log.length],[1,0,2]);
});
test('摘要计算期间取消，拒绝迟到结果',async()=>{
  const digest=crypto.subtle.digest;
  crypto.subtle.digest=function(...args){c.abort();return digest.apply(this,args)};
  try{await assert.rejects(run(sink()),{name:'AbortError'})}
  finally{crypto.subtle.digest=digest}
  assert.deepEqual([aborted,closed,progress.length],[1,0,1]);
});
test('无 AbortSignal.any/timeout 仍可下载',async()=>{
  const {any,timeout}=AbortSignal;
  try{
    AbortSignal.any=AbortSignal.timeout=undefined;
    const b=await run();assert.ok(b.size>0);
  }finally{Object.assign(AbortSignal,{any,timeout})}
});

async function until(predicate){
  for(let i=0;i<4000;i++){if(predicate())return;await delay(8)}
  throw Error('UI timeout: '+log.slice(-6));
}
// 最小 DOM 适配器，执行实际 member.js 的按钮、事件委托和 request 闭包。
async function ui(){
  const elements=new Map();
  function el(k){
    if(!elements.has(k))elements.set(k,{
      setAttribute(){},querySelector:el,querySelectorAll:()=>[el('mail'),el('code')],reset(){},
      addEventListener(type,fn){this[type+'Listener']=fn},
      removeAttribute(name){delete this[name]},
      showModal(){this.open=true},close(){this.open=false;this.closeListener?.()},
      click(){downloaded=this.href}
    });
    return elements.get(k);
  }
  const session=new Map([['mj-member-v1',memberToken]]);
  globalThis.sessionStorage={getItem:k=>session.get(k),removeItem:k=>session.delete(k)};
  globalThis.window=globalThis;
  const single=el('single');single.dataset={mjFile:'all.pdf'};
  globalThis.document={
    currentScript:{src:new URL('member.js',fixture).href},
    body:{append(){}},createElement:el,
    querySelectorAll:s=>s==='[data-mj-file]'?[single]:[],
    addEventListener(k,fn){this[k]=fn}
  };
  await import(new URL('member.js?test='+Math.random(),fixture));
  const event={preventDefault(){},target:{closest:()=>true}};
  return {
    pack:()=>document.click(event),single:()=>single.onclick(event),
    cancel:()=>el('[data-close]').onclick(),esc:()=>el('dialog').oncancel(event),
    idle:()=>until(()=>el('[data-out]').disabled===false),
    msg:()=>el('[role=status]').textContent,session,link:el('a')
  };
}
test('会员 check 未完成时点击 ×，终止实际请求信号',async()=>{
  mode='checking';const u=await ui();u.pack();await until(()=>log.length===1);
  u.cancel();await u.idle();assert.deepEqual(events,['aborted']);
  assert.deepEqual(log,['check']);assert.match(u.msg(),/已取消/);assert.equal(downloaded,null);
});
test('check 拒绝时无素材请求',async()=>{
  mode='denied';const u=await ui();u.pack();await u.idle();
  assert.deepEqual(log,['check']);assert.equal(downloaded,null);assert.match(u.msg(),/重新登录/);
});
test('401 清理 token，无重试',async()=>{
  mode='401';const u=await ui();u.pack();await u.idle();
  assert.equal(u.session.size,0);assert.deepEqual(log,['check']);assert.equal(downloaded,null);
});
test('整包私有分片在途 Esc 取消，无后续分片或下载',async()=>{
  mode='part';const u=await ui();u.pack();await until(()=>parts.length===2);
  u.esc();await u.idle();
  assert.deepEqual(parts,[0,1]);assert.deepEqual(events,['aborted']);
  assert.equal(downloaded,null);assert.match(u.msg(),/取消/);
});
test('单文件分片 503 只重取失败片，保留手动保存链接',async()=>{
  mode='retry';const u=await ui();u.single();await u.idle();
  assert.deepEqual(parts,[0,1,1]);assert.equal(u.link.hidden,false);
  assert.equal(downloaded,u.link.href);
  assert.equal(await (await originalFetch(downloaded)).text(),payload('all.pdf').toString());
  URL.revokeObjectURL(downloaded);
});
test('分片总数变化拒绝组装',async()=>{
  mode='invalid';const u=await ui();u.single();await u.idle();
  assert.deepEqual(parts,[0,1]);assert.match(u.msg(),/分片信息异常/);assert.equal(downloaded,null);
});
test('会员入口整包成功，所有私有文件均经带 token 的分片请求',async()=>{
  const u=await ui();u.pack();await u.idle();
  assert.equal(log[0],'check');assert.equal(parts.length,64);
  assert.equal(u.link.download,'明境-原木家宅-全套素材.zip');
  assert.ok(downloaded?.startsWith('blob:'));URL.revokeObjectURL(downloaded);
});
test('CRC 分块中取消，不读下一块',async()=>{
  let slices=0;
  const file={size:3*1024*1024,slice(start,end){
    slices++;return {async arrayBuffer(){
      setTimeout(()=>c.abort(),0);return new ArrayBuffer(end-start);
    }};
  }};
  await assert.rejects(crc32(file,c.signal),{name:'AbortError'});
  assert.equal(slices,1);
});
test('close 失败保留原始错误并尝试回滚',async()=>{
  mode='close';await assert.rejects(run(sink()),/commit failed/);
  assert.deepEqual([closed,aborted],[1,1]);
});
test('用户取消保存选择器，未发起会员或资源请求',async()=>{
  const u=await ui();
  Object.defineProperty(navigator,'userActivation',{value:{isActive:true},configurable:true});
  globalThis.showSaveFilePicker=async()=>{throw new DOMException('cancel','AbortError')};
  try{
    u.pack();await u.idle();assert.match(u.msg(),/取消/);
    assert.deepEqual(log,[]);assert.equal(downloaded,null);
  }finally{
    delete globalThis.showSaveFilePicker;delete navigator.userActivation;
  }
});
test('会员入口写盘在 check 后打开，只提交一次且不再触发 Blob 下载',async()=>{
  const u=await ui();
  Object.defineProperty(navigator,'userActivation',{value:{isActive:true},configurable:true});
  globalThis.showSaveFilePicker=async()=>({async createWritable(){
    assert.deepEqual(log,['check']);return sink().createWritable();
  }});
  try{
    u.pack();await u.idle();assert.match(u.msg(),/已保存/);
    assert.deepEqual([closed,aborted,downloaded],[1,0,null]);
  }finally{
    delete globalThis.showSaveFilePicker;delete navigator.userActivation;
  }
});
