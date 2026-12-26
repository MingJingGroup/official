// 光点回声。每一关在上一次的灯序后加一盏，接错时原序重试。
(() => {
  'use strict';
  const rounds=5;
  function sequenceGame() {
    const order=[];
    let next=0,chances=3,phase='ready';
    function extend() {
      let pick=Math.floor(Math.random()*4);
      if(pick===order.at(-1))pick=(pick+1+Math.floor(Math.random()*3))%4;
      order.push(pick);
    }
    return {
      get state(){return {phase,order,next,chances,level:Math.max(1,order.length-2)}},
      play() {
        if(phase==='won'||phase==='lost'){order.length=0;chances=3}
        if(!order.length){extend();extend();extend()}
        else if(phase==='clear')extend();
        phase='watch';
        next=0;
      },
      listen(){if(phase==='watch')phase='input'},
      pick(index) {
        if(phase!=='input')return;
        if(order[next]!==index){phase=--chances?'retry':'lost';return}
        next++;
        if(next===order.length)phase=order.length===rounds+2?'won':'clear';
      }
    };
  }
  const lamps=[
    ['月','#ffc86d','#ac4817','<path d="M64 40a29 29 0 1 0 25 43 32 32 0 0 1-25-43Z"/>'],
    ['莲','#fc9ba8','#9b244f','<path d="M60 38Q35 62 60 91Q85 62 60 38M52 91Q23 90 22 54Q46 58 52 91M68 91Q97 90 98 54Q74 58 68 91"/>'],
    ['星','#91edf0','#117086','<path d="M60 34Q66 63 92 67Q66 72 60 100Q54 72 28 67Q54 63 60 34M83 38l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/>'],
    ['叶','#c6f9a0','#427836','<path d="M34 83Q23 48 90 40Q91 90 40 89L78 52ZM33 84 40 89 28 98Z"/>']
  ];
  function lantern([name,glow,edge,glyph],i) {
    const label='echo'+i;
    const ribs=[24,36,48,72,84,96].map(x=>'<path d="M'+(60+(x-60)*.55)+' 18Q'+(60+(x-60)*2)+' 65 '+(60+(x-60)*.55)+' 112"/>').join('');
    return '<button type="button" data-light="'+i+'" aria-label="'+(i+1)+'号灯，'+name+'" aria-keyshortcuts="'+(i+1)+'" style="--light:'+glow+'">'+
      '<svg viewBox="0 0 120 172" aria-hidden="true"><defs>'+
      '<radialGradient id="'+label+'"><stop stop-color="#fffad5"/><stop offset=".57" stop-color="'+glow+'"/><stop offset="1" stop-color="'+edge+'"/></radialGradient>'+
      '</defs><path d="M60 0V13M60 113V135M60 141V169M60 144L55 168M60 144L65 168" stroke="#ffcd80"/>'+
      '<path d="M40 16C-6 33-6 98 40 114H80C126 98 126 33 80 16Z" fill="url(#'+label+')" stroke="#f8be72" stroke-width="1.4"/>'+
      '<g fill="none" stroke="#572800" stroke-opacity=".32" stroke-width=".8">'+ribs+'</g>'+
      '<path d="M38 12H82V19H38ZM38 111H82V118H38Z" fill="#442417" stroke="#efb572"/>'+
      '<circle cx="60" cy="136" r="5" fill="'+glow+'" stroke="#fbd292"/><g fill="'+edge+'" stroke="none">'+glyph+'</g></svg>'+
      '<span>'+(i+1)+' · '+name+'</span></button>';
  }
  window.MingjingGames.echo=function(host) {
    const model=sequenceGame();
    const startLabels={ready:'开始挑战',input:'再看一次',retry:'重试本关',clear:'下一关',won:'再玩一次',lost:'重新挑战'};
    const captions={ready:'记住亮灯顺序，再依次点亮花灯',watch:'看好亮灯的顺序',input:'轮到你了，按顺序点灯',retry:'顺序不对，再试一次',clear:'这一关全部点亮了',won:'五关全过，长街灯火通明',lost:'机会用完了，再来一局吧'};
    host.innerHTML='<div class="echo-field"><div class="echo-meta"><span></span><span></span></div>'+
      '<div class="echo-prompt"><h3 role="status" aria-live="polite"></h3><div class="echo-beats"></div></div>'+
      '<div class="echo-lamps">'+lamps.map(lantern).join('')+'</div>'+
      '<div class="echo-controls"><button type="button"></button><span>点按花灯或使用数字键 1 – 4</span></div></div>';
    const field=host.firstElementChild;
    const pads=[...field.querySelectorAll('[data-light]')];
    const action=field.querySelector('.echo-controls button');
    const beats=field.querySelector('.echo-beats');
    const [level,chance]=field.querySelectorAll('.echo-meta span');
    const events=new AbortController(),timers=new Set();
    const on=(el,key,fn)=>el.addEventListener(key,fn,{signal:events.signal});
    function after(ms,fn){
      const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id);
    }
    function clear() {
      timers.forEach(clearTimeout);timers.clear();
      pads.forEach(b=>b.classList.remove('lit','miss'));
    }
    function draw() {
      const state=model.state;
      field.dataset.phase=state.phase;
      level.textContent='第 '+state.level+' / '+rounds+' 关';
      chance.textContent='剩余机会　'+state.chances;
      field.querySelector('h3').textContent=captions[state.phase];
      action.textContent=startLabels[state.phase]||'请看花灯';
      action.disabled=state.phase==='watch';
      pads.forEach(b=>b.disabled=state.phase!=='input');
      beats.replaceChildren(...Array.from({length:state.order.length||3},(_,i)=>{
        const dot=document.createElement('i');
        dot.classList.toggle('hit',i<state.next);return dot;
      }));
    }
    function play() {
      clear();model.play();draw();
      const {order,level}=model.state;
      const step=820-44*level;
      order.forEach((id,n)=>{
        after(390+n*step,()=>{
          pads[id].classList.add('lit');
          beats.children[n].classList.add('hit');
        });
        after(390+n*step+step*.69,()=>pads[id].classList.remove('lit'));
      });
      after(390+order.length*step,()=>{
        model.listen();draw();pads[0].focus({preventScroll:true});
      });
    }
    function choose(i) {
      if(model.state.phase!=='input')return;
      clear();model.pick(i);
      const wrong=['lost','retry'].includes(model.state.phase);
      pads[i].classList.add(wrong?'miss':'lit');
      after(340,clear);
      draw();
      if(model.state.phase!=='input')action.focus({preventScroll:true});
    }
    on(action,'click',play);
    pads.forEach((b,i)=>on(b,'click',()=>choose(i)));
    on(document,'keydown',e=>{
      if(!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&/^[1-4]$/.test(e.key))choose(Number(e.key)-1);
    });
    on(document,'visibilitychange',()=>{
      if(model.state.phase==='watch'){if(document.hidden)clear();else play()}
    });
    draw();action.focus({preventScroll:true});
    return ()=>{events.abort();clear();field.remove()};
  };
})();
