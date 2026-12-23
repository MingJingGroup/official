// 公开站只包含收件接口地址。管理密钥仅在管理员主动登录后由控制台传入。
window.Mingjing=(()=>{
  'use strict';
  const endpoint='https://fc-mp-80ef50b6-4838-4618-a67a-e60b50667633.next.bspapp.com/mingjing-desk-v1';
  const modules=Object.freeze({design:'明境设计',tech:'明境科技',consult:'明境咨询',film:'明境影视',creative:'明境创意'});
  const requestId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  async function call(input){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),40000);
    try{
      const response=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:controller.signal});
      const data=await response.json();
      if(!response.ok||data.error){
        const problem=new Error(typeof data.error==='string'?data.error:'服务繁忙，请稍后重试。');
        problem.status=response.status;
        throw problem;
      }
      return data;
    }catch(err){
      if(err.status)throw err;
      throw new Error('连接中断，暂时无法确认结果。请检查网络后重试。');
    }finally{clearTimeout(timeout)}
  }
  // 固定同一份表单的请求编号，网络中断重试不重复收件。失败后等待在途请求结束。
  async function pieces(count,run){
    let next=0,problem;
    async function worker(){
      while(!problem&&next<count){
        const i=next++;
        try{await run(i)}
        catch(e){
          if(e.status&&e.status<500){problem=e;return}
          await new Promise(resolve=>setTimeout(resolve,900));
          try{await run(i)}catch(second){problem=second}
        }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
    if(problem)throw problem;
  }
  async function submit(brief,file,progress){
    let result=await call({...brief,action:'create',size:file?file.size:0});
    if(file&&!result.received){
      const {id,signature,chunk}=result;
      if(!id||!signature||!Number.isInteger(chunk)||chunk<1024)throw new Error('没有收到上传凭据，请重试。');
      const count=Math.ceil(file.size/chunk);
      let sent=0;
      await pieces(count,async part=>{
        const buf=new Uint8Array(await file.slice(part*chunk,(part+1)*chunk).arrayBuffer());
        let str='';
        for(let i=0;i<buf.length;i+=8192)str+=String.fromCharCode(...buf.subarray(i,i+8192));
        const ack=await call({action:'part',id,signature,part,data:btoa(str)});
        if(ack.part!==part&&!ack.received)throw new Error('未能确认文件片段，请重试。');
        progress(++sent,count);
      });
      result=await call({action:'finish',id,signature});
    }
    if(!result.received||!result.code)throw new Error('没有收到回执，请重试。');
    return result.code;
  }
  return Object.freeze({modules,requestId,submit,call,pieces});
})();
