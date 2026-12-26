// 星海拾光。飞行规则使用归一化坐标，横竖屏切换保留当前航线。
(() => {
  'use strict';
  const duration=30, tau=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const rand=(a,b)=>a+Math.random()*(b-a);

  function flight() {
    const s={time:0,ship:.5,target:.5,shield:3,score:0,guard:0,next:0,objects:[]};
    function spawn(){
      // 每波都有一条安全的拾取路线，陨石与星晶至少隔开两个航道。
      const lane= !s.next?3:Math.floor(rand(0,7));
      const add=(i,rock)=>s.objects.push({
        x:(i+.5)/7,y:-.085,rock,spin:rand(0,tau),variant:Math.floor(rand(0,3))
      });
      add(lane,false);
      const free=[0,1,2,3,4,5,6].filter(i=>Math.abs(i-lane)>1);
      for(let j=0;j<(s.time<2?0:s.time<12?1:2);j++){
        add(free.splice(Math.floor(rand(0,free.length)),1)[0],true);
      }
      s.next+=.95-s.time*.012;
    }
    function advance(dt,axis,{radius,aspect},burst) {
      s.time+=dt;
      if(s.next<=s.time)spawn();
      if(axis)s.target=s.ship+axis*dt*.91;
      const edge=radius*.94;
      s.target=clamp(s.target,edge,1-edge);
      const step=dt*1.9;
      s.ship=clamp(s.ship+clamp(s.target-s.ship,-step,step),edge,1-edge);
      s.guard=Math.max(0,s.guard-dt);
      for(const o of s.objects){
        o.y+=dt*(.32+s.time*.007);
        if(o.y>1.12||o.rock&&s.guard)continue;
        const dx=(o.x-s.ship)/radius,dy=(o.y-.81)*aspect/radius;
        if(dx*dx+dy*dy<(o.rock?1.08:1.74)){
          if(o.rock){s.shield--;s.guard=1.3}else s.score+=10;
          burst(o);
          o.y=2;
        }
      }
      s.objects=s.objects.filter(o=>o.y<1.12);
      return s.shield===0||s.time>=duration;
    }
    return {s,advance};
  }

  function surface(width,height,paint) {
    const el=document.createElement('canvas');
    el.width=width;el.height=height;
    paint(el.getContext('2d'));
    return el;
  }
  function disk(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  function glow(c,x,y,r,color) {
    const fill=c.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,color);fill.addColorStop(.27,color+'70');fill.addColorStop(1,color+'00');
    disk(c,x,y,r,fill);
  }
  function gradient(c,x,y,dx,dy,...colors) {
    const fill=c.createLinearGradient(x,y,dx,dy);
    colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
    return fill;
  }
  function facet(c,color,points) {
    c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  // 多频噪声只在进入游戏时绘制一次。星尘和飞船独立运动。
  function nebula(){
    const field=Float32Array.from({length:65536},()=>Math.random());
    function noise(x,y){
      const a=Math.floor(x),b=Math.floor(y);
      let u=x-a,v=y-b;
      u=u*u*(3-2*u);v=v*v*(3-2*v);
      const i=(a+256*b)&65535;
      const line=j=>field[j&65535]*(1-u)+field[(j+1)&65535]*u;
      return line(i)*(1-v)+line(i+256)*v;
    }
    return surface(560,380,c=>{
      const img=c.createImageData(560,380),data=img.data;
      for(let i=0;i<data.length;i+=4){
        const x=i/4%560/560,y=Math.floor(i/2240)/380;
        let haze=0;
        for(let f=4;f<=128;f*=2)haze+=(noise(x*f*1.5,y*f)-.5)*2/Math.sqrt(f);
        const t=y+.66*x-.76+.55*haze;
        const k=Math.max(0,.48+haze)*Math.exp(-9*Math.abs(t));
        const p=Math.exp(-12*((x-.72)**2+(y-.27)**2));
        data[i]=5+16*p+(47+100*p)*k;
        data[i+1]=12+12*p+(92-58*p)*k;
        data[i+2]=30+39*p+136*k;
        data[i+3]=255;
      }
      c.putImageData(img,0,0);
    });
  }
  function backdrop(w,h,cloud) {
    return surface(w,h,c=>{
      c.drawImage(cloud,0,0,w,h);
      for(let i=0;i<750;i++){
        const x=rand(0,w),y=rand(0,h);
        if(i%32===0)glow(c,x,y,5,'#b4e0ff');
        disk(c,x,y,rand(.23,.88),'rgba(217,244,255,'+rand(.15,.78)+')');
      }
      // 远处的环状行星
      c.translate(w*.95,h*.33);c.rotate(-.33);
      const r=Math.min(h*.29,w*.27);
      glow(c,-r*.85,-r*.48,r*.8,'#ffa970');
      const orbit=(from,to)=>{
        for(let i=0;i<88;i++){
          const a=1.38+i*.007;
          if(i===54||i===55||i===56)continue;
          c.beginPath();c.ellipse(0,0,r*a,r*a*.18,0,from,to);
          c.strokeStyle='rgba(255,204,165,'+(i===52?.66:rand(.023,.19))+')';c.stroke();
        }
      };
      orbit(Math.PI,tau);
      const shade=c.createRadialGradient(r*.22,r*.16,r*.24,r*.22,r*.16,r*1.27);
      ['#080e23','#101329','#242843','#503c52','#d37d63','#ffe1af'].forEach((color,i)=>shade.addColorStop([0,.38,.64,.84,.96,1][i],color));
      disk(c,0,0,r,shade);
      c.save();c.clip();
      for(let i=0;i<125;i++){
        const y=rand(-r,r);
        c.beginPath();c.ellipse(0,y,r*1.35,r*.16,0,0,Math.PI);
        c.lineWidth=rand(.4,5);c.strokeStyle='rgba(205,148,114,'+rand(.007,.06)+')';c.stroke();
      }
      c.restore();
      orbit(0,Math.PI);
    });
  }
  function craft(c){
    c.translate(100,106);
    for(const side of [1,-1]){
      c.save();c.scale(side,1);
      facet(c,'#07121e',[0,-98,18,-70,32,-16,87,37,94,74,53,62,40,86,15,71,0,86]);
      facet(c,gradient(c,30,-20,71,59,'#f9ffff','#aab9ca','#526784','#d9ebf4'),[17,-40,87,40,93,70,33,44]);
      facet(c,'#fffce4',[23,-29,85,39,89,50,38,5]);
      facet(c,'#de7a32',[33,3,85,47,88,58,35,30]);
      facet(c,'#42556c',[22,10,87,65,33,46]);
      facet(c,'#192d46',[18,-25,42,1,49,61,40,78,15,62]);
      facet(c,gradient(c,17,0,42,0,'#384063','#d2dce5','#ebfbff','#5e7188'),[20,-15,39,0,44,44,19,48]);
      facet(c,'#142135',[25,-1,36,8,38,25,27,19]);
      facet(c,'#dbfaff',[20,53,42,52,40,60,19,60]);
      facet(c,gradient(c,0,0,26,0,'#fafdff','#b8cada','#758ea3','#29384d'),[0,-98,13,-68,24,2,12,52,0,70]);
      facet(c,'#faaf55',[9,-74,13,-67,22,-10,18,-12]);
      glow(c,83,48,11,'#9cffff');
      glow(c,30,63,24,'#4cdfff');
      c.restore();
    }
    facet(c,'#20334a',[0,-61,13,-29,12,8,0,23,-12,8,-13,-29]);
    facet(c,gradient(c,-8,-50,8,12,'#daffff','#3feeff','#007797','#0b1a38'),[0,-56,10,-25,9,6,0,17,-9,6,-10,-25]);
    facet(c,'#efffff',[0,-55,-7,-25,-5,1,-2,-27]);
    glow(c,0,67,23,'#34bcff');
  }
  function crystal(c){
    c.translate(65,65);
    glow(c,0,0,65,'#ffb41f');
    facet(c,'#ff8907',[0,-35,24,-4,0,36,-24,-4]);
    facet(c,'#ffd14e',[0,-35,24,-4,0,12,-24,-4]);
    facet(c,'#fffcd6',[0,-35,0,12,-24,-4]);
    facet(c,'#fff89d',[0,12,24,-4,0,36]);
    facet(c,'#fff',[0,-39,3,-6,31,-4,3,-1,0,21,-2,-1,-34,-4,-3,-6]);
  }
  function asteroid(c){
    c.translate(70,70);
    glow(c,0,0,70,'#db4c1d');
    const fill=c.createRadialGradient(18,9,5,6,6,46);
    fill.addColorStop(0,'#14122a');fill.addColorStop(.67,'#513040');
    fill.addColorStop(.86,'#a95238');fill.addColorStop(1,'#ffb670');
    c.beginPath();
    for(let i=0;i<19;i++){
      const r=rand(35,47);
      c.lineTo(r*Math.cos(i*tau/19),r*Math.sin(i*tau/19));
    }
    c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#ff9862';c.lineWidth=2;c.stroke();
    c.clip();
    for(let i=0;i<42;i++){
      const x=rand(-40,40),y=rand(-40,40),r=rand(1,11);
      disk(c,x,y,r,'#ffc88c35');disk(c,x-1,y-1,r,'#250f22aa');
    }
    facet(c,'#fc7332',[-38,10,-11,6,-14,-7,16,-16,-10,-5,-6,9]);
  }

  window.MingjingGames.tide=function(host){
    host.innerHTML='<div class="tide-field"><style>'+
      '.tide-field{position:absolute;inset:0;background:#061627;container-type:size;color:#f1faff;--tide-gold:#ffde96;--tide-ice:#95efff}'+
      '.tide-field canvas{display:block;width:100%;height:100%;touch-action:none;outline-offset:-3px}'+
      '.tide-hud{position:absolute;inset:0 0 auto;display:flex;align-items:center;gap:clamp(14px,4cqw,54px);padding:clamp(9px,3cqh,24px) clamp(10px,3cqw,35px);font:500 clamp(12px,2cqw,15px)/1.5 sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;background:linear-gradient(#03091dcc,transparent)}'+
      '.tide-score{color:var(--tide-gold)}.tide-time{min-width:4em}.tide-life{color:var(--tide-ice);letter-spacing:.08em}'+
      '.tide-hud .tide-pause{margin-left:auto;pointer-events:auto;border-radius:24px;border:1px solid #bbefff70;background:#071023aa;color:#fff;font-size:13px;padding:7px 15px}'+
      '.tide-note{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(5px,2cqh,16px);padding:0 7px 13cqh;background:radial-gradient(ellipse at 50% 45%,#04091eaa,transparent 68%);text-align:center;text-shadow:0 2px 10px #040820}'+
      '.tide-note strong{font:600 clamp(23px,7cqh,46px)/1.15 "Songti SC",serif;letter-spacing:.1em;color:#fff6de}'+
      '.tide-note span{font:500 clamp(12px,3.7cqw,16px)/1.8 sans-serif;color:#dbeafa}'+
      '.tide-note .tide-go{padding:10px 34px;color:#152139;background:var(--tide-gold);font:600 16px/1.5 sans-serif;border:none;border-radius:30px;box-shadow:0 0 28px #ffcf6038}'+
      '.tide-note .tide-go:hover{background:#fff1ca}.tide-field [hidden]{display:none!important}'+
      '</style><canvas tabindex="0" aria-label="飞船，按左右方向键移动"></canvas>'+
      '<div class="tide-hud"><span class="tide-score"></span><span class="tide-time"></span><span class="tide-life" aria-label="护盾"></span><button type="button" class="tide-pause" hidden>暂停</button></div>'+
      '<div class="tide-note"><strong>穿越星环</strong><span>左右拖动、点按或按方向键移动飞船<br>收集金色星晶，避开陨石。撞击三次结束。</span><button class="tide-go" type="button">开始飞行</button></div></div>';
    const get=name=>host.querySelector(name);
    const canvas=get('canvas'),ctx=canvas.getContext('2d'),note=get('.tide-note');
    const go=get('.tide-go'),pause=get('.tide-pause');
    const score=get('.tide-score'),timer=get('.tide-time'),life=get('.tide-life');
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stars=Array.from({length:124},()=>[Math.random(),Math.random(),rand(.4,1.3)]);
    const ship=surface(200,200,craft),gem=surface(130,130,crystal),cloud=nebula();
    const rocks=Array.from({length:3},()=>surface(140,140,asteroid));
    const events=new AbortController(),held=new Set(),sparks=[];
    const on=(element,name,handler)=>element.addEventListener(name,handler,{signal:events.signal});
    let game=flight(),mode='ready',frame=0,last=0,drag=null,background,w,h,size;

    function resize(){
      w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);
      const dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      size=Math.min(w*.063,h*.071,46);
      background=backdrop(w,h,cloud);
      draw();
    }
    function object(x,y,rock,variant,rotation){
      ctx.save();
      ctx.translate(w*x,h*y);
      ctx.rotate(rotation);
      const radius=size*(rock ? .99 : 1.06);
      ctx.drawImage(rock?rocks[variant]:gem,-radius,-radius,radius*2,radius*2);
      ctx.restore();
    }
    function draw(){
      const s=game.s,t=quiet?0:s.time;
      ctx.drawImage(background,0,0,w,h);
      for(const [x,y,z] of stars){
        ctx.fillStyle=z>1?'#c8faff':'#cebffc99';
        ctx.fillRect(w*x,h*((y+t*z*.18)%1),z,z*(mode==='play'&&!quiet?3.4:1));
      }
      if(mode==='ready'){
        object(.23,.69,false,0,.05);object(.76,.61,true,1,.6);object(.22,.25,true,0,.2);object(.68,.16,false,0,-.05);
      }
      for(const o of s.objects)object(o.x,o.y,o.rock,o.variant,o.rock?o.spin+t:Math.sin(t*4+o.spin)*.17);
      for(const p of sparks){
        ctx.fillStyle=p.color;ctx.globalAlpha=p.life/.48;
        ctx.fillRect(w*p.x+size*p.vx*(.48-p.life),h*p.y+size*p.vy*(.48-p.life),3,3);
      }
      ctx.globalAlpha=1;
      ctx.save();
      ctx.translate(s.ship*w,.81*h);ctx.rotate(clamp((s.target-s.ship)*2,-.22,.22));
      for(const x of [-.31,0,.31]){
        const top=.55*size,bottom=top+size*(.95+.16*Math.sin(23*t+x));
        const jet=gradient(ctx,0,top,0,bottom,'#fff','#45faff','#1194ff88','#399aff00');
        facet(ctx,jet,[(x-.11)*size,top,(x+.11)*size,top,x*size,bottom]);
      }
      ctx.drawImage(ship,-size,-size,2*size,2*size);
      if(s.guard>0){
        ctx.beginPath();ctx.arc(0,0,1.34*size,0,tau);
        ctx.lineWidth=2;ctx.strokeStyle='#9bfaff';ctx.fillStyle='#8defff30';ctx.fill();ctx.stroke();
      }
      ctx.restore();
      const label=(node,text)=>{if(node.textContent!==text)node.textContent=text};
      label(score,'◆ '+s.score+' 分');label(timer,Math.max(0,Math.ceil(duration-s.time))+' 秒');
      label(life,'护盾 '+'▰'.repeat(s.shield)+'▱'.repeat(3-s.shield));
    }
    function burst(o){
      if(quiet)return;
      for(let n=0;n<21;n++)sparks.push({x:o.x,y:o.y,vx:rand(-3.4,3.4),vy:rand(-3,2),life:.48,color:o.rock?'#ff8b47':'#ffe985'});
    }
    function release(){held.clear();drag=null}
    function overlay(next){
      if(mode!=='play')return;
      cancelAnimationFrame(frame);release();mode=next;
      const s=game.s,paused=mode==='pause';
      get('.tide-note strong').textContent=paused?'飞行暂停':s.shield?'穿越成功':'护盾耗尽';
      get('.tide-note span').textContent='已收集 '+(s.score/10)+' 枚星晶，获得 '+s.score+' 分';
      go.textContent=paused?'继续飞行':'再来一局';
      note.hidden=false;pause.hidden=true;
      go.focus({preventScroll:true});
    }
    function tick(now){
      const dt=clamp((now-last)/1000,0,.05);last=now;
      const axis=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
      for(let i=sparks.length-1;i>=0;i--)if((sparks[i].life-=dt)<=0)sparks.splice(i,1);
      const over=game.advance(dt,axis,{radius:size/w,aspect:h/w},burst);
      draw();
      if(over)overlay('done');
      else frame=requestAnimationFrame(tick);
    }
    on(go,'click',()=>{
      if(mode==='play')return;
      if(mode!=='pause'){game=flight();sparks.length=0}
      note.hidden=true;pause.hidden=false;mode='play';
      canvas.focus({preventScroll:true});last=performance.now();frame=requestAnimationFrame(tick);
    });
    on(pause,'click',()=>overlay('pause'));
    on(document,'visibilitychange',()=>{if(document.hidden)overlay('pause')});
    on(window,'blur',()=>overlay('pause'));
    on(canvas,'keydown',e=>{
      if(mode!=='play')return;
      if(e.code==='Space'){e.preventDefault();overlay('pause')}
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();held.add(e.key)}
    });
    on(canvas,'keyup',e=>held.delete(e.key));
    on(canvas,'blur',release);
    function steer(e){
      const r=canvas.getBoundingClientRect();
      game.s.target=clamp((e.clientX-r.x)/r.width,0,1);
    }
    on(canvas,'pointerdown',e=>{
      if(mode!=='play'||!e.isPrimary||e.button!==0)return;
      canvas.focus({preventScroll:true});
      drag=e.pointerId;canvas.setPointerCapture(drag);steer(e);
    });
    on(canvas,'pointermove',e=>{if(e.pointerId===drag)steer(e)});
    on(canvas,'lostpointercapture',()=>{drag=null});
    const observer=new ResizeObserver(resize);
    resize();observer.observe(host);go.focus({preventScroll:true});
    return ()=>{
      events.abort();observer.disconnect();cancelAnimationFrame(frame);
      host.replaceChildren();
    };
  };
})();
