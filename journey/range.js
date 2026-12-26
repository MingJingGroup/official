(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const {sin, cos, max, min, hypot} = Math;
  const CYAN = '#59f7ff', GOLD = '#ffc556', WHITE = '#f2ffff';
  const ROUND = 30, INTERVAL = .16;
  const clamp = (v, lo, hi) => max(lo, min(v, hi));
  const digits = n => String(n).padStart(2, '0');

  function path(c, points, fill, edge) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = .55; c.stroke(); }
  }
  function arc(c, r, color, width = 0, a = 0, b = TAU) {
    c.beginPath();
    c.arc(0, 0, r, a, b);
    if (width) { c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
    else { c.fillStyle = color; c.fill(); }
  }
  function light(c, x, y, r, color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(.3,color+'70');
    g.addColorStop(1,color+'00');
    c.fillStyle = g;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function surface(w, h, scale, x, y, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const c = canvas.getContext('2d');
    c.scale(scale, scale);
    c.translate(x,y);
    paint(c);
    return canvas;
  }

  // Rasterize the static bevels, glass and emissive trim once per session.
  function makeDrone(color) {
    return surface(340,340,1,170,170,c => {
      light(c,0,0,170,color);
      arc(c,94,'#061630');
      arc(c,94,color,3);
      for(let i=0; i<8; i++) {
        c.rotate(TAU/8);
        const grad = c.createLinearGradient(0,-92,0,-61);
        grad.addColorStop(0,'#9fb7cd');
        grad.addColorStop(.18,'#566681');
        grad.addColorStop(.38,'#26354e');
        grad.addColorStop(1,'#0b1830');
        path(c,[[-33,-84],[-27,-90],[27,-90],[33,-84],[21,-63],[-21,-63]],grad,'#b4d9fb');
        path(c,[[-26,-83],[26,-83],[20,-71],[-20,-71]],'#0a1328');
        path(c,[[-21,-80],[21,-80],[18,-75],[-18,-75]],color);
      }
      const glass = c.createRadialGradient(0,-6,0,0,0,63);
      glass.addColorStop(0,WHITE);
      glass.addColorStop(.25,color);
      glass.addColorStop(.52,color === GOLD ? '#c44a15' : '#2351b8');
      glass.addColorStop(.86,'#0b1430');
      glass.addColorStop(1,color);
      arc(c,63,glass);
      arc(c,64,WHITE,2);
      arc(c,37,color,2);
      arc(c,21,WHITE);
      path(c,[[-7,-4],[0,-11],[7,-4],[7,4],[0,11],[-7,4]],color);
      for (let i=0; i<36; i++) {
        c.rotate(TAU/36);
        c.fillStyle = color;
        c.fillRect(-1,43,2,i%3 ? 3 : 8);
      }
      c.globalCompositeOperation = 'lighter';
      c.scale(1,.1);
      light(c,0,0,129,color);
    });
  }

  // A family of tapered octagonal sections along a shared vanishing ray.
  function makeEmitter() {
    return surface(660,630,2,48,48,c => {
      const rim = [[-1,-.56],[-.58,-1],[.58,-1],[1,-.56],[1,.56],[.58,1],[-.58,1],[-1,.56]];
      const dark = ['#364560','#22314c','#192947','#101830','#071128','#08102a','#0c1430','#16233c'];
      const ceramic = ['#aacbdc','#edf8ff','#708199','#25304a','#1e2645','#303b56','#5f7292','#829eb5'];
      const steel = ['#6983a3','#8da6c0','#435377','#152141','#0b1022','#1b2744','#374364','#405977'];
      function point(x,y,z) { return [(78+x)*(1+z)-78,(74+y)*(1+z)-74]; }
      function section(z,r) { return rim.map(([x,y]) => point(x*r,y*r,z)); }
      function shell(a,b,r,s,palette) {
        const front = section(a,r), back = section(b,s);
        path(c,front,'#0a142a');
        for(const i of [4,5,3,6,2,7,1,0]) {
          const j = (i+1)%8, glow = typeof palette === 'string';
          path(c,[front[i],front[j],back[j],back[i]],glow ? palette : palette[i],glow ? palette : '#d6e6ff44');
        }
        path(c,back,'#091428','#7286ad');
      }
      function stripe(x,y,a,b,width,height,color) {
        path(c,[point(x,y,a),point(x+width,y+height,a),point(x+width,y+height,b),point(x,y,b)],color);
      }
      shell(0,.12,18,19,steel);
      shell(.12,.16,19,19,CYAN);
      shell(.16,.33,19,21,dark);
      shell(.33,.78,17,18,steel);
      for(let i=0;i<5;i++) {
        const z=.33+i*.085;
        shell(z,z+.035,19,19,dark);
        shell(z+.035,z+.05,18,18,CYAN);
      }
      shell(.78,.9,20,23,ceramic);
      shell(.9,1.48,23,23,ceramic);
      stripe(-8,-23,.91,1.47,16,0,'#14253d');
      stripe(-3,-23,.92,1.46,6,0,CYAN);
      stripe(-1.6,-23,.95,1.43,3.2,0,WHITE);
      stripe(-23,-7,.93,1.44,0,14,'#0c162c');
      for(let i=0;i<6;i++) {
        const z=.98+i*.068;
        stripe(-23,-4,z,z+.038,0,8,i<4 ? CYAN : GOLD);
      }
      shell(1.48,1.56,23,24,steel);
      shell(1.56,1.60,24,24,CYAN);
      shell(1.60,2.34,26,27,dark);
      stripe(-13,-26,1.67,2.3,26,0,'#8094ac');
      stripe(-10,-26,1.67,2.3,20,0,'#102039');
      for(let i=0;i<8;i++) {
        const z=1.7+i*.07;
        stripe(-7,-26,z,z+.039,14,0,i===7 ? GOLD : CYAN);
      }
      stripe(-26,-11,1.66,2.29,0,21,'#071026');
      stripe(-26,-9,1.72,2.21,0,2,CYAN);
      shell(2.34,2.45,27,29,steel);
      shell(2.45,2.5,29,29,CYAN);
      shell(2.5,3.7,30,30,ceramic);
      stripe(-12,-30,2.56,3.65,24,0,'#253957');
      stripe(-2,-30,2.6,3.65,4,0,CYAN);
      stripe(-30,-10,2.60,3.7,0,24,'#24324c');
      stripe(-30,-6,2.66,3.7,0,3,GOLD);
      for(let i=0;i<5;i++) {
        const z=2.66+i*.19;
        stripe(-30,0,z,z+.1,0,9,steel[0]);
        stripe(-9,-30,z,z+.1,5,0,steel[0]);
        stripe(4,-30,z,z+.1,5,0,steel[0]);
      }
      shell(3.7,3.82,30,31,steel);
      shell(3.82,3.87,31,31,CYAN);
      shell(3.87,4.32,32,32,dark);
      shell(4.32,5.8,33,33,steel);
      stripe(-15,-33,4.4,5.7,30,0,dark[4]);
      stripe(-1,-33,4.5,5.6,2,0,CYAN);
      stripe(-33,-5,4.4,5.6,0,6,dark[4]);
      c.globalCompositeOperation = 'lighter';
      for(const z of [.14,.67,1.25,1.59,2.47]) {
        const [x,y] = point(-13,-16,z);
        light(c,x,y,21*(1+z),'#007c9d');
      }
    });
  }

  window.MingjingGames.range = function startRange(stage) {
    stage.innerHTML='<div id="range"></div><div id="stats" aria-live="polite"></div>';
    const host = stage.querySelector('#range');
    const stats = stage.querySelector('#stats');
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label','能量靶场，点击光靶射击，或用方向键瞄准、空格射击');
    const c = canvas.getContext('2d');
    const hint = document.createElement('div');
    hint.className = 'range-hint';
    hint.innerHTML = '首枪开始计时 · 按住连射 · <strong>金靶双倍</strong>';
    const end = document.createElement('div');
    end.className = 'range-end';
    end.innerHTML = '<h2>挑战得分</h2><b></b><p></p><button>再来一次</button>';
    const again = end.querySelector('button');
    host.replaceChildren(canvas,hint,end);
    stats.innerHTML = '<span>得分 <b></b></span><time aria-live="off"></time><span>连击 <b></b></span>';
    const [scoreText,comboText] = stats.querySelectorAll('b');
    const clock = stats.querySelector('time');
    const gun = makeEmitter();
    const drones = [makeDrone(CYAN),makeDrone(GOLD)];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const on = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal});
    const aim = {x:0,y:0}, keys = new Set();
    const targets = Array.from({length:6},(_,id)=>({id}));
    const impacts = [];
    let width,height,top,bottom,frame,previous,pausedAt,started,pointer;
    let time,score,hits,shots,combo,best,readyAt;

    function updateScore(){
      scoreText.textContent = String(score).padStart(4,'0');
      comboText.textContent = '×' + digits(combo);
    }
    function updateClock(left){
      const s = '00:' + digits(Math.ceil(left));
      if(clock.textContent !== s) clock.textContent = s;
      stats.classList.toggle('urgent',left<=5);
      stats.style.setProperty('--sweep',100*left/ROUND+'%');
    }
    function resize(){
      width = max(1,host.clientWidth);
      height = max(1,host.clientHeight);
      const dpr = min(devicePixelRatio || 1,3,Math.sqrt(8294400/(width*height)));
      canvas.width = Math.round(width*dpr);
      canvas.height = Math.round(height*dpr);
      c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      // The playfield is local to the game dialog, below its navigation bar.
      top = min(height*.34, stats.offsetTop + stats.offsetHeight + min(42,height*.11));
      bottom = max(top+72, height*.77);
      aim.x = width/2;
      aim.y = (top+bottom)/2;
      impacts.length = 0;
    }
    function release(){
      pointer = null;
      keys.clear();
    }
    function reset(){
      release();
      time = score = hits = shots = combo = best = readyAt = 0;
      previous = performance.now();
      started = pausedAt = null;
      stats.hidden = false;
      end.hidden = true;
      hint.hidden = false;
      for(const t of targets){
        t.gold = t.id===1;
        t.born = -1;
        t.phase = t.id*2.3;
      }
      updateScore();
      updateClock(ROUND);
      resize();
      tick(previous);
    }
    function finish(){
      release();
      canvas.tabIndex = -1;
      c.clearRect(0,0,width,height);
      stats.hidden = true;
      end.querySelector('b').textContent = score;
      end.querySelector('p').textContent = '命中 '+hits+' 次　命中率 '+Math.round(100*hits/shots)+'%　最高 '+best+' 连击';
      end.hidden = false;
      again.focus({preventScroll:true});
    }
    function targetAtAim(){
      let nearest,dist = Infinity;
      for(const t of targets){
        const d = hypot(aim.x-t.x,aim.y-t.y);
        if(t.r>0 && d<=max(23,t.r*1.13) && d<dist){ nearest = t; dist = d; }
      }
      return nearest;
    }
    function fire(now){
      if(!end.hidden || document.hidden || pausedAt!==null) return;
      if(started===null){
        started = now;
        hint.hidden = true;
      }
      if(now-started >= ROUND*1000) return;
      shots++;
      readyAt = now + INTERVAL*1000;
      const t = targetAtAim();
      const color = t?.gold ? GOLD : CYAN;
      let points = 0;
      if(t){
        hits++;
        combo++;
        best = max(best,combo);
        points = (100 + min(combo-1,10)*10)*(t.gold?2:1);
        score += points;
        t.r = 0;
        t.born = time+.58;
        t.phase += 2.1;
        t.gold = !targets.some(other=>other!==t && other.gold) && hits%3===0;
      }else combo = 0;
      impacts.push({time,x:aim.x,y:aim.y,color,points,phase:Math.random()*TAU});
      updateScore();
    }

    // Keep the six moving targets in separate parts of the visible tunnel on rotation.
    function field(){
      const cols = width<height*.9 ? 2 : 3;
      const w = width/cols, h = (bottom-top)*cols/6;
      for(const t of targets){
        const phase = t.phase + time*(1+t.id*.09);
        const age = time-t.born;
        const layer = .5 + .5*sin(phase*.85);
        const r = min(w*.24,h*.29,72)*(.68+layer*.32);
        t.r = r*clamp(age*5,0,1);
        t.x = w*(t.id%cols+.5)+sin(phase)*min(w*.265,w*.45-r);
        t.y = top+h*(Math.floor(t.id/cols)+.5)+cos(phase*1.35)*min(h*.245,h*.46-r);
        if(!t.r) continue;
        c.save();
        c.translate(t.x,t.y);
        const scale = t.r/94, color = t.gold?GOLD:CYAN;
        c.scale(scale*(1-.08*cos(phase)**2),scale);
        c.rotate(phase*.55);
        c.drawImage(drones[+t.gold],-170,-170);
        c.rotate(-phase*1.4);
        for(let i=0;i<3;i++){
          c.rotate(TAU/3);
          arc(c,108,color,3,0,.85);
          arc(c,108,WHITE,4,0,.12);
        }
        c.restore();
      }
    }
    function emitter(){
      const size = min(width*.00132,height*.00124,3.1);
      const shot = impacts[impacts.length-1];
      const kick = !motion.matches && shot ? max(0,1-(time-shot.time)*8)**2 : 0;
      const x = width*.74+(aim.x-width/2)*.11+size*15*kick;
      const y = height*.8+(aim.y-height/2)*.05+size*9*kick;
      const angle = clamp(Math.atan2(max(1,y-aim.y),x-aim.x)-.75,-.37,.54);
      c.save();
      c.translate(x,y);
      c.rotate(angle);
      c.scale(size,size);
      c.drawImage(gun,-48,-48,gun.width/2,gun.height/2);
      c.restore();
      for(const p of impacts){
        const age = time-p.time;
        c.save();
        if(age<.12){
          c.globalAlpha = 1-age/.12;
          c.globalCompositeOperation = 'lighter';
          c.beginPath(); c.moveTo(x,y); c.lineTo(p.x,p.y);
          c.lineWidth = 9; c.strokeStyle = p.color+'55'; c.stroke();
          c.lineWidth = 2; c.strokeStyle = WHITE; c.stroke();
          light(c,x,y,64*size,CYAN);
          light(c,p.x,p.y,p.points?65:20,p.color);
        }
        c.translate(p.x,p.y);
        c.globalCompositeOperation = 'source-over';
        if(age<.38){
          const f = age/.38, r = (1-(1-f)**3)*(p.points?74:20);
          c.globalAlpha = 1-f;
          arc(c,r,p.color,2);
          if(p.points && !motion.matches){
            c.save();
            c.rotate(p.phase);
            for(let i=0;i<24;i++){
              c.rotate(TAU/24);
              c.fillStyle = i%4 ? p.color : WHITE;
              c.fillRect(r*(1+.5*sin(i*17)),0,2+18*(1-f),2);
            }
            c.restore();
          }
        }
        if(p.points){
          c.globalAlpha = clamp(2-age*3,0,1);
          c.fillStyle = p.color;
          c.font = 'bold '+clamp(width*.02,18,30)+'px monospace';
          c.textAlign = 'center';
          c.shadowColor = '#031025'; c.shadowBlur = 6;
          c.fillText('+'+p.points,0,-18-42*age);
        }
        c.restore();
      }
    }
    function reticle(){
      const lock = targetAtAim();
      const color = lock?.gold ? GOLD : lock ? CYAN : WHITE;
      c.save();
      c.translate(aim.x,aim.y);
      c.shadowColor = '#061329'; c.shadowBlur = 4;
      arc(c,2,WHITE);
      for(let i=0;i<4;i++){
        c.rotate(TAU/4);
        arc(c,lock?13:17,color,1.6,.22,1.35);
        c.fillStyle = color;
        c.fillRect(8,-1,15,2);
      }
      c.restore();
    }
    function tick(now){
      if(pausedAt!==null) return;
      const dt = clamp((now-previous)/1000,0,.1);
      previous = now;
      const left = started===null ? ROUND : ROUND-max(0,now-started)/1000;
      if(left<=0){ finish(); return; }
      if(started!==null || !motion.matches) time+=dt*(motion.matches ? .6 : 1);
      const step = max(width,height)*dt*.6;
      aim.x = clamp(aim.x+step*(keys.has('ArrowRight')-keys.has('ArrowLeft')),0,width);
      aim.y = clamp(aim.y+step*(keys.has('ArrowDown')-keys.has('ArrowUp')),0,height);
      while(impacts.length && time-impacts[0].time>.68) impacts.shift();
      c.clearRect(0,0,width,height);
      field();
      if((pointer!==null || keys.has('Space')) && now>=readyAt) fire(now);
      emitter();
      reticle();
      if(started!==null) updateClock(left);
      frame = requestAnimationFrame(tick);
    }
    function move(e){
      if(pointer!==null && pointer!==e.pointerId) return;
      const rect = canvas.getBoundingClientRect();
      aim.x = e.clientX-rect.left;
      aim.y = e.clientY-rect.top;
    }
    on(canvas,'pointermove',move);
    on(canvas,'pointerdown',e=>{
      if(e.button!==0 || pointer!==null) return;
      canvas.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      move(e);
      fire(performance.now());
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      on(canvas,type,e=>{if(pointer===e.pointerId) pointer=null;});
    }
    on(canvas,'contextmenu',e=>e.preventDefault());
    on(canvas,'keydown',e=>{
      if(!e.code.startsWith('Arrow') && e.code!=='Space') return;
      e.preventDefault();
      if(e.repeat) return;
      keys.add(e.code);
      if(e.code==='Space') fire(performance.now());
    });
    on(canvas,'keyup',e=>keys.delete(e.code));
    on(canvas,'blur',release);
    on(window,'blur',release);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    on(document,'visibilitychange',()=>{
      if(!end.hidden) return;
      if(document.hidden){
        release();
        pausedAt = performance.now();
        cancelAnimationFrame(frame);
      }else if(pausedAt!==null){
        previous = performance.now();
        if(started!==null) started+=previous-pausedAt;
        pausedAt = null;
        frame = requestAnimationFrame(tick);
      }
    });
    on(again,'click',()=>{canvas.tabIndex=0;reset();canvas.focus({preventScroll:true});});
    reset();
    canvas.focus({preventScroll:true});
    return ()=>{
      observer.disconnect();
      events.abort();
      cancelAnimationFrame(frame);
      host.replaceChildren();
      stats.replaceChildren();
      stats.hidden = false;
      stats.classList.remove('urgent');
      stats.style.removeProperty('--sweep');
    };
  };
})();
