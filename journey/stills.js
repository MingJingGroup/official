// 一次只挂载当前原图与正在淡出的上一张。热点和屏幕内容共用原图坐标。
window.makeStills=function(host,point,quiet){
  'use strict';
  const cache=new Map();
  let current,retiring;

  function load(src){
    if(!cache.has(src)){
      const image=new Image();
      image.decoding='async';
      image.className='art';
      image.alt='';
      image.draggable=false;
      image.src=src;
      const ready=image.decode().then(()=>image).catch(()=>{
        cache.delete(src);
        return null;
      });
      cache.set(src,ready);
    }
    return cache.get(src);
  }

  function prime(scenes){
    const keep=new Set(scenes.filter(Boolean).map(s=>s.src));
    for(const src of cache.keys())if(!keep.has(src))cache.delete(src);
    for(const src of keep)load(src);
  }

  function inkWheel(){
    // 从外向内分别取三爻。八个卦象环绕纸心，收笔后留下双鱼。
    const signs=[7,3,5,1,0,4,2,6].map((bits,i)=>{
      let lines='';
      for(let j=0;j<3;j++){
        lines+='<path d="M-15 '+(j*6-84)+((bits>>j)&1?'h30':'h12m6 0h12')+'"/>';
      }
      return '<g transform="rotate('+i*45+')">'+lines+'</g>';
    }).join('');
    return '<div class="mandala">'+
      '<svg class="trigrams" viewBox="-100 -100 200 200" stroke-width="3.5" stroke-linecap="butt">'+signs+'</svg>'+
      '<svg class="balance" viewBox="-100 -100 200 200"><circle r="55" stroke-width="1.2"/>'+
      '<path fill="currentColor" stroke="none" d="M0 -55a55 55 0 0 1 0 110a27.5 27.5 0 0 1 0 -55a27.5 27.5 0 0 0 0 -55M0 21a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0 -13" fill-rule="evenodd"/>'+
      '<circle cy="-27.5" r="6" fill="currentColor"/></svg></div>';
  }

  function atmosphere(frame,effect){
    if(quiet.matches)return;
    const count={petals:17,motes:14,stars:32}[effect];
    if(!count)return;
    const field=document.createElement('div');
    field.className='field '+effect;
    for(let i=0;i<count;i++){
      const speck=document.createElement('i');
      speck.style.cssText='left:'+(i*53%99)+'%;top:'+(i*29%96)+'%;'+
        'animation-duration:'+(effect==='stars'?2+i%4:7+i%6)+'s;animation-delay:-'+(i*.93)+'s';
      field.append(speck);
    }
    frame.append(field);
  }

  // 竖屏多人镜头分别指定横向取景位置和至少要保留的原图宽度比例。
  const portrait={
    studio:[.135,0], memory:[.445,.44], beyond:[.657,.49],
    listen:[.59,.55], scholar:[.80,.52], 'camp-study':[.53,.54],
    'camp-bridge':[.50,.68], 'camp-market':[.435,.45],
    'camp-visit':[.55,.44], 'camp-sport':[.59,.56]
  };
  function layout(frame){
    if(!frame)return;
    const {scene,art,style}=frame;
    const width=host.clientWidth,height=host.clientHeight;
    const narrow=width/height<.85;
    // 竖屏留出下方字幕区，给人物手持的平板和头显留足左右空间。
    const interactive=scene.id==='4'||scene.id==='8';
    const area=narrow && scene.id!=='27' ? (interactive ? .755 : .84)*height : height;
    const [focus,span]=narrow && portrait[scene.key] || [scene.x,0];
    const scale=Math.min(Math.max(width/art.naturalWidth,area/art.naturalHeight),
      span ? width/(span*art.naturalWidth) : Infinity,
      interactive ? 1.07*height/art.naturalHeight : Infinity);
    const w=art.naturalWidth*scale,h=art.naturalHeight*scale;
    const left=(width-w)*focus,top=(area-h)*(h<area ? .47 : scene.y);
    frame.classList.toggle('letterbox',top>0.5);
    frame.classList.toggle('cinemascope',w<width-.5);
    Object.assign(style,{width:w+'px',height:h+'px',left:left+'px',top:top+'px'});
    if(frame!==current||!scene.action)return;
    const anchor={briefing:.697,wear:.629}[scene.key] || .52;
    point.style.left=(scene.id==='10'?width/2:left+w*.5)+'px';
    point.style.top=Math.max(80,Math.min(height*(narrow ? .5 : .675),top+anchor*h))+'px';
  }
  function show(scene,art,previous){
    // 快速折返时，图片节点可能还在淡出图层中，先清理再重用。
    retiring?.remove();
    retiring=current;
    const frame=document.createElement('div');
    frame.scene=scene;
    frame.art=art;
    frame.className='frame is-active';
    frame.dataset.art=scene.key;
    frame.append(art);
    current=frame;
    layout(frame);
    if(scene.key==='ink')frame.insertAdjacentHTML('beforeend',inkWheel());
    if(scene.action&&scene.id!=='10'){
      const target=document.createElement('div');
      target.className='surface';
      target.onclick=()=>point.click();
      frame.append(target);
    }
    atmosphere(frame,scene.effect);
    host.prepend(frame);
    if(!retiring)return;
    const old=retiring;
    old.classList.remove('is-active');
    if(quiet.matches){old.remove();return}
    const filmCut=previous.floor===6&&scene.floor===6&&scene.id!=='27'&&previous.id!=='27';
    const reveal=previous.id==='18'&&scene.id==='19';
    if(reveal){
      // 与后一镜剪辑台的显示器对齐。整张画面等比缩到屏幕内，周围露出机房。
      const {width:w,height:h,left:x,top:y}=frame.getBoundingClientRect();
      const r=old.getBoundingClientRect(),k=Math.max(.512*w/r.width,.449*h/r.height);
      const dx=x+.496*w-r.left-r.width/2,dy=y+.392*h-r.top-r.height/2;
      const end='translate('+dx+'px,'+dy+'px) scale('+k+')';
      const cut='inset('+(50-22.45*h/(r.height*k))+'% '+(50-25.6*w/(r.width*k))+'%)';
      old.animate([{opacity:1,transform:'none',clipPath:'inset(0% 0%)'},
        {offset:.78,opacity:1,transform:end,clipPath:cut},
        {opacity:0,transform:end,clipPath:cut}],
        {duration:940,easing:'cubic-bezier(.42,0,.22,1)',fill:'forwards'}).finished.then(()=>old.remove());
    }else if(previous.floor!==scene.floor){
      // 跨层时沿滚动方向揭幕，快速改向时不等待上一幕播完。
      const edge=previous.floor<scene.floor?'inset(0% 0% 100%)':'inset(100% 0% 0%)';
      old.animate([{opacity:1,clipPath:'inset(0% 0% 0%)'},{opacity:.25,clipPath:edge}],
        {duration:680,easing:'cubic-bezier(.58,.03,.23,1)',fill:'forwards'}).finished.then(()=>old.remove());
    }else{
      old.animate([{opacity:1},{opacity:0}],{duration:filmCut?330:560,
        easing:'ease-in-out',fill:'forwards'}).finished.then(()=>old.remove());
    }
  }
  addEventListener('resize',()=>{layout(current);layout(retiring)});
  return {load,prime,show};
};
