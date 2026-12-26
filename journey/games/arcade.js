// 两种官网共用同一个游戏厅。按需加载游戏，退出时注销该局的输入和动画。
(() => {
  'use strict';
  const base = document.currentScript.src;
  const asset = file => new URL(file, base).href;
  const games = window.MingjingGames = Object.create(null);
  const catalogue = [
    {id:'tide', title:'星海拾光', genre:'飞行', hint:'驾驶飞船，收集星晶', art:'../art/film-space.jpg', file:'tide.js'},
    {id:'lattice', title:'花窗寻径', genre:'解谜', hint:'转动窗格，连通光路', art:'../../dongmazhai-home/img/garden.jpg', file:'window.js'},
    {id:'echo', title:'光点回声', genre:'记忆', hint:'记住顺序，点亮花灯', art:'../art/film-bridge.jpg', file:'echo.js'},
    {id:'range', title:'能量靶场', genre:'街机', hint:'瞄准光靶，挑战连击', art:'../art/arcade.jpg', file:'../range.js'}
  ];
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = asset('arcade.css?v=1');
  document.head.append(css);
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  const dialog = document.createElement('dialog');
  dialog.id = 'mjArcade';
  dialog.setAttribute('aria-labelledby','arcadeTitle');
  dialog.innerHTML = '<div class="arc-top">'+
    '<button type="button" id="arcadeBack" aria-label="返回游戏厅" hidden>'+icon('M19 12H5m6-6-6 6 6 6')+'<span>游戏厅</span></button>'+
    '<h2 id="arcadeTitle">小游戏厅</h2>'+
    '<button type="button" id="continue" hidden>继续游览'+icon('M5 12h14m-6-6 6 6-6 6')+'</button>'+
    '<button type="button" id="leave" aria-label="关闭小游戏厅" title="关闭小游戏厅">'+icon('M5 5l14 14M19 5 5 19')+'</button></div>'+
    '<div class="arc-lobby"><div class="arc-list"></div></div>'+
    '<div class="arc-stage" tabindex="-1" hidden></div>';
  document.body.append(dialog);
  const find = name => dialog.querySelector(name);
  const lobby = find('.arc-lobby'), stage = find('.arc-stage'), back = find('#arcadeBack');
  const title = find('#arcadeTitle'), next = find('#continue'), leave = find('#leave');
  const tracery = '<svg class="arc-window" viewBox="-60 -60 120 120" aria-hidden="true">'+
    '<circle r="56" fill="#03242380"/><circle r="51"/>'+
    Array.from({length:4},(_,i)=>'<g transform="rotate('+90*i+')">'+
      '<path d="M0 0V-19L-11-30V-50M0-19L11-30V-50M-11-37H11M-20-47V-28L-28-20H-47"/>'+
      '<path d="M0-1Q-19-10 0-24Q19-10 0-1" fill="#ffe4a1"/></g>').join('')+'</svg>';
  const buttons = catalogue.map((item,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.play = item.id;
    button.innerHTML = '<img alt="" loading="lazy" draggable="false" src="'+asset(item.art)+'">'+
      (item.id==='lattice'?tracery:'')+
      '<span class="arc-genre">0'+(i+1)+'　/　'+item.genre+'</span>'+
      '<span class="arc-caption"><b>'+item.title+'</b><span>'+item.hint+'</span>'+
      '<i>'+icon('M8 5v14l11-7Z')+'</i></span>';
    button.onclick = () => launch(i);
    find('.arc-list').append(button);
    return button;
  });

  const modules = new Map();
  function load(item) {
    if (!modules.has(item.id)) {
      const ready = new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.src = asset(item.file+'?v=1');
        script.onload = () => games[item.id] ? resolve(games[item.id]) : reject();
        script.onerror = reject;
        document.head.append(script);
      });
      modules.set(item.id,ready.catch(() => {
        modules.delete(item.id);
        throw new Error('载入游戏失败');
      }));
    }
    return modules.get(item.id);
  }
  let revision=0, selected=0, dispose, after, opener;
  function stop() {
    revision++;
    dispose?.();
    dispose=null;
    stage.replaceChildren();
    stage.hidden=true;
    delete dialog.dataset.playing;
  }
  function menu() {
    stop();
    lobby.hidden=false;
    title.textContent='小游戏厅';
    back.hidden=true;
    leave.setAttribute('aria-label','关闭小游戏厅');
    leave.title='关闭小游戏厅';
    if(dialog.open) buttons[selected].focus({preventScroll:true});
  }
  async function launch(index) {
    stop();
    const request = revision;
    selected=index;
    const item=catalogue[index];
    dialog.dataset.playing=item.id;
    lobby.hidden=true;
    stage.hidden=back.hidden=false;
    title.textContent=item.title;
    leave.setAttribute('aria-label','退出游戏');
    leave.title='退出游戏';
    stage.innerHTML='<p class="arc-message" role="status">正在载入游戏…</p>';
    stage.focus({preventScroll:true});
    try {
      const play = await load(item);
      if(request!==revision || !dialog.open)return;
      stage.replaceChildren();
      dispose=play(stage);
    } catch (err) {
      if(request!==revision || !dialog.open)return;
      console.error(err);
      stage.innerHTML='<div class="arc-message" role="alert">游戏暂时无法载入<button type="button">重新加载</button></div>';
      stage.querySelector('button').onclick=()=>launch(index);
    }
  }
  function open(continueTour) {
    if(dialog.open)return;
    opener=document.activeElement;
    selected=0;
    after=continueTour;
    next.hidden=!after;
    menu();
    dialog.showModal();
    buttons[0].focus({preventScroll:true});
  }
  function close() {
    if(!dialog.open)return;
    stop();
    after=null;
    dialog.close();
    if(opener?.isConnected) opener.focus({preventScroll:true});
    opener=null;
  }
  back.onclick=menu;
  leave.onclick=close;
  next.onclick=()=>{const resume=after;close();resume?.()};
  dialog.addEventListener('cancel',e=>{e.preventDefault(); close()});
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  });
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-arcade]'))open();
  });
  window.MingjingArcade={open,close,isOpen:()=>dialog.open};
})();
