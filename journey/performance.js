// 以落脚点为基准排演。位置用米，角度用弧度，时钟只在实际播放时推进。
window.MJActing=(()=>{
  'use strict';
  const {PI,sin,cos}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const beat=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);

  // 首末步各用一半的行程加速或停步，中间匀速。每一步只抬一只脚。
  // path 返回 [横向位置,纵向位置,朝向]。脚印固定在地面，再转回演员坐标。
  function walk(actor,root,path,steps,u,first=1){
    const s=clamp(u)*steps,step=Math.min(steps-1,Math.floor(s)),f=s-step;
    const distance=v=>v<1?v*v*.5/(steps-1):v>steps-1?1-(steps-v)**2*.5/(steps-1):(v-.5)/(steps-1);
    const [x,z,yaw]=path(distance(s));
    root.position.x=x;root.position.z=z;
    root.rotation.y=yaw-(actor===root?0:actor.rotation.y);
    const scale=actor.scale.x;
    const stride=actor.userData.stride||(actor.userData.stride={1:{},'-1':{}});
    const swing=(step%2?-1:1)*first;
    function print(index,side){
      const t=index<0?0:index>=steps-2?1:distance(index+1.5);
      const [px,pz,a]=path(t);
      const width=side*(t===0||t===1?.106:.077)*scale;
      const lead=side*(t===0||t===1?.043:0)*scale;
      return [px+cos(a)*width+sin(a)*lead,pz-sin(a)*width+cos(a)*lead,a];
    }
    for(const side of [1,-1]){
      const moving=side===swing;
      const prev=print(step-(moving?2:1),side);
      const next=moving?print(step,side):prev;
      const q=ramp(f,.045,.96),dx=prev[0]+(next[0]-prev[0])*q-x,dz=prev[1]+(next[1]-prev[1])*q-z;
      const foot=stride[side];
      const roll=moving?sin(PI*f)**2:0;
      foot.x=(dx*cos(yaw)-dz*sin(yaw))/scale+side*.019*roll;
      foot.z=(dx*sin(yaw)+dz*cos(yaw))/scale;
      foot.y=roll*(.073+.021*cos(PI*f));
      foot.pitch=moving?.24*beat(f,0,.29,.34,.7)-.089*beat(f,.58,.81,.85,1):0;
      foot.yaw=prev[2]+(next[2]-prev[2])*q-yaw+.077*side;
    }
    const weight=ramp(s,0,.48)*(1-ramp(s,steps-.7,steps));
    stride.sway=-swing*sin(PI*f)*weight;
    stride.sink=weight*(.011+.028*cos(PI*f)**2);
    stride.twist=(stride[1].z-stride[-1].z)*weight;
    stride.speed=weight;
  }

  // 两个接待动作的停顿、视线落点及回应顺序各自独立。先注视道具，再抬手。
  function guide(actor,root,p,time,vr){
    const arrive=clamp(p),leave=clamp((p-1)/.78);
    const host=actor.userData;
    const path=vr?
      q=>[-.39+.39*q,-.99+1.23*q,.26+.43*ramp(q,.6,1)]:
      q=>[.015+.285*q+.156*sin(q*PI),-.84+1.44*q,.34-.49*ramp(q,.22,.76)-.74*ramp(q,.63,1)];
    if(leave)walk(actor,root,q=>[.3+.98*q,.6+.247*q,-.89+1.64*ramp(q,0,.69)],3,leave,-1);
    else walk(actor,root,path,4,(arrive-.032)/.796,vr?-1:1);
    const approach=ramp(arrive,.42,.82)*(1-ramp(leave,0,.55));
    const show=ramp(arrive,vr?.645:.696,.977)*(1-ramp(leave,0,.4));
    const ready=arrive===1&&leave===0;
    if(!ready||host.landed==null)host.landed=time;
    const elapsed=time-host.landed;
    const t=elapsed%(vr?12.4:14.2);
    // 等候时留足静止时间，避免身体在固定频率上来回摇晃。
    const inspect=vr?beat(t,2.9,3.42,4.03,4.64)+.68*beat(t,9.45,10.03,10.23,10.76)
      :beat(t,3.65,4.16,4.91,5.47)+.72*beat(t,10.36,11.01,11.43,11.97);
    const cue=beat(arrive,.38,.572,.68,.864);
    const glance=cue*(vr?.72:.92)+inspect;
    const nod=beat(elapsed,.12,.45,.51,.94)+.74*beat(t,vr?5.02:5.7,vr?5.36:6.04,vr?5.43:6.14,vr?5.94:6.58);
    const transfer=beat(t,6.7,7.86,10.42,11.9);
    const look=vr?-1:1;
    host.acting={
      vr,approach,glance,nod,show,transfer,look,
      offer:beat(arrive,.71,.94,.95,1),
      tilt:look*(.038+.044*nod-.084*transfer)*approach,
      lead:look*beat(arrive,.25,.51,.68,.9),
      eye:beat(arrive,.3,.49,.638,.79)*.88+inspect,
      // 等对方回应时，视线在其左右眼之间移动。停顿时间比眼跳长。
      fixation:look*(.43*beat(t,1.13,1.21,1.77,1.84)-.32*beat(t,2.22,2.3,2.49,2.59)
        +.46*beat(t,6.26,6.34,6.88,6.97)-.37*beat(t,8.4,8.5,9.06,9.13)),
      smile:.17+.47*approach+.23*nod-.34*glance-.21*transfer-.16*beat(t,1.71,2.48,4.5,5.21),
      brow:.53*beat(arrive,.54,.82,.836,1)+.44*nod-.33*glance,
      part:.3*beat(arrive,.45,.72,.79,.99)+.55*beat(elapsed,.035,.177,.22,.43)+
        .24*beat(elapsed,.37,.55,.59,.81)+.24*beat(t,7.26,7.48,7.55,7.88),
      blink:beat(arrive,.575,.608,.62,.68)
    };
  }

  // 不等距的眨眼和快速扫视。闭眼快于睁眼，眉弓与面颊使用独立表演通道。
  function eyes(time,offset,held,vr,act){
    const timebase=(time+offset*(held?.27:1.64)+(vr?2.6:0))%16.9;
    let blink=act?.blink||0;
    for(const at of [.93,4.73,5.02,9.64,13.36]){
      const dt=timebase-at;
      if(dt>=0&&dt<.24)blink=Math.max(blink,beat(dt,0,.065,.087,.204));
    }
    const glance=beat(timebase,1.74,1.82,2.31,2.4)-.68*beat(timebase,7.25,7.33,7.81,7.9)
      +.6*beat(timebase,11.63,11.74,12.49,12.59)-beat(timebase,15,15.09,15.7,15.79);
    return {blink,glance};
  }
  return {walk,guide,eyes,beat};
})();
