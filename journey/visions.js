// The headset, listening rooms and film studio share a small set of stage lights and scenic flats.
(() => {
  'use strict';
  const T = window.THREE;
  const PI = Math.PI, tau = PI*2, {sin, cos} = Math;
  const mix = (a,b,u) => a+(b-a)*u;
  const clamp = u => Math.max(0, Math.min(1,u));
  const smooth = u => (u = clamp(u), u*u*(3-2*u));
  function tools(K) {
    let n = 7459;
    const rnd = () => (n = n*16807%2147483647)/2147483647;
    const lights = new Map();
    function flat(color) {
      if (!lights.has(color)) lights.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
      return lights.get(color);
    }
    function mesh(parent,geometry,material,x,y,z) {
      const item = new T.Mesh(geometry,material);
      item.position.set(x,y,z);
      parent.add(item);
      return item;
    }
    function paint(w,h,fn) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      fn(canvas.getContext('2d'),w,h);
      return new T.CanvasTexture(canvas);
    }
    function card(parent,x,y,z,w,h,map,alpha=true) {
      const mat = new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide});
      return mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    }
    function sky(parent,z,y,w,h,colors,fn) {
      const map = paint(2048,1024,(c,w,h)=>{
        const g=c.createLinearGradient(0,0,0,h);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        c.fillStyle=g; c.fillRect(0,0,w,h);
        if(fn) fn(c,w,h);
      });
      const panel = card(parent,0,y,z,w,h,map,false);
      panel.material.fog = false;
      return panel;
    }
    let halo;
    function glow(parent,x,y,z,size,color,a=.6) {
      if (!halo) halo=paint(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        [1,.56,.18,.045,0].forEach((v,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+v+')'));
        c.fillStyle=g; c.fillRect(0,0,128,128);
      });
      const node=new T.Sprite(new T.SpriteMaterial({
        map:halo,color,blending:T.AdditiveBlending,transparent:true,opacity:a,depthWrite:false
      }));
      node.position.set(x,y,z);
      node.scale.set(size,size,1);
      parent.add(node);
      return node;
    }
    function ring(parent,m,x,y,z,r,d=.01,angle=0) {
      const obj = mesh(parent,new T.TorusGeometry(r,d,6,72),m,x,y,z);
      obj.rotation.x = angle;
      return obj;
    }
    function line(parent,m,from,to,r) {
      const a=new T.Vector3(...from), b=new T.Vector3(...to), mid=a.clone().lerp(b,.5);
      const node = K.cyl(parent,m,mid.x,mid.y,mid.z,r,r,a.distanceTo(b),8);
      node.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      return node;
    }
    function light(parent,x,y,z,color,i,rad) {
      const lamp=new T.PointLight(color,i,rad,2);
      lamp.position.set(x,y,z); parent.add(lamp);
      return lamp;
    }
    function dust(parent,color,count,w,h,d,size) {
      const pos = [];
      for (let i=0;i<count;i++) pos.push(w*(rnd()-.5),h*rnd(),d*(rnd()-.5));
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      const node = new T.Points(geo,new T.PointsMaterial({color,size,transparent:true,opacity:.75,depthWrite:false}));
      parent.add(node);
      return node;
    }
    return {rnd,flat,mesh,paint,card,sky,glow,ring,line,light,dust};
  }
  function childhood(K) {
    const {scene,group,sphere,box,person,shadow} = K;
    const {rnd,flat,sky,glow,line,dust,paint,card}=tools(K);
    const land=group();
    scene.background=new T.Color(0xffdb98);
    scene.fog = new T.FogExp2(0xffcc9c,.058);
    K.sun.position.set(-7,5,-6); K.sun.color.set(0xffde93); K.sun.intensity=1.85;
    K.hemi.color.set(0xffedd3); K.hemi.groundColor.set(0xf39878); K.hemi.intensity=.92;
    sky(scene,-21,4,68,36,['#345481','#926780','#ff9168','#ffdc93','#f89676','#544868'],(c,w)=>{
      for(let i=0;i<86;i++){
        c.fillStyle='rgba(255,226,175,.16)';
        c.beginPath(); c.ellipse(w*rnd(),170+405*rnd(),8+110*rnd(),1+6*rnd(),-.05,0,tau); c.fill();
      }
      for(let j=0;j<3;j++){
        c.beginPath(); c.moveTo(0,1024);
        for(let x=0;x<=w;x+=5) c.lineTo(x,615+45*j+23*sin(x*.023+j*5)+51*sin(x*.012-j)+4*rnd());
        c.lineTo(w,1024); c.fillStyle=['#f89e76','#cc7271','#945676'][j]; c.fill();
      }
    });
    sphere(scene,flat(0xfff9cf),-2.9,3.4,-14,1.54);
    glow(scene,-2.9,3.45,-12.45,12,0xffb359,.68);
    box(land,0x818348,0,-.1,1,25,.2,21);
    const trees=[0x383f31,0x746430,0xa38434];
    for(let i=0;i<22;i++){
      const x=(2.6+8*rnd())*(i%2?1:-1), z=-3-5*rnd(), s=.55+1.8*rnd();
      sphere(land,trees[i%3],x,.06,z,s,s*.61,s*.86);
    }
    for (const sign of [-1,1]){
      const x=sign*3.55;
      line(land,0x583627,[x,-.12,-.83],[x*1.12,4.7,-1.1],.22);
      line(land,0x583627,[x*1.06,1.9,-.99],[x*.52,3.86,-.9],.12);
      for(let i=0;i<19;i++) sphere(land,trees[i%3],x+4*rnd()-2,3.74+rnd(),-1+rnd(),.81,.42+.36*rnd(),.88);
    }
    for(let i=0;i<240;i++){
      const x=9*rnd()-4.5,z=5*rnd()-2.9;
      if(Math.abs(x)<1.56 && z>-.95)continue;
      const h=.07+.19*rnd();
      sphere(land,trees[i%3],x,h*.48,z,.036,h,.04).rotation.z=.25;
      if(i%2) sphere(land,i%3?0xffdd78:0xff9954,x-.04,h+.04,z,.046,.034,.044);
    }
    // A handmade diamond kite on a bowed string, tucked between the trees.
    const kite=group(scene,.85,2.59,-1.8);
    const paper=paint(256,512,c=>{
      ['#fe664b','#f8dda2','#e56b38','#fff8dc'].forEach((clr,i)=>{
        const a=[[128,5],[254,115],[128,319],[2,115]];
        c.fillStyle=clr; c.beginPath(); c.moveTo(128,115);
        c.lineTo(...a[i]); c.lineTo(...a[(i+1)%4]); c.fill();
      });
      c.strokeStyle='#cc4234';c.lineWidth=6;
      c.beginPath();c.moveTo(128,318);c.bezierCurveTo(144,394,34,409,86,509);c.stroke();
      for(const [x,y] of [[114,377],[79,440],[82,499]]){
        c.fillStyle='#ffb065';c.beginPath();c.moveTo(x-23,y-13);c.lineTo(x+23,y+13);
        c.lineTo(x+23,y-13);c.lineTo(x-23,y+13);c.fill();
      }
    });
    card(kite,0,-.18,0,.67,1.34,paper);
    const thread=line(scene,flat(0xfff1d1),[0,0,0],[0,1,0],.004);
    const hand=new T.Vector3(.196,.816,.231);
    const family = group();
    const sit = (x,z,h,shirt,yaw,style) => {
      const parent=group(family,x,0,z);
      person(parent,0,0,0,{height:h,shirt,yaw,style,pants:0x473847,hideArm:x===0?2:Math.sign(x)});
      shadow(scene,x,0.012,z,.86,.47,.33);
      return parent;
    };
    sit(-.72,0,1.81,0x416678,2.39,0);
    sit(.72,.07,1.67,0xf0ac62,-2.48,2);
    sit(0,.17,1.03,0xcd4739,2.96,1);
    for(const sign of [-1,1]){
      // 在父母与孩子的局部坐标间重新连接内侧手臂，肩部朝向随站姿变化。
      const right=sign===1, cloth=right?0xf0ac62:0x416678;
      const shoulder=[sign*.56,right?1.31:1.42,right?.19:.14], elbow=[sign*.44,right?1.02:1.08,.23];
      const wrist=[sign*.238,.863,.24], joined=[sign*.196,.816,.231];
      line(family,cloth,shoulder,elbow,.07);
      sphere(family,cloth,...shoulder,.071);sphere(family,cloth,...elbow,.07);
      line(family,cloth,elbow,wrist,.056);
      line(family,0xf8b080,wrist,joined,.041);
      line(family,0xcd4739,[sign*.11,.807,.18],[sign*.163,.739,.246],.042);
      line(family,0xcd4739,[sign*.163,.739,.246],joined,.037);
      sphere(family,0xf8b080,...joined,.049);
    }
    K.merge(land); K.merge(family);
    const pollen=dust(scene,0xffeda7,300,10,4,6,.018);
    return (p,t,a)=>{
      kite.position.x=.72+.24*sin(t*.73); kite.position.y=2.55+.15*sin(t*.96);
      kite.rotation.z=.2*sin(t*1.4)-.3;
      const end=kite.localToWorld(new T.Vector3(0,.17,0));
      thread.position.copy(hand).lerp(end,.5); thread.scale.y=hand.distanceTo(end);
      thread.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(hand).normalize());
      pollen.position.set(.18*sin(t),.16*sin(.54*t),-.7);
      K.view([.32*sin(t*.3),1.04+.04*sin(t*.42),4.25+Math.max(0,1/a-1)*1.54],[0,1.4,0],49);
    };
  }

  function arcade(K) {
    const {scene,group,box}=K;
    const {flat,ring,glow,dust}=tools(K);
    scene.background=new T.Color(0x071125);
    scene.fog=new T.FogExp2(0x172749,.056);
    const hull=group(),laser=flat(0x65eee3), violet=flat(0xab75f9);
    K.hemi.color.set(0x8eaeff);K.hemi.groundColor.set(0x272060);
    for(let j=0;j<18;j++){
      const z=3-j*2.7;
      box(hull,0x192642,0,-.095,z,10,.16,2.69);
      box(hull,0x111a30,0,6.1,z,10,.16,2.69);
      for(const s of [-1,1]){
        box(hull,0x132237,5*s,3,z,.2,6,2.68);
        box(hull,0x253350,4.77*s,3,z,.34,5.9,.55);
        box(hull,j%3?laser:violet,4.58*s,3,z,.034,4.4,.094);
        box(hull,0x334261,3.9*s,.6,z,2.3,.33,.52).rotation.z=s*.78;
        box(hull,0x334261,3.9*s,5.32,z,2.3,.33,.52).rotation.z=-s*.78;
        box(hull,laser,3.82*s,5.2,z+.27,1.75,.035,.028).rotation.z=-s*.78;
        for(const d of [1.16,2.93]){
          box(hull,d>2?violet:laser,d*s,.004,z,.025,.01,d>2?2.65:1.1);
          box(hull,0x364666,d*s,5.97,z,.55,.05,2.6);
        }
        if(j%3===1)glow(scene,4.37*s,3,z,5.2,0x677eff,.51);
      }
      box(hull,0x263d5c,0,.001,z,5.8,.012,.025);
    }
    const gate=group(scene,0,2.83,-16);
    for(let i=0;i<3;i++) ring(gate,i%2?laser:violet,0,0,-i*.4,2.55-i*.29,.024);
    for(let i=0;i<48;i++) box(gate,i%4?laser:violet,sin(tau*i/48)*2.17,cos(tau*i/48)*2.17,-.05,.04,i%4?.11:.28,.04).rotation.z=-tau*i/48;
    glow(scene,0,2.83,-15,9,0x486ffe,.4);
    K.merge(hull);K.merge(gate);
    const motes=dust(scene,0x80dff7,180,9,6,18,.025);
    return (p,t,a)=>{
      motes.position.z=-10+sin(t*.55);
      gate.rotation.z=t*.18;
      K.view([0,2.63+.035*sin(2*t),3],[0,2.76,-15],a<.8?77:57);
    };
  }

  function future(K) {
    const {scene,group,box,sphere,cyl,person,shadow,plant}=K;
    const {flat,sky,glow,ring,line,dust,light,rnd}=tools(K);
    const city=group(),terrace=group(), ice=flat(0xcfffee),metal=K.mat(0xf3f5ed,{metalness:.2,roughness:.31});
    K.hemi.color.set(0xe4f8ff);K.sun.color.set(0xffbe94);K.sun.intensity=1.25;
    K.sun.position.set(-6,6,1);
    scene.background=new T.Color(0xa1bed6);
    scene.fog=new T.FogExp2(0xaacde2,.038);
    sky(scene,-35,5,100,59,['#162d62','#498cc6','#fce4c7','#86c9de','#4c86ac']);
    sphere(scene,flat(0xfff5d6),-4.2,6,-21,3.7);
    glow(scene,-4.2,6,-17.2,14,0xffddac,.5);
    for(let i=0;i<32;i++){
      const z=-7-rnd()*21, x=(i%2?-1:1)*(2.4+rnd()*17),h=2+rnd()*11,r=.46+rnd()*.82;
      cyl(city,0x416984,x,h/2-4,z,r*.85,r,h+8,14);
      for(let j=0;j<6;j++) cyl(city,j%3?0x90b5cc:ice,x,h-j*1.32,z,r*.98,r*1.02,.13,14);
      cyl(city,0x99c9d2,x,h+.65,z,.05,.12,1.4,12);
      if(i%3===1)ring(city,ice,x,h+.2,z,r+.6,.055,PI*.5);
    }
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const z=-4+i*4;
        cyl(terrace,metal,side*3.4,1.1,z,.12,.45,2.8);
        ring(terrace,metal,side*4.25,2.05,z,2.69,.165,.02).rotation.y=side*.36;
        ring(terrace,ice,side*4.25,2.05,z,2.48,.039,.02).rotation.y=side*.36;
        plant(terrace,side*2.34,0,z-.33,1.2);
      }
      box(terrace,0x9cbdc5,side*2.03,.09,0,.49,.18,10);
      box(terrace,ice,side*1.77,.021,0,.045,.022,10);
    }
    for(let i=0;i<11;i++) box(terrace,0x7094a4,0,-.096,-5+1.01*i,5,.19,1);
    K.merge(city);K.merge(terrace);
    const human = group(scene,-.47,0,0), bot=group(scene,.82,0,-.6);
    const traveler=person(human,0,0,0,{yaw:2.72,shirt:0xe07935,pants:0x2b384c,pose:'walk'});
    const foot=shadow(human,0,.015,.12,.95,.71,.46);
    shadow(scene,.82,.019,-.6,.96,.68,.4);
    sphere(bot,metal,0,1.27,0,.331,.274,.267);
    sphere(bot,0x102743,0,1.28,.146,.307,.18,.16);
    sphere(bot,metal,0,.75,0,.24,.31,.21);
    cyl(bot,0x274057,0,.99,0,.094,.138,.19);
    ring(bot,ice,0,.48,0,.17,.023,PI/2);
    for (const s of [-1,1]){
      sphere(bot,ice,s*.102,1.29,.299,.028,.05,.018);
      sphere(bot,metal,s*.314,1.27,0,.06,.115,.103);
      line(bot,metal,[s*.18,.87,0],[s*.37,.68,.16],.078);
      line(bot,0x1b3452,[s*.37,.68,.16],[s*.39,.87,.32],.043);
      sphere(bot,metal,s*.39,.87,.32,.08);
    }
    bot.rotation.y=-1.12;
    K.merge(bot);
    glow(bot,0,.36,0,.7,0x56e6fa,.77);
    const bloom=group(scene,.1,1.15,-.43);
    for(let i=0;i<12;i++){
      const petal=group(bloom,0,0,0);
      petal.rotation.y=i*tau/12;
      sphere(petal,i%2?flat(0x9bffea):flat(0x48e8ff),0,0,.122,.036,.16,.055).rotation.x=.73;
    }
    sphere(bloom,flat(0xffec8b),0,.13,0,.08);
    ring(bloom,ice,0,-.18,0,.26,.008,PI/2);
    K.merge(bloom);
    const motes=dust(bloom,0xeafff8,95,1,.92,1,.018);
    glow(bloom,0,0,.1,1.5,0x38fdf8,.6);
    light(scene,.16,1.43,-.28,0x47fefe,1.68,2.1);
    const ship=group(scene,-7,3,-8);
    sphere(ship,metal,0,0,0,.86,.19,.32);
    sphere(ship,0x345873,.02,.11,.05,.52,.17,.24);
    glow(ship,-.83,0,.01,.74,0x6cfaff,.9);
    return (p,t,a)=>{
      const u=smooth(t/4);
      human.position.z=mix(1.85,-.06,u);
      traveler.userData.walk?.(u*4*PI,1-smooth((u-.83)/.17));

      if(foot)foot.position.y=.015-human.position.y;
      human.rotation.y=-.81*u;
      bot.position.y=sin(t*1.78)*.06;
      ship.position.x=(t*1.48)%25-12.5;
      bloom.rotation.y=t*.85; bloom.position.y=1.13+.06*sin(t*1.7);
      motes.position.y=-.4+.04*cos(t);
      K.view([.55+.3*sin(t*.32),1.48,5.3-.91*u+Math.max(0,1/a-1)*1.6],[0,1.4,-.76],48);
    };
  }
  function care(K) {
    const {scene,group,cyl,box,person,plant,shadow,wood,sphere}=K;
    const {flat,glow,ring,light,paint,card,dust,rnd}=tools(K);
    scene.background=new T.Color(0x372b31);
    K.sun.position.set(-4,6,3);
    const shell=group(), lounge=group(), standing=group(),lecture=group(scene,8.6,0,0);
    const fabric=K.mat(0xdeaf7d,{roughness:1});
    const lamp=light(scene,-1.5,2,1,0xffdaa0,0,7);
    const shade=flat(0xffe0a5);
    box(shell,wood,3,-.09,0,27,.18,20);
    box(shell,0xd4bb9e,0,2.3,-3.27,10.8,4.6,.18);
    box(shell,0x70513b,2.95,2,-3.16,3.5,4,.12);
    for(let i=0;i<18;i++) box(shell,wood,1.29+.19*i,1.98,-3.02,.08,4,.14);
    // Wide window and garden in washed ink.
    const garden=paint(1280,720,(c,w,h)=>{
      const sky=c.createLinearGradient(0,0,0,h); sky.addColorStop(0,'#7aa9b8'); sky.addColorStop(.65,'#ffe9ac');
      c.fillStyle=sky;c.fillRect(0,0,w,h);
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<w;x+=3) c.lineTo(x,334+85*i+60*sin(x*.008+i*6)+46*sin(x*.02+i)+6*rnd());
        c.lineTo(w,h);c.fillStyle=['#d9ceb1','#adba9d','#8b9970','#6e815a'][i]; c.fill();
      }
      for(let i=0;i<260;i++){
        const x=w*rnd(), y=h*rnd();
        if(Math.min(x,w-x)>160+78*sin(.008*y))continue;
        c.fillStyle=i%3?'#87a26d88':'#f3da7299';
        c.beginPath();c.ellipse(x,y,12+48*rnd(),6+rnd()*22,rnd(),0,tau);c.fill();
      }
    });
    const windowPane=card(scene,-1.92,2.08,-3.1,5.96,3.58,garden,false);
    for(let i=0;i<6;i++) box(shell,wood,-4.91+i*1.19,2.08,-3.04,.085,3.65,.13);
    for(const y of [.29,2.99,3.86]) box(shell,wood,-1.92,y,-3.02,6.07,.075,.15);
    box(shell,wood,-1.92,.315,-2.91,6.19,.09,.42);
    for(const x of [-4.74,.88]){
      for(let i=0;i<7;i++) cyl(shell,0xf0dbc5,x+i*.099,.14+1.92,-2.82,.09,.12,3.84,9);
    }
    for(let i=0;i<3;i++){
      const x=2.28+.45*i, y=2.88+sin(i*3.8)*.39;
      cyl(shell,0x4e4139,x,(y+4.6)/2,-1.86,.011,.011,4.6-y);
      sphere(shell,shade,x,y,-1.86,.16,.21,.16);
      glow(scene,x,y,-1.68,1.4,0xedac68,.27);
    }
    const sun=glow(scene,-1.28,2.61,-2.72,5.4,0xffc77a,.5);
    const carpet=K.mat(0xbb855e,{roughness:1});
    cyl(lounge,carpet,0,.011,0,2.36,2.36,.018,64).scale.z=.69;
    for(const r of [2.1,2.19]) ring(lounge,fabric,0,.023,0,r,.012,PI*.5).scale.y=.69;
    for(const [x,z,h] of [[-3.19,.3,1.81],[2.93,-.69,1.35],[1.59,-2.34,1.01],[-1.87,-2.46,.82]]) plant(lounge,x,0,z,h);
    // Seats form a crescent. Visitors gradually sit more upright, without changing seats.
    const visitors=[];
    function seat(x,z,yaw,shirt,style,counsellor=false) {
      const seat=group(lounge,x,.014,z);seat.rotation.y=yaw;
      shadow(scene,x,.028,z,1.17,.99,.4);
      for (const a of [-1,1]) for(const b of [-1,1]) cyl(seat,wood,a*.277,.13,b*.24,.04,.03,.26,8);
      box(seat,fabric,0,.34,-.018,.82,.212,.77,.078);
      box(seat,fabric,0,.67,-.35,.84,.69,.16,.07).rotation.x=-.12;
      for(const a of [-1,1])box(seat,fabric,a*.38,.496,.035,.107,.276,.67,.047);
      const body=group(scene,x,.47,z); body.rotation.y=yaw;
      const pivot=group(body);
      person(pivot,0,-.444,0,{shirt,seated:true,style,pants:0x424454,pose:counsellor?'explain':'hold'});
      K.merge(pivot);
      if(counsellor) pivot.rotation.x=.065;
      else visitors.push(pivot);
    }
    seat(-1.48,.13,1.38,0x596e84,1);
    seat(-.62,-.977,.47,0xa96f46,2);
    seat(.46,-1.064,-.09,0x668b7a,0);
    seat(1.405,.005,-1.13,0xf8e8ca,3,true);
    cyl(lounge,wood,0,.49,.27,.536,.536,.054,40);
    cyl(lounge,0x743d2c,0,.25,.27,.157,.24,.48,28);
    shadow(scene,0,.034,.27,1.21,1.04,.35);
    for(const [x,z] of [[-.34,.28],[.24,.13],[.29,.46]]){
      cyl(lounge,0xffe3bb,x,.572,z,.057,.044,.117,20);
      cyl(lounge,0x8f512e,x,.633,z,.048,.041,.003,20);
    }
    box(lounge,0xfff0de,-.04,.535,.42,.245,.032,.17,.01).rotation.y=.19;
    box(lounge,0x5b8c80,-.04,.552,.42,.252,.012,.174).rotation.y=.19;
    K.merge(shell);K.merge(lounge);
    const pollen=dust(scene,0xffe8b3,210,6.9,3.5,3.6,.011);

    // The adjoining lecture hall is separated by a full-height timber threshold.
    box(standing,0x362a24,4.17,2.4,-1.2,1.06,4.8,4.3);
    for(let i=0;i<7;i++) box(standing,wood,3.68+.154*i,2.35,.97,.081,4.7,.15);
    box(lecture,0x231c20,0,2.4,-2.13,8.4,4.8,.25);
    box(lecture,0x463028,0,.089,-1,8.4,.17,2.7,.025);
    box(lecture,shade,0,.115,.36,8.1,.018,.023);
    for (const s of [-1,1]) {
      for(let i=0;i<11;i++) box(lecture,wood,s*(2.03+i*.179),2.1,-1.84,.088,4.2,.23);
      for(let i=0;i<3;i++){
        box(lecture,shade,s*(2.09+i*.71),2.1,-1.927,.05,4.17,.03);
      }
      plant(lecture,s*2.68,.18,-1.22,1.41);
    }
    const hero=group(scene,7.53,.18,-.67);
    person(hero,0,0,0,{yaw:.31,shirt:0x869998,pants:0x31303d,style:0,pose:'explain'});
    box(hero,wood,0,.469,.35,.64,.933,.41,.052);
    box(hero,wood,0,.957,.32,.795,.078,.54,.028);
    box(hero,0xf6d8ac,0,1.01,.295,.42,.019,.27,.006);
    for(const s of [-1,1])box(hero,shade,.24*s,.48,.565,.012,.79,.013);
    light(scene,7.4,3.23,.86,0xffdf9e,1.68,5.5);
    for(const s of [-1,1]){
      const table=group(lecture,s*1.47,0,1.67);
      box(table,wood,0,.76,0,1.62,.097,.52,.012);
      for(const k of [-1,1])box(table,0x553629,k*.66,.38,0,.09,.76,.4);
      person(table,s*.15,0,.51,{shirt:s===1?0xac714b:0x37516a,seated:true,yaw:PI,style:s===1?2:1});
      box(table,wood,s*.15,.65,.87,.68,.53,.08,.033);
      box(table,wood,s*.15,.415,.51,.6,.056,.67,.02);
      box(table,0xe2cb9e,0,.82,.07,.44,.024,.29,.01);
    }
    K.merge(standing);K.merge(lecture);K.merge(hero);
    const dial=group(scene,8.97,1.96,-1.82);
    const gold=flat(0xe9bb79);
    for(const radius of [.79,1.25,1.29,1.44])ring(dial,gold,0,0,.018,radius,.007);
    for(let i=0;i<96;i++){
      const theta=tau*i/96;
      box(dial,gold,1.36*sin(theta),1.36*cos(theta),.015,.009,i%4?.041:.103,.012).rotation.z=-theta;
    }
    // 乾兑离震坤艮坎巽, read from the inner line outward.
    [7,3,5,1,0,4,2,6].forEach((pattern,i)=>{
      const arc=group(dial); arc.rotation.z=i*PI*.25;
      for(let j=0;j<3;j++){
        const radius=.919+.114*j;
        if((pattern>>j)&1) box(arc,gold,0,radius,0,.46,.068,.03);
        else for(const s of [-1,1]) box(arc,gold,s*.134,radius,0,.189,.068,.03);
      }
    });
    K.merge(dial);
    const mark=paint(768,768,c=>{
      c.translate(384,384);
      function dot(x,y,r,fill) { c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill(); }
      const ink='#15202b',paper='#f7e4b6';
      dot(0,0,371,paper);dot(0,0,363,ink);
      c.beginPath();c.arc(0,0,363,-PI/2,PI/2);c.fillStyle=paper;c.fill();
      dot(0,-181.5,181.5,paper);dot(0,181.5,181.5,ink);
      dot(0,-181.5,51,ink);dot(0,181.5,51,paper);
    });
    const yin=card(scene,8.97,1.96,-1.72,2.79,2.79,mark);
    const aura=glow(scene,8.97,1.96,-1.86,4.4,0xd57824,.34);
    const gray=new T.Color(0x949fb2),warm=new T.Color(0xffefd3);
    return (p,t,a)=>{
      const u=smooth(p),v=smooth(p-1),w=smooth(p-2);
      const pad=Math.max(0,1/a-1);
      K.hemi.color.copy(gray).lerp(warm,u);
      K.hemi.groundColor.set(0x9a7965);
      K.hemi.intensity=.39+.47*u; K.sun.intensity=.29+.41*u;
      lamp.intensity=u*1.1;
      windowPane.material.color.copy(gray).lerp(warm,u);
      shade.color.copy(gray).lerp(warm,u);
      sun.material.opacity=.04+u*.4;
      pollen.material.opacity=u*.58;pollen.position.x=sin(.56*t)*.28;
      visitors.forEach((pivot,i)=>pivot.rotation.x=.21-.21*u+.018*sin(t*1.41+i*2));
      dial.rotation.z=t*.14;dial.scale.setScalar(1-.17*w);
      gold.color.set(0xffcb76).multiplyScalar((1-w)*(.92+.08*sin(t*3)));
      dial.visible=w<.997;
      yin.material.opacity=w;yin.rotation.z=-t*.67;yin.scale.setScalar(.38+.62*w);
      aura.material.opacity=.25+.08*sin(1.26*t);
      K.view([mix(-.71+.88*u,8.62,v),mix(1.52+.21*u,1.71,v),mix(4.19+pad*3.41,4.24+pad*3.14,v)],
        [8.6*v,mix(.993,1.61,v),mix(-.1,-1.4,v)],mix(49,45,v));
    };
  }
  // Three miniature sets are filmed by the same virtual camera. The cut is made
  // in the viewfinder, and the last take stays live during the tracking shot.
  function moonBridge(K,F,stage) {
    const {group,box,cyl,sphere,person}=K;
    const {sky,rnd,flat,line,glow,light}=F;
    const set=group(stage), red=flat(0xe63c25), gold=flat(0xffbe62);
    const wood=0x411c26, roof=0x172132;
    sky(stage,-24,6,77,39,['#111936','#264572','#bc6479','#fbac83','#304169'],(c,w,h)=>{
      for(let i=0;i<240;i++) {
        c.fillStyle='rgba(252,209,144,.71)';c.fillRect(rnd()*w,rnd()*h*.65,1.7,1.7);
      }
      const moon=c.createRadialGradient(935,494,68,935,494,246);
      moon.addColorStop(0,'#fddcb876');moon.addColorStop(1,'#f1b08300');
      c.fillStyle=moon;c.fillRect(620,180,640,640);
      c.fillStyle='#ffeac0'; c.beginPath();c.arc(935,494,77,0,tau);c.fill();
      for(let i=0;i<72;i++){
        c.fillStyle='rgba(255,205,182,.23)';
        c.beginPath();c.ellipse(w*rnd(),356+rnd()*223,15+142*rnd(),1+4*rnd(),-.012,0,tau);c.fill();
      }
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(0,h);
        for(let x=0;x<=w;x+=2) c.lineTo(x,561+i*34+62*sin(x*.015+i*6)+26*sin(.038*x+i*1.9)+23*sin(.021*x-i*.71)+6*rnd());
        c.lineTo(w,h);c.fillStyle=['#915877','#744967','#453b5d','#283352'][i];c.fill();
      }
    });
    box(set,0x152042,0,-.34,-5,43,.12,38);
    for(let i=0;i<91;i++) {
      const x=(i%2?-1:1)*(.89+rnd()*4),z=-rnd()*10+2;
      box(set,i%4?0x573e53:flat(0xd37259),x,-.271,z,.12+rnd()*.97,.01,.029);
    }
    for(let i=0;i<23;i++) box(set,wood,0,.035,5-i*.43,2.5,.12,.418);
    // Tiered roofs, with the ridge line turning up at each corner.
    function eaves(parent,x,y,z,r) {
      cyl(parent,roof,x,y,z,r*.22,r,.68*r,4).rotation.y=PI*.25;
      const width=r*.707;
      box(parent,wood,x,y-.34*r,z,2*width,.083,width*2);
      for(const s of [-1,1]){
        line(parent,roof,[x+s*.79*width,y-.29*r,z+width],[x+s*1.26*width,y-.21*r,z+width],.083);
        line(parent,wood,[x+s*.72*width,y-.38*r,z+width],[x+s*1.17*width,y-.27*r,z+width],.039);
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<7;i++) {
        const z=4.69-1.45*i;
        box(set,wood,1.164*s,.46,z,.145,.82,.146);
        box(set,0xaa7542,1.164*s,.886,z,.184,.087,.184);
        if(i%2!==0)continue;
        cyl(set,wood,2.61*s,1.92,z,.161,.198,4);
        box(set,wood,3.8*s,3.57,z,3.49,.263,.511);
        const x=s*2.02;
        line(set,wood,[x,3.55,z],[x,2.98,z],.026);
        sphere(set,red,x,2.67,z,.221,.33,.221);
        for(const y of [2.364,2.973]) cyl(set,gold,x,y,z,.141,.14,.054);
        cyl(set,red,x,2.215,z,.011,.039,.25);
        glow(stage,x,2.64,z+.243,1.84,0xff4e14,.69);
      }
      for(const y of [.38,.725])box(set,wood,s*1.167,y,.4,.106,.093,8.91);
      for(let i=0;i<3;i++) eaves(set,s*4.05,4.6,2.52-i*3.9,2.63);
    }
    for(let i=0;i<5;i++) {
      const y=i*.94-.08,r=2.19-.22*i;
      box(set,wood,3.43,y,-11,r,.963,r);
      for(let j=-2;j<=2;j++)box(set,gold,3.43+j*r*.17,y,-10.98+r*.5,r*.09,.38,.024);
      eaves(set,3.43,y+.95,-11,r);
    }
    cyl(set,roof,3.43,5.48,-11,.021,.081,1.61);
    person(set,0,.111,-.21,{yaw:PI,height:1.68,pants:0x44243c,shirt:0x9b1c29,hair:0x231d2c,style:2});
    cyl(set,0xb42529,0,.642,-.21,.153,.484,.994,24);
    cyl(set,0x4b1724,0,1.081,-.21,.237,.228,.109);
    cyl(set,0xb9844c,0,1.819,-.21,.069,.51,.226);
    cyl(set,0x452431,0,1.712,-.21,.52,.52,.027);
    light(stage,-.79,2.4,1.4,0xff9454,1.76,5);
    K.merge(set);
    const petals=group(stage);
    for(let i=0;i<100;i++){
      const o=sphere(petals,i%3?0xfca994:0xd23d3e,rnd()*10-5,rnd()*6-1.7,rnd()*7-4,.043,.012,.023);
      o.rotation.set(rnd()*2,rnd()*3,rnd()*4);
    }
    K.merge(petals);
    return (cam,t)=>{
      petals.rotation.z=-.26*t;petals.position.y=.28*cos(t);
      cam.position.set(.39*sin(t*.32),1.08+.073*cos(t*.55),5.01+.39*cos(.52*t));
      cam.lookAt(0,1.43,-.2);
    };
  }

  function orbital(K,F,stage) {
    const {group,sphere,cyl,box}=K;
    const {sky,rnd,flat,glow,ring,mesh,paint,dust}=F;
    sky(stage,-39,0,110,68,['#030212','#100f2a','#31183b','#0e143a','#070c1b'],(c,w,h)=>{
      for(let i=0;i<108;i++){
        const x=rnd()*w,y=h*.8-x*.32+150*(rnd()-.5),r=54+131*rnd();
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,i%3?'#704d9427':'#e9895d34');g.addColorStop(1,'#70289300');
        c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
      }
      for(let i=0;i<4000;i++) {
        const v=.55+1.53*rnd();
        c.fillStyle=i%3?'#9fb0de':'#f8d9c0';c.fillRect(rnd()*w,rnd()*h,v,v);
      }
    });
    dust(stage,0xe6e1ff,1700,65,47,32,.027).position.set(0,-23,-19);
    const planet=group(stage,2.59,1.91,-9.3);
    planet.rotation.z=.364;
    const marble=paint(512,512,(c,w,h)=>{
      const colors=['#c57960','#cf8963','#814765','#c88b83','#c399a2','#dbafa1','#a4778f'];
      for(let y=0;y<h;y++) {
        c.fillStyle=colors[Math.floor(3.1+1.85*sin(y*.079)+.68*cos(y*.29)+rnd()*.97)];
        c.fillRect(0,y,w,1);
      }
    });
    sphere(planet,K.mat(0xffffff,{map:marble}),0,0,0,3.23);
    const rings=group(planet);rings.rotation.x=1.32;
    for(let i=0;i<18;i++){
      if(i===11 || i===12)continue;
      const rad=3.93+i*.151;
      mesh(rings,new T.RingGeometry(rad,rad+.035+rnd()*.097,128),flat([0x674566,0xe6b096,0xa66e82][i%3]),0,0,0);
    }
    glow(stage,-4.55,1.67,-9.1,13,0xff9862,.81);
    glow(stage,-4.55,1.67,-9.09,3.1,0xffefc8,.99);
    sphere(stage,flat(0xfff3e4),-4.55,1.67,-9.24,.235);
    const horizon=group(stage,0,-20.94,-5.6);
    sphere(horizon,0x244171,0,0,0,18.4);
    ring(horizon,flat(0x85beff),0,0,0,18.52,.053);
    const ship=group(stage),body=group(ship), ceramic=K.mat(0xb4bdcc,{roughness:.45,metalness:.28});
    sphere(body,ceramic,0,0,0,1.07,.217,.265);
    sphere(body,0x121d3d,.31,.128,0,.414,.159,.206);
    const engine=flat(0xa6fbff);
    for(let i=-4;i<=4;i++)box(body,0x1a2948,i*.09,-.057,.253,.044,.08,.035);
    for(const s of [-1,1]){
      box(body,ceramic,-.28,0,s*.558,.59,.104,1.08).rotation.y=-s*.53;
      box(body,0xed5d31,-.75,.04,s*.958,.675,.087,.185);
      cyl(body,0x22283a,-.819,.05,s*.711,.105,.157,.717,14).rotation.z=-PI*.5;
      cyl(body,engine,-1.181,.05,s*.711,.129,.118,.051,14).rotation.z=-PI*.5;
      glow(ship,-1.232,.046,s*.711,.88,0x55efff,.89);
      sphere(body,engine,-1.47,.05,s*.711,.407,.042,.042);
    }
    K.merge(body);
    ship.rotation.set(.33,-.42,.16);
    return (cam,t)=>{
      ship.position.set(-.31+.69*sin(t*.52),-.27+.13*cos(t),.04+.59*cos(.39*t));
      ship.rotation.x=.38+.22*sin(.62*t);
      planet.rotation.z=.38+.056*sin(.21*t);
      cam.position.set(.72*cos(.249*t),.52,4.97);
      cam.lookAt(0,.136,0);
    };
  }

  function forum(K,F,stage) {
    const {cyl,box,group,sphere,person}=K;
    const {sky,flat,glow,ring,line,mesh,dust}=F;
    const set=group(stage);
    sky(stage,-36,0,98,62,['#3770a2','#6ba1bd','#ffdb97','#f9ae69','#7e5642']);
    sphere(stage,flat(0xfff3c5),3.08,5.86,-16,1.9);
    glow(stage,3.08,5.86,-13.96,10,0xffbe77,.68);
    const ivory=0xd7b082, limestone=0xb28c66;
    box(set,limestone,0,-.207,0,33,.36,46);
    for(let j=0;j<14;j++) for(let i=-4;i<=4;i++)
      box(set,(j+i)%2?ivory:0xd0a279,i*1.81,-.048,6-1.26*j,1.785,.076,1.231);
    function column(parent,x,y,z,r,h){
      cyl(parent,ivory,x,y+h*.48,z,r*.87,r,h*.96,32);
      if(r>.15){
        for(let j=0;j<18;j++){
          const dx=cos(tau*j/18)*r,dz=sin(tau*j/18)*r;
          line(parent,ivory,[x+dx*.973,y+.084*h,z+dz*.973],[x+dx*.862,y+.902*h,z+dz*.862],r*.054);
        }
        for(const u of [.038,.087,.891,.932,.968])cyl(parent,ivory,x,y+h*u,z,r*1.24,r*1.25,h*.011,32);
      }
      for(const u of [.06,.91,.952])cyl(parent,limestone,x,y+h*u,z,r*1.265,r*1.183,h*.047,16);
      for(const u of [.024,.979])box(parent,ivory,x,y+h*u,z,2.72*r,h*.054,2.72*r);
    }
    for(let i=0;i<16;i++) {
      const arc=group(set);arc.rotation.y=(i-7.5)*.151;
      for(let j=0;j<2;j++){
        const y=2.44*j;
        box(arc,limestone,-.894,y+.83,-11.8,.43,1.71,1.02);
        column(arc,-.894,y,-11.17,.113,2.43);
        mesh(arc,new T.RingGeometry(.689,.93,15,1,0,PI),K.mat(ivory),0,y+1.47,-11.24);
        box(arc,ivory,0,y+2.32,-11.82,1.871,.25,1.36);
        box(arc,limestone,0,y+2.116,-11.82,1.888,.173,1.13);
      }
    }
    for(let i=0;i<5;i++)box(set,ivory,0,.126*i,-5,5.89-i*.292,.22,3.89-i*.27);
    box(set,0x7e4936,0,2.113,-5.95,4.53,3.12,2.2);
    for(let i=0;i<6;i++) column(set,-1.9+.76*i,.61,-3.914,.202,2.92);
    box(set,ivory,0,3.614,-4.61,4.81,.314,2.71);
    for(let n=0;n<31;n++)box(set,limestone,-2.26+n*.15,3.545,-3.23,.082,.098,.073);
    for(const y of [3.45,3.642,3.742])box(set,ivory,0,y,-3.211,4.89,.051,.118);
    box(set,0x422927,0,1.762,-4.805,1.26,2.36,.14);
    for(const x of [-.62,0,.62])box(set,0x89522c,x,1.74,-4.71,.045,2.39,.051);
    for(let n=0;n<5;n++)box(set,0xa57232,0,1+n*.43,-4.71,1.28,.046,.053);
    const pediment=new T.Shape();
    pediment.moveTo(-2.39,0);pediment.lineTo(0,.88);pediment.lineTo(2.39,0);pediment.closePath();
    mesh(set,new T.ShapeGeometry(pediment),K.mat(limestone,{side:T.DoubleSide}),0,3.77,-3.25);
    for(const s of [-1,1]){
      line(set,ivory,[0,4.65,-3.22],[s*2.42,3.77,-3.22],.079);
      line(set,ivory,[0,4.485,-3.22],[s*1.77,3.852,-3.22],.028);
      for(let i=1;i<9;i++){
        const x=s*(.28+.132*i);
        sphere(set,ivory,x,3.892+.012*i,-3.24,.086,.159-i*.012,.042).rotation.z=s*(.4+.069*i);
      }
      for(let j=0;j<4;j++)column(set,s*3.61,0,3.1-2.24*j,.41,5.62);
      box(set,ivory,s*3.61,5.76,.07,1.39,.42,9.15);
      line(set,0x493025,[s*2.12,3.65,.51],[s*3.64,3.65,.51],.049);
      box(set,0xa42017,s*2.6,2.688,.52,.818,1.89,.074);
      ring(set,flat(0xffc876),s*2.6,2.82,.566,.24,.027);
      for(let n=0;n<9;n++){
        const a=(n-4)*.28;
        sphere(set,0xf9c264,s*(2.6+.28*sin(a)),2.802-.28*cos(a),.569,.017,.061,.012).rotation.z=s*(a-.6);
        sphere(set,0xf9c264,s*(2.6+.28*sin(a)),2.802-.28*cos(a),.569,.017,.061,.012).rotation.z=s*(a+.67);
      }
      for(const y of [1.81,1.91,3.55])box(set,0xffba52,s*2.6,y,.568,.8,.037,.009);
      for(let i=0;i<4;i++)sphere(set,0x425236,s*(3.5+i*1.17),1.5,-6.23,.385,2.63,.55);
    }
    ring(set,K.mat(ivory),0,4.103,-3.204,.2,.03);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      sphere(set,ivory,.132*sin(a),4.103+.132*cos(a),-3.213,.018,.068,.04).rotation.z=-a;
    }
    person(set,-.69,0,.18,{yaw:2.67,height:1.81,shirt:0x653232,pants:0x4c3232});
    sphere(set,0xc18a4e,-.69,1.681,.18,.218,.221,.226);
    sphere(set,0xb02119,-.69,1.91,.18,.086,.136,.269);
    const mantle=new T.CylinderGeometry(.222,.421,1.147,72,10,true);
    const pts=mantle.attributes.position;
    for(let i=0;i<pts.count;i++){
      const a=Math.atan2(pts.getX(i),pts.getZ(i)),k=.57-pts.getY(i),fold=1+.061*cos(12*a+k);
      pts.setXYZ(i,pts.getX(i)*fold,pts.getY(i)-.014*k*cos(12*a),pts.getZ(i)*fold*.88);
    }
    mantle.computeVertexNormals();
    mesh(set,mantle,K.mat(0x97241d,{side:T.DoubleSide}),-.69,.872,.27);
    for(const y of [1.565,1.633])cyl(set,0x996027,-.69,y,.18,.228,.22,.024,32);
    for(let i=-7;i<=7;i++)sphere(set,i%2?0x9a2016:0xc53922,-.69,1.989-.0028*i*i,.18+.035*i,.066,.085,.043);
    line(set,0x663f21,[-.25,.031,.24],[-.25,2.09,.24],.023);
    cyl(set,ivory,-.25,2.168,.24,.003,.064,.27,6);
    K.shadow(stage,-.68,0,.36,1.54,.89,.46);
    K.merge(set);
    const grit=dust(stage,0xffdfaa,142,8,4,6,.012);
    return (cam,t)=>{
      grit.position.x=.32*sin(t*.33);
      cam.position.set(1.21*sin(t*.243),1.16,5.44+.26*cos(t*.73));
      cam.lookAt(0,1.828,-1.26);
    };
  }
  // 固定远景板与空间中的前景共用电影机，不对背景图片做逐帧变形。
  function filmTake(K,F,stage,plate,take){
    const {mesh,rnd,paint}=F;
    const distance=24,aspect=16/9;
    const h=2*distance*Math.tan(22*PI/180);
    const ratio=plate.image.width/plate.image.height;
    // 转头时只在底片超出画框的方向平移取景窗口，前景仍走真实相机投影。
    const geometry=new T.PlaneGeometry(Math.max(ratio,aspect)*h,Math.max(1,aspect/ratio)*h);
    const half=new T.Vector2(geometry.parameters.width,geometry.parameters.height).multiplyScalar(.5);
    const clock={value:0};
    const background=mesh(stage,geometry,new T.ShaderMaterial({
      uniforms:{film:{value:plate},halfExtent:{value:half},clock},
      vertexShader:`varying vec2 st;uniform vec2 halfExtent;
        void main(){
          st=uv;
          float d=-modelMatrix[3].z;
          vec2 room=max(halfExtent-d/vec2(projectionMatrix[0].x,projectionMatrix[1].y),vec2(0.));
          vec2 offset=clamp(-viewMatrix[2].xy*d,-room,room);
          gl_Position=projectionMatrix*vec4(position.xy+offset,-d,1.);
        }`,
      fragmentShader:`uniform sampler2D film;varying vec2 st;
        uniform float clock;
        float halo(vec2 center,float radius){
          vec2 d=(st-center)*vec2(1.777778,1.)/radius;
          return exp(-dot(d,d));
        }
        void main(){
          vec3 rgb=texture2D(film,st).rgb;
          ${take===1?`float engines=halo(vec2(.4048,.509),.033)+halo(vec2(.423,.463),.035);
          rgb+=vec3(.13,.72,1.)*engines*(.22+.074*sin(9.*clock)+.025*sin(17.*clock));`:''}
          ${take===0?`float lamps=halo(vec2(.158,.538),.052)+halo(vec2(.259,.508),.046)+halo(vec2(.9,.474),.047);
          rgb+=vec3(1.,.52,.15)*lamps*(.105+.038*sin(3.3*clock)+.012*sin(11.*clock));`:''}
          gl_FragColor=vec4(rgb,1.);
        }`
    }),0,0,-distance);
    background.frustumCulled=false;
    const motion=[];
    if(take===0){
      // 略微卷曲的花瓣逐片翻转，离镜头越近视差越大。
      const petal=new T.PlaneGeometry(1,1,4,5),a=petal.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i);
        a.setXYZ(i,x*(.15+.67*Math.sqrt(Math.max(0,1-y*y*4))),y,.47*x*x+.29*y*y);
      }
      petal.computeVertexNormals();
      const silk=K.mat(0xffbbb2,{side:T.DoubleSide,emissive:0x250c0b,roughness:.68});
      for(let i=0;i<43;i++){
        const z=1.2+10*rnd(),phase=rnd()*tau,x=(rnd()-.5)*1.65*z;
        const o=mesh(stage,petal,silk,x,0,-z);
        o.scale.setScalar(.012+rnd()*.026);
        motion.push(t=>{
          o.position.y=z*(.56-((t*.21/z+phase)%1)*1.12);
          o.position.x=x+.24*sin(t*.76+phase)+.11*cos(t*1.33+phase);
          o.rotation.set(phase+.97*t,phase+1.41*t,.57*cos(t*.41+phase));
        });
      }
    }else if(take===1){
      // 轨道碎石的轮廓、受光和角速度相互独立。
      const basalt=K.mat(0x595359,{roughness:.97});
      for(let i=0;i<19;i++){
        const geo=new T.IcosahedronGeometry(1,2),a=geo.attributes.position;
        for(let j=0;j<a.count;j++){
          const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
          const r=1+.122*sin(7*x+2*z)*cos(y*8)+.09*cos(4*x-3*y+z);
          a.setXYZ(j,r*x,r*y*.74,r*z*.87);
        }
        geo.computeVertexNormals();
        const z=2+rnd()*11,y=(.21+rnd()*.17)*z*(i%3===0?1:-1),phase=rnd();
        const body=mesh(stage,geo,basalt,0,y,-z);
        body.scale.setScalar(.008+.045*rnd());
        motion.push(t=>{
          body.position.x=z*(.86-1.72*((phase+.127*t/z)%1));
          body.rotation.set(phase+t*.18,2*i+.11*t,t*.067);
        });
      }
    }else{
      const mote=paint(64,64,c=>{
        const g=c.createRadialGradient(32,32,0,32,32,32);
        g.addColorStop(0,'#fff');g.addColorStop(.42,'#fff8');g.addColorStop(1,'#fff0');
        c.fillStyle=g;c.fillRect(0,0,64,64);
      });
      for(let j=0;j<3;j++){
        const dust=F.dust(stage,0xffdb93,55,12,6,2,.008+j*.009);
        dust.position.set(0,-3,-8+j*2.87);
        dust.material.map=mote;dust.material.opacity=.62-j*.11;
        dust.material.blending=T.AdditiveBlending;
        motion.push(t=>{
          dust.position.x=.64*sin(.22*t+j);
          dust.position.y=-3+.27*cos(.36*t+j);
          dust.rotation.z=.028*sin(.47*t+j);
        });
      }
    }
    return (cam,t)=>{
      cam.position.set(0,0,0);cam.quaternion.identity();
      clock.value=t;
      motion.forEach(move=>move(t));
    };
  }
  function cinema(K) {
    const {renderer,scene,group,box,cyl,person,plant,shadow,label}=K;
    const F=tools(K);
    const {flat,paint,card,glow,light,rnd}=F;
    const office=group(), rig=group(office);
    // 只构建正在播放的一幕。纹理未就绪时仍可看原有三维布景。
    const sets=[moonBridge,orbital,forum].map(make=>({make}));
    function currentTake(index){
      const set=sets[index],plate=K.films?.[index];
      const ready=plate?.image?.width>0, key=ready?'film':'model';
      if(!set[key]){
        const stage=group();stage.visible=false;
        const aim=ready?filmTake(K,F,stage,plate,index):set.make(K,F,stage);
        if(!ready)stage.traverse(node=>{
          if(node.material?.isMeshStandardMaterial&&!node.material.transparent)node.castShadow=node.receiveShadow=true;
        });
        set[key]={stage,aim,useShadow:!ready&&index!==1};
      }
      return set[key];
    }
    const cam=new T.PerspectiveCamera(44,16/9,.045,120);
    // 片场占满屏幕时直接用主画布渲染，退到监视器外才启用离屏画面。
    const target=new T.WebGLRenderTarget(16,9,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const pixels=new T.Vector2();
    let active;
    // 定向光阴影仅在切换布景时重算。剪辑室使用独立的环境光和工作灯。
    const sun=K.sun;
    sun.castShadow=true;
    const mapSize=Math.min(2048,renderer.capabilities.maxTextureSize);
    sun.shadow.mapSize.set(mapSize,mapSize);
    Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:50});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00015;
    sun.shadow.normalBias=.02;
    renderer.shadowMap.autoUpdate=false;
    const steel=0x171a23, panel=0x343b4b, strip=flat(0xffd1a1);
    const screenY=1.406, screenW=1.936, screenH=screenW*9/16;
    const footage=card(office,0,screenY,0,screenW,screenH,target.texture,false);
    footage.material.toneMapped=false;
    // 剪辑台里的素材箱、监视窗与样片海报都引用本次拍摄的底片。
    const previews=[];
    function preview(map,index,x,y,w,h){
      previews.push({map,index,x,y,w,h});
    }
    function refreshPreviews(){
      for(let i=previews.length-1;i>=0;i--){
        const {map,index,x,y,w,h}=previews[i],img=K.films?.[index]?.image;
        if(!img?.width)continue;
        const r=Math.min(img.width/w,img.height/h);
        map.image.getContext('2d').drawImage(img,(img.width-r*w)/2,(img.height-r*h)/2,r*w,r*h,x,y,w,h);
        map.needsUpdate=true;previews.splice(i,1);
      }
    }
    function editingScreen(index){
      const map=paint(640,360,(c,w,h)=>{
        c.fillStyle='#101826';c.fillRect(0,0,w,h);
        c.fillStyle='#25314a';c.fillRect(9,9,163,198);c.fillRect(180,9,449,198);
        const palette=['#f39969','#4096d2','#58c8aa','#7f70cf'];
        for(let i=0;i<20;i++){
          c.fillStyle=palette[i%4];c.fillRect(28+75*(i%2),26+17*Math.floor(i/2),48,9);
        }
        for(let j=0;j<6;j++){
          for(let x=55;x<596;){
            const w=21+82*rnd();c.fillStyle=palette[(j+1)%4];c.fillRect(x,233+j*19,w,16);x+=w+5;
          }
        }
        const sunset=c.createLinearGradient(0,17,0,194);
        sunset.addColorStop(0,'#314873');sunset.addColorStop(.63,'#ec975e');sunset.addColorStop(1,'#d24939');
        c.fillStyle=sunset;c.fillRect(248,19,308,175);
        c.fillStyle='#ffde9d';c.beginPath();c.arc(449,121,41,0,tau);c.fill();
        c.fillStyle='#171d32';c.beginPath();c.moveTo(248,194);
        for(let i=0;i<=308;i+=2)c.lineTo(248+i,161+13*cos(i*.018)+11*sin(i*.047)+4*rnd());
        c.lineTo(556,194);c.fill();
        c.fillStyle='#fd6353';c.fillRect(234+index*117,218,3,141);
        c.fillStyle='#d3d6de';c.font='9px monospace';c.fillText('00:01:24:16',356,205);
      });
      preview(map,index,248,19,308,175);
      for(let j=0;j<3;j++)preview(map,j,16,14+63*j,95,54);
      return map;
    }
    const timelines=[0,1,2].map(editingScreen);
    const walnut=K.mat(0x956a50,{map:K.wood.map,roughness:.47});
    const textile=paint(512,512,(c,w,h)=>{
      c.fillStyle='#414650';c.fillRect(0,0,w,h);
      for(let i=0;i<5500;i++){
        c.fillStyle=i%2?'#0d131b36':'#b6ad9823';
        c.fillRect(rnd()*w,rnd()*h,1+6*rnd(),1);
      }
      c.strokeStyle='#272e39';c.lineWidth=3;c.strokeRect(0,0,w,h);
    });
    textile.wrapS=textile.wrapT=T.RepeatWrapping;textile.repeat.set(21,29);
    const carpet=K.mat(0xced4eb,{map:textile,roughness:.94});
    function monitor(parent,x,z,w,active=false){
      const y=active?screenY:.96+w*.28;
      box(parent,steel,x,y,z-.055,w+.084,w*.5625+.093,.097,.019);
      box(parent,panel,x,1,z-.087,.106,.411,.102);
      box(parent,panel,x,.81,z+.034,w*.37,.036,.298,.016);
      if(!active)card(parent,x,y,z,w,w*.5625,timelines[(rnd()*3)|0],false);
      box(parent,flat(0x64e8ef),x+w*.429,y-w*.281-.022,z-.003,.036,.006,.004);
    }
    const ceramic=K.mat(0xc8a98f);
    function workstation(x,z,hero=false,style=0){
      const desk=group(rig,x,0,z);
      const w=hero?3.18:2.41;
      box(desk,walnut,0,.746,.137,w,.067,1.09,.013);
      box(desk,steel,0,.689,.124,w-.16,.051,.87);
      box(desk,steel,0,.477,-.17,w-.37,.329,.047,.009);
      for(const s of [-1,1]) {
        for(const dz of [-.157,.502])box(desk,steel,s*(w/2-.17),.351,dz,.073,.704,.076);
        box(desk,steel,s*(w/2-.17),.033,.179,.076,.062,.759);
      }
      if(hero)monitor(desk,0,0,screenW,true);
      else for(const s of [-1,1]) monitor(desk,s*.524,-.09,.91);
      const off=hero?-.81:0;
      box(desk,panel,off,.808,.454,.547,.048,.177,.014);
      for(let i=0;i<4;i++)for(let j=0;j<15;j++)
        box(desk,i===0?0x7a8395:steel,off+(j-7)*.034,.835,.391+i*.041,.03,.009,.03);
      box(desk,0xc7c7bd,off+.378,.812,.457,.084,.057,.11,.024);
      cyl(desk,ceramic,w*.417,.851,.391,.058,.047,.157);
      cyl(desk,0x452b20,w*.417,.931,.391,.051,.049,.012);
      F.ring(desk,ceramic,w*.417+.058,.864,.391,.037,.009,0);
      if(hero){
        // 调色台的三颗轨迹球、旋钮与传输键。
        box(desk,steel,.26,.809,.476,.88,.061,.271,.019);
        for(let j=0;j<3;j++){
          const x=.075+j*.186;
          cyl(desk,panel,x,.84,.496,.071,.079,.018,32);
          K.sphere(desk,[0x6a859e,0x7c7e84,0xad8568][j],x,.856,.496,.045,.036,.045);
          for(let i=0;i<4;i++)cyl(desk,0x586278,x-.063+.042*i,.853,.395,.013,.013,.028,12);
        }
        for(const sign of [-1,1])for(let j=0;j<4;j++)
          box(desk,j===2?strip:panel,.26+sign*.357,.847,.402+j*.045,.076,.012,.031);
      }
      box(desk,steel,off,.474,.978,.56,.11,.478,.031);
      box(desk,panel,off,.789,1.19,.541,.641,.112,.048).rotation.x=.12;
      cyl(desk,steel,off,.242,.994,.054,.054,.472);
      for(let j=0;j<5;j++){
        const x=off+.288*cos(j*tau/5),z=.994+.288*sin(j*tau/5);
        F.line(desk,steel,[off,.106,.994],[x,.061,z],.025);
        cyl(desk,steel,x,.042,z,.042,.042,.045,10).rotation.z=PI/2;
      }
      person(desk,off,0,.961,{yaw:PI+(hero?-.456:0),style,shirt:[0x42928c,0xcb6f42,0x525a80,0xb6abb2][style],seated:true,pose:'work'});
      shadow(desk,0,0,.35,w*1.5,2.54,.54);
      shadow(desk,off,0,1.01,1.29,1.06,.42);
      if(hero){
        shadow(desk,0,.78,.02,1.44,.58,.51);
        shadow(desk,off,.78,.452,.94,.38,.48);
        shadow(desk,.26,.78,.476,1.35,.53,.51);
        shadow(desk,w*.417,.78,.391,.34,.25,.55);
      }
      glow(office,x,1.29,z+.18,1.57,0x97baff,.095);
    }
    workstation(0,0,true);
    for(const s of [-1,1]) {
      workstation(3.57*s,-.06,false,s>0?1:2);
      workstation(2.21*s,-3.21,false,s>0?3:0);
      workstation(5.13*s,-3.21,false,s>0?2:1);
      plant(rig,s*1.78,0,-.67,1.44);
      plant(rig,s*6.03,0,-.88,1.72);
      box(rig,steel,9*s,2.2,9,.18,4.5,30);
      for(let j=0;j<10;j++)box(rig,0x392c28,s*(5.92+j*.155),1.99,-4.99,.065,3.97,.124);
      box(rig,strip,5.77*s,1.98,-5,.027,3.91,.041);
      for(let j=0;j<8;j++) box(rig,0x573932,s*(1.93+.2*j),1.95,-4.98,.087,3.91,.141);
      box(rig,strip,1.77*s,1.87,-5,.027,3.76,.041);
      for(let j=0;j<2;j++){
        const x=s*(3.27+j*1.53);
        box(rig,steel,x,2.25,-4.923,1.368,1.899,.059);
        const poster=paint(300,420,c=>{
          c.fillStyle=j?'#39204a':'#0e3654';c.fillRect(0,0,300,420);
          c.fillStyle=j?'#ffae6f':'#5acab3';c.beginPath();c.arc(152,153,102,0,tau);c.fill();
          for(let i=0;i<18;i++){
            c.fillStyle=j?'#39204a':'#0e3654';c.fillRect(0,144+i*9,300,1+i*.36);
          }
          c.fillStyle='#ded3bc';c.font='500 18px sans-serif';c.fillText('M I N G J I N G',26,384);
        });
        preview(poster,s<0?j:2-j,0,0,300,346);
        card(rig,x,2.25,-4.89,1.26,1.78,poster,false);
      }
    }
    // 片场器材留在前景两翼，拉远时才出现在镜头内。
    const rubber=K.mat(0x0b0f18,{roughness:.68});
    for(const s of [-1,1]){
      const stand=group(rig,3.57*s,0,3.08);
      stand.rotation.y=-s*(s===-1?2.04:2.33);
      for(let j=0;j<3;j++){
        const x=.63*cos(j*tau/3),z=.63*sin(j*tau/3);
        F.line(stand,panel,[0,1.17,0],[x,.031,z],.03);
        F.line(stand,steel,[0,.359,0],[x*.88,.166,z*.88],.014);
        cyl(stand,rubber,x,.023,z,.044,.055,.047);
      }
      cyl(stand,steel,0,.761,0,.026,.026,.884);
      cyl(stand,steel,0,1.37,0,.06,.074,.67);
      for(const y of [.36,1.18,1.414,1.533])cyl(stand,panel,0,y,0,.092,.092,.049);
      const cord=new T.CatmullRomCurve3([
        [s*.233,1.75,.17],[s*.313,1.4,.15],[s*.102,.392,.041],
        [s*.11,.054,.037],[s*.23,.003,.011],[s*.61,.003,-.46],
        [s*.43,.003,-1.53],[s*.149,.003,-2.48],[s*.14,.003,-2.99],
        [s*.14,.036,-3.13],[s*.149,.46,-3.21]
      ].map(v=>new T.Vector3(...v)));
      const cable=new T.TubeGeometry(cord,76,.009,5,false),v=cable.attributes.position;
      for(let i=0;i<v.count;i++)v.setY(i,Math.max(-.008,v.getY(i)));
      F.mesh(rig,cable,rubber,3.57*s,0,3.08);
      if(s===-1){
        box(stand,steel,0,1.72,0,.438,.372,.561,.035);
        box(stand,panel,.268,1.84,0,.105,.19,.27,.032);
        box(stand,panel,0,1.72,-.316,.297,.297,.103,.02);
        for(let i=0;i<6;i++)box(stand,rubber,0,1.624+i*.038,-.369,.242,.017,.023);
        for(let j=0;j<9;j++)cyl(stand,j%2?0x48444a:steel,0,1.727,.303+j*.04,.148+.014*(j%2),.151,.039).rotation.x=PI/2;
        cyl(stand,0x0b1321,0,1.727,.63,.143,.143,.016).rotation.x=PI/2;
        F.ring(stand,K.mat(0x9a6544),0,1.727,.639,.136,.005,0);
        K.sphere(stand,0x264158,0,1.727,.634,.116,.116,.029);
        K.sphere(stand,0x8db4ce,.056,1.768,.656,.026,.012,.007);
        box(stand,panel,0,2.135,-.033,.332,.216,.053,.012);
        card(stand,0,2.135,-.062,.304,.17,timelines[2],false).rotation.y=PI;
        box(stand,steel,0,1.99,0,.125,.087,.418,.02);
        box(stand,flat(0xfe5832),.19,1.85,.282,.034,.031,.016);
      }else{
        cyl(stand,panel,0,1.967,-.043,.61,.18,.52,8).rotation.x=PI/2;
        cyl(stand,flat(0xffebcd),0,1.967,.225,.56,.56,.019,8).rotation.x=PI/2;
        cyl(stand,steel,0,1.967,-.43,.16,.155,.336,16).rotation.x=PI/2;
        box(stand,panel,0,1.775,-.416,.067,.258,.131);
        box(stand,flat(0x91d8ff),0,1.971,-.601,.159,.074,.012);
        for(let j=0;j<8;j++){
          const a=tau*j/8;
          F.line(stand,steel,[.18*sin(a),1.967+.18*cos(a),-.303],[.61*sin(a),1.967+.61*cos(a),.22],.009);
        }
        glow(office,3.05,1.95,2.72,2.51,0xffcd93,.23);
        light(office,2.85,1.98,2.56,0xffce9c,1.78,5.89);
      }
      shadow(office,s*3.57,0,3.08,2.1,1.74,.46);
    }
    const assistant=group(office,1.48,0,.96);
    person(assistant,0,0,0,{yaw:-2.09,pose:'explain',style:2,shirt:0xd19965});
    shadow(office,1.48,0,.96,1.36,1.11,.49);
    box(rig,carpet,0,-.093,9,23,.165,30);
    box(rig,steel,0,2.2,-5.24,18,4.5,.358);
    box(rig,steel,0,4.19,9,23,.246,30);
    label(office,'明 境 影 视',0,2.41,-4.99,2.48,.52,'#f5d6a6');
    label(office,'M I N G J I N G    F I L M',0,1.98,-4.99,2.17,.203,'#d4ae89');
    for(let j=0;j<15;j++){
      const z=j*1.41-4.2;
      box(rig,0x202434,0,3.931,z,18,.245,.201);
      if(j%2===0)for(const s of [-1,1]){
        box(rig,steel,3.33*s,3.781,z,4.29,.074,.171);
        box(rig,strip,3.33*s,3.741,z,4.14,.022,.092);
      }
    }
    K.merge(rig);
    light(office,.09,1.66,.41,0x76caff,1.31,2.81);
    light(office,-2.9,2.99,-2.41,0xffb66f,1.85,6.53);
    light(office,3.9,3.04,-2.31,0x7fafff,1.64,6.53);
    scene.background=new T.Color(0x151c2b);
    const update=(p,t,a)=>{
      if(previews.length)refreshPreviews();
      const take=p<.5?0:p<1.5?1:2;
      const cut=currentTake(take);
      const old=renderer.getRenderTarget();
      renderer.shadowMap.enabled=cut.useShadow;
      renderer.shadowMap.needsUpdate=active!==cut.stage;
      if(active)active.visible=false;
      active=cut.stage;
      office.visible=false;
      cut.stage.visible=true;
      K.hemi.color.set([0xffdeed,0xb1c5ff,0xffede2][take]);
      K.hemi.groundColor.set([0xb78b90,0x5e5172,0xd79964][take]);
      K.hemi.intensity=[.65,.58,.61][take];
      K.sun.intensity=[.74,1.33,1.14][take];
      K.sun.color.set(take===1?0xffe3cc:0xffdb9f);
      K.sun.position.set(take===1?6:-6,5,take===1?-2:3).multiplyScalar(2.3);
      cut.aim(cam,t);
      if(p<=2){
        const aspect=K.camera.aspect=a;
        K.camera.position.copy(cam.position);K.camera.quaternion.copy(cam.quaternion);
        K.camera.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)*Math.min(1,cam.aspect/aspect));
        K.camera.updateProjectionMatrix();
        return;
      }
      renderer.getDrawingBufferSize(pixels);
      // 拉远后监视器只占画面的一部分，按投影尺寸分档，避免每帧分配新纹理。
      const portion=p>3.65?.33:p>=2.78?.65:1;
      const size=Math.min(192,Math.ceil(portion*Math.max(pixels.x/16,pixels.y/9)));
      if(target.width!==size*16)target.setSize(16*size,9*size);
      renderer.setRenderTarget(target);
      renderer.render(scene,cam);
      renderer.setRenderTarget(old);
      renderer.shadowMap.enabled=false;
      cut.stage.visible=false;
      office.visible=true;
      K.hemi.color.set(0xc4d6ff);K.hemi.groundColor.set(0x9296b9);K.hemi.intensity=.59;
      K.sun.position.set(-3,6,7);K.sun.color.set(0xffd5ae);K.sun.intensity=.42;
      const zoom=smooth(p-2), retreat=smooth(p-3);
      const start=.498*Math.min(screenW/a,screenH)/Math.tan(42*PI/360);
      const medium=Math.max(3.48,4.28/a),wide=Math.max(9.45,9.8/a);
      assistant.rotation.y=.105*sin(t*1.31);
      K.view([.59*zoom-2.05*retreat,screenY+.51*zoom+1.01*retreat,
        mix(mix(start,medium,zoom),wide,retreat)],
        [0,screenY-.19*zoom+.16*retreat,-1.15*retreat],42+6*zoom+3*retreat);
    };
    update.dispose=()=>{target.dispose();sun.shadow.dispose();renderer.shadowMap.autoUpdate=true};
    return update;
  }
  Object.assign(window.MJScenes,{childhood,arcade,future,care,cinema});
})();
