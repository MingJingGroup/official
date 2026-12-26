// 部分停靠镜头有配套的静态概念图。镜头运动、自由环顾与展品演示交给实时场景。
window.makeStills=function makeStills(world,point,picture){
  'use strict';
  const names={0:'threshold',3:'studio',4:'briefing',7:'lab',8:'wear',9:'memory',12:'listen',13:'listen',21:'writers',23:'mentor'};
  const host=document.getElementById('stills'), modes=document.getElementById('modes');
  const photo=document.getElementById('photoMode'), live=document.getElementById('liveMode');
  let shot,enabled=true,inMotion=false,disposed=false;
  const cache=new Map();
  function load(i){
    const id=names[i];
    if(!id||disposed)return;
    if(!cache.has(id)){
      const image=new Image();
      image.alt='';image.draggable=false;
      image.src='./art/'+id+'.jpg';
      cache.set(id,image);
      image.onload=()=>{if(names[shot]===id&&!disposed)refresh()};
      image.onerror=()=>{if(names[shot]===id&&!disposed)refresh()};
    }
    return cache.get(id);
  }
  function layout(){
    const art=host.firstElementChild;
    if(!host.classList.contains('show')||!art?.naturalWidth)return;
    const width=innerWidth,height=innerHeight;
    const scale=Math.max(width/art.naturalWidth,height/art.naturalHeight);
    const w=art.naturalWidth*scale,h=art.naturalHeight*scale;
    // 宽屏额外裁掉的部分优先从顶部取，确保平板、头显仍能完整交互。
    const top=(height-h)*(shot===4?.78:shot===8?.65:.50);
    Object.assign(host.style,{width:w+'px',height:h+'px',top:top+'px',left:(width-w)/2+'px'});
    if(shot===4||shot===8){
      point.style.left='50%';
      point.style.top=Math.min(height*(width<650?.555:.685),top+h*(shot===4?.67:.63))+'px';
    }
  }
  function refresh(){
    const art=cache.get(names[shot]);
    const ready=art&&art.complete&&art.naturalWidth>0;
    modes.hidden=!ready;
    const show=enabled&&ready&&!inMotion;
    photo.setAttribute('aria-pressed',String(enabled));
    live.setAttribute('aria-pressed',String(!enabled));
    world.classList.toggle('illustrated',!!show);
    if(show&&host.firstElementChild!==art){
      host.replaceChildren(art);
      if(shot===4||shot===8){
        // 平板上的图直接使用网站正在展示的住宅案例。热区与原画同一坐标系。
        const surface=document.createElement('div');
        surface.className=shot===4?'tablet':'headset';
        if(shot===4)surface.style.backgroundImage='url("'+picture+'")';
        surface.onclick=()=>{if(!point.hidden)point.click()};
        host.append(surface);
      }
    }
    host.classList.toggle('show',!!show);
    if(show)layout();
  }
  photo.onclick=()=>{enabled=true;refresh()};
  function unlock(){enabled=false;refresh()}
  live.onclick=unlock;
  return {
    layout,
    get visible(){return host.classList.contains('show')},
    async preload(){try{await load(0).decode()}catch{}},
    enter(i,moving){
      inMotion=moving&&names[shot]!==names[i];shot=i;
      load(i);refresh();
      // 只预取紧邻的画面，保留前后各两镜，避免移动端同时解码全楼大图。
      load(i+1);
      const keep=Object.keys(names).filter(k=>Math.abs(k-i)<=2).map(k=>names[k]);
      for(const name of cache.keys())if(!keep.includes(name))cache.delete(name);
    },
    settle(){inMotion=false;refresh()},
    dispose(){disposed=true;cache.clear();host.replaceChildren()}
  };
};
