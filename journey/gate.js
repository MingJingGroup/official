(() => {
  'use strict';
  const once='mingjing:toured:1', quiet=matchMedia('(prefers-reduced-motion: reduce)');
  let opened=false;
  try { opened=!!sessionStorage.getItem(once); } catch { /* 隐私模式仍可跳过 */ }
  function play(replay=false) {
    if(document.getElementById('tourGate'))return;
    const gate=document.createElement('dialog'), frame=document.createElement('iframe');
    if(typeof gate.showModal!=='function'){
      if(replay)location.assign('./journey/index.html');
      return;
    }
    gate.id='tourGate';
    gate.setAttribute('aria-label','明境六层游览');
    gate.innerHTML='<button type="button">跳过动画，直接进入官网</button>';
    frame.name='mingjing-tour';
    frame.title='明境 MINGJING · 创始人视角';
    frame.src='./journey/index.html';
    gate.prepend(frame);
    document.body.append(gate);
    try{gate.showModal()}catch{
      gate.remove();
      if(replay)location.assign('./journey/index.html');
      return;
    }
    document.documentElement.classList.add('tour-open');
    let closed=false;
    const timeout=setTimeout(close,18000);
    function close(){
      if(closed)return;
      closed=true;
      clearTimeout(timeout);
      try {sessionStorage.setItem(once,'1')}catch{}
      window.removeEventListener('message',onMessage);
      gate.classList.add('leaving');
      setTimeout(()=>{
        gate.close();gate.remove();
        document.documentElement.classList.remove('tour-open');
        if(replay)document.getElementById('tourReplay')?.focus({preventScroll:true});
      },quiet.matches?0:680);
    }
    function onMessage(e){
      if(e.source!==frame.contentWindow || e.origin!==location.origin)return;
      if(e.data==='mj:home')close();
      if(e.data==='mj:ready'){
        clearTimeout(timeout);
        gate.querySelector('button').hidden=true;
        frame.focus({preventScroll:true});
      }
    }
    window.addEventListener('message',onMessage);
    gate.oncancel=e=>{e.preventDefault();close()};
    gate.querySelector('button').onclick=close;
    frame.onerror=close;
  }
  // 从站内案例、需求表返回时保留“返回官网”的直接路径。
  const returning=document.referrer.startsWith(new URL('./',location.href).href);
  if(!opened&&!location.hash&&!quiet.matches&&!returning&&window===parent)play();
  addEventListener('DOMContentLoaded',()=>document.getElementById('tourReplay').addEventListener('click',()=>play(true)));
})();
