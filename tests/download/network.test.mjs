import test, {afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {transfer} from '../mj-transfer.js';

const native=globalThis.fetch;
afterEach(()=>{globalThis.fetch=native});
const url='https://fixture.invalid/';
const call=(signal,options={})=>transfer(url,{},{
  signal,timeout:500,format:'blob',retry:true,...options
});
const stalled=signal=>new Promise((_,reject)=>{
  signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
});
test('预取消时不发请求',async()=>{
  const c=new AbortController();c.abort();
  let n=0;globalThis.fetch=()=>{n++};
  await assert.rejects(call(c.signal),{name:'AbortError'});
  assert.equal(n,0);
});
test('响应头到达后仍能取消 JSON 读取，清理监听',async()=>{
  const c=new AbortController();let child;
  globalThis.fetch=async(_,init)=>({ok:true,json:()=>{
    child=init.signal;
    queueMicrotask(()=>c.abort());
    return stalled(child);
  }});
  await assert.rejects(call(c.signal,{format:'json'}),{name:'AbortError'});
  assert.equal(child.aborted,true);
  assert.equal(getEventListeners(c.signal,'abort').length,0);
});
test('超时只终止本次请求，下一次获得新信号',async()=>{
  const c=new AbortController(),signals=[];
  globalThis.fetch=async(_,init)=>{
    signals.push(init.signal);
    if(signals.length===1)return {ok:true,blob:()=>stalled(init.signal)};
    assert.equal(init.cache,'reload');
    return new Response('ok');
  };
  assert.equal(await (await call(c.signal,{timeout:12})).text(),'ok');
  assert.deepEqual(signals.map(s=>s.aborted),[true,false]);
  assert.equal(getEventListeners(c.signal,'abort').length,0);
});
test('网络中断最多尝试三次',async()=>{
  let n=0;globalThis.fetch=async()=>{n++;throw new TypeError('network')};
  await assert.rejects(call(),/网络传输失败/);
  assert.equal(n,3);
});
test('退避等待可取消，429 不再发起下一次',async()=>{
  const c=new AbortController();let n=0;
  globalThis.fetch=async()=>{n++;return new Response('',{status:429,headers:{'Retry-After':'2'}})};
  const start=Date.now(),p=call(c.signal);
  setTimeout(()=>c.abort(),30);
  await assert.rejects(p,{name:'AbortError'});
  assert.ok(Date.now()-start<1200);assert.equal(n,1);
});
test('Retry-After 秒数下限及过长的 HTTP 日期',async()=>{
  let n=0;const start=Date.now();
  globalThis.fetch=async()=>++n===1?
    new Response('',{status:503,headers:{'Retry-After':'1'}}):new Response('ok');
  await call();assert.ok(Date.now()-start>=985);assert.equal(n,2);
  globalThis.fetch=async()=>new Response('',{status:429,headers:{
    'Retry-After':new Date(Date.now()+60000).toUTCString()
  }});
  await assert.rejects(call(),{status:429});
});
test('401 非 JSON 清会话，403、404 和无效 JSON 不重试',async()=>{
  let resets=0,n=0;
  for(const status of [401,403,404,200]){
    globalThis.fetch=async()=>{n++;return new Response('<html>',{status})};
    await assert.rejects(call(undefined,{format:'json',unauthorized:()=>resets++}),
      status===200?{name:'SyntaxError'}:{status});
  }
  assert.equal(n,4);assert.equal(resets,1);
});
test('未授权重试的 POST 遇到 503 只执行一次',async()=>{
  let n=0;globalThis.fetch=async()=>{n++;return new Response('',{status:503})};
  await assert.rejects(transfer(url,{method:'POST'},{format:'json',timeout:500}),{status:503});
  assert.equal(n,1);
});
