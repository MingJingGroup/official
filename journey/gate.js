(() => {
  'use strict';
  const styleKey='mingjing:view', once='mingjing:toured:1';
  const simple=document.currentScript.dataset.view==='simple';
  // 带锚点的链接始终直达指定内容。仅首次进入无锚点的官网时默认展示分镜。
  try {
    const last='mingjing:last-style';
    const fromTour=sessionStorage.getItem(last)==='simple';
    if(sessionStorage.getItem(last)&&fromTour!==simple)document.documentElement.classList.add('view-enter');
    sessionStorage.setItem(last,simple?'simple':'business');
    if(simple)sessionStorage.setItem(once,'1');
    else if(!location.hash && window===parent){
      const choice=localStorage.getItem(styleKey);
      const returning=document.referrer.startsWith(new URL('./',location.href).href);
      const first=!choice&&!sessionStorage.getItem(once)&&!returning&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(returning&&fromTour&&document.referrer.startsWith(new URL('./dongmazhai-home/',location.href).href)){
        location.replace('./journey/#shot=4');
      }else if((!returning&&choice==='simple')||first)location.replace('./journey/');
    }
  } catch { /* 浏览器禁用存储时只用普通链接切换 */ }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[data-view]');
    if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    try {localStorage.setItem(styleKey,link.dataset.view)} catch {}
  });
})();
