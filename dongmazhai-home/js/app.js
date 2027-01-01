
// geometry.js
// PDF 的 WALL、WINDOW、COLUMN 图层换算为米，原点取西北外墙外角。平面和三维共用同一组坐标。
// 图面约 6.47 mm 一个绘图单位，下列墙面、洞口按常用模数取整，非竣工实测。
const H=3.9, sill=.5, windowHead=3.09, doorHead=3.17;
const windowsPlan=[[.8,2.90,0],[4.05,5.25,0],[7.1,9.2,0],[10.4,12.5,0],
 [.65,3.05,10.75],[3.90,6.30,10.75],[10.25,12.65,10.75]];
const openings=[[5.25,6.15,0],[6.95,9.35,10.75],[2.35,3.35,4],[2.35,3.35,6.10],[9.90,10.90,4],[9.90,10.90,6.10]];
const walls=[
 [0,.25,.25,10.75],[13.1,.25,13.35,10.75],
 [3.45,.25,3.7,4],[9.55,.25,9.8,4],[3.45,6.35,3.70,10.75],[9.55,6.35,9.8,10.75],
 [.25,4,2.35,4.25],[3.35,4,3.70,4.25],[6.50,4,9.90,4.25],
 [.25,6.1,2.35,6.35],[3.35,6.1,3.70,6.35],[9.55,6.1,9.90,6.35],
 [10.90,4,11.25,4.25],[10.90,6.1,11.25,6.35],[11,4.25,11.25,6.1],[11.25,5.05,13.10,5.30],
 [3.475,12.4,3.875,12.8],[9.475,12.4,9.875,12.8]];
for(const z of [0,10.75]){
 let prev=0;
 for(const [l,r] of [...windowsPlan,...openings].filter(a=>a[2]===z).sort((a,b)=>a[0]-b[0])){
    walls.push([prev,z,l,z+.25]);prev=r;
 }
 walls.push([prev,z,13.35,z+.25]);
}
// 坐标顺序为西、北、东、南边。椅凳按收拢位，电视按靠墙停放位。
// 西墙上柜与试开示意共用毫米尺寸。
const studyUpper={
 depth:345,clear:900,bottom:2041.5,top:3710,
 // 西墙从北往南，打印柜下部较深，上柜门面齐平。单位毫米。
 runs:[{pitch:490,width:484,count:5},{pitch:415,width:409,count:2}]
};
const fit={
 northCab:[7.60,4.25,8.80,4.55],
 books:[3.70,7.41,4.00,10.55],tea:[3.70,6.4,4.15,7.40],
 table:[5.3,7.35,6.15,9.75],sofa:[6.35,7.45,7.11,9.65],coffee:[7.57,8.21,8.03,8.89],eastCab:[9.25,6.65,9.55,7.70],tv:[9.05,7.945,9.55,9.615],
 lowWest:[3.70,1.12,3.975,3.24],lowNorth:[4.025,.25,5.215,.575],
 studySettee:[2.695,.91,3.435,2.39],studyTea:[1.915,.875,2.335,1.295],
 nook:[.48,9.88,3.22,10.68],bedSW:[.29,7.57,2.40,9.07],bedNE:[10.98,1.025,13.08,2.525],bedSE:[10.98,8.20,13.08,9.80],
 toilet:[.524,4.25,.956,4.94],basin:[1.345,4.25,2.005,4.72],wash:[.37,5.55,.97,6.10],fridge:[6.73,3.32,7.45,4],tower:[9.08,10.21,9.48,10.61],files:[.25,3.15,.67,3.95],
 guest:[7.205,6.915,7.935,7.625],
 dining:[4.725,1.55,5.475,2.90],desk:[.25,.67,1,3.12],
 shoes:[3.82,11.08,4.15,12.28],bench:[4.48,11,5.53,11.38],
 hob:[8.95,.85,9.55,3.40],north:[6.625,.25,9.55,.85],south:[7.5,3.4,9.55,4],
 wine1:[6.21,.25,6.53,.85],wine2:[6.21,3.4,6.53,4]};
// 吊顶以室内净面定位。边带依次为西、北、东、南，数值为向室内伸出的宽度。
// 每个灯具附带控制组编号，供三维、反射顶面图和场景模拟共同使用。
function ceilingScheme(b){
 const table=arrangements[b?1:0].table,cx=(table[0]+table[2])/2;
 const span=b?2.05:1.89;
 return [
 {id:'living',name:'客厅',shot:24,rect:[3.70,6.35,9.55,10.75],drop:.16,band:[.49,.49,.49,.49],edge:'wnes',
   spots:[[4.10,7.72,3.9,7.72],[4.10,9.44,3.9,9.44],[9.19,7.26,9.53,7.26],[4.10,6.96,3.74,6.96]],
   rings:[[7.742,8.54,.992,1.254,3.69],[7.454,8.327,.695,.861,3.646]],
   rail:[cx,8.55-span/2,cx,8.55+span/2],extra:[[3.96,7.48,3.96,10.5],[3.90,6.44,3.90,7.36],[9.37,6.98,9.37,7.37]]},
 {id:'dining',name:'餐厅',shot:6,rect:[3.7,.25,6.625,4],drop:.14,band:[.36,.28,0,0],edge:'wn',
   spots:[[4.01,1.41,3.76,1.41],[4.01,3.04,3.76,3.04]],pendant:[5.10,2.225,.52],
   extra:[[6.26,.29,6.26,.81],[6.26,3.44,6.26,3.96],[3.75,2.12,3.75,2.33]]},
 {id:'kitchen',name:'厨房',shot:28,rect:[6.625,.25,9.55,4],drop:.25,band:[0,0,0,0],edge:'',
   grid:[.60,.30,4,11],modules:[[2,2,1,0],[4,6,1,2],[3,10,1,0]],extra:[[9.15,.35,9.15,3.90]]},
 {id:'office',name:'西北书房',shot:3,rect:[.25,.25,3.45,4],drop:.14,band:[.60,.30,.42,.30],edge:'wnes',
   task:[.549,.695,.549,3.095],extra:[[.312,.69,.312,3.10],[.612,3.18,.612,3.92]]},
 {id:'sw',name:'西南卧室',shot:13,rect:[.25,6.35,3.45,10.75],drop:.15,band:[.36,.82,0,0],edge:'wn',
   spots:[[1.06,7.095,1.06,6.92],[2.035,7.095,2.035,6.92]],pendant:[1.12,10.105,.52],extra:[[.32,7.23,.32,9.41],[.58,9.856,3.10,9.856]]},
 {id:'ne',name:'东北卧室',shot:15,rect:[9.8,.25,13.10,4],drop:.14,band:[0,0,.36,0],edge:'e',
   halo:[11.025,1.815,.52,.83],lines:[[11.40,4.097,12.36,4.097]],extra:[[13.04,.69,13.04,2.86],[11.42,4.43,12.36,4.43]]},
 {id:'se',name:'东南卧室',shot:16,rect:[9.8,6.35,13.10,10.75],drop:.15,band:[0,0,.39,.3],edge:'es',
   globes:[[12.675,7.91,.145,1.55],[12.875,8.013,.19,1.275]],lines:[[11.4,6.193,12.36,6.193]],extra:[[13.04,7.86,13.04,10.14],[11.42,5.92,12.36,5.92]]},
 {id:'hall',name:'横过道',shot:7,rect:[2.13,4.25,11,6.10],drop:.12,band:[0,.365,0,0],edge:'n',
   spots:[[7.86,4.55,8,4.265],[8.54,4.55,8.4,4.265]],extra:[[10.73,4.89,10.73,5.47],[7.65,4.54,8.74,4.54]]},
 {id:'bath',name:'卫生间',shot:18,rect:[.25,4.25,2.005,6.1],drop:.296,band:[0,0,0,0],edge:'',
   grid:[.30,.30,4,5],modules:[[2,3,2,0],[1,5,2,-1]],extra:[[1.351,4.29,1.351,4.48],[1.998,4.29,1.998,4.48],[1.38,4.69,1.96,4.69]]},
 {id:'porch',name:'有顶门厅',shot:4,rect:[3.475,11,9.875,12.8],drop:.12,band:[0,0,0,0],edge:'',
   spots:[[4.43,11.44,4.08,11.62],[8.64,11.44,8.20,11.02]],lines:[[4.15,12.30,9.20,12.30]],extra:[[4.117,11.09,4.117,12.255]]}
 ];
}
// 生成边吊和内向灯槽的定位，避免两个房间的回光槽在交界处叠合。
function coveParts(c){
 const [x,z,r,s]=c.rect,[w,n,e,t]=c.band;
 const steps={w:[[x,z,x+w,s],[x+w,z+n,x+w,s-t]],n:[[x+w,z,r-e,z+n],[x+w,z+n,r-e,z+n]],e:[[r-e,z,r,s],[r-e,z+n,r-e,s-t]],s:[[x+w,s-t,r-e,s],[x+w,s-t,r-e,s-t]]};
 return [...c.edge].map(k=>[k,...steps[k]]);
}
// 位置以西北外角为原点。所有输出读取相同的眼高、目标及水平视角，最后两列是俯仰角和照片组。
const shots=[
 ['客厅正视',6.625,10.565,6.625,5.1,1.60,113,-6,0],
 ['书架与茶',6.04,6.54,3.71,8.46,1.47,92,-6,0],
 ['餐厨移门',4.065,2.245,6.61,2.16,1.59,99,-4,2],
 ['西北书房',2.86,3.84,1.70,1.43,1.54,100,-6,3],
 ['门厅绿植',8.8,12.26,4.62,11.5,1.56,95,-8,4],
 ['客厅夜景',6.625,10.565,6.625,5.1,1.60,113,-6,5],
 ['两侧餐边柜',6.62,3.045,4.23,1.38,1.52,94,-9,2],
 ['东侧过道',8.735,5.182,11.01,5.182,1.54,93,-3,6],
 ['回望南门',6.62,4.93,6.625,8.56,1.585,89,-4,0],
 ['东墙与电视',5.24,6.39,9.39,8.56,1.57,89,-6,0],
 ['书桌坐姿',1.415,1.921,.51,1.921,1.209,98,-5,3],
 ['书房会客',1.26,3.55,3.19,1.37,1.5,95,2,3],
 ['客厅正中心',6.625,8.55,7.85,4.25,1.56,110,-7,0],
 ['西南卧室',2.718,6.986,1.43,9.11,1.56,101,-8,7],
 ['窗边榻榻米',2.983,8.045,1.66,10.37,1.31,98,-11,7],
 ['东北卧室',10.391,3.846,11.51,1.545,1.57,98,-8,8],
 ['东南卧室',10.425,6.655,11.64,9.34,1.57,97,-8,9],
 ['卫浴移门',4.23,5.182,2.09,5.182,1.53,96,-3,10],
 ['卫生间',1.436,5.705,.996,4.38,1.52,108,-17,10],
 ['南门七级台阶',6.74,17.67,6.655,11.5,1.6,91,13,4],
 ['书房窗侧',1.805,.64,1.86,3.37,1.565,107,-7,3],
 ['正对书桌',2.55,2.062,.45,1.9,1.438,90,-6,3],
 ['客厅东北角',8.743,6.514,5.722,9.025,1.58,91,-8,0],
 ['淋浴与洗衣',1.135,4.75,1.15,6.06,1.46,107,-24,10],
 ['客厅看吊顶',8.385,5.667,6.06,8.79,1.51,88,15,0],
 ['书房西北角',1.065,.65,1.26,3.59,1.54,105,-6,3],
 ['东北卧衣柜',12.64,.75,11.98,4.52,1.56,91,-4,8],
 ['厨房看冰箱',8.395,1.29,7.39,3.81,1.56,94,-7,2],
 ['厨房看北窗',6.978,3.045,8.63,1.33,1.56,99,-9,2],
 ['横廊看西侧',6.61,4.837,2.14,5.39,1.59,99,-4,6],
 ['西南卧回望',.68,9.794,1.62,6.63,1.53,102,-7,7],
 ['南窗看客厅',4.408,10.299,7.79,6.25,1.60,106,-7,0],
 ['东南卧衣柜',12.70,10.321,11.93,5.93,1.56,93,-4,9]
];
// 室内机安装坐标为沿墙投影，单独管理，不占地面通道。
// 东墙内皮 x=3.45，挂机长边沿南北，中心与沙发及画对齐。
const splits={coolStudy:[3.23,1.20,3.45,2.10],coolSW:[3.23,8.19,3.45,9.09],coolNE:[9.80,1.975,10.02,2.875],coolSE:[9.80,8.03,10.02,8.93],coolDining:[3.70,1.775,3.92,2.675],coolKitchen:[7.57,3.78,8.47,4]};
const views=shots.map(([n,x,z,u,v,h,a])=>[x,z,u,v,h,2*Math.atan(Math.tan(a*Math.PI/360)/1.6)*180/Math.PI]);
// 围坐组向东挪 150，给北端略深的茶柜留 810 净宽。
const arrangements=[{...fit},{...fit,table:[5.875,7.25,6.915,9.85],sofa:[4.96,7.45,5.72,9.65],sofaB:[7.07,7.45,7.83,9.65],guest:[6.06,6.43,6.73,7.10],coffee:[7.18,6.835,7.64,7.295]}];
function selectLayout(b){Object.keys(fit).forEach(k=>delete fit[k]);Object.assign(fit,arrangements[b?1:0])}

// 门槛平行铺贴，东西向 1200，进深 300，两端对称收口。规格为排砖示意。
const basalt={joints:[4.275,5.475,6.675,7.875,9.075],rows:[11.30,11.60,11.90,12.20,12.50]};

// 灯位类型归并成三组，图上的图形保留在各自回路中。标注单位为毫米。
function ceilingMarks(c,drawOnDark=false){
 const ink=drawOnDark?'#ffda98':'#814b26',line=drawOnDark?'#ffedc4':'#b0742d',detail=drawOnDark?'#ffb966':'#d17018';
 const bank=['','','',''],mm=n=>Math.round(n*1000);
 function path(n,[x,z,r,t],w=32,color=line,dash=''){
  bank[n]+='<path d="M'+mm(x)+','+mm(z)+'L'+mm(r)+','+mm(t)+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+w+'" stroke-dasharray="'+(dash||'none')+'"/>';
 }
 function oval(n,x,z,rx,rz=rx,tone=ink,fill='none',w=24){
  bank[n]+='<ellipse cx="'+mm(x)+'" cy="'+mm(z)+'" rx="'+mm(rx)+'" ry="'+mm(rz)+'" fill="'+fill+'" stroke="'+tone+'" stroke-width="'+w+'"/>';
 }
 for(const [,,axis] of coveParts(c))path(c.id==='se'?2:0,axis,drawOnDark?30:38,ink,drawOnDark?'':'90 49');
 for(const [x,z,tx,tz] of c.spots||[]){
  const n=['sw','living'].includes(c.id)?3:c.id==='hall'?1:0;
  path(n,[x,z,tx,tz],16,ink,'24 31');oval(n,x,z,.059,.059,ink,drawOnDark?'#fff5dc':'#ffda81',drawOnDark?13:27);
 }
 for(const [idx,l] of (c.lines||[]).entries())path(['ne','se','porch'].includes(c.id)?1:0,l,drawOnDark?37:65,line);
 if(c.rings)for(const [x,z,rx,rz] of c.rings)oval(0,x,z,rx,rz,line,'none',drawOnDark?24:35);
 if(c.id==='ne')for(const z of [.824,2.727])oval(2,12.81,z,.086,.086,detail,'#ffefb9',15);
 if(c.task)path(1,c.task,drawOnDark?31:64,line);
 if(c.rail){path(1,c.rail,drawOnDark?68:114,ink);path(1,c.rail,drawOnDark?27:48,drawOnDark?'#fff9e5':'#ffe1a0')}
 if(c.pendant){const [x,z,w]=c.pendant;oval(1,x,z,w/2,w/2,ink,drawOnDark?'#ffecd0':'#ffdc96')}
 if(c.globes)for(const [x,z,w] of c.globes)oval(0,x,z,w/2,w/2,ink,'#ffefb9',14);
 if(c.halo)oval(0,...c.halo,line,drawOnDark?'#765c41':'#f7ead3',35);

 for(const tile of ceilingTiles(c)){
  const {rect:[l,t,r,b],zone}=tile;
  if(zone<0)continue;
  bank[zone]+='<rect x="'+mm(l+.012)+'" y="'+mm(t+.012)+'" width="'+mm(r-l-.024)+'" height="'+mm(b-t-.024)+'" fill="#ffedbb" stroke="'+ink+'" stroke-width="15"/>';
 }
 for(const [i,l] of (c.extra||[]).entries())path((c.id==='kitchen'||c.id==='bath'&&i<2||c.id==='hall'&&!i)?1:['sw','ne'].includes(c.id)&&!i?0:2,l,drawOnDark?31:64,detail);
 return bank
}

// 表格下标从西北角裁板算起。多格灯板和风暖模块占用整格，避免灯体中央穿板缝。
function ceilingTiles(c){
 if(!c.grid)return [];
 const [a,n,r,t]=c.rect,[w,d,cols,rows]=c.grid,tiles=[];
 const axis=(l,h,step,count)=>[l,...Array.from({length:count+1},(_,i)=>(l+h-count*step)/2+i*step),h];
 const xs=axis(a,r,w,cols),zs=axis(n,t,d,rows);
 for(let j=0;j<zs.length-1;j++){
  for(let i=0;i<xs.length-1;){
   const module=c.modules.find(([x,y])=>x===i&&y===j);
   const span=module?module[2]:1,zone=module?module[3]:-2;
   tiles.push({rect:[xs[i],zs[j],xs[i+span],zs[j+1]],zone});i+=span;
  }
 }
 return tiles
}
function tileGridSVG(c,dark=false){
 return ceilingTiles(c).map(({rect:[l,t,r,b],zone})=>{
  const mm=n=>Math.round(n*1000),stroke=dark?'#978575':'#9e9388';
  let tile='<rect x="'+mm(l)+'" y="'+mm(t)+'" width="'+mm(r-l)+'" height="'+mm(b-t)+'" stroke="'+stroke+'" stroke-width="'+(dark?7:10)+'" fill="'+(zone===-1?(dark?'#786f61':'#d9d4ce'):'none')+'"/>';
  if(zone===-1)for(let i=0;i<4;i++)tile+='<path d="M'+mm(l+.058)+' '+mm(t+.078+i*.045)+'h480" stroke="'+(dark?'#e4d2b3':'#5e5853')+'" stroke-width="14"/>';
  return tile
 }).join('')
}

// 厨卫按模数生成可单独打印的排板图。尺寸以西、北完成面为起算线。
function modularSheet(){
 const list=ceilingScheme(false).filter(c=>c.grid);
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1270" viewBox="0 0 1500 1270" font-family="PingFang SC,Microsoft Yahei,sans-serif"><rect width="1500" height="1270" fill="#fbf9f3"/>';
 function text(x,y,t,size=19,col='#46372e',anchor='start',weight=400){
  svg+='<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+t+'</text>'
 }
 function line(x,y,u,v,col='#cabdae',w=1){svg+='<path d="M'+x+','+y+' L'+u+','+v+'" stroke="'+col+'" stroke-width="'+w+'" fill="none"/>'}
 text(58,64,'原木  /  厨卫集成吊顶',38,'#34281e','start',600);
 text(1440,60,'铝扣板排版与灯位建议   ·   上北下南   ·   mm',20,'#6a5848','end');
 line(58,101,1442,101);line(751,142,751,1160);
 list.forEach((c,i)=>{
  const bath=i===1,x=i?870:159,y=278,scale=i?.282:.172;
  const [l,n,r,t]=c.rect,px=v=>x+scale*(v-l)*1000,py=v=>y+scale*(v-n)*1000;
  const L=x-95,R=px(r),T=py(t);
  const f=v=>Math.round(v*10000)/10;
  const [w,d,cols,rows]=c.grid,xc=f((r-l-cols*w)/2),yc=f((t-n-rows*d)/2);
  text(L,163,bath?'02   卫生间':'01   厨房',29,'#634634','start',600);
  text(L,199,'暖白哑光   /   '+f(w)+' × '+f(d)+' 扣板     ·     下吊暂按 '+f(c.drop),20);
  line(x,y-20,R,y-20);line(x-32,y,x-32,T);
  for(const k of [x,R])line(k,y-27,k,y-14);
  for(const k of [y,T])line(x-39,k,x-25,k);
  text((x+R)/2,y-30,f(r-l)+'　北 ↑',19,'#735941','middle');
  text(x-41,(y+T)/2,f(t-n),18,'#735941','end');
  let lamp=0;
  for(const {rect:[a,b,u,v],zone} of ceilingTiles(c)){
   const X=px(a),Y=py(b),W=px(u)-X,H=py(v)-Y;
   svg+='<rect x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" fill="'+(zone>=0?'#f3c889':zone===-1?'#b5c5c0':'#f0ece3')+'" stroke="#8e8174" stroke-width="1.25"/>';
   if(zone>=0)text(X+W/2,Y+H/2+6,bath?'中央灯板':['备菜','灶前','水槽'][lamp++],17,'#60411f','middle',600);
   if(zone===-1)text(X+W/2,Y+H/2+6,'风暖换气预留',17,'#25473f','middle',600)
  }
  if(!bath){
   line(px(7.1),y,px(9.2),y,'#588183',6);line(x,py(.85),x,py(3.4),'#588183',6);
   text(x+70,T+25,'冰箱',16,'#466664','middle');text(x+260,T+25,'南 · 洗涤台',16,'#466664','middle');
   text(R+11,py(2.125)+4,'灶',16,'#466664');
  }else{
   line(R,py(4.32),R,py(6.03),'#588183',6);
   text(x+100,y-2+23,'坐便',16,'#466664','middle');text(R-91,y+21,'台盆',16,'#466664','middle');
   text(x+95,T+24,'洗衣机',16,'#466664','middle');text(R-81,T+24,'淋浴',16,'#466664','middle');
   text(R+11,py(5.18),'移门',16,'#466664');
  }
  const Y=T+72;
  text(L,Y,'东西收边各 '+xc+'　·　南北收边各 '+yc,21,'#7a4b2b','start',600);
  text(L,Y+37,bath?'灯板 1 块，风暖换气预留 1 处，均为 600 × 300。':'备菜、灶前、水槽各 1 块 600 × 300 灯板，另配柜底光。');
  text(L,Y+74,'模块中心从室内西、北完成面向东、向南量取',18,'#8c7563');
  let index=0;
  for(const {rect:[a,b,u,v],zone} of ceilingTiles(c))if(zone!==-2){
   const label=(bath?['照明','风暖']:['备菜','灶前','水槽'])[index];
   text(L,Y+109+index*30,label+'　向东 '+f((a+u)/2-l)+'　向南 '+f((b+v)/2-n),18);index++
  }
 });
 line(58,1188,1442,1188);
 text(58,1233,'设计试排  ·  两图比例不同。扣板与设备型号待确认，安装前复测墙面、龙骨、排烟排风、检修口及湿区防护条件。',19,'#785f4b');
 return svg+'</svg>'
}

// 吊顶相机另存，不改动原 32 个观察位置。
const lampPoses=[[24,"living",97,14,8.36,5.12,6.27,8.72,1.55],[13,"sw",104,19,3.06,6.82,1.4,9.7,1.52],[15,"ne",104,22,10.45,3.92,11.65,1.54,1.55],[16,"se",101,17,10.25,6.68,12.03,9.3,1.53],[3,"office",108,20,3.15,3.72,1.49,1.43,1.53],[6,"dining",90,15,5.97,4.91,4.85,1.55,1.54],[28,"kitchen",108,22,6.1,2.15,9.42,2.15,1.53],[7,"hall",89,9,4.3,5.37,10.51,5.04,1.56],[18,"bath",116,37,0.39,5.83,1.44,4.51,1.53],[4,"porch",101,14,9.3,12.19,4.37,11.66,1.55]];


// model.js
// 使用相机深度重建每个像素附近的表面，在墙角、柜缝和摆件底部生成接触阴影。
// WebGL 1 回退到原有光源、地面接触图和阴影贴图，不要求额外扩展。
function contactPass(T,renderer){
 if(!renderer.capabilities.isWebGL2)return null;
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),uniforms={
  image:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new T.Vector2()},
  projection:{value:new T.Vector2()},clipPlanes:{value:new T.Vector2()},radius:{value:.22}
 };
 const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 coord;
   uniform sampler2D image,depth;
   uniform vec2 projection,pixel,clipPlanes;
   uniform float radius;
   vec3 surface(vec2 uv){
    float d=texture2D(depth,uv).r;
    float z=clipPlanes.x*clipPlanes.y/(clipPlanes.y-d*(clipPlanes.y-clipPlanes.x));
    return vec3((2.*uv-1.)*projection*z,-z);
   }
   void main(){
    vec3 color=texture2D(image,coord).rgb;
    vec3 p=surface(coord);
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float occlusion=0.;
    if(-p.z<clipPlanes.y*.95){
     float phase=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
     vec2 delta=vec2(cos(phase),sin(phase));
     vec2 span=min(vec2(.13),radius/(-2.*p.z*projection));
     for(int i=0;i<16;i++){
      float t=(float(i)+.7)/16.;
      vec2 offset=floor(delta*(vec2(1.5)+t*t*span/pixel)+.5)*pixel;
      vec3 v=surface(coord+offset)-p;
      float l=max(length(v),.0001);
      occlusion+=max(0.,dot(v,n)/l-.045)*(1.-smoothstep(.02,radius,l));
      delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
     }
    }
    color*=1.-min(.54,occlusion*.106);
    gl_FragColor=vec4(color,1.);
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);scene.add(quad);
 return {
  draw(room,cam,top){
   renderer.getDrawingBufferSize(size);
   target.setSize(size.x,size.y);
   uniforms.pixel.value.set(1/size.x,1/size.y);
   uniforms.projection.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5]);
   uniforms.clipPlanes.value.set(cam.near,cam.far);uniforms.radius.value=top?.56:.29;
   renderer.setRenderTarget(target);renderer.render(room,cam);renderer.setRenderTarget(null);
   renderer.render(scene,camera)
  },
  dispose(){target.dispose();material.dispose();quad.geometry.dispose()}
 }
}
// 剖切模型与室内漫游共用这个场景。只有室内视角显示屋顶、上部墙体与灯具。
function createHouse(canvas,isB=false){
const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.055,95);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
const contacts=contactPass(T,renderer);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const high=new T.Group(),base=new T.Group(),garden=new T.Group(),ground=new T.Group();scene.add(base,high,garden,ground);
const sun=new T.DirectionalLight(0xffebcd,.73),ambient=new T.HemisphereLight(0xfffafa,0xf2e7d9,.93);
sun.position.set(1,7.9,22);sun.target.position.set(6.5,0,6);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:40});
const shadowSize=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?2048:4096);
sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.bias=-.00012;sun.shadow.normalBias=.006;
scene.add(ambient,sun,sun.target);
const plaster=0xf8f4ea, oak=0xd5aa7c, ash=0xeacba7,dark=0x805c41,metal=0x3a3531,white=0xfffaed,linen=0xe0cfb6,leather=0xae7c53;
const glass=new T.MeshPhongMaterial({color:0xcfe3e6,transparent:true,opacity:.13,shininess:85,depthWrite:false}),
light=new T.MeshBasicMaterial({color:0xffebbd}),steel=new T.MeshPhongMaterial({color:0xb6c0bd,shininess:75});
const pack=new Map(),cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,20),ball=new T.SphereGeometry(.5,18,12);
let group=base;
function add(geo,x,y,z,a,b,c,color,angle=0){
 if(!a||!b||!c)return;
 const mat=typeof color==='number'?(pack.get(color)||pack.set(color,new T.MeshPhongMaterial({color,specular:0x090807,shininess:16})).get(color)):color;
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(a,b,c);m.rotation.y=angle;
 m.castShadow=!mat.transparent && mat!==light && group!==garden && group!==ground;
 m.receiveShadow=true;group.add(m);return m;
}
function box(x,y,z,a,b,c,co,ang){return add(cube,x,y,z,a,b,c,co,ang)}
function round(x,y,z,a,b,c,co){return add(cyl,x,y,z,a,b,c,co)}
function oval(x,y,z,a,b,c,co){return add(ball,x,y,z,a,b,c,co)}
function block([x,z,r,s],low,top,co){return box((x+r)/2,(low+top)/2,(z+s)/2,r-x,top-low,s-z,co)}
function up(f){const g=group;group=high;f();group=g}
function leg(x,z,h,d,col){round(x,h/2,z,d,h,d,col)}
function soft(x,y,z,a,b,c,r,co){
 // 圆边坐垫与厚桌板在模型中保留实际外轮廓。
 const shape=new T.Shape(),w=a/2,l=c/2;
 shape.moveTo(-w+r,-l);shape.lineTo(w-r,-l);shape.quadraticCurveTo(w,-l,w,-l+r);
 shape.lineTo(w,l-r);shape.quadraticCurveTo(w,l,w-r,l);shape.lineTo(-w+r,l);
 shape.quadraticCurveTo(-w,l,-w,l-r);shape.lineTo(-w,-l+r);shape.quadraticCurveTo(-w,-l,-w+r,-l);
 const edge=Math.min(b*.17,.018),geo=new T.ExtrudeGeometry(shape,{depth:b-edge*2,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:edge,bevelThickness:edge,curveSegments:4});
 geo.rotateX(-Math.PI/2);geo.center();add(geo,x,y,z,1,1,1,co);
}
let seed=134;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
group=ground;
const tileMat=new T.MeshPhongMaterial({color:0xfafbff,specular:0x999383,shininess:70});
block([0,0,13.35,11],-.16,0,tileMat);block([3.475,11,9.875,12.8],-.16,0,0x555457);
for(let x=.25;x<13.35;x+=.8)block([x,0,x+.004,11],0,.002,0xcccfd0);
for(let z=.26;z<11;z+=.8)block([z>11?3.475:0,z,z>11?9.875:13.35,z+.004],0,.002,0xcccfd0);
group=base;
const cut=1.14;
for(const wall of walls){
 block(wall,0,cut,plaster);up(()=>block(wall,cut,H,plaster));
}
up(()=>{block([0,0,13.35,11],H,H+.15,white);block([3.47,11,9.88,12.8],H,H+.15,white)});
function bar(x,y,z,w,h,co=metal){box(x,y,z,w,h,.084,co)}
function frame(a,b,y1,y2,z,co=metal,pane=true){
 const w=b-a,h=y2-y1,m=(a+b)/2;
 for(const x of [a+.023,b-.023])bar(x,(y1+y2)/2,z,.046,h,co);
 for(const y of [y1+.023,y2-.023])bar(m,y,z,w,.046,co);
 if(pane)box(m,(y1+y2)/2,z,w-.075,h-.075,.012,glass)
}
// C1/C2 按表内宽度对中水电图洞口，洞口两侧墙体不偏移。
for(const [a,b,f] of windowsPlan){
 if(a===4.05)continue;
 const z=f+.125,y=f?sill:.90, x=(a+b)/2,w=f?2.4:2.12,l=x-w/2,r=x+w/2;
 block([a,f,b,f+.25],0,y,plaster);bar(x,y,z,w,.033,dark);
 up(()=>{
 block([a,f,b,f+.25],windowHead,H,plaster);
 frame(l,r,y,windowHead,z,metal,false);box(x,(y+windowHead)/2,z,w-.06,windowHead-y-.06,.014,glass);
 bar(x,f?2.39:2.29,z,w,.06);
 for(const s of f?[l+.62,r-.62]:[l+1.4941])bar(s,(y+windowHead)/2,z,.058,windowHead-y);
 if(f)for(const s of [l+.31,r-.31])bar(s,1,z,.62,.055);
 for(const m of f?[l+.54,r-.54]:[r-.55])bar(m,1.62,z+(f?-.058:.058),.028,.14,steel);
 });
}
// 北餐厅连窗门，左窗窗下 990。南门的实际通行口为中间两扇，模型打开以便穿行。
block([4.05,0,5.25,.25],0,.99,plaster);
const doorX=8.15, doorLeft=doorX-.75,doorRight=doorX+.75;
up(()=>{
 block([4.05,0,6.15,.25],doorHead,H,plaster);block([6.95,10.75,9.35,11],doorHead,H,plaster);
 const l=4.04,m=l+1.25,r=l+2.12;
 frame(l,m,2.3,3.17,.125);frame(m,r,2.3,3.17,.125);
 frame(l,m,.99,2.3,.125);bar(l+.62,1.645,.125,.055,1.31);frame(m,r,0,2.3,.125);
 bar(m+.1,1.08,.205,.03,.18,steel);
 for(const [a,b] of [[6.935,7.4],[7.4,8.9],[8.9,9.365]]){
  frame(a,b,2.3,3.17,10.875);if(a!==7.4)frame(a,b,0,2.3,10.875)
 }
});
for(const x of [doorLeft,doorRight]){
 const z=10.50;
 for(const s of [z-.35,z+.35])box(x,1.15,s,.076,2.3,.05,metal);
 for(const h of [.026,2.275])box(x,h,z,.076,.05,.75,metal);
 box(x,1.15,z,.012,2.2,.68,glass);box(x,1.08,z-.26,.17,.03,.038,dark);
}
for(const [l,r,z] of openings.slice(2)){
 up(()=>block([l,z,r,z+.25],2.35,H,plaster));
 const x=l<5?r-.03:l+.03;
 box(x,1.15,z+(z<5?-.35:.6),.054,2.3,.95,oak);
 for(const edge of [l,r])box(edge,1.15,z+.125,.055,2.3,.274,dark);
}
// 现场七级通长踏步，踏高、进深按占位尺寸绘制。顶级与门廊平。
block([0,0,13.35,11],-1.05,-.16,0xb9a690);block([3.475,11,9.875,12.80],-1.05,-.16,0x444346);
for(let i=0;i<7;i++){
 const z=12.80+i*.30;
 block([3.475,z,9.875,z+.30],-1.05,-.15*i-.018,0x444346);
 block([3.47,z,9.88,z+.316],-.15*i-.03,-.15*i,0x555457)
}
// 踏面长边与门槛同向，短接缝跟平台上的横向排砖对齐。
for(const x of basalt.joints){
 box(x,.001,11.9,.004,.002,1.8,0x888686);
 for(let i=0;i<7;i++)box(x,.001-.15*i,12.95+.30*i,.004,.002,.30,0x888686)
}
for(const z of basalt.rows)box(6.675,.001,z,6.4,.002,.005,0x93918f);
for(const x of [3.675,9.675]){
 box(x,.316,12.6,.53,.632,.53,0x302f31);box(x,.658,12.6,.57,.064,.57,0x383639);
 up(()=>{for(let i=0;i<4;i++)box(x,3.43+.052*i,12.6,.47+.045*i,.052,.47+.045*i,linen)})
}
up(()=>{
 box(6.675,3.74,12.6,6.59,.344,.45,0xe4d5be);
 box(6.675,3.966,12.65,6.99,.15,.88,plaster);
 box(6.675,4.76,11.45,7,.11,3.96,0x747577).rotation.x=.45;
 box(6.675,4.99,7.33,13.82,.18,8.40,0x747577).rotation.x=.32;
 for(let j=0;j<51;j++)round(3.23+j*.138,4.805,11.45,.096,3.96,.096,0x858682).rotation.x=Math.PI/2+.45;
});
group=garden;
// 远处的树丛与近处的草坪分开建模，台阶和门廊仍沿原尺寸。
const grove=[];
const turf=new T.MeshLambertMaterial({color:0xffffff});
const lawn=add(new T.PlaneGeometry(48,48),6.675,-1.051,6.7,1,1,1,turf);
lawn.rotation.x=-Math.PI/2;
// 窗外树冠由多束交错的枝叶组成，枝叶纹理由本地生成，保留叶片间隙。
function branchTexture(){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=512;
 const ctx=sheet.getContext('2d');
 function grow(x,y,a,len,level){
  const u=x+Math.cos(a)*len,v=y+Math.sin(a)*len;
  ctx.strokeStyle='#74604a';ctx.lineWidth=level*.95;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  if(level){
   for(let i=-1;i<=1;i++)grow(u,v,a+i*.52+(rnd()-.5)*.6,len*(.59+rnd()*.11),level-1);
  }else{
   for(let j=0;j<16;j++){
    ctx.fillStyle=['#63774d','#aec183','#8ba15c','#b5c290','#718855'][Math.floor(rnd()*5)];
    ctx.beginPath();ctx.ellipse(u+rnd()*46-23,v+rnd()*46-23,3+rnd()*4,2+rnd()*1.6,a+2*rnd()-1,0,Math.PI*2);ctx.fill()
   }
  }
 }
 grow(256,512,-Math.PI/2,148,5);
 const tex=new T.CanvasTexture(sheet);tex.anisotropy=2;return tex
}
const leavesMap=branchTexture(),branches=[0xabb7a1,0xdfe4db,0xfff9de].map(color=>new T.MeshLambertMaterial({
 map:leavesMap,color,alphaTest:.42,side:T.DoubleSide
}));
// 门廊外的树冠投影随建筑一并进入深度图，俯视时随庭院一起隐藏。
const shadeScreen=new T.MeshBasicMaterial({map:leavesMap,alphaTest:.48,colorWrite:false,depthWrite:false,side:T.DoubleSide});
for(const x of [2.2,5.9,8.6]){
 const canopy=add(new T.PlaneGeometry(5,4),x,5.42,15.5,1,1,1,shadeScreen);
 canopy.castShadow=true;canopy.rotation.z=x;
}
const bough=new T.PlaneGeometry(1,1);bough.translate(0,.5,0);
for(let i=0;i<48;i++){
 const x=rnd()*30-8,z=i%2?-2-rnd()*7:21+rnd()*9;
 const h=2.85+rnd()*2;grove.push([x,z,h]);
 add(new T.CylinderGeometry(.04,.115,h,9),x,h/2-1.05,z,1,1,1,0x846945);
 for(let q=0;q<10;q++){
  const a=q*2.4+i,stem=add(bough,x,h*(.48+q*.05)-1.06,z,2+rnd()*1.35,1.6+rnd()*1.55,1,branches[q%3],a);
  stem.rotation.order='YXZ';stem.rotation.z=(q-9)*.105;
 }
}
{
 const prevSeed=seed;
 const grass=document.createElement('canvas');grass.width=grass.height=1536;
 const c=grass.getContext('2d');
 c.translate(768,768);c.scale(32,32);c.translate(-6.675,-6.7);
 c.fillStyle='#808348';c.fillRect(-20,-20,60,56);
 function patch(x,z,rx,rz,from,to){
  c.save();c.translate(x,z);c.scale(rx,rz);
  const fade=c.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,from);fade.addColorStop(1,to);
  c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
 }
 for(let i=0;i<360;i++){
  patch(rnd()*42-15,rnd()*45-15,1+3*rnd(),.4+rnd()*2,i%2?'#303d20a0':'#c9ba6366','#8d883400');
 }
 for(const [x,z,h] of grove){
  patch(x,z,1.2,.78,'#211904ef','#21190400');
  patch(x+h*.56,z-h*.73,2.2,3.65,'#1a2713bf','#1a271300');
  // 树下散生灌木，叶丛使用独立交叉面，走动时能看到枝叶层次。
  for(let k=0;k<6;k++){
   const h=.6+.93*rnd(),w=h*(1.2+rnd());
   add(bough,x+3*rnd()-1.5,-1.06,z+rnd()-.5,w,h,1,branches[k%3],k*1.9);
  }
 }
 for(let k=0;k<4;k++){
  c.fillStyle=['#dae3a02e','#35320e4d','#b8985348','#181b133d'][k];
  for(let i=0;i<71000;i++)c.fillRect(44*rnd()-16,46*rnd()-16,.025+rnd()*.06,.014+rnd()*.032);
 }
 for(const x of [-5,18])for(let i=0;i<44;i++)add(bough,x+(rnd()-.5)*1.35,-1.06,3+i*.44,2.25,.9+rnd()*.70,1,branches[i%3],i*2.39);
 turf.map=new T.CanvasTexture(grass);turf.map.anisotropy=4;seed=prevSeed;
}
group=base;
// 地面是亮光砖。边带末端做挡光唇，光从唇后上返，射灯只打向立面。
const scheme=ceilingScheme(isB),[lounge,diningRoom]=scheme;
const strip=new T.MeshBasicMaterial({color:0xffedce}),lens=new T.MeshBasicMaterial({color:0xfff2cc});
function batten([x,z,r,s],y,width,t,mat){
 box((x+r)/2,y,(z+s)/2,Math.abs(r-x)||width,t,Math.abs(s-z)||width,mat)
}
function wire(x,z,to){
 round(x,H-.017,z,.095,.034,.095,metal);round(x,(H+to)/2,z,.007,H-to,.007,metal);
}
function indirectBand(c){
 const low=H-c.drop;
 for(const [k,rect,inner] of coveParts(c)){
  const index='wnes'.indexOf(k),out=index<2?-1:1,axis=index%2;
  const back=rect.slice();back[(index+2)%4]+=out*.096;
  block(back,low,H-.003,0xefece4);block(rect,low,low+.024,0xefece4);
  const move=n=>inner.map((v,i)=>v+(i%2===axis?out*n:0));
  batten(move(.009),low+.039,.018,.062,0xefece4);
  batten(move(.056),low+.031,.023,.009,strip);
 }
}
up(()=>{
 for(const c of scheme){
  const h=H-c.drop;
  indirectBand(c);
  if(c.id==='porch')block(c.rect,h,H-.004,0xf1eee7);
  if(c.grid){
   // 集成顶为哑白铝扣板，细缝靠板后衬底收暗，灯面与扣板齐平。
   block(c.rect,h+.014,H-.004,0x988d7f);
   for(const {rect:[x,z,u,v],zone} of ceilingTiles(c)){
    block([x+.0016,z+.0016,u-.0016,v-.0016],h,h+.014,zone===-2?0xeeeae3:0xddd7cb);
    if(zone>=0)block([x+.012,z+.012,u-.012,v-.012],h-.002,h,c.id==='bath'?light:lens);
    if(zone===-1){
     for(let j=0;j<8;j++)box((x+u)/2,h-.002,z+.066+.024*j,u-x-.111,.004,.009,0x877e72)
    }
   }
  }
  for(const [x,z] of c.spots||[]){
   round(x,h-.002,z,.094,.008,.094,0x805c41);round(x,h-.007,z,.081,.006,.081,metal);
   round(x,h-.011,z,.045,.003,.045,lens)
  }
  for(const line of c.lines||[]){
   const bottom=['ne','se'].includes(c.id)?H-.038:h;
   batten(line,bottom+.013,.064,.036,c.id==='porch'?metal:0xc4b8a7);
   batten(line,bottom-.007,.037,.005,c.id==='porch'?strip:lens);
  }
  if(c.id==='sw'){
   const [x,z,w]=c.pendant;
   wire(x,z,2.57);round(x,2.667,z,.104,.115,.104,dark);
   oval(x,2.50,z,w,.344,w,light);
   // 细竹骨沿纸面纬向收口。
   for(let i=-5;i<=5;i++){
    const r=(w/2)*Math.sqrt(1-(i*.17)**2);
    const o=add(new T.TorusGeometry(r,.0022,6,56),x,2.50+i*.029,z,1,1,1,0xdfbe92);o.rotation.x=Math.PI/2
   }
   box(1.85,.058,9.872,2.52,.014,.016,strip)
  }
  if(c.halo){
   const [x,z,rx,rz]=c.halo;
   round(x,3.836,z,rx*1.3,.128,rz*1.3,plaster);
   const o=add(new T.TorusGeometry(1,.026,8,96),x,3.773,z,rx*.93,rz*.93,.32,strip);o.rotation.x=Math.PI/2;
   for(const [y,m] of [[3.745,oak],[3.727,plaster]])add(new T.CylinderGeometry(.5,.5,1,96),x,y,z,rx*2,.020,rz*2,m);
  }
  for(const [x,z,w,y] of c.globes||[]){
   wire(x,z,y);round(x,y+w/2,z,.063,.068,.063,0xa67f52);oval(x,y,z,w,w,w,light)
  }
  if(c.id==='bath')box(1.67,.229,4.703,.58,.013,.012,strip);
 }
 box(8.195,.218,4.519,1.09,.014,.015,strip);
});
 // 客厅，沿西墙北端放独立茶柜。藏线盒用盖板表示。
function cabinet(rect,height,n,co,front=1,bottom=.085){
 const [a,b,r,s]=rect,x=front===1?r:a;
 block(rect,.025,bottom,dark);block(rect,bottom,height,co);
 for(let i=0;i<n;i++)box(x,(height+bottom)/2,b+(i+.5)*(s-b)/n,.018,height-bottom-.012,(s-b)/n-.009,co===white?plaster:ash)
}
function books(x,y,z,count){
 const pal=[0x644431,0xeee2d0,0xb78563,0xd1c1ae,0x716c5e,0xc0ad9c,0x9da398,0xeddcc4];
 for(let k=0;k<count;k++){
 const h=.18+rnd()*.115,w=.17+rnd()*.024,cz=z+.037*k,cover=pal[Math.floor(rnd()*pal.length)];
 box(x,y+h/2,cz,w-.005,h-.005,.028,0xf0e8d6);
 for(const sign of [-1,1])box(x,y+h/2,cz+sign*.015,w,h,.002,cover);
 box(x+w/2,y+h/2,cz,.007,h,.032,cover);
 for(const t of [.1,.76,.81])box(x+w/2+.0036,y+t*h,cz,.001,.003,.022,k%3?0xdac495:dark);
 }
}
function vessel(x,y,z,profile,material){
 const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),36);
 return add(geo,x,y,z,1,1,1,material)
}
function kettle(x,y,z){
 const clay=0x503a2b;
 vessel(x,y,z,[[0,0],[.058,0],[.059,.009],[.076,.019],[.094,.047],[.1,.082],[.096,.11],[.082,.131],[.061,.143],[.061,.15],[0,.15]],clay);
 vessel(x,y+.15,z,[[0,0],[.065,0],[.066,.006],[.051,.013],[0,.018]],dark);
 oval(x,y+.174,z,.028,.022,.028,clay);
 add(new T.TorusGeometry(.083,.009,8,32,Math.PI),x,y+.117,z,1,1.35,1,metal).rotation.y=1.28;
 for(const k of [-1,1])oval(x+k*.024,y+.117,z-k*.081,.025,.026,.018,dark);
 const curve=new T.CatmullRomCurve3([[.072,.075],[.105,.089],[.126,.126],[.145,.134]].map(([a,b])=>new T.Vector3(a,b,0)));
 add(new T.TubeGeometry(curve,16,.014,10,false),x,y,z,1,1,1,clay);
 oval(x+.145,y+.134,z,.004,.021,.021,0x241a17)
}
function teacup(x,y,z){
 vessel(x,y,z,[[0,0],[.026,0],[.027,.007],[.033,.013],[.041,.048],[.043,.069],[.039,.069],[.037,.049],[.027,.018],[0,.018]],white);
 round(x,y+.054,z,.075,.001,.075,0x85461b)
}
// 封闭底柜与顶柜之间只保留三列宽格，减少密集格口。
// 叶片沿主脉折起，垂挂处保留细茎。
function ivy(x,y,z,n,scale){
 const leaf=new T.BufferGeometry();
 leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,0, .15,-.15,-.34, .24,-.42,-.45, .22,-1,0, .24,-.42,.45, .15,-.15,.34, .35,-.42,0],3));
 leaf.setAttribute('uv',new T.Float32BufferAttribute([.5,1,.17,.85,0,.58,.5,0,1,.58,.83,.85,.5,.58],2));
 leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leaf.computeVertexNormals();
 for(let i=0;i<n;i++){
  const a=i*2.4,offset=i*.036*scale,size=(.109-.002*i)*scale;
  const ob=add(leaf,x+.009*Math.cos(a),y-offset,z+.015*Math.sin(a),size,size,size,[0x617a43,0x93a363,0x4a652c][i%3]);
  ob.material.side=T.DoubleSide;ob.rotation.x=.89*Math.sin(a);ob.rotation.y=.5*Math.cos(a)
 }
 round(x,y-n*.018*scale,z,.004,n*.036*scale,.004,0x4a652c)
}
cabinet(fit.books,.72,5,white);
up(()=>{
 ivy(4.01,2.177,7.71,13,.92);ivy(4.016,1.65,10.21,12,.87);
 block([3.7,7.41,3.725,10.55],.72,2.63,0xac8059);
 for(let j=0;j<4;j++)box(3.85,1.67,7.424+j*1.037,.30,1.90,.028,oak);
 for(let j=0;j<5;j++){
  box(3.85,3.179,7.724+j*.628,.30,1.128,.624,plaster);
  box(3.85,.73+j*.47,8.98,.30,.033,3.14,ash);
  if(j===2||j===4)box(3.965,.708+j*.47,8.98,.013,.008,3.1,light);
 }
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const z=7.52+j*1.037,y=.747+.47*i;
  if((i+j)%3===1){oval(3.847,y+.145,z+.433,.206,.278,.215,(i+j)%2?white:leather);round(3.847,y+.275,z+.433,.087,.111,.087,(i+j)%2?white:leather)}
  else {books(3.859,y,z+.04,9+i);for(let k=0;k<3;k++)box(3.851,y+.026+k*.049,z+.682,.195,.046,.29-k*.014,k===1?dark:plaster)}
 }
 box(3.825,1.56,6.9,.25,.038,.98,ash);box(3.90,1.53,6.9,.021,.018,.93,light);
 for(let i=0;i<4;i++)round(3.84,1.63,6.64+i*.17,.1,.1,.1,i%2?white:dark);
});
cabinet(fit.tea,.845,2,oak);block(fit.tea,.845,.88,0xe8dcd0);kettle(3.94,.88,6.99);
box(3.884,1.065,6.565,.28,.37,.23,plaster);box(4.03,1.08,6.565,.02,.22,.16,metal);
block([4.56,7.13,8.12,9.98],.003,.014,0xd8c7ad);
function pedestal(x,z,r,h,col){
 round(x,.031,z,r,.054,r,col);round(x,h/2,z,.074,h-.024,.074,col);round(x,h,z,r*1.27,.05,r*1.27,col)
}
// 按米制裁片建模。里外两面共用一圈缝口，收边的起伏、明暗和织纹随同一块布走。
const upholstery=(()=>{
 const pos=[],uv=[],rgb=[],indices=[];
 function patch(cols,rows,tone,fn){
  const color=new T.Color(tone),offset=pos.length/3;
  for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
   const [x,y,z,u,v,shade]=fn(col/cols,row/rows,col,row);
   pos.push(x,y,z);uv.push(u*1.8,v*1.8);rgb.push(color.r*shade,color.g*shade,color.b*shade);
   if(col&&row){
    const i=offset+row*(cols+1)+col;
    indices.push(i-cols-2,i-cols-1,i,i-cols-2,i,i-1);
   }
  }
 }
 // 圆角矩形周线。直边均匀布点，角部单独细分，避免大坐垫角上起棱。
 function edge(a,b,r,n){
  const rim=[];
  for(let q=0;q<4;q++){
   const sx=q===0||q===3?1:-1,sy=q<2?1:-1;
   const steps=q%2?n:Math.max(6,Math.round(n*b/a));
   for(let k=0;k<steps;k++){
    const t=k*2/steps-1;
    rim.push(q%2?[sx*t*(a-r),sy*b]:[sx*a,sy*t*(b-r)]);
   }
   for(let k=0;k<5;k++){
    const t=(q+k/5)*Math.PI/2;
    rim.push([sx*(a-r)+r*Math.cos(t),sy*(b-r)+r*Math.sin(t)]);
   }
  }
  return rim;
 }
 // 软包的面、包边和侧围。抱枕在四角减薄，中部鼓起，背垫、座垫沿受力边压缩。
 function pad(x,y,z,w,h,d,tone,kind,dir,phase,lean=0,roll=0,pillowOffset=null){
  const pillow=kind==='pillow',seat=kind==='seat',back=kind==='back',arm=kind==='arm';
  const horizontal=seat||kind==='rail';
  const a=(arm?w:d)/2,b=(horizontal?w:h)/2,c=(horizontal?h:arm?d:w)/2;
  const corners=pillow?.019:back?.051:seat?.059:.039;
  const rim=edge(a,b,Math.min(corners,a*.5,b*.5),pillow?32:back?26:seat?22:13);
  const bevel=Math.min(.044,c*.55,b*.42,a*.4),indent=Math.min(.32,bevel/Math.min(a,b));
  // 展开半径、软包厚度、缝口明暗。滚边约 2 mm，里侧有一道细窄压线。
  const profile=pillow?
    [...Array.from({length:20},(_,i)=>{
      const r=.95*(1-(1-i/20)**1.35);
      return [r,Math.sqrt(1-r**4.2),1];
    }),[.958,.32,.99],[.975,.147,.97],[.985,.049,.84],[.996,.024,1.03],[1,0,1]]:
    [[0,1,1],[.28,.998,1],[.55,.975,1],[1-indent,.92,1],[1-indent*.61,.866,1],[1-indent*.29,.777,1],[1-indent*.115,.673,.98],
     [1-indent*.086,.634,.86],[1-indent*.01,.607,1.02],[1+.0016/Math.min(a,b),.578,1.03],[1-indent*.003,.55,.95],
     [1-indent*.041,.532,.83],[1-indent*.014,.46,.98],[1,.26,1],[1,0,1]];
  const rings=profile.length-1;
  patch(rim.length,rings*2,tone,(t,s,i,j)=>{
   const [radius,depth,edgeTone]=profile[j>rings?2*rings-j:j];
   const [u0,v0]=rim[i%rim.length];
   const pu=u0/a,pv=v0/b;
   let u=u0*radius,v=v0*radius;
   const side=j<rings?1:-1;
   let thick=c*depth,shade=edgeTone;
   const wave=Math.sin(phase+pu*4.1+pv*2.5),stress=Math.sin(phase*2.3+pv*5.6-pu*2.1);
   const fold=(slope)=>Math.pow(Math.max(0,Math.cos(slope)),4);
   if(pillow){
    // 裁布角在填充后向外舒展，边缘褶皱由缝口向内逐渐消失。
    const tip=pu*pu*pv*pv,reach=radius**3;
    u+=reach*pu*(.026*tip-.013+.005*wave);
    v+=reach*pv*(.029*tip-.014+.006*stress);
    // 每条褶从最近的裁边斜向延伸。褶长、起点错开，枕心保留连续鼓面。
    const U=u/a,V=v/b;
    const wrinkle=(along,inward,seed)=>{
     const q=along+inward*(.21*Math.sin(4*along+seed)+.14*Math.sin(seed));
     const strength=.58+.42*Math.sin(7*q+seed);
     const l=.17+.25*strength;
     return Math.exp(-((inward/l)**2))*strength*(fold(17*q+seed+Math.sin(5*q))+.52*fold(29*q-1.7*seed));
    };
    const pinch=wrinkle(U,1-V,phase)+wrinkle(U,1+V,phase+2)+wrinkle(V,1-U,phase-3)+wrinkle(V,1+U,phase+.7);
    thick*=1-.165*(U*U+V*V)-.079*pinch+.025*Math.sin(3*U-2*V+phase);
    shade*=1-.088*pinch-.185*Math.max(0,-V)**4;
    v=Math.max(-b+.004,v);
   }else{
    const relaxed=back||seat;
    const edge=radius**7;
    const q=2*Math.PI*t+phase+.032*wave*(1-depth);
    const wrinkle=(fold(q*16+stress)+.43*fold(q*26+2*wave))*(.6+.4*stress);
    const folds=(relaxed?1:.17)*wrinkle*edge;
    thick+=(relaxed?.0042:.0018)*depth*wave*radius-.005*depth*folds;
    u+=pu*edge*(.0018*wave-.0028*folds);
    v+=pv*edge*(.002*stress-.0038*folds);
    shade*=1-.062*folds;
    if(seat){
     // 坐面后沿贴合靠背，下陷区和前端隆起保持连续。
     thick-=.009*depth*Math.exp(-5*((u/a)**2+(v/b+.25)**2));
     shade*=1-.22*Math.exp(-((v/b+.78)**2)*14)-.11*(u/a)**8;
     if(pillowOffset!==null)shade*=1-.29*Math.exp(-(((u-pillowOffset)/.215)**4+((v+.022)/.089)**2));
    }else shade*=1-.17*Math.max(0,-v/b)**3;
    if(back)shade*=1-.092*(u/a)**8;
   }
   const normal=side*thick;
   const dx=horizontal?v:arm?u:normal-lean*v;
   const dy=horizontal?normal:v-roll*u;
   const dz=arm?normal:u+roll*v;
   return [x+dir*dx,y+dy,z+dz,u+normal*.51+phase,v+normal*.63,shade];
  });
 }
 // 搭毯随扶手外侧下垂，折痕从内侧坐面连续绕过扶手，底端有错落的流苏。
 function throwOver(x,z,dir){
  const path=new T.CatmullRomCurve3([[-.03,.448,.757],[-.021,.464,.862],[-.008,.495,.936],[0,.598,.973],
   [.012,.63,1.02],[.014,.635,1.087],[.011,.573,1.127],[.004,.4,1.145],[-.01,.235,1.168],[-.038,.151,1.19]].map(a=>new T.Vector3(...a)));
  const folds=(u,v)=>{
   const w=u-.5,angle=2*Math.PI*((4.27+.18*Math.sin(5*v))*u+.197*Math.sin(v*3+u*5)+.069*Math.sin(v*6-u*11));
   const offset=Math.cos(angle)*.018+Math.sin(2*angle+.4)*.004;
   const p=path.getPoint(v),normal=path.getTangent(v);
   const shift=.017+offset;
   return [x+dir*(.142+p.x+w*(.465+.072*v)+.017*Math.sin(6*v+4*w)),p.y+normal.z*shift-.043*w+.016*Math.sin(10*u)*v*v,z+p.z-normal.y*shift-.023*w,
    u*1.7,v*2.4,(.92+.086*Math.cos(angle))*(Math.cos(u*Math.PI*24)>.9?1.12:1)];
  };
  patch(96,48,0xe1c6a4,folds);
  for(let i=0;i<34;i++){
   const [x0,y0,z0]=folds(i/33,1);
   patch(3,4,0xe2c298,(u,v)=>[x0+(u-.5)*.008+v*.012*Math.sin(i*3.7+v),y0-v*(.075+.016*Math.sin(i*1.54)),
    z0+v*(.017+.009*Math.cos(2*i))+.002*Math.sin(Math.PI*u),u*.012,v*.09,.85+.13*Math.sin(Math.PI*u)]);
  }
 }
 function sofa(x,z,len,depth,dir,count,tone){
  const study=count===2,seatTop=study?.477:.45,top=study?.875:.82;
  const arm=study?.132:.12,span=(len-2*arm)/count,seatHeight=study?.168:.174;
  const bottom=study?.143:.116,railTop=seatTop-seatHeight+.014;
  for(const s of [-1,1])for(const t of [-1,1]){
   const foot=add(new T.CylinderGeometry(.03,.019,bottom+.025,14),x+s*(depth*.5-.078),bottom*.5+.01,z+t*(len*.5-.077),1,1,1,study?ash:dark);
   foot.rotation.x=-.064*t;foot.rotation.z=.064*s;
  }
  pad(x,(railTop+bottom)/2,z,depth-.024,railTop-bottom,len-.022,tone,'rail',dir,.52);
  for(const j of [-1,1]){
   const h=study?.655:.616;
   pad(x,(bottom+h)/2,z+j*(len-arm)/2,depth,h-bottom,arm,tone,'arm',dir,j*3.8);
  }
  for(let k=0;k<count;k++){
   const offset=(k-(count-1)/2)*span,phase=k*2.2+dir*3.1+x;
   const seatTone=study?0xefdeca:0xf1ddc0;
   const pillowOffset=offset?Math.sign(offset)*(span/2-(study?.259:.268)):null;
   pad(x+dir*.062,seatTop-seatHeight/2,z+offset,depth-.134,seatHeight,span-.002,seatTone,'seat',dir,phase,0,0,pillowOffset);
   const height=top-railTop-.004*Math.sin(phase)**2;
   pad(x-dir*(depth/2-.035),railTop+.122,z+offset,.073,.274,span-.002,tone,'base',dir,phase);
   pad(x-dir*(depth/2-.154),railTop+height/2,z+offset,.215,height,span-.002,tone,'back',dir,phase,.17+.018*Math.cos(phase),.008*Math.sin(phase));
  }
  for(const j of [-1,1]){
   const size=study?.407:.398;
   const offset=j*(len/2-arm-(study?.259:.268))+.015*Math.cos(x+j*5.5);
   const front=study?-.008:-.026;
   const hue=j<0?0xc67a45:0xf0d6b6;
   pad(x+dir*front,seatTop+.173,z+offset,.207,size,size+.013,hue,'pillow',dir,x*2+j,.33+.042*Math.sin(z+j),j*.105+.046*Math.cos(x));
  }
  if(!study&&(!isB||dir<0))throwOver(x,z,dir);
 }
 function club(x,z,tone){
  // 连续包围的扇形靠背，内外绗缝沿扶手逐渐降低，在两端闭合。
  const radius=isB?.335:.352;
  round(x,.083,z,.448,.15,.448,dark);
  round(x,.156,z,.406,.027,.406,0x452c21);
  // 内衬覆盖座圈和坐垫间的空隙。
  round(x,.29,z,2*radius-.046,.206,2*radius-.046,tone);
  const band=(a,b)=>Math.pow(.5+.5*Math.cos(a*29+b*.28),4);
  patch(232,15,tone,(u,v)=>{
   const a=u*2*Math.PI,pleat=band(a,v),r=radius-.019*(2*v-1)**4-.009*pleat;
   return [x+Math.sin(a)*r,.154+.235*v,z-Math.cos(a)*r,a*radius,.235*v,(.78+.22*v)*(1-.18*pleat)];
  });
  // 由外沿跨过顶面回到座垫内侧，截面收口于端部。
  patch(180,30,tone,(u,v)=>{
   const a=(2*u-1)*1.96,t=Math.PI*v,cos=Math.cos(a),pleat=band(a,v);
   const cap=Math.sqrt(Math.max(0,1-Math.max(0,(Math.abs(a)-1.77)/.19)**2));
   const high=.498+.30*Math.pow(Math.cos((u-.5)*Math.PI),1.4);
   const r=radius-.046+(.048-.008*pleat)*Math.cos(t)*cap;
   const y=.324+(high-.324)*Math.pow(Math.sin(t),.82)-.006*pleat*Math.sin(t)-.061*(1-cap);
   return [x+r*Math.sin(a),y,z-r*cos,a*radius,v*.76,(.87+.13*Math.sin(t))*(1-.16*pleat)];
  });
  patch(80,20,0xf0dcc2,(u,v)=>{
   const a=u*2*Math.PI,t=v*Math.PI,r=Math.sin(t)**.56;
   const dx=(radius-.065)*r*Math.sin(a),dz=(radius-.089)*r*Math.cos(a);
   return [x+dx,.389+.066*Math.cos(t)+.008*r*r,z+.057+dz,dx,dz+.08*v,1-.14*r**6];
  });
  // 软圆枕从包扣向外放射出褶线。
  patch(120,30,0xf2d5b2,(u,v)=>{
   const t=v*Math.PI,a=u*2*Math.PI,r=Math.sin(t),fold=Math.pow(.5+.5*Math.cos(12*a+.4*r),5);
   const dx=.184*r*Math.cos(a),dy=.171*r*Math.sin(a);
   const dz=(.084-.041*Math.exp(-r*r*27)-.009*fold)*Math.cos(t)-dy*.33;
   return [x+dx,.603+dy,z-.118+dz,dx,dy,.98-.089*fold*r-.18*Math.exp(-r*r*33)];
  });
  oval(x,.603,z-.066,.035,.035,.023,0xd9b994);
 }
 function build(map){
  const geo=new T.BufferGeometry();
  for(const [key,buffer,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(buffer,size));
  geo.setIndex(indices);geo.computeVertexNormals();
  pos.length=uv.length=rgb.length=indices.length=0;
  const fabric=new T.MeshPhongMaterial({map,bumpMap:map,bumpScale:.00072,vertexColors:true,side:T.DoubleSide,shininess:7,specular:0x0e0b08});
  add(geo,0,0,0,1,1,1,fabric);
 }
 return {pad,sofa,club,build};
})();
function chair(x,z,sign){
 upholstery.pad(x,.429,z,.411,.062,.415,0xe0c49f,'seat',sign,x+z);
 for(const k of [-1,1]){
  leg(x+sign*.175,z+k*.166,.415,.037,oak);
  leg(x-sign*.18,z+k*.166,.748,.035,oak);
  box(x,.384,z+k*.166,.359,.046,.026,oak);
 }
 // 白蜡木背板朝两肩包拢，端点落在靠背两根立柱上。
 const first=group.children.length;
 soft(x-sign*.19,.724,z,.05,.112,.411,.019,oak);
 const geo=group.children[first].geometry,p=geo.attributes.position;
 for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+sign*(p.getZ(i)**2*.86-p.getY(i)*.12-.012));
 geo.computeVertexNormals();
}
// 2200 × 760 × 820，座高 450，扶手各 120。平面布置、通道及碰撞边界沿用原数据。
function roomSofa([l,n,r,s],dir){
 upholstery.sofa((l+r)/2,(n+s)/2,s-n,r-l,dir,3,0xe5ceb0);
}
const center=isB?6.395:5.725,deskLen=isB?2.6:2.4;
soft(center,.733,8.55,(isB?1.04:.85)-.0255,.075,deskLen-.0255,.102,oak);
for(const d of [-1,1])for(const k of [-1,1])leg(center+k*.142,8.55+d*(deskLen/2-.36),.70,.198,oak);
box(center,.774,9.15,.12,.008,.238,0xb68a61);round(center,.778,9.32,.046,.006,.046,dark);
kettle(center-.015,.772,8.22);teacup(center+.185,.772,8.26);
for(const h of [.773,.807])box(center-.145,h,8.825,.22,.003,.28,0x806b4d,.1);
box(center-.145,.79,8.825,.216,.031,.272,0xf4eddf,.1);
for(const h of [.781,.786,.796,.802])box(center-.132,h,8.96,.205,.0009,.002,0xcabda7,.1);
for(const [dz,len] of [[-.065,.092],[-.048,.05],[.078,.041]])box(center-.145+dz*.1,.809,8.825+dz,len,.001,.006,0xead8aa,.1);
// 胡桃木悬浮灯脊与一对高低不同的哑光黄铜弧环。间接光只朝上反射。
up(()=>{
 const span=lounge.rail[3]-lounge.rail[1];
 for(const z of [8.02,9.08])wire(center,z,1.929);
 box(center,1.929,8.55,.061,.065,span,dark);box(center,1.892,8.55,.042,.013,span-.03,light);
 for(const t of [-1,1])round(center,1.928,8.55+t*span/2,.065,.069,.065,0xb7995e);
 const ellipse=(x,y,z,rx,rz,c,r)=>{
 const mesh=new T.TorusGeometry(1,r,9,112);let o=add(mesh,x,y,z,rx,rz,.78,c);o.rotation.x=Math.PI/2
 };
 for(const [x,z,rx,rz,y] of lounge.rings){
   ellipse(x,y,z,rx,rz,y>3.67?0xb99d73:0x886748,.021);
   ellipse(x,y+.013,z,rx*.994,rz*.994,strip,.012);
   for(const a of [0,2*Math.PI/3,4*Math.PI/3])wire(x+rx*Math.cos(a),z+rz*Math.sin(a),y);
 }
});
if(isB){
 roomSofa(fit.sofa,1);roomSofa(fit.sofaB,-1);
 upholstery.club(6.395,6.766,0x95a08a);pedestal(7.41,7.065,.36,.418,dark);
 for(const x of [6.19,6.57]){round(x,.236,9.17,.245,.44,.245,dark);round(x,.449,9.17,.294,.068,.294,linen)}
}else{
 upholstery.club(7.57,7.27,0x909b82);
 chair(5.112,8.105,1);chair(5.112,8.99,1);round(5.91,.43,8.84,.33,.047,.33,ash);
 for(const x of [5.81,6.01])for(const z of [8.74,8.94])leg(x,z,.412,.038,oak);
roomSofa(fit.sofa,1);
 round(6.47,.024,7.35,.235,.039,.235,metal);leg(6.47,7.35,1.48,.019,metal);
 box(6.65,1.48,7.35,.36,.023,.024,metal);round(6.83,1.477,7.35,.16,.05,.16,metal);round(6.83,1.45,7.35,.147,.009,.147,light);
round(7.80,.365,8.55,.46,.041,.68,dark);
for(const [x,z] of [[7.80,8.315],[7.93,8.69],[7.67,8.69]])leg(x,z,.35,.058,dark);
box(7.81,.399,8.66,.182,.024,.221,0xf3e7d3,.16);
teacup(7.772,.386,8.42);
}
if(isB){
 round(5.12,.038,9.91,.25,.043,.25,metal);leg(5.12,9.91,1.456,.018,metal);round(5.12,1.461,9.91,.29,.206,.29,light)
}
for(const x of [9.302,9.498])for(const z of [6.71,7.64])leg(x,z,.184,.036,dark);
soft(9.40,.481,7.175,.273,.591,1.026,.038,dark);
for(const z of [6.916,7.434]){
 box(9.257,.485,z,.016,.538,.512,0x966c4b);
 round(9.232,.524,z+(z<7.175?.205:-.205),.028,.034,.028,0xb7995e);
}
for(let i=0;i<2;i++)box(9.406,.804+.033*i,7.404,.194,.033,.286,i?white:leather);
oval(9.394,.913,6.955,.161,.26,.161,white);round(9.394,1.038,6.955,.078,.10,.078,white);
up(()=>{
 // 局部矿物色墙漆、细踢脚及竖幅画，保留电视背后完整的原墙。
 box(9.547,1.87,8.55,.005,3.74,4.4,0xd1c0aa);
 box(9.538,.036,8.55,.016,.071,4.4,dark);
 box(9.523,1.64,7.175,.035,1.026,.744,dark);
 box(9.50,1.64,7.175,.015,.997,.714,0xf3e7d3);
 oval(9.487,1.813,7.254,.012,.451,.438,0xa25737);
 oval(9.477,1.514,7.084,.014,.473,.394,0x69765e);
 box(9.47,1.387,7.348,.009,.305,.072,metal);
 box(9.452,2.237,7.175,.187,.021,.036,0xb7995e);
 box(9.366,2.228,7.175,.045,.042,.397,0xb7995e);
 box(9.366,2.207,7.175,.036,.006,.386,light);
});
// 75 英寸 16:9 移动电视，带制动脚轮。支架仍能贴墙停放。
box(9.276,1.212,8.78,.061,.95,1.67,0x151719);box(9.241,1.212,8.78,.01,.932,1.651,0x222529);
for(const z of [8.421,9.139]){
 box(9.317,.65,z,.038,1.123,.047,metal);box(9.30,.088,z,.48,.034,.045,metal);
 for(const x of [9.105,9.495]){oval(x,.038,z,.075,.075,.049,metal);round(x,.077,z,.025,.035,.025,steel)}
}
box(9.31,.6,8.78,.03,.046,.77,metal);
soft(9.225,.503,8.78,.218,.027,.78,.035,dark);
// 北墙小柜，保留柜前 1.55 米横向通行。画幅用低饱和山形表示。
for(const x of [7.666,8.734])for(const z of [4.299,4.501])leg(x,z,.17,.041,dark);
block(fit.northCab,.17,.76,dark);
for(const x of [7.905,8.495])box(x,.46,4.553,.58,.54,.011,0x966c4b);
oval(8.56,.872,4.391,.138,.226,.138,white);round(8.56,.995,4.391,.063,.089,.063,white);
up(()=>{
 box(8.20,1.58,4.272,1.05,.66,.043,dark);box(8.2,1.58,4.298,1.015,.625,.012,plaster);
 box(8.2,1.58,4.307,.875,.471,.006,0xe8daca);
 for(let i=0;i<3;i++)for(let j=0;j<48;j++){
 const h=.215-.066*i+.041*Math.sin(j*.23+i*2)+.015*Math.sin(j*.63+3*i);
 box(7.777+j*.018,1.35+h*.5,4.315+i*.006,.019,h,.004,[0xcabca8,0xacac9e,0x7b8372][i])
 }
});
 // 餐厨，入口位于原 U 形台面之间。移门在模型中停在两侧，保留中间的通路。
const diningStart=base.children.length,diningTop=high.children.length;
soft(4.875,.738,2.225,.73,.045,1.33,.06,ash);
for(const x of [4.59,5.16])for(const z of [1.65,2.8])leg(x,z,.72,.055,oak);
for(const z of [1.91,2.54]){chair(4.314,z,1);chair(5.44,z,-1)}
oval(4.875,.795,2.225,.27,.08,.27,dark);for(let i=0;i<4;i++)oval(4.83+i%2*.085,.865,2.17+Math.floor(i/2)*.09,.083,.095,.083,0xcbb859);
up(()=>{
 wire(4.875,2.225,1.67);
 round(4.875,1.817,2.225,.083,.138,.083,dark);
 oval(4.875,1.663,2.225,diningRoom.pendant[2],.19,diningRoom.pendant[2],light);
 round(4.875,1.691,2.225,.525,.014,.525,0xb69363);
 box(3.743,1.65,2.225,.084,.31,.098,light);
});

for(const ob of [...base.children.slice(diningStart),...high.children.slice(diningTop)])if(ob.position.x>4)ob.position.x+=.225;
// 沿原 U 形边界内收踢脚和门板，台面按水槽尺寸留洞。
const quartz=0xe8e1d6;
for(const k of ['north','south','hob']){
 const [l,n,r,s]=fit[k],side=k==='hob',front=k==='north'?1:-1;
 const length=side?s-n:r-l,count=Math.round(length/.57),step=length/count;
 block([l+.045,n+.055,r-.045,s-.055],0,.093,0x877c6f);
 if(k==='south'){
  block([l,n+.02,r,s],.093,.712,0x9a8b79);
  for(const rect of [[l,n+.02,7.785,s],[8.555,n+.02,r,s],[7.785,n+.02,8.555,3.49],[7.785,3.87,8.555,s]])block(rect,.712,.84,0x9a8b79)
 }else block([l+(side?.02:0),n,r,s-(k==='north'?.02:0)],.093,.84,0x9a8b79);
 for(let j=0;j<count;j++){
  const mid=(j+.5)*step;
  function face(y,h,width,depth,co){
   if(side)box(l+.01,y,n+mid,depth,h,width,co);
   else box(l+mid,y,(front>0?s:n)-front*.01,width,h,depth,co)
  }
  face(.377,.555,step-.004,.02,plaster);
  face(.746,.16,step-.004,.02,plaster);
  for(const a of [.631,.802])face(a,.009,step*.42,.028,dark)
 }
 if(k!=='south')block(fit[k],.84,.87,quartz);
 else for(const rect of [[l,n,7.785,s],[8.555,n,r,s],[7.785,n,8.555,3.49],[7.785,3.87,8.555,s]])block(rect,.84,.87,quartz);
}
box(9.22,.883,2.125,.478,.035,.742,metal);
for(const z of [1.95,2.30]){
 round(9.2,.904,z,.208,.012,.208,0x171612);
 for(const r of [.04,.095])add(new T.TorusGeometry(r,.006,6,36),9.2,.919,z,1,1,1,steel).rotation.x=Math.PI/2;
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2;box(9.2+Math.cos(a)*.101,.933,z-Math.sin(a)*.101,.093,.03,.009,metal,a)
 }
 round(9.036,.915,z,.046,.028,.046,steel);
 box(9.036,.93,z,.005,.002,.032,metal)
}
// 水槽按原中心和外沿尺寸建内壁、翻边及排水孔。
for(const k of [-1,1]){
 box(8.17+k*.398,.873,3.68,.034,.01,.43,steel);
 box(8.17,.873,3.68+k*.201,.762,.01,.028,steel);
 box(8.17+k*.381,.796,3.68,.006,.158,.38,steel);
 box(8.17,.796,3.68+k*.187,.765,.158,.006,steel);
}
box(8.17,.722,3.68,.764,.011,.375,0x767472);
round(8.17,.73,3.68,.081,.006,.081,steel);round(8.17,.734,3.68,.047,.003,.047,metal);
const tapPath=new T.CatmullRomCurve3([[.87,3.94],[1.096,3.94],[1.16,3.919],[1.18,3.836],[1.153,3.747],[1.092,3.732]].map(([y,z])=>new T.Vector3(0,y,z)));
add(new T.TubeGeometry(tapPath,30,.014,12,false),8.16,0,0,1,1,1,steel);
round(8.16,.919,3.94,.044,.098,.044,steel);round(8.16,1.092,3.732,.038,.04,.038,steel);
box(8.21,.94,3.94,.085,.013,.014,steel);
up(()=>{
 for(let i=0;i<5;i++)box(9.386,2.05,.626+.75*i,.327,1.127,.741,oak);
 box(9.295,1.491,2.125,.51,.108,.89,metal);
 box(9.15,1.5,2.125,.035,.025,3.61,light);
 for(const z of [.55,3.7]){
 box(6.507,1.71,z,.03,1.8,.6,dark);
 for(const a of [-.285,.285])box(6.37,1.715,z+a,.32,1.81,.03,oak);
 for(let i=0;i<4;i++){
 const y=.876+i*.57;box(6.37,y,z,.312,.033,.593,ash);box(6.25,y-.02,z,.02,.009,.549,light);
 if(i===0)for(const n of [-.14,-.025,.09]){round(6.38,y+.128,z+n,.093,.221,.093,0x494434);round(6.38,y+.276,z+n,.036,.085,.036,0x494434)}
 if(i===1)for(const n of [-.17,-.04,.09,.196]){round(6.39,y+.49,z+n,.013,.173,.013,steel);oval(6.39,y+.379,z+n,.088,.128,.088,glass)}
 }
 box(6.21,1.73,z,.015,1.70,.557,glass);
 }
 box(6.57,2.687,2.125,.15,.062,3.75,metal);
 for(const z of [.62,3.63])for(const x of [6.554,6.598]){
 box(x,1.33,z,.015,2.64,.657,glass);
 for(const side of [-.316,.316])box(x,1.33,z+side,.032,2.64,.028,metal);
 }
});
for(const k of ['wine1','wine2'])cabinet(fit[k],.87,1,white,-1);
// 西北书房。窗在北，桌子沿西墙，坐下左手是主机，右手是台灯。
soft(.625,.727,1.895,.736,.047,2.442,.023,oak);
for(const z of [.895,2.912]){
 cabinet([.27,z-.193,.954,z+.193],.70,1,oak);
 for(let i=0;i<3;i++){
  box(.973,.192+i*.203,z,.022,.198,.371,ash);
  box(.987,.241+i*.203,z,.008,.011,.124,dark)
 }
}
// 显示器、支架和一张山水壁纸
soft(.561,1.151,1.89,.048,.383,.835,.015,metal);
box(.587,1.151,1.89,.012,.359,.813,0x8d7771);
for(let i=0;i<6;i++)box(.594,1.312-.034*i,1.89,.003,.035,.81,[0x6a6467,0x887373,0xa08276,0xbc8d7b,0xd7a079,0xe9b787][i]);
oval(.598,1.16,1.782,.004,.042,.042,0xffd296);
for(let i=0;i<4;i++)for(let j=0;j<55;j++){
 let h=.172-.037*i+.016*Math.sin(j*.272+2*i)+.015*Math.sin(j*.13+i)+.003*Math.sin(j*1.5);
 box(.601+i*.0016,.973+h/2,1.496+j*.0146,.002,h,.0154,[0x795f58,0x574843,0x423c3e,0x25262b][i])
}
round(.53,.87,1.89,.032,.223,.032,metal);soft(.536,.764,1.89,.193,.017,.298,.021,metal);
soft(.828,.757,1.875,.293,.006,.774,.029,0x997258);
soft(.844,.771,1.917,.146,.021,.394,.014,metal);
for(let i=0;i<6;i++)for(let j=0;j<16;j++){
 if(i===5&&j>2&&j<10)continue;
 box(.792+.021*i,.789,2.096-j*.0231,.018,.015,i===5&&j===10?.174:.020,(i===0||j===0)?0x53504f:0x242529)
}
oval(.846,.782,1.602,.114,.044,.068,0x2a2929);oval(.83,.803,1.602,.024,.006,.005,steel);
// 黑色网孔主机，琥珀色风扇
soft(.595,.998,2.855,.446,.498,.229,.022,metal);
box(.822,1.01,2.855,.01,.425,.202,0x212124);
for(const y of [.908,1.097]){
 oval(.829,y,2.855,.01,.155,.155,0x825033);
 oval(.834,y,2.855,.013,.138,.138,0x261e1b);
 for(let i=0;i<7;i++){
  const a=i*2*Math.PI/7;let b=oval(.84,y+.036*Math.cos(a),2.855+.036*Math.sin(a),.008,.06,.021,0x5c3e28);b.rotation.x=a+.41
 }
}
for(let j=0;j<29;j++)box(.844,1.01,2.759+j*.0068,.003,.425,.003,0x222223);
box(.603,1,2.733,.37,.411,.009,0x201e20);
for(const z of [1.366,2.444]){
 soft(.527,.879,z,.15,.247,.14,.017,0x353231);
 for(const y of [.846,.95]){
 let d=y<.9?.099:.038;oval(.603,y,z,.025,d,d,0x111111);oval(.609,y,z,.021,d*.68,d*.68,0x4e4843);oval(.615,y,z,.015,d*.39,d*.39,metal)
 }
}
round(.556,.762,1.06,.188,.019,.188,metal);round(.556,1.00,1.06,.012,.49,.012,metal);
round(.556,1.24,1.06,.204,.046,.204,metal);round(.556,1.215,1.06,.187,.005,.187,light);
round(.762,.807,1.12,.074,.112,.074,0xe8e1d2);
for(let j=0;j<4;j++)round(.749+j*.008,.887,1.11+j*.008,.006,.138,.006,dark).rotation.x=.07*j;
block([.86,1.25,2.06,2.611],.004,.011,glass);
// 人体工学椅的弧形靠背、网布、扶手、椅脚与滚轮
round(1.39,.263,1.922,.055,.408,.055,metal);soft(1.39,.453,1.922,.487,.099,.501,.088,0x2a292b);
for(let i=0;i<5;i++){
 const a=i*2*Math.PI/5;box(1.39+.155*Math.cos(a),.102,1.922-.155*Math.sin(a),.315,.033,.04,metal,a);
 for(let j of [-1,1])oval(1.39+.306*Math.cos(a),.054,1.922-.306*Math.sin(a)+j*.019,.086,.086,.031,metal)
}
for(let j=0;j<22;j++){
 const t=j/21,y=.50+t*.746,x=1.623+.061*t-.056*Math.sin(t*5.16),w=.424-.075*Math.sin(t*3.11);
 for(const sign of [-1,1])oval(x,y,1.922+sign*w/2,.042,.059,.032,0x252628);
 for(let k=0;k<3;k++)box(x,y+.012*k,1.922,.014,.009,w,0x484744)
}
for(const sign of [-1,1]){
 // 扶手收低至 680，推进桌底时避开桌板。
 round(1.419,.528,1.922+sign*.26,.035,.25,.035,metal);
 soft(1.39,.6605,1.922+sign*.26,.249,.039,.074,.032,0x242425);
}
soft(1.739,1.276,1.922,.048,.057,.481,.023,metal);
soft(1.65,.586,1.922,.086,.156,.397,.04,metal);
const studyDoors=[];
up(()=>{
 box(.27,1.19,1.895,.036,.88,2.45,0xb49d86);
 box(.312,.777,1.895,.028,.016,2.41,light);
 box(.419,1.663,1.895,.338,.042,2.45,oak);
 // 层板前沿为 x=588，出光轴后退 39。挡光条不伸进上柜门扇范围。
 batten(scheme.find(c=>c.id==='office').task,1.637,.021,.012,light);
 box(.581,1.631,1.895,.014,.022,2.45,oak);
 box(.288,1.862,1.895,.073,.379,2.45,0x966c4b);
 for(const z of [.686,3.103])box(.42,1.86275,z,.35,.3575,.03,oak);
 for(const s of [.814,1.245,2.265])books(.45,1.685,s,7);
 for(let i=0;i<3;i++)box(.438,1.707+i*.042,1.717,.161,.038,.263,i===1?leather:white);
 const {depth,bottom,top:doorTop,runs}=studyUpper;
 const [wall,start,,deskEnd]=fit.desk, end=fit.files[3],face=wall+depth/1000;
 const soffit=H-scheme.find(c=>c.id==='office').drop;
 const thick=.018,inside=face-wall-thick,h=(doorTop-bottom)/1000,mid=(doorTop+bottom)/2000;
 // 50 毫米顶封，门板上方留 3 毫米阴缝。中间顶面不装灯。
 block([wall,start,face-.004,end],doorTop/1000+.003,soffit,plaster);
 block([wall,start,face-.012,end],doorTop/1000-.002,doorTop/1000+.004,oak);
 for(const [index,{pitch,count,width}] of runs.entries()){
  const from=index===0?start:deskEnd, span=pitch*count/1000,center=from+span/2;
  box(wall+.009,mid,center,.018,h,span,ash);
  for(let i=0;i<=count;i++){
   const z=from+pitch*i/1000;
   box(wall+inside/2,mid,z+(i===0?.009:i===count?-.009:0),inside,h,.018,oak);
   if(i===count)break;
   const hinge=z+(pitch+width)/2000;
   const leaf=box(face-thick/2,mid,z+pitch/2000,thick,h,width/1000,plaster);
   studyDoors.push({leaf,face,hinge});
   if(index===1)box(face-thick/2,1.878,z+pitch/2000,thick,.317,width/1000,plaster);
  }
  for(const y of [bottom/1000+.009,2.465,2.895,3.325,doorTop/1000-.009]){
   box(wall+inside/2,y,center,inside,thick,span,oak)
  }
 }
 box(.549,2.022,1.895,.021,.012,2.40,light);
 for(let i=0;i<3;i++){
  box(.449,1.723+i*.084,2.021,.156-i*.019,.067,.167-i*.025,ash);
  box(.449,1.765+i*.084,2.021,.206-i*.022,.023,.216-i*.022,dark)
 }
 round(.449,1.978,2.021,.009,.089,.009,dark);
 round(.465,1.754,2.812,.159,.143,.159,0xceb486);
 for(let j=0;j<25;j++){
  let a=j*2.4,h=.09+.038*Math.cos(a);
  const leaf=oval(.492+.097*Math.cos(a),1.854+.061*Math.sin(3*a),2.803+.103*Math.sin(a),.091,.043,h,j%2?0x637235:0x788b45);leaf.rotation.y=a;
 }
 ivy(.617,1.864,2.814,14,1);
 for(const pos of [.525,2.837])for(let j=0;j<9;j++){
  round(pos+j*.043,1.858,.397+.042*(j%2),.079,3.67,.096,0xc6b69f);
  round(pos+j*.043+.09*(pos>2?-1:1),1.833,.31+.038*(j%2),.075,3.62,.073,0xf5f0e6)
 }
 box(1.85,.896,.253,2.178,.028,.086,oak);
});

// 敞廊西边柜脚内收，正面朝东。窗前坐凳低于南窗台。
cabinet(fit.shoes,.851,3,oak,1,.137);block(fit.shoes,.851,.87,ash);
box(4.13,.128,11.68,.011,.011,1.165,light);round(4,.879,11.89,.173,.019,.173,dark);
block(fit.bench,.377,.42,oak);for(const x of [4.52,5.49])box(x,.19,11.18,.048,.38,.352,oak);
// 陶盆、枝叶与低柜。门厅的两盆植物靠门垛和柱边，留出门扇及踏步通路。
function plant(x,y,z,r,h){
 round(x,y+r*.68,z,2*r,r*1.36,2*r,0xd3b99e);round(x,y+r*1.36,z,2*r+.014,.036,2*r+.014,0xc7ac92);
 round(x,y+r*1.38,z,1.83*r,.022,1.83*r,0x574634);
 for(let n=0;n<7;n++){
 const a=n*2.39,b=h*(.55+.45*rnd()),leaves=[0x4e6643,0x70815a,0x96a36d];
 round(x,y+b/2,z,.009,b,.009,0x625335).rotation.z=.042*Math.sin(a);
 for(let j=0;j<5;j++){
 const s=a+j*1.81;
 const ob=oval(x+Math.sin(s)*r*.91,y+b-j*.087*h,z+Math.cos(s)*r*.91,r*.586,r*.314,r*1.64,leaves[(n+j)%3]);
 ob.rotation.y=s;ob.rotation.x=-.28-.49*rnd();
 }
 }
}
plant(6.589,0,11.303,.164,1.43);plant(9.24,0,12.093,.19,1.064);plant(4.014,.871,11.333,.088,.381);
// 北窗下柜只做在 C6 的固定窗范围，右侧留出北门。
cabinet(fit.lowWest,.749,4,oak);
box(3.848,.758,2.18,.29,.023,2.135,0xf2ebde);
block(fit.lowNorth,.112,.761,oak);
for(let i=0;i<3;i++)box(4.223+.397*i,.44,.578,.391,.63,.023,plaster);
for(const x of [4.095,5.145])for(const z of [.301,.522])leg(x,z,.14,.038,dark);
box(4.62,.772,.419,1.214,.034,.348,ash);
plant(4.28,.79,.413,.064,.29);plant(3.835,.77,1.45,.063,.332);
for(const z of [2.51,2.71,2.855]){round(3.855,.859,z,.106,.175,.106,z<2.6?dark:white);round(3.855,.951,z,.119,.016,.119,oak)}
// 过道端景与其前方的洗画灯。平滑仿山形绘画，避开卧室的四个门洞。
function print(x,z,w,h,y,dir,col,second){
 box(x,y,z,.037,h,w,dark); box(x+.024*dir,y,z,.023,h-.038,w-.038,0xf7efdd);
 if(x<9||x>10&&x<11.5)oval(x+.04*dir,y+.157*h,z+.138*w,.009,w*.24,w*.24,0xca8054);
 else {
 for(let k=-1;k<2;k++)oval(x+dir*(.041+.005*k),y+h*(.12+k*.054),z+w*(.18*k),.009,h*(.312+.061*k),w*.196,[0xd1bb90,0xebd9bf,col][k+1])
 }
 if(x>11.5)return;for(let j=0;j<57;j++){
 const t=j/56;
 for(let n=0;n<2;n++){
 const wave=(.321-.13*n+.069*Math.sin(5*t+n*3.4)+.048*Math.cos(11*t+n)) * h;
 box(x+(.045+.006*n)*dir,y-h*.389+wave/2,z+(t-.5)*.8*w,.007,wave,.016*w,n?col:second)
 }
 }
}
up(()=>{
 box(10.992,1.905,5.174,.014,3.803,1.842,0xc1b399);
 print(10.965,5.175,1.18,1.43,1.618,-1,0x435b50,0x90a48d);
 box(10.837,2.46,5.175,.232,.023,.047,dark);box(10.73,2.46,5.175,.045,.04,.63,0xba9763);box(10.73,2.435,5.175,.034,.012,.597,light);
 // 东北段的陶色和北墙柜形成衬景，留门套与踢脚的收口。
 box(8.2,1.87,4.254,2.493,3.74,.007,0xd7c9b4);
 for(const x of [7.258,9.142]){box(x,1.69,4.293,.051,.493,.085,dark);round(x,1.72,4.36,.067,.37,.067,light)}
 print(3.723,1.682,.596,.697,1.585,1,0x78644c,0xb6a282)
});
// 书房东墙预留入门回转区。小茶几错开办公椅后退路线。
upholstery.sofa(3.065,1.65,1.48,.74,-1,2,0xa8ad8e);
const [teaW,teaN,teaE,teaS]=fit.studyTea,teaX=(teaW+teaE)/2,teaZ=(teaN+teaS)/2;
pedestal(teaX,teaZ,(teaE-teaW)/1.27,.415,dark);
teacup(teaX,.44,teaZ);
up(()=>print(3.426,1.65,.884,.848,1.694,-1,0x646953,0xb7ad85));
plant(3.136,0,.63,.102,.923);
// 三间卧室，东侧两间的衣柜沿原有凹位布置。西南窗下榻面压低至 420。
for(const [x,z,d,w,col] of [[1.345,8.32,1,1.50,0xacb19a],[12.03,1.775,-1,1.50,0x889d9b],[12.03,9,-1,1.60,0xc69478]]){
 const head=x-d*1.044;
 soft(x,.18,z,2.055,.302,w-.025,.053,oak);soft(x,.406,z,1.969,.215,w-.041,.065,white);
 soft(head,.655,z,.081,1.3,w+.715,.033,dark);
 soft(head+d*.049,.828,z,.065,.91,w+.066,.021,0xcab299);
 soft(x+d*.244,.545,z,1.452,.163,w+.015,.057,0xecdfcb);
 soft(x+d*.636,.626,z,.423,.051,w+.067,.023,col);
 for(const sign of [-1,1]){
  soft(x-d*.698,.605,z+sign*w/4,.421,.182,w*.435,.072,white);
  // 三间卧室的靠枕由后面的精细软包网格提供，避免球形占位穿透布面。
  const u=head+d*.262,v=z+sign*(w/2+.203);
  soft(u,.359,v,.417,.235,.345,.034,oak);
  box(u+d*.208,.36,v,.014,.167,.316,ash);if(z===9&&sign===-1)continue;
  round(u,.54,v,.101,.14,.101,dark);
  oval(u,.694,v,.19,.219,.19,light);
 }
 up(()=>{
  print(head+d*.025,z,1.04,.716,1.988,d,col,0xb3a081);
  box(head+d*.005,1.31,z,.032,.019,w+.692,light);
 });
}
for(const [l,b,r,s,sign] of [[.25,6.35,2.35,6.9,1],[11.25,4.45,13.10,5.05,-1],[11.25,5.3,13.10,5.9,1]]){
 block([l,b,r,s],0,1,oak);
 up(()=>{
 block([l,b,r,s],1,3.72,oak);
 const z=sign===1?s:b;
 // 东侧 L 柜在转角扣出 600 柜深和 50 封板，明面 1200 分为两组双扇，避免门被回折柜挡住。
 const span=l>10?1.20:r-l,door=span/4;
 for(let j=0;j<4;j++){
  const x=l+(j+.5)*door;
  for(const [a,h] of [[1.217,2.318],[3.054,1.34]])box(x,a,z+sign*.014,door-.006,h,.026,plaster);
  box(x+(j%2?-1:1)*(door*.5-.041),1.204,z+sign*.042,.014,.343,.03,0x8e6b44)
 }
 if(l>10)box(12.475,1.89,z+sign*.014,.05,3.66,.027,ash);
 });
 if(l>10){
  // 端格朝西。端头留 430 开格，后段 550 做可挂外套的侧柜，余量 50 用于转角。
  const start=sign===1?5.90:3.42;
  const end=start+(sign===1?.815:.215),back=start+(sign===1?.325:.705);
  block([12.53,start,13.1,start+1.03],.08,3.72,oak);
  for(const [y,h] of [[1.225,2.29],[3.045,1.335]])box(12.51,y,back,.026,h,.544,plaster);
  box(12.49,1.2,back+sign*.221,.022,.321,.018,0x936934);
  box(12.51,3.045,end,.026,1.335,.424,plaster);
  box(12.51,2.06,end,.026,.617,.424,plaster);
  box(12.516,1.314,end,.019,.833,.404,sign<0?0x879b94:0xc09a88);
  for(const h of [.875,1.744])box(12.49,h,end,.073,.027,.427,ash);
  box(12.478,1.722,end,.017,.012,.396,strip);
  for(const dz of [-.208,.208])box(12.49,1.31,end+dz,.069,.866,.015,oak);
  for(let j=0;j<(sign>0?3:2);j++){
   const step=.786/(sign>0?3:2);
   box(12.508,.078+step*(j+.5),end,.03,step-.006,.423,ash);
   box(12.488,.057+step*(j+1),end,.013,.013,.243,dark)
  }
  oval(12.465,1.004,end,.089,.227,.108,white);
  round(12.464,1.121,end,.042,.06,.041,white)
 }
}
block(fit.nook,.046,.342,oak);
for(let j=0;j<4;j++){
 const x=.8225+.685*j;
 box(x,.198,9.874,.673,.262,.024,ash);box(x,.289,9.855,.117,.014,.021,dark);
 soft(x,.381,10.27,.662,.075,.735,.022,0xd8c7ad);
}
for(const x of [.978,1.342])oval(x,.561,10.477,.431,.383,.222,x<1?linen:0x879379).rotation.x=.35;
round(2.515,.453,10.202,.373,.059,.373,dark);round(2.515,.525,10.202,.086,.095,.086,white);
for(const z of [1.28,9.214]){
 const dz=z<4?0:.57;
 soft(10.021,.739,z+dz,.401,.052,1.14,.036,oak);
 for(const k of [-1,1])box(10.018,.365,z+dz+.514*k,.37,.73,.032,ash);
 round(10.5,.223,z+dz,.319,.412,.319,oak);round(10.5,.437,z+dz,.354,.098,.354,linen);
 up(()=>print(9.828,z+dz,.57,.72,1.421,1,0x686f5c,0xc5b38a));
}
// 门沿原图西端虚线。北扇停在固定轨，南扇仅沿南北移动，实时可合拢。
const bathLeaf=[];
function partition(x,z,slide){
 const addLeaf=ob=>{if(slide)bathLeaf.push(ob);return ob};
 for(const y of [.046,2.36])addLeaf(box(x,y,z,.047,.054,.943,0x534e43));
 for(const n of [-1,1])addLeaf(box(x,1.204,z+n*.454,.05,2.32,.036,0x534e43));
 addLeaf(box(x,1.201,z,.019,2.27,.874,0xb9c0b8));
 for(let j=0;j<36;j++)addLeaf(box(x+.011,1.2,z-.427+j*.0244,.007,2.246,.004,0xd0d4c9));
 if(slide)for(const sign of [-1,1])addLeaf(box(x+sign*.045,1.11,z+.374,.042,.32,.029,dark));
}
partition(2.04,4.72,false);partition(2.102,4.74,true);
up(()=>{
 box(2.065,2.415,5.175,.145,.072,1.85,metal);
 box(2.065,3.177,5.175,.116,1.45,1.85,0xc4cac0);
 for(const z of [4.27,6.08])box(2.065,1.20,z,.123,2.4,.04,metal);
 box(.256,1.82,5.172,.01,3.64,1.842,0xb1b4a5);
 for(let j=0;j<14;j++)box(.264,1.82,4.277+.135*j,.005,3.64,.004,0xe7e7df);

});
// 原北墙坐便与台盆位置不变。
soft(.739,.227,4.521,.323,.392,.437,.097,white);oval(.739,.343,4.645,.393,.259,.56,white);
oval(.739,.452,4.64,.398,.046,.562,0xf8f9f5);soft(.739,.549,4.351,.382,.607,.171,.057,white);
round(.739,.861,4.344,.067,.011,.067,steel);
block(fit.basin,.226,.78,oak);box(1.675,.792,4.488,.688,.053,.481,white);
for(const h of [.37,.637])box(1.675,h,4.724,.644,.249,.021,ash);
const bowl=new T.LatheGeometry([[.001,0],[.64,0],[.85,.017],[.962,.062],[1,.111],[.997,.12],[.955,.12],[.882,.079],[.704,.038],[.32,.019],[.001,.019]].map(([a,b])=>new T.Vector2(a,b)),60);
add(bowl,1.675,.818,4.523,.251,1,.159,0xf8f9f9);
round(1.675,.839,4.523,.047,.003,.047,steel);round(1.675,.931,4.323,.034,.23,.034,steel);
box(1.675,1.044,4.401,.034,.027,.17,steel);box(1.675,1.561,4.274,.638,.97,.041,steel);
for(const x of [1.351,1.998])box(x,1.557,4.307,.02,.93,.027,light);
// 面向南墙时洗衣机在右手西端，淋浴在左手东端。
soft(.67,.441,5.83,.564,.85,.49,.023,plaster);
for(const [w,z,c] of [[.426,5.55,metal],[.364,5.537,steel],[.294,5.517,0x404748]])round(.67,.413,z,w,.025,w,c).rotation.x=Math.PI/2;
box(.67,.743,5.552,.465,.086,.028,0x9e9d95);
box(.67,.897,5.816,.66,.041,.566,oak);
round(1.565,1.581,6.03,.035,1.47,.035,steel);box(1.565,2.302,5.878,.026,.038,.322,steel);
round(1.565,2.28,5.714,.264,.024,.264,metal);box(1.565,.975,6.018,.37,.059,.079,steel);
for(const y of [1.356,1.694]){box(1.183,y,5.981,.215,.031,.20,dark);round(1.178,y+.117,5.97,.061,.20,.061,white)}
block([1.265,5.817,1.862,5.861],.003,.009,0x777770);
box(1.042,1.006,5.84,.012,2.002,.513,glass);box(1.042,1.006,5.581,.015,2.012,.019,steel);
// 原南侧水槽左边留冰箱位，柜门朝北。
soft(7.09,.955,3.668,.684,1.90,.621,.044,0xbcb9b1);
for(const t of [-1,1])box(7.09+t*.179,1.282,3.335,.352,1.212,.032,0xcac7be);
for(const h of [.196,.515])box(7.09,h,3.335,.707,.306,.032,0xcac7be);
box(7.283,1.458,3.314,.142,.084,.012,metal);
for(const z of [.354,.674])box(7.09,z,3.317,.63,.016,.008,0x665f54);
for(const x of [7.058,7.122])box(x,1.07,3.314,.012,.563,.016,steel);
for(let j=0;j<4;j++)box(7.245+.025*j,1.444,3.306,.012,.004,.005,light);
for(const x of [7.25,7.276])box(x,1.471,3.306,.016,.009,.004,light);
// 客厅南门东侧明装圆柱柜机。其余空调按各自墙面旋转。
round(9.28,.93,10.41,.40,1.86,.40,white);round(9.28,.043,10.41,.405,.083,.405,metal);
round(9.28,1.851,10.41,.403,.028,.403,steel);
for(let i=-4;i<=4;i++){let a=-.68+i*.073;box(9.28+.20*Math.sin(a),1.185,10.41-.20*Math.cos(a),.016,1.063,.016,metal)}
for(const [id,[l,n,r,s]] of Object.entries(splits))up(()=>{
 const x=(l+r)/2,z=(n+s)/2,w=r-l,d=s-n,dir=(id==='coolSW'||id==='coolStudy'?-1:1);
 soft(x,2.96,z,w-.036,.31,d-.036,.045,white);
 box(x+(w<d?dir*.108:0),2.876,z-(w>d?.109:0),w>d?.81:.018,.052,w<d?.81:.018,0x565857);
 box(x+(w<d?dir*.119:0),2.867,z-(w>d?.115:0),w>d?.808:.01,.011,w<d?.808:.01,white);
});
// 西南角 800 宽文件柜，打印机下拉层与充电格，上端封闭。
block([.25,3.15,.658,3.95],.05,.78,oak);
for(const y of [.18,.438,.678])box(.665,y,3.55,.021,.231,.774,ash);
box(.31,1.30,3.55,.084,1.04,.796,oak);box(.46,.793,3.55,.42,.032,.80,oak);
for(const z of [3.16,3.94])box(.446,1.257,z,.39,.916,.023,oak);
soft(.476,.905,3.55,.252,.192,.39,.025,white);box(.62,.895,3.55,.021,.049,.31,metal);
up(()=>{
 // 柜侧用同色收口板接南墙，原打印格高度不变。
 block([.25,3.12,.57,3.95],1.717,2.041,ash);
 block([.25,3.95,.592,4],1.718,3.76,plaster);
 block([.25,3.952,.64,4],.776,1.717,oak);
 block([.25,3.952,.658,4],.052,.776,oak);
 for(const y of [1.259,1.701]){box(.449,y,3.55,.395,.031,.792,oak);box(.612,y-.019,3.55,.011,.009,.741,light)}
 books(.505,1.279,3.276,6)});


{
// 用 Blender 制作的软包和细木作替换同位置的轻量外形，按材质读取压缩的毫米坐标。
for(const ob of base.children.slice()){
 const {x,y,z}=ob.position;
 if((!isB&&x>7.61&&x<7.97&&z>8.2&&z<8.9&&y>.1&&y<=.435)||
    (Math.abs(x-9.394)<.002&&y>.89&&y<1.1)||
    (!isB&&Math.abs(x-5.91)<.001&&Math.abs(y-.808)<.001)||
    (x>9.17&&y>.48&&y<.6&&z<7.79&&ob.scale.x<.037&&ob.scale.y<.05))base.remove(ob)
}
const from64=d=>new Uint16Array(Uint8Array.from(atob(d),x=>x.charCodeAt(0)).buffer);
// 预制网格按材质混合了卧室与客厅的布件。只排除已重建的沙发、缝线和搭毯。
const sofaBounds=isB?[fit.sofa,fit.sofaB]:[fit.sofa];
const sofaCloth=new Set(['e0cfb6','b49b80','ecdfcb','cab299','aa8c70']);
for(const [hex,p,t] of (isB?decorDataB:decorDataA)){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(from64(p),x=>x/5000),3));
 let faces=from64(t);
 if(sofaCloth.has(hex)){
  const points=geo.attributes.position;
  const within=new Uint8Array(points.count);
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
   within[i]=y>.19&&y<.85&&sofaBounds.some(([l,n,r,s])=>x>l-.03&&x<r+.03&&z>n-.025&&z<s+.10);
  }
  let end=0;
  for(let i=0;i<faces.length;i+=3){
   if(within[faces[i]]&&within[faces[i+1]]&&within[faces[i+2]])continue;
   faces[end++]=faces[i];faces[end++]=faces[i+1];faces[end++]=faces[i+2];
  }
  if(!end)continue;
  faces=faces.subarray(0,end);
 }
 geo.setIndex(new T.BufferAttribute(faces,1));geo.computeVertexNormals();
 let uv=new Float32Array(geo.attributes.position.count*2);
 // 原网格没有 UV。斜向展开能让顶面和侧面都保留织纹，避免靠垫曲面出现整片拉丝。
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  uv[i*2]=pos.getZ(i)+pos.getX(i)*.72;
  uv[i*2+1]=pos.getY(i)+pos.getX(i)*.69
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 const mat=new T.MeshPhongMaterial({color:parseInt(hex,16),side:T.DoubleSide,shininess:13,specular:0x161310});
 pack.set(hex+'craft',mat);add(geo,0,0,0,1,1,1,mat);
}
}
// 将细微木纹和亚麻织纹按实际构件长轴展开。墙面、玻璃及电器保持独立材质。
function grainMap(fabric){
 const n=1024,data=new Uint8Array(n*n*4),tau=2*Math.PI;
 const fibers=Float32Array.from({length:n},()=>rnd()-.5);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=i*tau/n,b=j*tau/n;
  let x;
  if(fabric){
   // 经纬交织，单根纤维的明暗和粗细略有差异。
   const warp=Math.sin(a*192+fibers[j]*.45),weft=Math.sin(b*204+fibers[i]*.4);
   x=230+9*warp*weft+9*fibers[i]+11*fibers[j]+(rnd()-.5)*33;
  }else{
   // 不同粗细的年轮随径切方向弯曲，并在局部形成山形纹和导管。
   const ring=b*58+6*Math.sin(3*b+Math.sin(a)) +3*Math.sin(a*2+b*5)+.23*Math.sin(9*a+14*b);
   const narrow=Math.cos(ring*2+.5*Math.sin(ring*5));
   const pore=fibers[Math.floor(ring*1024/(58*tau))&1023];
   x=231+9*Math.sin(ring*.5)+6*Math.sin(3*ring)+14*pore-18*Math.max(0,narrow)**6+(rnd()-.5)*13;
  }
  const p=(n*j+i)*4;
  data[p]=data[p+1]=data[p+2]=Math.min(255,x);data[p+3]=255;
 }
 const texture=new T.DataTexture(data,n,n,T.RGBAFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;return texture;
}
// 在砖面记录墙脚和家具下的柔和接触阴影。俯视和走动共用米制边界。
function groundShade(){
 const n=1024,data=new Uint8Array(n*n*4).fill(255);
 for(const b of [...walls,...Object.values(fit),[11.25,4.45,13.1,5.9],[.25,6.35,2.35,6.90]]){
  const [l,t,r,d]=b;if(t>=11)continue;
  const strength=walls.includes(b)?.36:[fit.table,fit.dining,fit.desk,fit.studyTea,fit.coffee].includes(b)?.12:.31;
  for(let j=Math.max(0,Math.floor((t-.47)*n/11));j<Math.min(n,(d+.47)*n/11);j++){
   const z=j*11/n,dz=Math.max(0,t-z,z-d);
   for(let i=Math.max(0,Math.floor((l-.47)*n/13.35));i<Math.min(n,(r+.47)*n/13.35);i++){
    const x=i*13.35/n,dx=Math.max(0,l-x,x-r);
    const u=Math.sqrt(dx*dx+dz*dz),val=1-strength*(.53*Math.exp(-u*8)+.47*Math.exp(-u*26));
    const p=((n-1-j)*n+i)*4;
    for(let k=0;k<3;k++)data[p+k]=Math.min(data[p+k],Math.round(val*255))
   }
  }
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex
}
tileMat.map=groundShade();
// 火山石使用灰黑色细颗粒和少量浅色矿物斑点。门槛方向由几何接缝限定。
function stoneTexture(){
 const n=512,pix=new Uint8Array(n*n*4);
 for(let i=0;i<pix.length;i+=4){
  const t=rnd(),q=Math.min(255,(t<.07?245:t<.15?132:193)+rnd()*38);
  pix[i]=pix[i+1]=pix[i+2]=q;pix[i+3]=255
 }
 const tex=new T.DataTexture(pix,n,n,T.RGBAFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex
}
const stoneMap=stoneTexture();
for(const hex of [0x555457,0x444346,0x302f31,0x383639]){
 const m=pack.get(hex);m.map=stoneMap;m.shininess=7;m.specular.set(0x080808)
}
const grain=grainMap(false),cloth=grainMap(true);
upholstery.build(cloth);
for(const mat of pack.values()){
 const c=mat.color.getHexString();
 if(['d5aa7c','eacba7','805c41','ac8059','966c4b','b68a61'].includes(c)){
  mat.map=grain;mat.specular.set(0x30231a);mat.shininess=34
 }
 if(['aa8c70','d8c7ad','e0cfb6','ecdfcb','cab299','c6b69f','c3b199','b49b80','acb19a','889d9b','c69478','b4b9a2','95a08a','909b82'].includes(c)){
  mat.map=cloth;mat.specular.set(0x130f0b);mat.shininess=6
 }
 if(['b7995e','b99d73','886748','ba9763','b69363'].includes(c)){mat.shininess=45;mat.specular.set(0xffbe71)}
 if(['fffaed','f8f9f5','f8f9f9'].includes(c)){mat.shininess=52;mat.specular.set(0x474542)}
}
for(const layer of [base,high,ground])for(const mesh of layer.children){
 if(mesh.material===tileMat||!mesh.material.map)continue;
 if(mesh.geometry.type==='ExtrudeGeometry'){
  const {position:p,normal:n,uv}=mesh.geometry.attributes;
  mesh.geometry.computeBoundingBox();
  const size=mesh.geometry.boundingBox.getSize(new T.Vector3());
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),flat=Math.abs(n.getY(i))>.65;
   let u,v;
   if(flat){u=size.x>size.z?x:z;v=size.x>size.z?z:x}
   else {u=Math.abs(n.getX(i))>.65?z:x;v=y}
   uv.setXY(i,u*.75+mesh.position.x,v*1.45+mesh.position.z)
  }
  continue
 }
 if(mesh.geometry!==cube)continue;
 const geo=mesh.geometry=cube.clone(),p=geo.attributes.position,n=geo.attributes.normal;
 const {x,y,z}=mesh.scale;
 for(let i=0;i<p.count;i++){
  const d1=n.getX(i)?z:x,d2=n.getY(i)?z:y,u=(n.getX(i)?p.getZ(i):p.getX(i))*d1,v=(n.getY(i)?p.getZ(i):p.getY(i))*d2;
  const stone=mesh.material.map===stoneMap;geo.attributes.uv.setXY(i,(d1>d2?u:v)*(stone?2.25:.74)+mesh.position.x,(d1>d2?v:u)*(stone?2.25:1.42)+mesh.position.z)
 }
}


// 合并静态构件，转动时减少绘制次数。
for(const g of [base,high,garden,ground]){
 const groups=new Map();
 for(const obj of g.children){
  if(obj.material.transparent||bathLeaf.includes(obj)||studyDoors.some(d=>d.leaf===obj))continue;
  if(!groups.has(obj.material))groups.set(obj.material,[]);
  groups.get(obj.material).push(obj)
 }
 for(const [m,list] of groups){
  if(list.length<3)continue;
  const vec=[],norm=[],uv=[];
  for(const o of list){
   o.updateMatrix();const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geom.applyMatrix4(o.matrix);
   for(const [name,dest] of [['position',vec],['normal',norm],['uv',uv]])for(const v of geom.attributes[name].array)dest.push(v);
   g.remove(o);geom.dispose()
  }
  const merged=new T.BufferGeometry();
  for(const [k,a,stride] of [['position',vec,3],['normal',norm,3],['uv',uv,2]])merged.setAttribute(k,new T.Float32BufferAttribute(a,stride));
  const mesh=new T.Mesh(merged,m);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=true;g.add(mesh);
 }
}
const tint=new T.Color(0xe6e1d7),sky=new T.Color(0xe5f0f6);
// 南北窗漫射天光。灯位仍由原方案确定。
const daylight=windowsPlan.map(([l,r,z])=>{
 const fill=new T.PointLight(0xe3efff,.66,5.6,2);
 fill.position.set((l+r)*.5,2.32,z?10.72:.28);scene.add(fill);return fill
});
const spots=[];
for(const [x,y,z,dist] of [[.74,1.46,3.55,1.45],[12.11,1.66,3.31,1.05],[12.11,1.66,7.04,1.05],[isB?6.395:5.725,1.85,8.55,3.55],[4.45,2.1,9.1,3.1],[4.31,1.5,6.9,2.1],[5.1,1.56,2.22,3.25],[6.82,1.40,7.493,2.45],[9.16,1.96,7.175,1.22],[1.2,1.66,2,3],[.58,1.1,1.08,.78],[.656,1.465,2.49,1.33],[6,1.95,2.125,2.4],[4.3,.38,11.68,1.8],[8.2,2.2,5.05,2.55],[1.78,2.6,8.35,3],[11.35,2.55,8.45,3],[11.36,2.4,2.1,3],[1.21,2.39,5.14,2.6]]){
 const s=new T.PointLight(0xffd497,.35,dist,2);s.position.set(x,y,z);spots.push(s);scene.add(s)
}
// 亮光砖只保留少量镜像，镜头在地平面上方时才渲染，避免反射重复计算。
const reflection=new T.WebGLRenderTarget(640,400),mirrorCam=cam.clone(),mix={value:0};
tileMat.onBeforeCompile=shader=>{
 shader.uniforms.floorView={value:reflection.texture};shader.uniforms.floorMix=mix;
 shader.vertexShader='varying vec4 vScreen;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvScreen=gl_Position;');
 shader.fragmentShader='varying vec4 vScreen;uniform sampler2D floorView;uniform float floorMix;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',
 'vec2 reflectionUV=vScreen.xy/vScreen.w*vec2(.5,-.5)+.5;gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(floorView,reflectionUV).rgb,floorMix);\n#include <tonemapping_fragment>');
};
// 真实光照与摆放仍然由室内模型计算。外景只出现在外围植被之后。
const controller=new AbortController();
let distantView;
async function loadSurface(name,apply){
 if(localLibrary)await libraryReady;
 if(controller.signal.aborted)return;
 const src=window.mjSurfaces?.[name]||(fromDisk?null:'img/'+name+'.jpg');
 if(!src)return;
 new T.TextureLoader().load(src,t=>{
   if(controller.signal.aborted){t.dispose();return}
   apply(t);draw();
 },undefined,()=>{}); // 离线缺图继续使用程序材质。
}
loadSurface('garden',map=>{
 // 非全景林景横向镜像接续，避免球面经线处出现亮度跳变。
 map.wrapS=T.MirroredRepeatWrapping;map.repeat.set(2,.70);map.offset.set(.19,.12);
 distantView=new T.Mesh(new T.SphereGeometry(38,64,36),new T.MeshBasicMaterial({map,side:T.BackSide}));
 distantView.position.set(6.6,.25,5.5);distantView.rotation.y=-.15;
 garden.add(distantView);
});
loadSurface('oak',map=>{
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 map.repeat.set(.42,.52);
 for(const mat of pack.values())if(mat.map===grain){
   mat.map=map;
   mat.bumpMap=map;mat.bumpScale=.00042;
   mat.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'vec3 oakSample=texture2D(map,vUv).rgb; float fiber=dot(oakSample,vec3(.30,.59,.11)); diffuseColor.rgb *= clamp(.90 + (fiber - .562)*.78,.48,1.2);');
   };
   mat.needsUpdate=true;
 }
 grain.dispose()
});
let top=true,night=false,yaw=.15,pitch=.99,dist=16.8,px=8.15,pz=9.83,eye=1.58,fov=68,grabbing=null,enabled=false;
const focus=new T.Vector3(6.675,0,6.74),keys=new Set();
function draw(){
 if(!enabled)return;
 syncDoorControl();
 if(distantView)distantView.material.color.setHex(night?0x132037:0xfffaf0);
 high.visible=garden.visible=!top;scene.background=top?tint:night?new T.Color(0x152434):sky;
 strip.color.set(night?0xffdda6:0xfff6de);lens.color.set(night?0x252421:0xfff2cc);ambient.intensity=top?.72:night?.34:.61;sun.intensity=top?.46:night?.018:.82;
 for(const s of spots)s.intensity=top?0:night?1.58:.91;
 for(const s of daylight)s.intensity=top?0:night?.07:.72;
 cam.fov=top?50:Math.min(110,fov+(cam.aspect<1?(1-cam.aspect)*51:0));
 cam.updateProjectionMatrix();
 if(top){
  const d=dist*Math.max(1,.98/cam.aspect)*1.17;
  cam.position.set(focus.x+d*Math.sin(yaw)*Math.cos(pitch),d*Math.sin(pitch),focus.z+d*Math.cos(yaw)*Math.cos(pitch));cam.lookAt(focus)
 }else{
  cam.position.set(px,eye-Math.min(7,Math.max(0,Math.floor((pz-12.8)/.3)))*.15,pz);cam.rotation.order='YXZ';cam.rotation.set(pitch,-yaw,0)
 }
 mix.value=top?0:night?.18:.135;
 if(!top){
  mirrorCam.copy(cam);mirrorCam.position.y=-cam.position.y;mirrorCam.rotation.x=-pitch;ground.visible=false;
  renderer.setRenderTarget(reflection);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);ground.visible=true;
 }
 if(contacts)contacts.draw(scene,cam,top);else renderer.render(scene,cam)
}
function resize(){if(enabled&&canvas.clientWidth&&canvas.clientHeight){
 const w=canvas.clientWidth,h=canvas.clientHeight;cam.aspect=w/h;
 const ratio=Math.min(Math.max(1.5,devicePixelRatio),2,Math.sqrt(3000000/(w*h)));
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 renderer.setSize(w,h,false);reflection.setSize(Math.min(1080,w),Math.min(780,h));draw()}}
let bathClosed=false,studyOpen=false,doorAngle=0,doorFrame=0;
const inStudy=()=>!top&&px>=.25&&px<=3.45&&pz>=.25&&pz<=4;
function syncDoorControl(){
 const button=$('bathToggle'),study=inStudy(),pressed=study?studyOpen:bathClosed;
 const label=study?(studyOpen?'合上书房上柜':'试开书房上柜'):(bathClosed?'打开卫浴门':'合上卫浴门');
 if(button.textContent!==label){
  button.textContent=label;button.setAttribute('aria-pressed',String(pressed))
 }
}
function setStudyAngle(angle){
 doorAngle=angle;
 const sin=Math.sin(angle),cos=Math.cos(angle);
 for(const {leaf,face,hinge} of studyDoors){
  const a=leaf.scale.x/2,b=leaf.scale.z/2;
  leaf.position.x=face-a*cos+b*sin;leaf.position.z=hinge-a*sin-b*cos;
  leaf.rotation.y=-angle
 }
 renderer.shadowMap.needsUpdate=true
}
function tryStudyDoors(){
 studyOpen=!studyOpen;
 cancelAnimationFrame(doorFrame);
 if(studyOpen){
  // 窄屏从沙发上方正看西墙，给最左侧打印柜的门扇留出取景空间。
  if(cam.aspect<.85){
   px=3.38;pz=2.38;eye=1.37;yaw=-Math.PI/2;pitch=.36;fov=86
  }else{
   px=3.25;pz=2.745;eye=1.70;yaw=Math.atan2(.61-px,pz-2.195);pitch=.393;fov=cam.aspect<1.16?83:66
  }
 }
 const from=doorAngle,to=studyOpen?Math.PI/2:0,start=performance.now();
 const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:600;
 const tick=now=>{
  const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
  setStudyAngle(from+(to-from)*t*t*(3-2*t));draw();
  if(t<1&&enabled)doorFrame=requestAnimationFrame(tick)
 };
 tick(start)
}
const slidePos=bathLeaf.map(o=>o.position.z);
// 推门前检查人的位置，避免刚穿门时闭合，门板与碰撞边界同步。
function doorState(close,force=false){
 if(!force&&close&&Math.abs(px-2.09)<.215&&pz>=5.00&&pz<=6.22)return false;
 bathClosed=close;
 renderer.shadowMap.needsUpdate=true;
 bathLeaf.forEach((o,k)=>o.position.z=slidePos[k]+(close?.886:0));
 draw();return true;
}
function go(i){
 cancelAnimationFrame(doorFrame);studyOpen=false;if(doorAngle)setStudyAngle(0);
 viewpoint=i;top=i<0;night=nightMode||i===5;keys.clear();doorState([17,18,23].includes(i),true);
 if(top){yaw=-.24;pitch=1.07;dist=19.1}
 else{
  const [x,z,x2,z2,h,f]=views[i];px=x;pz=z;eye=h;fov=f;yaw=Math.atan2(x2-x,z-z2);pitch=shots[i][7]*Math.PI/180;
 }
 resize()
}
// 留出人体中心离障碍物 160 mm。墙、固定家具、活动门扇均不可穿越。
let viewpoint=-1;
const obstacles=[...walls,...windowsPlan.map(([l,r,z])=>[l,z,r,z+.25]),...Object.values(fit),
 [5.25,0,6.15,.25],[6.95,10.75,7.4,11],[8.9,10.75,9.35,11],[7.36,10.12,7.44,10.89],[8.86,10.12,8.94,10.89],
 [12.49,3.42,13.1,4.45],[12.49,5.9,13.1,6.93],[1.03,5.58,1.055,6.1],[11.25,4.45,13.1,5.9],[.25,6.35,2.35,6.90],[2.018,4.25,2.119,5.21],
 ...(!isB?[[4.88,7.88,5.31,9.24]]:[]),[4.32,1.7,4.725,2.75],[5.475,1.7,5.88,2.75],[1.07,1.61,1.76,2.216],
 [6.54,.25,6.62,.95],[6.54,3.30,6.62,4],[3.26,3.17,3.36,4.13],[3.26,6.2,3.36,7.21],[9.9,3.17,9.97,4.13],[9.90,6.2,9.97,7.21]];
const free=(x,z)=>!(bathClosed&&x>1.87&&x<2.29&&z>4.95&&z<6.24)&&x>.12&&x<13.23&&z>.1&&z<20.6&&(z<10.995||z>=14.90||(x>3.65&&x<9.7))&&!obstacles.some(([l,b,r,s])=>x>l-.16&&x<r+.16&&z>b-.16&&z<s+.16);
function move(v,h){
 let dx=Math.sin(yaw)*v+Math.cos(yaw)*h,dz=-Math.cos(yaw)*v+Math.sin(yaw)*h;
 // 西端浴室入口窄，靠近洞口时向净空中心引导，始终用原碰撞边界复核。
 if(!bathClosed&&Math.abs(dx)>Math.abs(dz)&&px>1.82&&px<2.62&&pz>5.085&&pz<5.535){
 const z=pz+Math.sign(5.382-pz)*Math.min(Math.abs(5.382-pz),Math.abs(dx)*1.12);
 if(free(px,z))pz=z
 }
 if(free(px+dx,pz))px+=dx;if(free(px,pz+dz))pz+=dz;
}
let last=0,frameId=0;
function walk(t){
 const dt=Math.min((t-last)/1000,.07);last=t;
 if(!enabled||top||!keys.size){frameId=0;return}
 const on=(a,b)=>Number(keys.has(a)||keys.has(b));
 move((on('w','arrowup')-on('s','arrowdown'))*dt*1.64,(on('d','arrowright')-on('a','arrowleft'))*dt*1.64);
 draw();frameId=requestAnimationFrame(walk)
}
function step(k,down){if(!enabled||top)return;if(down&&!free(px,pz)){
 // 拍摄点可能在桌板、沙发或床的正上方，开始走动时落到最近可站立位置。
 for(let r=.04;r<1.25;r+=.04){let found=false;
 for(let j=0;j<36;j++){const x=px+Math.sin(j*Math.PI/18)*r,z=pz-Math.cos(j*Math.PI/18)*r;
 if(free(x,z)){px=x;pz=z;eye=1.57;found=true;break}}
 if(found)break}
}if(down){keys.add(k);if(!frameId)frameId=requestAnimationFrame(walk)}else keys.delete(k)}
window.addEventListener('blur',()=>keys.clear(),{signal:controller.signal});
for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
 if(!enabled||top||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','s','a','d'].includes(k)){e.preventDefault();step(k,event==='keydown')}
},{signal:controller.signal});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function zoom(s){if(top)dist=clamp(dist*s,6,30);else fov=clamp(fov*s,32,94);draw()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);grabbing=[e.clientX,e.clientY,yaw,pitch]};
canvas.onpointermove=e=>{if(grabbing){yaw=grabbing[2]-(e.clientX-grabbing[0])*.005; pitch=clamp(grabbing[3]+(e.clientY-grabbing[1])*.005,top?.29:-1.25,top?1.56:1.22);draw()}};
canvas.onlostpointercapture=()=>grabbing=null;
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.934:1.066)};
const observer=new ResizeObserver(resize);observer.observe(canvas);
function lookUp(id){
 const [i,,angle,tilt,x,z,u,v,h]=lampPoses.find(p=>p[1]===id);
 go(i);px=x;pz=z;eye=h;yaw=Math.atan2(u-x,z-v);pitch=tilt*Math.PI/180;
 fov=2*Math.atan(Math.tan(angle*Math.PI/360)/1.6)*180/Math.PI;
 // 在门外和体量小的房间也保留正向镜头，不调整房间边界。
 resize()
}
return {lookUp,inStudy,tryStudyDoors,open(i){enabled=true;go(i)},close(){enabled=false;cancelAnimationFrame(doorFrame);keys.clear()},go,zoom,step,toggleDoor(){return doorState(!bathClosed)},isB,free,
 dispose(){enabled=false;keys.clear();cancelAnimationFrame(doorFrame);cancelAnimationFrame(frameId);controller.abort();observer.disconnect();
 scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});contacts?.dispose();sun.shadow.map?.dispose();reflection.dispose();renderer.dispose()}};
}


// notes.js
const windowInfo=[
 ['C1','南侧三窗','2400 × 2590','西南卧室、客厅、东南卧室','窗台 500，顶高 3090。左右各 620，中间 1160。上亮高 700，侧扇下方固定玻璃高 500。','水电图三处约 2400，与门窗表一致。'],
 ['C2','北侧三窗','2120 × 2190','西北书房、厨房、东北卧室','窗台 900，顶高 3090。从室内看左固定格 1494.1，右开启格 625.9，上亮高 800。','水电图约 2100，表宽多约 20。以原中心线对齐。'],
 ['C3','南侧主入口','2430 × 3170','敞廊与客厅之间','从室内看，左右固定玻璃各 465，中间双扇各 750，门扇高 2300，上亮高 870。按业主确认向内开。','水电图约 2400，表宽多约 30。未按水电图外开弧线布置。'],
 ['C6','北侧连窗门','2120 × 3170','餐厅北面','左窗由 620 和 630 组成，窗台 990。右侧门宽 870、高 2300。上亮高 870，门向内开。','水电图窗约 1200、门约 900，合计约 2100。表宽多约 20，内部划分也有变化。']
];
const titles=shots.map(x=>x[0]);
const groups=[['客厅',0],['餐厅',6],['厨房',27],['书房',3],['门厅',4],['过道',7],['西南卧',13],['东北卧',15],['东南卧',16],['卫生间',17]];
const alternatives=[0,1,8,9,12,22,24,31];
let isB=false;
const order=[0,12,1,9,8,22,31,24,7,29,2,27,28,6,3,10,21,11,20,25,13,14,30,15,26,16,32,17,18,23,4,19];
const stories={
 0:['书、茶和家人','东侧留给电视和通行，书架旁可以坐下来阅读。两套布置使用相同的窗、墙面、灯槽和入口。',
 ['看电视','75 英寸移动电视按 1670 × 950 的外框示意。屏幕中心高约 1210，两根立柱配四只脚轮，电视后面只用米驼色细纹墙漆。'],
 ['让西墙安静下来','三列宽格分四层，柜底收文件，上方整排暖白门板藏低频物品。北侧茶柜放净水、烧水和常用杯盏。'],
 ['看向东北角','北墙胡桃木小柜配一幅山水和双侧壁灯，过道尽端加一幅竖画。东墙小柜上的橄榄枝与单椅呼应。']],
 2:['两面低柜，窗前留光','餐桌向东让出西侧浅柜。西墙上方以一张小画和一盏壁灯留白，北面矮柜只做到固定窗边。',
 ['柜体和餐桌','西柜约 2120 × 275 × 770，北柜约 1190 × 325 × 790。北侧连窗门窗台 990，台面比窗台低约 200。桌面约 1350 × 750，四把椅子收拢摆放。'],
 ['门的开合','冰箱在厨房南排西端，宽 720、深 680、高 1900。北门右侧开启区留空。厨房移门按 2550 跨度演示，两侧的玻璃酒柜深约 320，靠墙外放。此处要优先复核实际门垛、桌椅拉出量与轨道长度。']],
 3:['独处，也能招待朋友','沿西墙办公，东墙安排浅橄榄双人位和一张圆几。东墙挂机与沙发、挂画同轴，机身中心距地约 2960，出风朝西。圆几靠北窗，距沙发前沿 360。椅子向后滑时，圆几避开椅轮。南侧留给房门内开。',
 ['两种坐姿','书桌 2450 × 750，双人位约 1480 × 740，圆几直径约 420。西墙南端靠主机布置 800 宽的文件柜与开放打印层，柜门朝东，南墙只留入口和空墙，桌面左侧是主机，右侧是台灯。坐下时北窗在右手边。'],
 ['柜门前留空','西墙上柜齐顶，书桌上方五扇门各宽约 484，打印柜上方两扇各宽约 409。上柜深 345，门顶高 3710，上方留 50 收口。按平开 90° 核对，距西墙 900 以内的柜门前方不设悬挂灯具。高柜只放轻、少用的物件，常用书和文件放开放格与抽屉。'],
 ['桌前与窗边','桌板下净高约 704，扶手收低至 680 再推入。打印格按设备开盖、出纸和接线后的尺寸复尺。北窗使用遮光衬，挂机导风避开办公椅。'],
 ['光与声音','层板下的灯藏在挡光条后，桌面用可调台灯补光。工作光建议 3500 K、Ra≥90。软包和窗帘减少反射声。']],
 4:['七步上廊','有顶敞廊保留两根柱。鞋柜、钥匙盘和换鞋凳都在门外，入口改放两盆绿植，取消穿衣镜。',
 ['开门回家','南门中间两扇向内开，两侧为固定玻璃。鞋柜长约 1200、深 330、高 870，底部留灯。'],
 ['现场确认','七级台阶按现场说明，单级高度 150、深度 300 暂作示意。门外柜体需根据风雨覆盖范围选材。']],
 5:['夜读与休息','调低整体亮度，保留书架、灯槽、桌上吊灯、沙发落地灯和小柜画灯。白色亮光砖上保留柔和反射。',
 ['新吊顶','沙发上方两只错位椭圆灯环，用不同高度的金属细边勾出轮廓。阅读灯改用木质灯身与黄铜端头，随方案移到大桌上方。'],
 ['建议分控','公共区 3000K、Ra≥90。环境、吊灯、灯槽、柜内光及画灯分开调光，避免亮光砖出现密集光斑。']],
 6:['横过道的尽头','竖幅山景放在东端两扇卧室门之间，顶端细画灯向下洗墙。画宽 1180、高 1430，框体靠墙，不占走道。',['房门方位','过道两侧房门相对，分别朝房间内开。沿走廊向西可到卫生间、西北书房和西南卧室。']],
 7:['坐在南窗边','浅木抽屉上做四段亚麻榻垫。榻面高约 420，比南窗台低 80。两端留帘位，矮托盘可以拿走。',['床和收纳','窗榻约 2740 × 800。床按 2000 × 1500 布置，床头朝西，北墙留衣柜。榻与床身之间约 810，靠窗前需复核开启五金、护栏和抽屉行程。']],
 8:['北窗下的晨光','床头朝东，灰青搭毯配米灰棉麻。靠西侧做小梳妆台，南侧衣柜沿东墙折回，灰青内衬搭配浅木灯格，长短衣分挂。',['北窗','窗台 900，窗高 2190。床按 2000 × 1500 布置。门从东横过道进入，向北打开。']],
 9:['暖陶与南窗','朝南的大窗保留 500 高窗台。床头朝东，赤陶色薄毯衬着浅木，靠北的床头柜上方用双吊灯，靠窗一侧留台灯。',['柜与桌','床按 2000 × 1600 布置。北侧 L 形衣柜用独立顶柜、三层内抽和陶色端格，梳妆台放在西墙南端。']],
 10:['西端卫生间','沿水电图的虚线暂按双轨不透视移门设计。闭合时两扇遮满开口，打开时叠到北侧，南侧通行。',['洁具位置','按原图将坐便和台盆放在北侧，西南放洗衣机，东南做淋浴，之间加短挡水屏。空间紧凑，干湿防护、排水点、电源及排风由现场专业人员确认。'],['试试移门','在「看动线」点开门按钮就能从过道进入。轨道、门洞高度和门型仍需与现场核实。']]
};
function notesFor(i){
 const group=shots[i][8],base=stories[group].slice();
 if(group===0||group===5){
 base.splice(2,0,isB?['围坐喝茶','大桌 2600 × 1040，两侧各摆一张 2200 × 760 × 820 的三人沙发，北端有一把单椅，另备两只可收凳。西侧沙发背到书柜约 960，茶柜端约 810，东侧沙发与电视底座之间约 1220。对坐时东侧有人背向屏幕。']:['阅读起居','长桌 2400 × 850，桌后与朝东的 2200 × 760 × 820 三人沙发相隔约 200。北端加单椅，桌侧两把木椅，另备茶凳。椭圆茶几 680 × 460。电视架与茶几之间约 1020。']);
 }
 const zone=({0:'客厅',2:'餐厨',3:'书房',4:'门厅',5:'客厅',6:'客厅',7:'卧室',8:'卧室',9:'卧室',10:'卫浴'})[group];
 const lightRoom=ceilingScheme(isB).find(room=>room.id===lightHome(i));
 const brief=lightingBrief(lightRoom,isB);
 base.splice(2,0,[lightRoom.name+(lightRoom.grid?' · 集成吊顶':' · 吊顶灯光'),brief.idea]);
 base.push(['颜色与材质',finishes[zone]]);
 if(nightMode&&group===0)base.push(...stories[5].slice(2));
 return base
}


// furniture.js
// 布置坐标使用 geometry.js 的米制边界，标签以实际朝向换算成毫米。挂件不参与行走碰撞。
const similar={
 sofa3:['LANDSKRONA 兰德克纳 · 浅米色三人位','landskrona-lan-de-ke-na-san-ren-sha-fa-gang-na-rui-de-qian-mi-se-s89640655','参考款为 2060 × 930 × 800，深了 170，面料为涤纶。只参考配色与木脚。按参考款进深摆放会挤占通道，建议先试坐浅进深样品。'],
 sofa:['LANDSKRONA 兰德克纳 · 浅米色双人位','landskrona-lan-de-ke-na-shuang-ren-sha-fa-gang-na-rui-de-qian-mi-se-s69640604','示例为 1660 × 900 × 800，比书房预留位长 180，深 160。只参考织物和细腿。'],
 chair:['MARKUS 马库斯 · 黑色办公椅','markus-ma-ku-si-ban-gong-yi-ge-luo-si-hei-se-50137208'],
 books:['BILLY 毕利 · 橡木纹书架','billy-bi-li-shu-jia-shen-he-se-fang-xiang-mu-10477389'],
 dining:['TONSTAD 图恩斯塔 · 橡木贴面餐桌','tonstad-tu-en-si-ta-shen-suo-xing-can-zhuo-xiang-mu-tie-mian-20594062'],
 coffee:['UGGLERUM 乌格鲁 · 胡桃木贴面边桌','ugglerum-wu-ge-lu-cha-ji-bian-zhuo-2-jian-tao-hu-tao-mu-tie-mian-he-se-s29622428'],
 low:['GULLERÅSEN 古勒拉森 · 白蜡木餐边柜','gullerasen-gu-le-la-sen-can-bian-gui-bai-zha-mu-tie-mian-80619559'],
 robe:['PAX 帕克思 · 白色衣柜','pax-pa-ke-si-yi-gui-bai-se-ha-si-wei-bai-se-s69180598'],
 walnut:['TONSTAD 图恩斯塔 · 深色储物柜','tonstad-tu-en-si-ta-chu-wu-zu-he-he-se-zhao-se-xiang-mu-tie-mian-s79570276']
};
const finishes={
 客厅:'大面暖白、东墙淡米驼，均用可擦洗哑光乳胶漆。北墙用同色系深一阶的细砂质感漆。地面保留白色亮光砖，座区铺燕麦色平织毯。',
 餐厨:'餐厅暖白哑光乳胶漆，厨房灶台与水槽背面用暖白釉面砖。浅橡木贴面配暖白哑光柜门。保留白色亮光砖。',
 书房:'墙面用浅米灰哑光乳胶漆，桌前用暖灰吸音毡。亚麻色遮光帘，白色亮光砖上加透明硬质椅垫。',
 卧室:'暖白哑光乳胶漆，浅木床架与燕麦色织物床头，搭配遮光帘。地面保留白色亮光砖。',
 卫浴:'墙面用暖白瓷砖，淋浴局部配灰绿色竖纹砖。现有白亮砖的防滑、坡度和地漏待现场核实。',
 门厅:'平台长砖东西向，长边平行门槛与踏步前沿。按 1200 × 300 示意，两端各收 800。门廊、七级踏步及立面用样板下款深灰细斑火山石质感，柱脚用近黑色同系石材。室内仍是白色亮光砖。'
};
function schedule(){
 const rows=[];
 function put(id,name,zone,h,finish,use,view,ref='',rect=fit[id],rot=false){
  const [l,t,r,b]=rect,dx=Math.round((r-l)*1000),dz=Math.round((b-t)*1000);
  const [w,d]=rot?[dz,dx]:[dx,dz];
  rows.push({id,name,zone,h,finish,use,view,ref,rect,w,d,size:[w,d,h].join(' × ')})
 }
 const seat='燕麦米色棉麻混纺 · 高回弹泡棉 · 深木脚';
 const oak='浅橡木 · 哑光透明漆',wal='深胡桃木皮 · 哑光清漆',ivory='暖白哑光门板 · 浅橡木贴面';
 put('table',isB?'围坐大桌':'阅读长桌','客厅',770,oak,'圆角厚桌面，桌下设理线盒。插座收在盖板下。',31,'',fit.table,true);
 function sofa(id,n,t){put(id,n,'客厅',820,seat,t+'同款三人位，座高 450，左右扶手各 120，三块坐垫各约 650 宽。',8,'sofa3',fit[id],true)}
 sofa('sofa',isB?'西侧三人沙发':'朝东三人沙发',isB?'面向东，背后至书柜净空 960，茶柜端最窄约 810。':'背后与桌边相隔 200。');
 if(isB)sofa('sofaB','东侧三人沙发','面向西，背后至电视脚架净空 1220。');
 put('guest','休闲单椅','客厅',800,'灰橄榄色织物 · 实木转盘','可转向桌面或电视。',12);
 put('coffee',isB?'小圆几':'椭圆茶几','客厅',isB?360:385,wal,'轻巧活动几，通行时可挪开。',9,'coffee',fit.coffee,true);
 put('tv','75 英寸移动电视','客厅',1690,'炭黑金属 · 胡桃木托板','含脚轮支架停放外廓。屏幕中心高约 1210。',9,'',fit.tv,true);
 put('eastCab','东墙小柜','客厅',780,wal,'柜上设抽象画与画灯，留出电视移动空间。',9,'walnut',fit.eastCab,true);
 put('northCab','北墙小柜','客厅',760,wal,'小幅山水画与两侧壁灯，柜前保留约 1550 横向通路。',12,'walnut');
 put('books','西侧书柜','客厅',3740,ivory,'三列宽开格，上下封闭。层板前沿嵌柔光灯带。',1,'books',fit.books,true);
 put('tea','独立茶柜','客厅',880,'浅橡木柜体 · 米白哑光石英石','台面放净饮机、水壶，杯碟上墙，茶叶放在下柜。',1,'',fit.tea,true);
 put('tower','落地柜式空调','客厅',1860,'暖白机身 · 石墨色出风口','南门东侧。圆柱直径 400，避开内开门扇。',8);
 put('lowWest','西墙餐边柜','餐厨',770,oak,'上方留白，薄柜放餐具和纸品。',6,'low',fit.lowWest,true);
 put('lowNorth','北窗下柜','餐厨',790,ivory,'低于 990 窗台，右侧连窗门保持畅通。',6,'low');
 put('dining','四人餐桌','餐厨',750,oak,'四把木椅分列东西，靠窗边保留出入通路。',6,'dining',fit.dining,true);
 for(const i of ['wine1','wine2'])put(i,i==='wine1'?'北酒柜':'南酒柜','餐厨',2680,'浅木 · 茶色玻璃 · 细黑框','外置靠墙，配杯架和灯带，厨房移门洞宽约 2550。',2,'',fit[i],true);
 put('fridge','四门冰箱','餐厨',1900,'珍珠银 · 拉丝金属','南排西端，面朝北。占位宽 720，预留约 875 宽柜口，散热和开门按机型复核。',27);
 put('north','北窗备餐台','餐厨',870,'暖白石英石 · 哑光门板','整段窗前备餐，低于 900 窗台。',28);
 put('south','南侧水槽柜','餐厨',870,'浅灰石英石 · 不锈钢槽','接冰箱东侧，水槽位置沿用原方案。',27);
 put('hob','东侧灶台','餐厨',870,'暖白石英石 · 黑色灶具','中部双灶，浅木上柜下藏排烟机。',28,'',fit.hob,true);
 put('desk','西墙电脑桌','书房',750,oak,'上柜深 345，五扇门各宽 484，门顶高 3710。层板下嵌柔光，线槽避开膝部和扶手。',21,'',fit.desk,true);
 put('studySettee','书房双人位','书房',875,'鼠尾草绿棉麻 · 白蜡木脚','靠东墙会客，避开南侧门扇。',11,'sofa',fit.studySettee,true);
 put('studyTea','窗边圆几','书房',440,wal,'直径 420，距沙发前沿 360，偏向窗侧。',11,'coffee');
 put('files','打印与文件柜','书房',3760,ivory,'下柜 800 × 420，桌侧留 30。上柜 830 × 345，两扇门各宽 409，顶封 50。复核出纸、接线与开盖空间。',25,'books',fit.files,true);
 put('nook','窗边榻榻米','卧室',420,'浅木抽屉 · 米麻垫','西南房。榻面低于南窗台约 80，抽屉开启与窗户防护须复核。',14);
 for(const [id,name,v,clr] of [['bedNE','东北',15,'灰青'],['bedSE','东南',16,'陶粉'],['bedSW','西南',13,'鼠尾草绿']])put(id,name+'卧床','卧室',1030,'浅木床架 · '+clr+'床尾巾','含床头外框，床垫长 2000，床面高约 480。',v,'',fit[id],true);
 for(const [id,name,box,v] of [['ne','东北',[11.25,4.45,13.1,5.05],26],['se','东南',[11.25,5.30,13.1,5.9],32],['sw','西南',[.25,6.35,2.35,6.9],30]]){
  const ne=id==='ne';put(id+'Robe',name+'主衣柜','卧室',3720,ivory+' · 香槟拉手',id==='sw'?'顶柜收换季被褥，双层挂衣。':(ne?'灰青内衬，长衣区与双排短挂。':'暖陶内衬，短挂配三层抽屉。')+'顶柜独立分门，主柜正面 1200，转角留 50 封板。',v,'robe',box);
  if(id!=='sw'){
   put(id+'Return',name+'转角衣柜','卧室',3720,'浅橡木开放格 · 暖白柜门','接主柜形成 L 形。床侧端格放次日衣物、包和小件，内嵌柔光灯。',v,'robe',ne?[12.5,3.42,13.1,4.45]:[12.5,5.9,13.1,6.93],true);
   put(id+'Console',name+'梳妆台','卧室',750,oak,'浅台面配圆凳，保留床尾通道。',ne?15:16,'',ne?[9.81,.71,10.23,1.85]:[9.81,9.21,10.23,10.35],true);
  }
 }
 put('toilet','坐便器','卫浴',790,'亮白釉面陶瓷','北墙西侧，排污口距待复核。',18);
 put('basin','悬浮台盆柜','卫浴',815,'浅木防潮柜 · 白色陶瓷盆','北墙东侧，两侧设柔光镜灯。',18);
 put('wash','滚筒洗衣机','卫浴',850,'暖白金属 · 深灰门圈','改在西南，面向北。台面约 920 高，水电与防溅待复核。',23);
 put('shower','淋浴区','卫浴',2300,'拉丝银花洒 · 透明挡水屏','改在东南，图示为淋浴使用范围，西边设短玻璃屏。须核对移门、排水与防溅。',23,'',[1.05,5.26,2.01,6.10]);
 put('shoes','悬空鞋柜','门厅',870,'浅木纹耐候铝板','门外靠西，底部设感应灯，钥匙盘放在柜上。',4,'',fit.shoes,true);
 put('bench','换鞋凳','门厅',420,'耐候木 · 哑光油饰','南窗下，配两盆绿植。',4);
 const names=['书房','西南卧','东北卧','东南卧','餐厅','厨房'];
 Object.entries(splits).forEach(([id,box],i)=>put(id,names[i]+'壁挂空调',i===0?'书房':i<4?'卧室':'餐厨',310,'暖白哑光外壳', (i===0?'东墙沙发与挂画上方，出风朝西。':i===5?'选易清洁的厨房专用机，避开灶具。':'')+'挂装中心约 2960，管线位置以实测为准。',[11,30,15,16,6,27][i],'',box,box[2]-box[0]<.5));
 for(const [i,[x,z]] of [[1.39,1.922],[4.54,1.91],[5.665,1.91],[4.54,2.54],[5.665,2.54],...(isB?[]:[[5.1,8.105],[5.1,8.99]])].entries()){
  const a=i?.205:.325;
  put('chair'+i,i?(i<5?'餐椅 '+i:'阅读椅 '+(i-4)):'人体工学椅',!i?'书房':i<5?'餐厨':'客厅',i?780:1300,i?'浅木 · 编织坐面':'深灰网布 · 黑色脚架',i?'图示为收拢位置。':'选可降扶手，收低至 680 后试推入桌下。滚轮下铺硬质透明保护垫。',!i?21:i<5?6:1,i?'':'chair',[x-a,z-a,x+a,z+a]);
 }
 const lampX=isB?5.12:6.47,lampZ=isB?9.91:7.35;
 put('floorLamp','落地灯','客厅',isB?1564:1502,'炭黑金属 · 暖白柔光罩','图示为底座占位，灯臂上方留空。',8,'',[lampX-.125,lampZ-.125,lampX+.125,lampZ+.125]);
 for(const [i,x] of (isB?[6.19,6.57]:[5.91]).entries()){
  const z=isB?9.17:8.84,rad=isB?.147:.165;
  put('teaSeat'+i,'桌下茶凳 '+(i+1),'客厅',isB?483:454,'胡桃木色 · 米麻坐垫','闲时收在长桌下。',31,'',[x-rad,z-rad,x+rad,z+rad]);
 }
 return rows
}



// plan.js
// 仅按设计尺寸绘制示意立面。纵轴与地坪对齐，门窗没有采用扫描件。
function openingDiagram(w) {
 const layouts=[
  {width:2400,top:3090,sill:500,light:700,columns:[620,1160,620],split:[0,2]},
  {width:2120,top:3090,sill:900,light:800,columns:[1494.1,625.9]},
  {width:2430,top:3170,sill:0,light:870,columns:[465,750,750,465],doors:[1,2]},
  {width:2120,top:3170,sill:990,light:870,columns:[620,630,870],doors:[2]}
 ];
 const {width,top,sill,light,columns,doors=[],split=[]}=layouts[w];
 const id=windowInfo[w][0];
 let svg='<svg role="img" aria-label="'+id+' 室内视角门窗分格示意，单位毫米" viewBox="-420 -515 '+(width+840)+' 4190" xmlns="http://www.w3.org/2000/svg" style="max-height:58dvh;font:106px sans-serif">';
 const line=(x,y,X,Y,c='#887562',d=8)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+d+'"/>';
 const label=(x,y,t)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="#564539">'+t+'</text>';
 const pane=(x,y,a,b)=>'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" fill="#e2ece9" stroke="#50483d" stroke-width="29"/>';
 svg+=line(-230,top,width+230,top)+line(0,-189,width,-189)+label(width/2,-315,id+'  ·  '+width+' mm');
 let x=0;
 columns.forEach((span,i)=>{
  const bottom=top-(doors.includes(i)?0:sill);
  svg+=line(x,-225,x,-150)+label(x+span/2,-35,span);
  svg+=pane(x,0,span,light)+pane(x,light,span,bottom-light);
  if(split.includes(i)) svg+=line(x,bottom-500,x+span,bottom-500,'#50483d',29);
  if(doors.includes(i)) {
   const handle=x+(doors.includes(i+1)?span-90:90);
   svg+=line(handle,top-980,handle,top-1160,'#806143',31);
  }
  x+=span;
 });
 svg+=line(width,-225,width,-150)+line(width+78,0,width+78,top)+label(width+242,top/2,top);
 if(sill) svg+=line(-100,top-sill,-100,top)+label(-248,top-sill/2+35,sill);
 return svg+label(width/2,top+245,'室内立面示意  ·  完成地面 ±0')+'</svg>';
}

// 图中每米为 1000 个 SVG 单位，共用模型里的墙、门窗和家具边界。
function diagram(lighting=false,mode='measure',selected=''){
 let a='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-830 -1010 15010 16440" aria-label="南侧七级台阶入口，首层平面布置图" role="group" style="font-family:PingFang SC, Microsoft YaHei, sans-serif">';
 const line=(x,y,r,s,c='#ab9075',w=20)=>{a+='<path d="M'+[x*1000,y*1000]+' L'+[r*1000,s*1000]+'" stroke="'+c+'" stroke-width="'+w+'"/>'};
 const rect=([x,z,r,s],fill,stroke='none',rad=0)=>{a+='<rect x="'+x*1000+'" y="'+z*1000+'" width="'+(r-x)*1000+'" height="'+(s-z)*1000+'" rx="'+rad+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="16"/>'};
 const label=(x,z,t,h=270,c='#5b4d3f',ang=0)=>{a+='<text transform="translate('+x*1000+' '+z*1000+') rotate('+ang+')" font-size="'+h+'" text-anchor="middle" dominant-baseline="central" fill="'+c+'">'+t+'</text>'};
 const arc=(x,y,d,s,w)=>{line(x,y,x,y+w*s);a+='<path d="M'+[x*1000,(y+s*w)*1000]+' a'+[w*1000,w*1000]+' 0 0 '+(s*d<0?1:0)+' '+[w*d*1000,-w*s*1000]+'" fill="none" stroke="#ba9470" stroke-width="14"/>'};
 const wood='#dcb68b',bed='#e5ded0',pen='#60564d',ink='#342d26';
 rect([0,0,13.35,11],'#eee9df');rect([3.7,.25,9.55,10.75],'#fffefa');rect([.25,.25,3.45,4],'#fffbf5');rect([3.475,11,9.875,12.80],'#49484b','#242327');
 for(let n=0;n<7;n++)rect([3.475,12.8+n*.3,9.875,13.1+n*.3],'#535255','#222126');
 for(const x of basalt.joints)line(x,11,x,14.9,'#848487',12);for(const y of basalt.rows)line(3.475,y,9.875,y,'#929194',16);
 rect([4.56,7.13,8.12,9.98],'#e9decb');
 for(const b of walls)rect(b,pen);
 for(const [l,r,z] of windowsPlan){
 rect([l,z,r,z+.25],'#d6e6e6','#607b7d');line(l,z+.125,r,z+.125,'#537074');
 for(const m of z?[l+.62,r-.62]:[l+(l===4.05?.62:1.484)])line(m,z,m,z+.25,'#537074',30);
 if(l!==4.05)label((l+r)/2,z?11.32:-.32,z?'C1':'C2',264,'#31595b')
 }
 label(5.10,-.32,'C6',264,'#31595b');label(8.15,11.28,'C3',264,'#fff');
 for(const [l,r] of [[6.95,7.4],[8.9,9.35]])rect([l,10.75,r,11],'#d6e6e6','#607b7d');
 for(const [l,r,z] of openings.slice(2))arc(l<5?r:l,z+.125,l<5?-1:1,z<5?-1:1,.96);
 arc(7.4,10.875,1,-1,.75);arc(8.9,10.875,-1,-1,.75);arc(6.15,.125,-1,1,.87);
 for(const [k,b] of Object.entries(fit))rect(b,k==='tv'?pen:k.startsWith('sofa')||k.startsWith('bed')||k==='studySettee'?'#f7eeec':['coffee','eastCab','northCab'].includes(k)?'#976543':wood,'#957659',k==='coffee'?228:['table','sofa','dining'].includes(k)?79:10);
 if(isB){
 label(5.34,8.55,'→',350);label(7.45,8.55,'←',350);
 }else{line(6.51,7.76,6.51,9.34);line(6.52,8.55,7.13,8.55);label(6.87,8.58,'→',350)}
 label(9.28,8.78,'75″',225,'white',-90);
 if(!lighting){label(isB?6.395:5.725,8.55,isB?'2600 × 1040':'2400 × 850',216,ink,90);label(5.10,2.225,'1350',207,ink,90)}
 for(const [x,z] of [...(isB?[]:[[5.10,8.105],[5.1,8.99]]),[1.39,1.922],[4.54,1.91],[5.665,1.91],[4.54,2.54],[5.665,2.54]])rect([x-.19,z-.19,x+.19,z+.19],bed,'#957659',91);
 line(6.565,.85,6.565,3.4,pen,35);line(6.619,.85,6.619,3.4,pen,22);
 for(const z of [.85,1.4875,2.125,2.7625,3.4])line(6.53,z,6.65,z,pen,40);
 label(6.89,2.125,'移门 2550',208,pen,90);
 for(const k of ['bedSW','bedSE','bedNE']){
 const [l,t,r,b]=fit[k],q=l>5?r-.37:l+.37;line(q,t,q,b);
 }
 for(const q of [[.25,6.35,2.35,6.9],[11.25,4.45,13.10,5.05],[11.25,5.3,13.10,5.9],[12.52,3.41,13.1,4.45],[12.52,5.9,13.1,6.924],[9.81,.71,10.23,1.85],[9.81,9.21,10.23,10.35]])rect(q,'#d7c8b5','#988674');
 line(2.04,4.25,2.04,5.20,'#576f66',48);line(2.107,5.156,2.107,6.10,'#576f66',48);
 label(2.323,5.166,'移门',173,'#436458',90);
 label(1.85,10.28,'窗边榻榻米',218);
 for(const [x,z,t] of [[1.52,8.28,'西南卧'],[11.86,9,'东南卧'],[11.92,1.76,'东北卧']])label(x,z,t,240);
 label(1.25,5.15,'卫浴');label(1.905,2.70,'西北书房',243);label(1.905,3.06,'3200 × 3750',172);
 label(4.84,3.47,'餐厅');label(8.06,1.66,'厨房');label(8.2,4.86,'北墙小柜',220);
 label(6.62,5.49,'横 过 道');label(5.453,6.684,'客厅',241);label(6.64,12.04,'←  有顶门厅  →',230,'white');label(6.665,15.19,'南 入 户  ·  七 级 台 阶',248);
 label(6.635,-.78,'13 350 mm',240);label(13.79,5.5,'11 000 mm',240,pen,-90);label(12.48,12.58,'北',317);line(12.48,12.21,12.48,11.65,pen,36);
 a+='<path fill="#60564d" d="M12480 11520l-120 330 120-69 120 69z"/>';
 if(lighting){

 for(const c of ceilingScheme(isB)){
  a+='<g data-lamp-room="'+c.id+'"><title>'+c.name+'</title>'+tileGridSVG(c)+ceilingMarks(c).join('')+'</g>';
 }
 }else if(mode==='camera'){
  // 取景点采用相机原坐标。院外 19 号机位在图外，用台阶下沿的箭头表示。
  for(const i of order){
   let [,x,y,u,v]=shots[i];
   const angle=Math.atan2(u-x,y-v)*180/Math.PI;
   if(i===19)y=14.54;
   a+='<g data-point="'+i+'" tabindex="0" role="button" aria-label="查看'+titles[i]+'" transform="translate('+x*1000+' '+y*1000+')"><title>'+titles[i]+'</title><path d="M-138 -150 L0 -397 L138 -150" fill="#b55c38" transform="rotate('+angle+')"/><circle r="240" stroke="#fff" stroke-width="24" fill="'+(current===i?'#ba5424':'#47392e')+'"/>';
   label(0,0,String(order.indexOf(i)+1).padStart(2,'0'),219,'white');a+='</g>';
  }
 }else{
  const rows=schedule();
  for(const {id,name,rect:b,size} of rows){
   const [l,t,r,s]=b;
   a+='<g data-item="'+id+'" tabindex="0" role="button" aria-label="'+name+' '+size+' 毫米"><title>'+name+' · '+size+' mm</title>';
   if(id.startsWith('cool'))rect(b,'#d3e6e6','#50757b',40);
   if(id==='shower')rect(b,'#c8dfd9','#5a807f',30);
   if(/^(teaSeat|floorLamp)/.test(id))rect(b,'#ba8966','#81533e',160);
   if(['files','wash','shower','fridge','tower'].includes(id))label((l+r)/2,(t+s)/2,({files:'文印',wash:'洗',shower:'淋浴',fridge:'冰箱',tower:'空'})[id],186,ink,id==='files'?90:0);
   rect(b,'transparent');a+='</g>';
  }
  const item=rows.find(r=>r.id===selected);
  if(item){
   const [l,t,r,s]=item.rect,mid=(l+r)/2,center=(s+t)/2;
   const x=Math.max(2.25,Math.min(mid,11.25)),y=t<2?s+1.15:t-1.24;
   const co='#a6421e';
   a+='<g id="itemMeasure" pointer-events="none">';
   rect(item.rect,'#ee8b4452',co,24);
   const dx=Math.round((r-l)*1000),dy=Math.round((s-t)*1000);
   line(l,t-.19,r,t-.19,co,32);line(r+.19,t,r+.19,s,co,32);
   for(const q of [l,r])line(q,t-.27,q,t-.11,co,35);
   for(const q of [t,s])line(r+.11,q,r+.27,q,co,35);
   rect([mid-.428,t-.52,mid+.428,t-.242],'#fff8e8','none',50);
   label(mid,t-.38,dx,214,co);
   rect([r+.238,center-.421,r+.526,center+.421],'#fff8e8','none',55);
   label(r+.384,center,dy,214,co,90);
   line(x,y,mid,t<2?s:t-.52,co,27);
   rect([x-2.38,y-.51,x+2.38,y+.51],'#422e21','#fff7ef',150);
   label(x,y-.2,item.name,321,'#fff');label(x,y+.215,item.size+' mm',302,'#ffd7ad');
   a+='</g>'
  }
 }
 return a+'</svg>'
}
function furniturePanel(figure,aside,selected,mode){
 const rows=schedule(),camera=mode==='camera',o=rows.find(r=>r.id===selected)||rows[0];
 const match=similar[o.ref],target=match?'https://www.ikea.cn/cn/zh/p/'+match[1]+'/':'';
 const selector=camera?order.map((k,j)=>'<option value="'+k+'" '+(current===k?'selected':'')+'>'+numbers(j)+' · '+titles[k]+'</option>').join(''):
  Object.keys(finishes).map(zone=>'<optgroup label="'+zone+'">'+rows.filter(r=>r.zone===zone).map(r=>'<option value="'+r.id+'" '+(o.id===r.id?'selected':'')+'>'+r.name+'</option>').join('')+'</optgroup>').join('');
 figure.innerHTML='<div class="tabs chooseMap"><button id="measure" class="'+(!camera?'active':'')+'">家具尺寸</button><button id="pins" class="'+(camera?'active':'')+'">机位分布</button></div>'+diagram(false,mode,camera?'':o.id);
 aside.innerHTML='<select aria-label="'+(camera?'选择机位':'选择家具')+'" id="itemSelect">'+selector+'</select>'+
 (camera?'<h3>按机位看房</h3><p>箭头为拍摄方向。台阶正视机位实际位于院内。点图上的编号进入对应场景。</p>':
 '<div class="spec"><h3>'+o.name+'</h3><strong>'+o.size+' <small>mm</small></strong><p>长或宽 × 进深 × 高度</p></div><p>'+o.finish+'</p><p>'+o.use+'</p><p class="fine">点图上家具或用清单切换。蓝绿色细框为壁挂机。图面数字表示东西、南北两向占地。</p><button class="action primary" id="viewItem">看'+titles[o.view]+'</button>'+
 extraSpec(o)+'<article><h4>'+o.zone+' · 配色与做法</h4><p>'+finishes[o.zone]+'</p></article>'+
 (match?'<article><h4>相近款参考</h4><a target="_blank" rel="noopener noreferrer" href="'+target+'">'+match[0]+' ↗</a><p class="fine">'+(match[2]||'参考造型和用料，购买前按商品页核对成品尺寸。')+'</p></article>':''))+
 '<article><h4>客厅布置</h4><button class="action" id="arrange">'+(isB?'改看阅读起居':'改看大桌围坐')+'</button><p>客厅净开间约 5850，进深约 4400。横过道净深约 1850，北柜前约 1550。</p></article>'+
 '<button class="action" id="stoneView">门厅排砖图</button><button class="action" id="savePlan">保存当前图</button><button class="action" id="to3">全屋俯视</button><p class="fine">单位为毫米。层高 3900，房间净尺寸按原图比例换算。家具、设备及吊顶尺寸为设计值，定制与施工前需复尺。</p>';
 const pick=id=>camera?selectFromPanel(+id):showPlan(0,0,id);
 $('itemSelect').onchange=e=>pick(e.target.value);
 $('measure').onclick=()=>showPlan(0,0,o.id);
 $('pins').onclick=()=>showPlan(0,0,o.id,'camera');
 if(!camera&&o.id.startsWith('sofa')){
  const opt=document.createElement('button');opt.textContent='沙发数量比选';opt.className='action';opt.onclick=()=>sofaOptions();$('viewItem').after(opt)
 }
 if(!camera)$('viewItem').onclick=()=>selectFromPanel(o.view);
 $('arrange').onclick=()=>{isB=!isB;refreshSources();show(current);showPlan(0,0,o.id,mode)};
 figure.querySelectorAll('[data-point],[data-item]').forEach(el=>{
  el.onclick=()=>pick(el.dataset.item??el.dataset.point);
  el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.onclick();figure.querySelector('[data-item="'+el.dataset.item+'"]')?.focus({preventScroll:true})}};
 });
 $('to3').onclick=()=>openModel(-1);
 $('stoneView').onclick=openPorch;
 $('savePlan').onclick=()=>download('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(diagram(false,mode,o.id)),'原木-'+(camera?'机位':o.name)+'.svg')
}
function showPlan(index=0,w=0,selected='sofa',mode='measure'){
 $('mapbody').classList.remove('maxSeat');$('paneltitle').textContent='首层户型';
 $('maptabs').querySelectorAll('button').forEach(b=>{const i=Number(b.dataset.plan);b.classList.toggle('active',i===index);b.onclick=()=>showPlan(i)});
 const figure=$('drawing'),aside=$('aside');
 if(index===0){
  furniturePanel(figure,aside,selected,mode)
 }else if(index===3){
 figure.innerHTML=diagram(true);

 aside.innerHTML='<h3>全屋吊顶与灯位</h3><p>棕虚线表示回光槽，带方向的小圆点是洗墙灯，厨卫方格是集成吊顶，浅黄色矩形是灯板，短横纹预留给风暖换气模块。细长实线是线灯，橙线表示柜底和局部照明。点下方房间看仰视图、尺寸和分组亮度。</p><div class="lampRoomGrid">'+ceilingScheme(isB).map(c=>'<button class="action" data-room-link="'+c.id+'">'+c.name+'</button>').join('')+'</div><p class="fine">上北下南，单位毫米。层高 3900，净高待复测。公共区 3000 K，桌面和镜前局部 3500 K，建议 Ra≥90。复核梁底、风口、窗帘盒和驱动检修位置后再开孔。</p><button class="action" id="saveLights">保存灯位图</button><button class="action primary" id="nightview">看夜景</button>';
 aside.querySelectorAll('[data-room-link]').forEach(btn=>btn.onclick=()=>showLighting(btn.dataset.roomLink));
 figure.querySelectorAll('[data-lamp-room]').forEach(g=>g.onclick=()=>showLighting(g.dataset.lampRoom));
 $('saveLights').onclick=()=>download('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(diagram(true)),'原木-灯位图.svg');
 $('nightview').onclick=()=>selectFromPanel(5);
 }else{
 const [id,where,size,loc,divs,delta]=windowInfo[w];
 figure.innerHTML='<div class="tabs">'+windowInfo.map((t,k)=>'<button class="'+(w===k?'active':'')+'">'+t[0]+'</button>').join('')+'</div>'+openingDiagram(w);
 figure.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>showPlan(2,i));
 aside.innerHTML='<h3>'+id+' · '+where+'</h3><p>'+loc+'</p><article><h4>'+size+' mm</h4><p>'+divs+'</p><h4>与水电图核对</h4><p>'+delta+'</p></article><p class="fine">门窗表共 8 樘。型号按数量、宽度与朝向匹配。图中框内尺寸以原表为准，安装标高按业主补充。模型保留原洞中心线，宽差仅作对照，未扩洞。开工前复核成品框外尺寸、结构洞口和收边。</p><button id="chartView" class="action">查看对应空间</button>';
 $('chartView').onclick=()=>selectFromPanel([14,15,4,6][w])
 }
 aside.scrollTop=0;$('panel').scrollTop=0;
}
// 和三维模型共用东西向分缝，图上方为北。门廊平台采用实际平面比例。
function porchPlan(){
 const x=v=>Math.round((v-3.475)*1000),y=v=>Math.round((v-11)*1000);
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-520 -1250 7440 5900" aria-label="门廊与台阶分缝" style="font-family:PingFang SC, Microsoft YaHei,sans-serif">';
 function text(a,b,label,h=155,c='#513e30'){s+='<text x="'+a+'" y="'+b+'" fill="'+c+'" font-size="'+h+'" text-anchor="middle" dominant-baseline="middle">'+label+'</text>'}
 function ln(a,b,c,d,col='#a0978d',w=10){s+='<path d="M'+a+' '+b+' L'+c+' '+d+'" stroke="'+col+'" stroke-width="'+w+'"/>'}
 function fill(a,b,w,h,col){s+='<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" fill="'+col+'"/>'}
 text(3200,-1010,'北  ·  室内',188);
 fill(0,-230,6400,230,'#ab9783');fill(x(3.9),-230,2400,230,'#aecaca');fill(x(6.95),-230,2400,230,'#efe1cb');
 text(x(5.1),-500,'客厅南窗');text(x(8.15),-500,'南门门槛');
 fill(0,0,6400,1800,'#48484b');
 for(let i=0;i<7;i++){
  const y0=1800+300*i;
  fill(0,y0,6400,300,'#5b595b');fill(0,y0+259,6400,41,'#29272b');
  text(-225,y0+154,String(7-i));
 }
 for(const u of basalt.joints)ln(x(u),0,x(u),3900,'#928f90',9);
 for(const t of basalt.rows)ln(0,y(t),6400,y(t),'#beb9b4',13);
 ln(0,1800,6400,1800,'#252326',32);
 for(const k of [200,6200])fill(k-266,1334,532,532,'#242326');
 for(const id of ['shoes','bench']){
  const [l,t,r,d]=fit[id];fill(x(l),y(t),x(r)-x(l),y(d)-y(t),'#d3ae83');
 }
 text(x(5.005),190,'换鞋凳',132);
 text(3200,755,'长边沿东西向铺设',178,'#ffebcd');
 ln(1210,1050,5190,1050,'#ffe0ac',22);
 for(const [p,q] of [[1210,1],[5190,-1]])for(const d of [-1,1])ln(p,1050,p+q*185,1050+d*82,'#ffe0ac',22);
 text(3200,4370,'南  ·  庭院',185);text(-249,1050,'西',169);text(6650,1050,'东',169);
 return s+'</svg>'
}
function openPorch(){
 const figure=$('drawing'),aside=$('aside');
 figure.innerHTML=porchPlan();
 aside.innerHTML='<h3>门厅 · 横向排砖</h3><p>'+finishes.门厅+'</p><p>图上方为屋内，台阶从庭院向上数七级。门厅进深约 1800，横缝与门槛平行，纵向短缝与踏面接缝对齐。</p><p class="fine">示意尺寸均为毫米。现场砖规格、缝宽、柱脚切口和每级高度需实测后再下料。</p><button id="sidePorch" class="action primary">门廊侧看</button><button id="frontPorch" class="action">院内正看</button><button class="action" id="saveStone">保存分缝图</button>';
 $('sidePorch').onclick=()=>selectFromPanel(4);
 $('frontPorch').onclick=()=>selectFromPanel(19);
 $('saveStone').onclick=()=>download('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(porchPlan()),'门厅排砖.svg');
 aside.scrollTop=0;panel.scrollTop=0
}

// 从家具卡同步绘制尺寸小样。转角柜单独标明可操作面，避免把重合区算两遍。
function extraSpec(o){
 const sofa=o.id==='sofa'||o.id==='sofaB',robe=/^(ne|se)(Return|Robe)$/.test(o.id);
 if(!sofa&&!robe)return '';
 const n=o.id.startsWith('ne'),fill=n?'#a8bcb3':'#d6aa98';
 let a='<article class="dimension"><h4>'+(sofa?'同款三人位 · 正立面':'L 形衣柜 · 分区示意')+'</h4><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 '+(sofa?'172':'280')+'" role="img" aria-label="'+(sofa?'三人沙发宽两米二，座高四十五厘米':'主柜和回折柜内部分区')+'">';
 function rect(x,y,w,h,c,r=1){a+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="#86684d" stroke-width=".8" rx="'+r+'"/>'}
 function lab(x,y,v,r=0){a+='<text transform="translate('+x+' '+y+') rotate('+r+')" font-size="12" fill="#5c422f" text-anchor="middle">'+v+'</text>'}
 if(sofa){
  rect(29,140,10,18,'#805434');rect(285,140,10,18,'#805434');
  rect(18,119,288,26,'#d8bca3',5);
  for(let j=0;j<3;j++){
   rect(35+j*85,40,83,62,'#e7d8c7',10);rect(35+j*85,94,83,28,'#f4e7dc',6);
   if(j<2)rect(18+j*272,72,16,65,'#e3cbb6',5)
  }
  lab(162,20,'←    外宽 2200    →');lab(327,100,'高度 820',90);lab(162,85,'三块坐垫各约 650');lab(162,113,'座高 450')
 }else{
  rect(25,30,142,222,'#d0aa7e');rect(194,30,133,222,'#d0aa7e');
  for(const [x,w] of [[29,134],[198,125]]){
   for(let j=0;j<2;j++)rect(x,34+j*37,w,34,'#f7f2e8');
   lab(x+w/2,55,'换季寝具');lab(x+w/2,92,'备用收纳')
  }
  rect(29,109,64,139,'#f9edda');rect(97,109,66,139,'#f9edda');
  for(const x of [35,103])rect(x,120,53,2,'#86684d');
  rect(102,183,55,2,'#86684d');lab(61,181,'长衣');lab(130,152,'短衣');lab(130,219,n?'短衣':'叠放');
  rect(198,109,64,139,'#f5e6d2');rect(204,120,51,2,'#86684d');
  lab(230,179,'次日衣物');rect(266,109,57,36,'#f5f1ea');rect(266,148,57,48,fill);
  lab(294,177,'灯格');
  const k=n?2:3;
  for(let j=0;j<k;j++){rect(266,199+j*49/k,57,49/k-1,'#efd8bd');rect(284,202+j*49/k,19,1,'#86684d')}
  lab(96,19,'主柜 1850');lab(260,19,'回折 1030');lab(95,271,'明面 1200');lab(259,271,'550 挂区 · 430 端格');lab(347,144,'总高 3720',90)
 }
 return a+'</svg><p class="fine">'+(sofa?'进深 760，扶手各 120。沙发与桌子居中对齐。阅读长桌两头各伸出 100，围坐大桌两头各伸出 200。':'主柜 1850 扣除回折柜深 600、收口 50，留 1200 开门面。回折端另留 50 转角封板。'+(n?'灰青背板，端格下设双抽。':'浅陶背板，端格下设三抽。')+'柜体深 600，上层约 1340 分两格。门板与五金留量由定制厂复核。')+'</p></article>'
}

// 日间南窗机位横向比较。两个三人位方案直接引用正式平面，旧方案留作尺寸对照。
function sofaOptions(pick=isB?1:4){
 openPanel('floor','客厅 · 沙发比选');
 $('maptabs').querySelectorAll('button').forEach(b=>{const i=Number(b.dataset.plan);b.classList.remove('active');b.onclick=()=>showPlan(i)});
 $('mapbody').classList.remove('maxSeat');
 const reading=pick===3||pick===4,wide=pick===1||pick===4,three=pick===2;
 const base=arrangements[reading?0:1];
 const shift=three ? .15 : 0;
 const moved=([x,y,r,s])=>[x+shift,y,r+shift,s];
 const m=wide?base:reading?{...base,table:[5.3,7.50,6.15,9.60],sofa:[6.35,7.55,7.11,9.55]}:
  {...base,table:moved([5.725,7.35,6.765,9.75]),sofa:moved([4.81,7.55,5.57,9.55]),sofaB:moved([6.92,7.55,7.68,9.55]),guest:[5.91,6.51,6.58,7.18],coffee:three?[7.64,6.89,8.1,7.35]:[7.03,6.935,7.49,7.395]};
 const {table,sofa:west,sofaB:east,guest,coffee}=m;
 const delta=(a,b)=>Math.round((a-b)*1000),cx=r=>(r[0]+r[2])/2,cz=r=>(r[1]+r[3])/2;
 const length=delta(table[3],table[1]),depth=delta(table[2],table[0]);
 const types=['原来两张双人位','两张三人位','三张独立沙发','阅读起居 · 双人位','阅读起居 · 三人位'];
 const sw=['原双人位','两张三人位','三张沙发','阅读双人位','阅读三人位'];
 const dimensions=delta(west[3],west[1])+' × '+delta(west[2],west[0])+' × 820';
 const photoURL=[seatPictures[0],catalog.B31.still,seatPictures[1],seatPictures[2],catalog.A31.still][pick];
 let svg='<svg class="comparePlan" xmlns="http://www.w3.org/2000/svg" viewBox="3370 5720 6590 5720" role="img" aria-label="'+types[pick]+'平面试排">';
 function rect([l,n,r,s],c,rad=18,stroke='#8c755d'){
  svg+='<rect x="'+l*1000+'" y="'+n*1000+'" width="'+(r-l)*1000+'" height="'+(s-n)*1000+'" fill="'+c+'" rx="'+rad+'" stroke="'+stroke+'" stroke-width="12"/>'
 }
 function txt(x,z,t,ang=0,c='#533a27',size=188){svg+='<text transform="translate('+x*1000+' '+z*1000+') rotate('+ang+')" text-anchor="middle" dominant-baseline="middle" font-size="'+size+'" fill="'+c+'">'+t+'</text>'}
 rect([3.70,6.35,9.55,10.75],'#fffcf6',0);
 for(const b of walls.filter(([x,z,r])=>z>=6.1&&r>3.45&&x<9.8&&z<11))rect(b,'#665c51',0);
 rect([3.90,10.75,6.30,11],'#c6dcdf');txt(5.1,11.22,'南窗');
 txt(8.15,11.22,'入户门 ↑');
 for(const x of [7.4,8.9]){const a=x<8?1:-1;svg+='<path fill="none" stroke="#9c7c55" stroke-width="16" d="M'+x*1000+' 10875v-750a750 750 0 0 '+(a>0?1:0)+' '+a*750+' 750"/>'}
 txt(6.625,5.99,'北侧横过道',0,'#68685d',206);
 for(const [id,label] of [['tea','茶柜'],['books','书柜'],['tv','电视'],['eastCab','小柜'],['tower','空调']]){
  const q=m[id];rect(q,id==='tv'?'#54483b':'#ddc4a1');
  txt((q[0]+q[2])*.5,(q[1]+q[3])*.5,label,id==='tower'?0:90,id==='tv'?'white':'#473623',160)
 }
 rect(table,'#d7a572',95);txt(cx(table),cz(table),length+' × '+depth,90);
 function seat(b,count,h=false){
  const [l,t,r,s]=b;rect(b,'#ead7be',105);
  for(let i=0;i<count;i++){
   const x=h?(r-l-.14)/count:0,z=h?0:(s-t-.24)/count;
   rect([l+.07+i*x,t+.12+i*z,h?l+.06+(i+1)*x:r-.07,h?s-.06:t+.11+(i+1)*z],'#fbf1df',59)
  }
  txt((l+r)*.5,(t+s)*.5,h?'1300':String(delta(s,t)),h?0:90)
 }
 seat(west,wide?3:2);
 if(reading){
  // 阅读桌西面两张木椅，背面紧邻一张朝东的沙发，电视与沙发中间为椭圆几。
  for(const z of [8.105,8.99])rect([4.91,z-.19,5.29,z+.19],'#d4b590',82);
  txt(4.48,8.55,'木椅',90);
  txt(7.34,8.55,'→',0,'#406355',267);
  txt(8.53,8.55,'↔ '+delta(m.tv[0],coffee[2]),0,'#406355',171);
 }else{
  seat(east,wide?3:2);
  txt((m.books[2]+west[0])/2,8.65,'↔ '+delta(west[0],m.books[2]),0,'#406355',167);
  txt((m.tv[0]+east[2])/2,8.65,'↔ '+delta(m.tv[0],east[2]),0,'#406355');
 }
 if(three)seat([5.745,6.46,7.045,7.16],2,true);
 else{rect(guest,'#a9b299',230);txt(cx(guest),cz(guest),'单椅',0,'#27382a',160)}
 rect(coffee,'#87603e',250);
 txt(cx(table),10.24,'桌端留 '+delta(10.75,table[3]),0,'#406355',174);
 svg+='</svg>';
 $('drawing').innerHTML='<div class="tabs chooseMap seatChoices" aria-label="座位布置">'+sw.map((s,i)=>'<button data-seat="'+i+'" aria-pressed="'+(i===pick)+'" class="'+(i===pick?'active':'')+'">'+s+'</button>').join('')+'</div><img id="seatPhoto" src="'+photoURL+'" alt="'+types[pick]+' · 日间试排"><button class="action" id="enlargeSeat">放大看布艺与比例</button>';
 $('aside').innerHTML='<h3>'+types[pick]+'</h3><p>'+[
  '两张双人位配一把单椅，平时坐 5 人。另有两个收纳凳可临时加座。',
  '推荐这一组。每侧三人，北端保留活动单椅。扶手各约 120，三块坐垫每块约 650。桌长 2600，沙发比桌子短 400，两端各退 200。',
  '第三张用 1300 × 700 × 790 的无扶手小双人位，替换北端绿椅。与两侧沙发端头只隔约 390，坐里面的人进出不方便。建议把第三张做成可移动软凳。',
  '保留原来的单张双人沙发，背后配 2100 长桌和两把木椅。两端各多出 50，桌南端留 1150。',
  '一张三人位朝东看电视，背后是 2400 长桌和两把木椅。与原阅读布局相比，沙发加长 200，桌面加长 300，两端各伸出 100。'
 ][pick]+'</p><p>'+(reading?'沙发 ':'长边每张 ')+dimensions+' mm<br>长桌 '+length+' × '+depth+' × 770 mm</p>'+svg+
 '<p class="fine">'+(reading?'桌边与沙发背相隔 200，椭圆几至电视脚架约 1020。':pick?'茶柜边约 810，书柜边约 960。':'书柜旁为 810，茶柜端局部收窄。')+' 标注为设计净距，单位毫米。效果图用于比较座位比例。全景和漫游采用 2200 三人位。</p><button id="openMain" class="action">看三人位围坐</button>';
 $('drawing').querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>sofaOptions(Number(b.dataset.seat)));
 $('enlargeSeat').onclick=$('seatPhoto').onclick=()=>{const max=$('mapbody').classList.toggle('maxSeat');$('enlargeSeat').textContent=max?'收起查看尺寸':'放大看布艺与比例'};
 $('openMain').onclick=()=>{isB=true;nightMode=false;refreshSources();selectFromPanel(31)};
 const btn=document.createElement('button');btn.id='openReading';btn.className='action';btn.textContent='看三人位阅读';
 btn.onclick=()=>{isB=false;nightMode=false;refreshSources();selectFromPanel(31)};
 $('aside').append(btn);
 $(reading?'openReading':'openMain').classList.add('primary');
 $('aside').scrollTop=0;panel.scrollTop=0;
}



// ui.js
const $=id=>document.getElementById(id);
// Chrome 不能把 file: 图片直接交给 WebGL。工程复用旁边的全套素材，
// 会员包使用自身目录，两者都只在切换机位时加载一张全景。
const fromDisk=location.protocol==='file:';
const localLibrary=fromDisk && document.currentScript.dataset.library;
function readTextureScript(name){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=(localLibrary||'./')+'js/'+name+'.js';
  script.onload=()=>{script.remove();resolve(script.dataset.pano)};
  script.onerror=()=>{script.remove();reject(new Error('缺少离线素材 '+name))};
  document.head.append(script)
 })
}
const libraryReady=localLibrary && readTextureScript('surfaces').then(()=>{
 const index=localLibrary+'全部素材.html';
 const home=document.querySelector('.studio-home');
 home.href=index;home.title='返回全部素材';home.setAttribute('aria-label','原木家宅，返回全部素材');
 home.querySelector('.back-label').lastChild.textContent='全部素材';
 document.querySelector('.resources a').href=index+'#6';
 const drawings=document.querySelector('.design-link');
 drawings.href=index+'#7';drawings.firstChild.textContent='设计图纸 ';
 return true
},()=>false);
const icons={lighting:'M10 2h4m-2 0v6m-8 8a8 8 0 0 1 16 0H4m5 0a3 3 0 0 0 6 0M4 20l-1 1m17-1 1 1m-9 0v1',
 pano:'M2 5Q12 9 22 5V18Q12 14 2 18ZM6 21q6 3 12 0m-2-2 2 2-1 2M12 2v2',map:'M2 21V5l12-3v9h8v10H2ZM7 14h2',cube:'M12 1.75 22 7.4v9.3L12 22 2 16.7V7.4L12 1.75ZM2 7.4l10 5.5 10-5.5M12 13v9',book:'M12 6C9 3 6 3 1.5 5v15c4-2.5 7-2.5 10.5.2 3.5-2.7 6.5-2.7 10.5-.2V5C18 3 15 3 12 6v14',full:'M8 2H2v6m14-6h6v6M2 16v6h6m8 0h6v-6',prev:'m16 3-9 9 9 9',next:'m8 3 9 9-9 9',plus:'M17.5 10a7.7 7.7 0 1 1-15.4 0 7.7 7.7 0 1 1 15.4 0ZM15.5 15.5 22 22M6.4 10h6.8M9.8 6.6v6.8',minus:'M17.5 10a7.7 7.7 0 1 1-15.4 0 7.7 7.7 0 1 1 15.4 0ZM15.5 15.5 22 22M6.4 10h6.8',hide:'M4 20 20 4M5 16Q2.5 14 1 12q5-8 14-6m4 2q2.5 2 4 4-5 8-14 6M9 13a3.2 3.2 0 0 1 4-4m2 2a3.2 3.2 0 0 1-4 4',play:'M5 3.6q0-2 1.8-1l14 8.6q1.1.8 0 1.6l-14 8.6q-1.8 1-1.8-1Z',pause:'M7 3v18m10 0V3',exit:'M5 5l14 14M5 19 19 5',diagonal:'M4 20 20 4M5 4h15v15'};
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>{b.innerHTML=icon(b.dataset.icon)+b.innerHTML;b.setAttribute('aria-label',b.title)});
$('detail').innerHTML+=icon('diagonal');
// 写实图以同编号模型画面为构图参照。切换方案时主图、缩略图和全景一起切换。
let photos,panos,activePose=0,nightMode=false;
// 白天和夜景逐张对应。只有客厅机位才按座位布局选图。
function asset(i){
 if(i===5)i=0;
 return catalog[(isB&&alternatives.includes(i)?'B':'A')+numbers(i-1)]
}
function setTime(n){nightMode=n;refreshSources();show(current)}
$('day').onclick=()=>setTime(false);$('night').onclick=()=>setTime(true);
function refreshSources(){
 selectLayout(isB);
 photos=shots.map((_,i)=>nightMode?asset(i).night:asset(i).still);
 $('day').setAttribute('aria-pressed',String(!nightMode));$('night').setAttribute('aria-pressed',String(nightMode));
 panos=shots.map(([title,x,z,u,v,h,fov,pitch],i)=>({title,yaw:Math.atan2(u-x,z-v),pitch:pitch*Math.PI/180,views:[i],zoom:views[i][5],src:(nightMode&&asset(i).nocturne)||asset(i).sphere}));
 for(const [j,button] of [...$('film').children].entries())button.firstChild.src=thumb(groups[j][1]);
 $('aLayout').setAttribute('aria-pressed',String(!isB));$('bLayout').setAttribute('aria-pressed',String(isB));
}
function thumb(i){return nightMode?asset(i).darkthumb:asset(i).thumb}
function switchTo(b){
 isB=b;refreshSources();show(alternatives.includes(current)?current:0)
}
$('aLayout').onclick=()=>switchTo(false);$('bLayout').onclick=()=>switchTo(true);
let zoomTime=0,current=0,playing=null,zoom=1,dx=0,dy=0,drag=null,house;
const panel=$('panel'),scene=$('scene'),viewer=$('viewer'),photo=$('photo');
const numbers=i=>String(i+1).padStart(2,'0');
function download(url,name){
 if(name.endsWith('.svg')&&!(localLibrary&&window.mjSurfaces))return window.mjExport(()=>saveFile(url,name));
 saveFile(url,name)
}
function saveFile(url,name){const link=document.createElement('a');link.href=url;link.download=name;link.click()}
function togglePlay(on){
 clearInterval(playing);playing=on?setInterval(()=>show(order[(order.indexOf(current)+1)%order.length],true),5600):null;
 $('play').innerHTML=icon(on?'pause':'play');$('play').title=on?'暂停播放':'自动播放';$('play').setAttribute('aria-label',$('play').title)
}
function updateZoom(z){
 zoom=Math.max(1,Math.min(5,z));const w=photo.clientWidth,h=photo.clientHeight,k=Math.min(w/scene.naturalWidth,h/scene.naturalHeight)*zoom;
 const limit=(d,l)=>Math.max(-Math.max(0,l),Math.min(Math.max(0,l),d));
 dx=limit(dx,(k*scene.naturalWidth-w)/2);dy=limit(dy,(k*scene.naturalHeight-h)/2);
 viewer.classList.toggle('zoomed',zoom>1);$('zoomtools').hidden=zoom<=1;scene.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';$('percent').textContent=Math.round(zoom*100)+'%';
}
function reset(){viewer.classList.remove('clean');dx=dy=0;updateZoom(1)}
function show(i,auto=false){
 if(i===5){nightMode=true;i=0;refreshSources()}
 $('seating').hidden=!alternatives.includes(i);
 if(!auto)togglePlay(false);reset();current=i;const id=groups.findIndex(([name,k])=>([27,28].includes(i)?k===27:shots[k][8]===shots[i][8]));
 scene.src=photos[i];scene.alt=titles[i]+' · 写实效果图';$('num').innerHTML=numbers(order.indexOf(i))+' <small>/ '+order.length+'</small>';
 $('name').textContent=titles[i];$('name').classList.toggle('long',titles[i].length>2);
 $('flip').hidden=false;
 [...$('film').children].forEach((b,k)=>b.setAttribute('aria-current',String(id===k)));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)scene.animate([{opacity:.65},{opacity:1}],{duration:290})
}
function turn(step){show(order[(order.indexOf(current)+step+order.length)%order.length])}
refreshSources();
for(const [label,i] of groups){
 const b=document.createElement('button'),img=new Image();img.src=thumb(i);img.alt='';b.append(img,label);b.onclick=()=>show(i);$('film').append(b);
}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);$('flip').onclick=()=>{
 openPanel('gallery','全部机位  ·  '+(nightMode?'夜景':'日景'));
 $('gallery').replaceChildren();
 for(const i of order){
 const button=document.createElement('button'),img=new Image();img.src=thumb(i);img.alt='';button.append(img,numbers(order.indexOf(i))+'　'+titles[i]);
 button.setAttribute('aria-current',String(i===current));button.onclick=()=>selectFromPanel(i);$('gallery').append(button)
 }
};
$('play').onclick=()=>togglePlay(!playing);
$('zoom').onclick=()=>{togglePlay(false);zoomTime=performance.now();updateZoom(1.75)};
$('plus').onclick=()=>updateZoom(zoom*1.29);$('minus').onclick=()=>updateZoom(zoom/1.29);$('unzoom').onclick=reset;
$('hide').onclick=()=>{togglePlay(false);viewer.classList.add('clean')};
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else viewer.classList.add('clean')}
 catch{viewer.classList.add('clean')}
};
document.addEventListener('fullscreenchange',()=>{$('full').title=document.fullscreenElement?'退出全屏':'全屏浏览';$('full').setAttribute('aria-label',$('full').title)});
// 单指翻页或平移，双指缩放时锁定当前机位，避免松指后跳页。
const touchPoints=new Map();
let pinchBase=0,pinchZoom=1;
function pinchDistance(){const [a,b]=[...touchPoints.values()];return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
photo.onpointerdown=e=>{photo.setPointerCapture(e.pointerId);touchPoints.set(e.pointerId,[e.clientX,e.clientY]);
 if(touchPoints.size>1){togglePlay(false);drag=null;pinchBase=pinchDistance();pinchZoom=zoom;return}
 drag=[e.clientX,e.clientY,dx,dy]};
photo.onpointermove=e=>{if(!touchPoints.has(e.pointerId))return;touchPoints.set(e.pointerId,[e.clientX,e.clientY]);if(touchPoints.size>1){updateZoom(pinchZoom*pinchDistance()/pinchBase);return}if(drag&&zoom>1){dx=drag[2]+e.clientX-drag[0];dy=drag[3]+e.clientY-drag[1];updateZoom(zoom)}};
photo.onpointerup=e=>{touchPoints.delete(e.pointerId);if(!drag)return;const startY=drag[1];let d=e.clientX-drag[0];drag=null;
 if(zoom>1){if(Math.abs(d)<4&&Math.abs(e.clientY-startY)<4&&performance.now()-zoomTime>380)reset();return}
 if(Math.abs(d)>48)turn(d<0?1:-1);
 else if(viewer.classList.contains('clean'))reset();else $('zoom').click()
};
photo.onpointercancel=e=>{touchPoints.delete(e.pointerId);drag=null};
photo.ondblclick=()=>{if(zoom===1)$('zoom').click()};
photo.onwheel=e=>{e.preventDefault();togglePlay(false);updateZoom(zoom*(e.deltaY<0?1.14:.88))};
function openPanel(n,title){
 $('mapbody').classList.remove('maxSeat');
 togglePlay(false);reset();$('poseMenu').hidden=true;$('quick').hidden=!['sphere','space'].includes(n);panel.className=n==='details'?'':(n==='space'||n==='sphere')?'model':'wide';
 for(const x of ['details','floor','space','sphere','gallery'])$(x).hidden=x!==n;
 $('paneltitle').textContent=title;if(!panel.open)panel.showModal();panel.scrollTop=0
}
panel.onclose=()=>{house?.close();if(typeof panorama!=='undefined')panorama?.stop()};
$('close').onclick=()=>panel.close();panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
function selectFromPanel(i){panel.close();show(i)}
function detail(){
 openPanel('details','设计手记  ·  '+titles[current]);const [title,desc,...rows]=notesFor(current);
 const palette=['白亮砖','浅橡木','米灰','胡桃木','炭黑'].map((t,i)=>'<span><i style="background:'+['#f4efe5','#d6b18b','#cfc4b5','#7d553c','#363331'][i]+'"></i>'+t+'</span>').join('');
 $('details').innerHTML='<img alt="'+titles[current]+'" src="'+photos[current]+'"><h3>'+title+'</h3><p>'+desc+'</p>'+(current===0?'<div class="palette">'+palette+'</div>':'')+rows.map(([t,v])=>'<article><h4>'+t+'</h4><p>'+v+'</p></article>').join('')+'<button class="action primary" id="itemLights">看本室灯光</button><button class="action" id="itemPlan">图上看家具尺寸</button><button class="action primary" id="inside">在模型中看</button><button id="save" class="action">保存写实图</button><button class="action primary" data-mj-pack>↓ 一键下载全部素材</button><button class="action" id="paired"></button><p class="fine">未注明单位的尺寸均为毫米。写实效果图仅供参考。家具细节、窗框分格和室外景物可能有差异。核对开口、动线和尺度请看户型图，施工前请复尺。</p>';
 $('itemLights').onclick=()=>showLighting(lightHome(current));
 $('itemPlan').onclick=()=>{openPanel('floor','家具尺寸');showPlan(0,0,schedule().find(row=>row.view===current)?.id||({0:'sofa',2:'dining',3:'desk',4:'shoes',6:'northCab',7:'bedSW',8:'bedNE',9:'bedSE',10:'wash'})[shots[current][8]])};
 if(shots[current][8]===4){
  const btn=document.createElement('button');btn.className='action';btn.textContent='门厅排砖图';
  btn.onclick=()=>{openPanel('floor','门厅排砖图');showPlan();openPorch()};
  $('itemPlan').after(btn)
 }
 $('inside').onclick=()=>openModel(current);$('save').onclick=()=>download(photos[current],'原木-'+(nightMode?'夜景-':'日景-')+titles[current]+'.webp');
 $('paired').textContent='对应模型全景';
 $('paired').onclick=()=>openPano(current)
 if(localLibrary)libraryReady.then(ready=>{
  const button=$('details').querySelector('[data-mj-pack]');
  if(!ready||!button)return;
  button.removeAttribute('data-mj-pack');button.textContent='查看全部素材';
  button.onclick=()=>location.href=localLibrary+'全部素材.html'
 })
}
$('notes').onclick=$('detail').onclick=detail;
$('sofaChoice').onclick=()=>sofaOptions();
$('map').onclick=()=>{openPanel('floor','首层户型');showPlan()};
function openModel(i){
 openPanel('space','3D 漫游');
 preparePoses('views',i);
 try{
 if(house&&house.isB!==isB){house.dispose();house=null}if(!house)house=createHouse($('model'),isB);house.open(i);$('paneltitle').textContent=i<0?'全屋俯视':titles[i];$('bathToggle').hidden=i<0;if(i>=0&&current!==i)show(i);
 $('modelHelp').textContent=i<0?'按图建模  ·  拖动旋转，点下方空间进入室内':i===10||i===12?'固定观察点 · 走动时移至附近空地':'拖动环视 · 方向键走动 · 下方横滑选机位';$('pad').hidden=i<0;
 $('views').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',+b.dataset.view===i);if(+b.dataset.view===i)$('views').scrollLeft=b.offsetLeft-($('views').clientWidth-b.offsetWidth)/2});
 }catch(err){console.error(err);$('modelHelp').textContent='当前浏览器未能启动 WebGL，请在 Safari 或 Chrome 中打开。平面图和照片仍可浏览。'}
}
$('bathToggle').onclick=()=>{
 if(!house)return;
 const help=$('modelHelp');
 if(house.inStudy()){
  house.tryStudyDoors();
  help.textContent='书房七扇上柜门 · 90° 平开示意，五金待复核';
  return
 }
 if(!house.toggleDoor())help.textContent='请先离开门扇行程，再关闭移门';else help.textContent='卫浴门已切换 · 拖动转向，按方向键行走'};
for(const i of [-1,...order]){
 const n=i===-1?'全屋':titles[i];
 const b=document.createElement('button');b.textContent=n;b.dataset.view=i;b.onclick=()=>openModel(i);$('views').append(b)
}
$('tour').onclick=()=>openModel(current);$('in3').onclick=()=>house?.zoom(.85);$('out3').onclick=()=>house?.zoom(1.18);
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);house?.step(b.dataset.key,true)};b.onlostpointercapture=()=>house?.step(b.dataset.key,false);b.oncontextmenu=e=>e.preventDefault()});
window.addEventListener('keydown',e=>{
 if(panel.open||e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')turn(e.key==='ArrowRight'?1:-1);
 if(e.key==='Escape'){reset();togglePlay(false)}
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay(!playing)}
 if(/^[1-6]$/.test(e.key)&&order.includes(+e.key-1))show(+e.key-1)
});
window.addEventListener('resize',()=>{if(zoom>1)updateZoom(zoom)});scene.onload=()=>updateZoom(zoom);
const route=new URLSearchParams(location.hash.slice(1));
isB=route.get('plan')!=='A';nightMode=route.get('time')==='night'||route.get('view')==='5';refreshSources();
show(order.includes(+route.get('view'))?+route.get('view'):0);
if(route.get('mode')==='seats')sofaOptions();
if(route.get('mode')==='plan'){openPanel('floor','家具尺寸');showPlan(0,0,route.get('item')||'sofa')}


// 机位总览同时支持鼠标与触屏，允许在尺寸模型和对应的写实图之间切换。
function preparePoses(kind,i){
 const menu=$('poseMenu'),isPhoto=kind==='stops';
 activePose=i;const chosen=Math.max(i,0);
 $('otherMode').hidden=i<0;$('otherMode').textContent=isPhoto?'看动线':'看全景';
 $('otherMode').onclick=()=>{
  menu.hidden=true;
  if(isPhoto){panorama?.stop();openModel(chosen)}
  else{house?.close();openPano(chosen)}
 };
 $('compare').onclick=()=>{menu.hidden=true;selectFromPanel(chosen)};
 $('poseList').onclick=()=>{menu.hidden=!menu.hidden};
 menu.replaceChildren();
 for(const [j,b] of [...$(kind).children].entries()){
  const option=document.createElement('button');option.textContent=b.textContent;
  option.className=+b.dataset.view===i?'selected':'';
  option.onclick=()=>{menu.hidden=true;b.click()};menu.append(option);
 }
}
panel.addEventListener('pointerdown',e=>{if(!e.target.closest('#poseList,#poseMenu'))$('poseMenu').hidden=true});



// pano.js
// Blender 的等距柱状全景以北为中央经线。在球内只转动视线，不拉伸平面效果图。
let panorama;
function makePano(){
 const T=THREE,cv=$('fullView'),r=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});
 r.setPixelRatio(Math.min(Math.max(window.devicePixelRatio,1.5),2.5));
 const s=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.1,20);
 const sphere=new T.SphereGeometry(8,96,64);sphere.scale(-1,1,1);
 // 用球内视线逐像素反算经纬度，消除网格顶点插值在天顶、地面造成的折线。
 // 经线两边取相邻纹素，跨接缝时修正采样梯度，放大看细节时限制锐化幅度。
 const modern=r.capabilities.isWebGL2;
 const panoUniforms={picture:{value:null},texel:{value:new T.Vector2()},strength:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:panoUniforms,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;
   uniform sampler2D picture;
   uniform vec2 texel;
   uniform float strength;
   void main(){
    vec3 dir=normalize(ray);
    vec2 uv=vec2(atan(-dir.z,-dir.x)*.159154943,asin(clamp(dir.y,-1.,1.))*.318309886)+.5;
    ${modern?`
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    #define SAMPLE(p) textureGrad(picture,p,dx,dy)
    `:`
    #define SAMPLE(p) texture2D(picture,p)
    `}
    vec3 base=SAMPLE(uv).rgb;
    vec3 soft=(SAMPLE(uv+texel.xy*vec2(1.,0.)).rgb+SAMPLE(uv-texel.xy*vec2(1.,0.)).rgb
              +SAMPLE(uv+texel.xy*vec2(0.,1.)).rgb+SAMPLE(uv-texel.xy*vec2(0.,1.)).rgb)*.25;
    vec3 detail=clamp((base-soft)*strength,vec3(-.032),vec3(.032));
    gl_FragColor=vec4(base+detail,1.);
   }`
 });
 s.background=new T.Color(0x322d26);
 const shell=new T.Mesh(sphere,mat);shell.rotation.y=-Math.PI/2;s.add(shell);
 shell.visible=false;
 let yaw=0,pitch=0,active=false,spin=false,lastTime=0,id=0,frame=0,zoom=65,hideTimer,touches=new Map(),prevDist;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function draw(){
  if(!active)return;
  pitch=clamp(pitch,-1.54,1.54);camera.fov=clamp(zoom+(camera.aspect<1?17:0),32,106);camera.rotation.order='YXZ';camera.rotation.set(pitch,-yaw,0);camera.updateProjectionMatrix();
  panoUniforms.strength.value=clamp(1.02-camera.fov*.008,.18,.72);
  r.render(s,camera)
 }
 function resize(){if(!active||!cv.clientWidth)return;camera.aspect=cv.clientWidth/cv.clientHeight;r.setSize(cv.clientWidth,cv.clientHeight,false);draw()}
 const loader=new T.TextureLoader();
 async function loadPano(src){
  if(!fromDisk)return loader.loadAsync(src);
  const key=src.split('/').pop().slice(0,3);
  if(!/^[AB]\d{2}$/.test(key))throw new Error('全景机位无效');
  const data=await readTextureScript(key);
  if(!data)throw new Error('全景数据为空');
  return loader.loadAsync(data)
 }
 function setSpin(value){
  spin=value;cancelAnimationFrame(frame);
  $('sPlay').innerHTML=icon(spin?'pause':'play');
  $('sPlay').setAttribute('aria-label',spin?'暂停':'自动环视');
  $('sPlay').title=spin?'暂停':'自动环视';
  if(spin){lastTime=performance.now();frame=requestAnimationFrame(tick)}
 }
 function tick(t){if(!spin||!active)return;yaw+=Math.min(60,t-lastTime)*.00012;lastTime=t;draw();frame=requestAnimationFrame(tick)}
 function open(k,keep=false){
  const v=panos[k],req=++id;
  if(current!==k)show(k);
  active=true;setSpin(false);clearTimeout(hideTimer);touches.clear();if(!keep){zoom=v.zoom||64;yaw=v.yaw;pitch=v.pitch}resize();
  $('hint').hidden=false;$('hint').textContent='正在打开全景…';
  $('paneltitle').textContent=v.title+(nightMode&&asset(k).nocturne?' · 夜景':' · 日景')+' 360°';
  // 逐张切换到复核过的新版全景，保留原机位的浏览能力。
  const updated=ceilingPanos.includes((isB&&alternatives.includes(k)?'B':'A')+String(nightMode&&asset(k).nocturne?5:k).padStart(2,'0'));
  $('roomLamp').textContent=updated?'看灯光设计':'原全景 · 看新版灯光';
  $('roomLamp').onclick=()=>showLighting(lightHome(k));
  $('otherScene').hidden=!alternatives.includes(k);
  $('otherScene').textContent=isB?'改看阅读起居':'改看大桌围坐';
  [...$('stops').children].forEach((b,i)=>{b.classList.toggle('active',k===+b.dataset.view);if(k===+b.dataset.view)$('stops').scrollLeft=b.offsetLeft-($('stops').clientWidth-b.offsetWidth)/2});
  loadPano(v.src).then(texture=>{
   if(req!==id||!active){texture.dispose();return}
   panoUniforms.picture.value?.dispose();
   if(modern)texture.wrapS=T.RepeatWrapping;
   else {texture.generateMipmaps=false;texture.minFilter=T.LinearFilter}
   texture.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy());
   panoUniforms.picture.value=texture;
   panoUniforms.texel.value.set(1/texture.image.width,1/texture.image.height);
   shell.visible=true;resize();
   $('hint').textContent=texture.image.width+' × '+texture.image.height+'  ·  拖动环视，双指或滚轮缩放';
   hideTimer=setTimeout(()=>$('hint').hidden=true,4200)
  },()=>{
   if(req!==id||!active)return;
   $('hint').textContent=localLibrary?'未找到全景，请将「明境-原木家宅-全套素材」完整解压到 official 同级目录后重新打开。':
     fromDisk?'全景文件缺失或损坏，请完整解压素材包后重新打开。':'全景未能打开，请切换视点重试。'
  })
 }
 function scale(z){zoom=clamp(zoom*z,31,94);draw()}
 const dist=()=>{let [a,b]=[...touches.values()];return Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);setSpin(false);touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2)prevDist=dist()};
 cv.onpointermove=e=>{const prev=touches.get(e.pointerId);if(!prev)return;
  touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===2){const d=dist();scale(prevDist/d);prevDist=d}
  else {const inc=zoom*.019/Math.max(300,cv.clientHeight);yaw-=(e.clientX-prev[0])*inc;pitch+=(e.clientY-prev[1])*inc;draw()}};
 cv.onlostpointercapture=e=>touches.delete(e.pointerId);
 cv.onwheel=e=>{e.preventDefault();scale(e.deltaY>0?1.074:.93)};
 cv.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.075:e.key==='ArrowRight'?.075:0;pitch+=e.key==='ArrowUp'?.075:e.key==='ArrowDown'?-.075:0;draw()}};
 $('sPlus').onclick=()=>scale(.84);$('sMinus').onclick=()=>scale(1.19);$('sPlay').onclick=()=>setSpin(!spin);
 new ResizeObserver(resize).observe(cv);
 return {open,stop(){active=false;id++;setSpin(false);clearTimeout(hideTimer)}}
}
function openPano(k,keep=false){
 openPanel('sphere','模型全景');preparePoses('stops',k);
 try{panorama??=makePano();panorama.open(k,keep)}catch(err){$('hint').hidden=false;$('hint').textContent='当前设备未能启动 WebGL。请用 Safari 或 Chrome 打开。';console.error(err)}
}

for(const k of order){const b=document.createElement('button');b.textContent=panos[k].title;b.dataset.view=k;b.onclick=()=>openPano(k);$('stops').append(b)}
$('pano').onclick=()=>openPano(current);
$('otherScene').onclick=()=>{const k=activePose;isB=!isB;refreshSources();show(k);openPano(k,true)};
if(route.get('mode')==='pano')openPano(current);
if(route.get('mode')==='walk')openModel(current);


// lighting.js
// 各组调光值是选灯和现场试光的起点，不能用百分比替代照度、眩光和回路校核。
function lightingBrief(c,b){
 const all={
 living:[
  '一条桌光，两圈顶光','3000 K',
  '把窄长的光落在桌面，两道细铜环往上照。坐到沙发上，视线穿过灯环仍能看见完整的顶面。电视前留暗，西侧只照书和茶具。',
  '四边各 490，局部下吊 160。灯环长轴 2508 / 1722，高差 44。'+(b?'围坐桌长 2600，吊灯长 2050，距西墙 2695。':'阅读桌长 2400，吊灯长 1890，距西墙 2025。')+'灯底离桌面约 1115，坐下后看不到发光芯片。',
  ['回光槽与双环','防眩长吊灯','书茶柜与画灯','侧向洗柜'],[['读写',45,95,45,35],['围坐',58,60,55,20],['观影',12,0,15,0]]],
 dining:[
  '一盏灯，落在饭桌中央','3000 K',
  '乳白扁圆灯罩收一圈细铜边，照亮餐盘也照到人脸。顶槽沿西侧餐边柜转到北窗，靠厨房的一侧留给玻璃移门和两只明装酒柜。',
  '西边吊宽 360，北边宽 280，均下吊 140。吊灯直径 520，底面约距地 1570。中心从西墙量 1400，从北墙量 1975，对准 1350 长桌。',
  ['转角回光与洗墙','餐桌吊灯','壁灯与酒柜'],[['用餐',38,75,40],['招待',60,88,62],['晚茶',10,30,25]]],
 kitchen:[
  '三块灯板，照顾三面台','顶面 3000 K · 操作面 3500 K',
  '集成吊顶用暖白哑光铝扣板，长边东西向。三块柔光灯板分别照北面备菜台、东面灶前和南面水槽，东柜底补光独立开关。南灯避开冰箱和移门。',
  '按 2925 × 3750 试排，600 × 300 整板，东西边各收 262.5，南北边各收 225。三块灯板均为 600 × 300。暂按下吊 250，烟管、检修位和完成面高度待复测。',
  ['备菜与水槽灯板','东侧柜底补光','灶前灯板'],[['备餐',100,90,90],['清洁',100,100,100],['取水',22,0,0]]],
 office:[
  '吊顶回光，书架补光','工作 3500 K · 休闲 3000 K',
  '四边浅吊顶围成一圈，灯带藏在内沿，中央留白。打印柜上方补两扇门，和书桌上方五扇门齐平。阅读时打开层板灯和台灯，看屏幕时调低工作灯。',
  '边吊西宽 600、东宽 420、南北各宽 300，下吊 140，底高 3760。门顶高 3710，留 50 收口。柜门平开 90° 最远距西墙 829，柜前 900 内不设吊点。层板灯轴距前沿 39。',
  ['四周灯槽回光','层板下工作灯','背光与展示格'],[['办公',65,85,35],['会客',80,15,45],['观影',20,0,18]]],
 sw:[
  '窗边一盏纸月','3000 K · 夜灯 2700 K',
  '吊灯只放在榻榻米西端，坐在另一端喝茶、看书。西侧灯槽替床头画留出一面柔光，衣柜前两盏深杯灯朝柜门偏转，床面上方留空。',
  '西侧宽 360，北侧衣柜上方宽 820，下吊 150。纸罩直径 520，底面离地约 2328。中心距南窗 645，避开帘布堆叠，榻面下藏低位灯。',
  ['床头与回光','榻榻米纸罩灯','榻边引路','柜门洗光'],[['看书',45,75,10,0],['更衣',73,40,0,100],['起夜',0,0,10,0]]],
 ne:[
  '床尾一片浮光','3000 K',
  '坐在床头，看到的是浅橡木收边的椭圆哑光板。光打向天花再反射回来。南面衣柜有独立的线灯，早起换衣时可以只开柜前和端格。',
  '靠东墙做 360 宽边吊，下吊 140。椭圆板 1040 × 1660，底面约距地 3717，中心距西墙 1225、北窗 1565。柜前灯长 960，中心距柜面约 350。',
  ['椭圆反光板与床头槽','衣柜线灯','端格与床头灯'],[['休息',32,0,30],['更衣',60,100,60],['睡前',0,0,12]]],
 se:[
  '两点柔光，留出床头柜','3000 K',
  '靠衣柜一侧用两颗错落的乳白玻璃灯，留出台面。另一侧保留能随手开关的小台灯。回光顺东墙转向南窗，床垫正上方没有直射灯。',
  '东侧宽 390，南侧宽 300，下吊 150。玻璃球直径 145 / 190，球心高 1550 / 1275。两球均在床头柜上方，北面衣柜线灯长 960，退柜约 290。',
  ['床头双吊灯','柜前线灯','转角回光与端格'],[['休息',42,0,28],['更衣',20,100,76],['睡前',12,0,0]]],
 hall:[
  '一道横光，尽头一幅画','3000 K · 夜灯 2700 K',
  '沿过道北侧收一条连续的窄边吊，走进客厅时先看到小柜上的画。东端画灯单独开启，夜里只留小柜底下的微光，不把整条走廊点亮。',
  '北边带宽 365，下吊 120，东西向长约 8870。两盏可调深杯灯相隔 680，离北墙 300，向画心轻偏。南侧开口不压低，经过两端房门都看得见画。',
  ['北侧回光','小柜洗墙与端画','柜底夜灯'],[['回家',60,60,15],['看画',28,90,8],['夜行',0,0,12]]],
 bath:[
  '一块柔光板，镜前两道光','顶面 3000 K · 镜前 3500 K',
  '卫生间用暖白哑光铝扣板集成吊顶。中间用一块长方灯板，靠南偏西预留风暖换气模块，避开东南花洒。镜前竖灯补脸部阴影，夜里只开柜底感应灯。',
  '按 1755 × 1850 试排，300 × 300 扣板，东西各收 277.5，南北各收 175。灯板与预留设备各占 600 × 300。沿用约 296 下吊，设备位置和深度按风管、检修与湿区要求复核。',
  ['中央柔光灯板','镜侧双竖灯','台盆底灯'],[['洗漱',60,95,10],['沐浴',78,20,15],['夜用',0,0,12]]],
 porch:[
  '檐下见光，阶面见纹','3000 K',
  '入口和鞋柜各一盏深杯灯，向内收光。檐梁内侧藏一条横光，与东西向火山石长边平行。站在院里不直接看到灯珠，开门后鞋柜底光接续。',
  '顶面下收 120，檐下光带长 5050，距南墙外皮 1300。两灯距门墙 440。保留七级台阶、黑色柱脚和门外绿植。室外灯具与驱动按实际淋雨条件选型，夜间现场试走全部台阶。',
  ['门前与鞋柜洗光','檐梁横光','感应鞋柜灯'],[['归家',72,80,55],['迎客',100,100,80],['值夜',10,28,12]]]
 };
 const [heading,kelvin,idea,dimensions,zones,presets]=all[c.id];
 return {heading,kelvin,idea,dimensions,zones,presets}
}
function lampViewBox(c){
 // 衣柜的回折段伸入过道两侧原凹位，图上保留全部柜深。
 const [a,n,e,s]=c.rect;
 return [a,c.id==='se'?5.3:n,e,c.id==='ne'?5.05:s]
}
function lightingPlan(c,b,levels){
 const [x,z,r,t]=lampViewBox(c),W=Math.round((r-x)*1000),D=Math.round((t-z)*1000),X=Math.round(x*1000),Y=Math.round(z*1000);
 const pad=Math.max(235,Math.round(Math.max(W,D)*.066)),unit=pad*.42;
 const to=n=>Math.round(n*1000);
 const rect=([a,n,e,s],fill,outline,rad=0)=>'<rect x="'+to(a)+'" y="'+to(n)+'" width="'+to(e-a)+'" height="'+to(s-n)+'" rx="'+rad+'" fill="'+fill+'" stroke="'+outline+'" stroke-width="12"/>';
 const marks=ceilingMarks(c,true);
 const bg='#292725';
 let a='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+c.name+'分组灯位示意，北向上" viewBox="'+[X-pad,Y-pad,W+pad*2,D+pad*2].join(' ')+'"><defs><filter id="lmBlur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="'+Math.min(75,unit*.55)+'"/></filter><clipPath id="lmRoom">'+rect([x,z,r,t],'white','none')+'</clipPath></defs>';
 a+='<g clip-path="url(#lmRoom)">'+rect([x,z,r,t],bg,'#b5a486');
 for(const [,,edge] of coveParts(c)){
  const [u,v,j,k]=edge;
  a+='<path stroke="#67594c" stroke-width="22" d="M'+to(u)+' '+to(v)+' L'+to(j)+' '+to(k)+'"/>';
 }
 for(const [,box] of coveParts(c))a+=rect(box,'#453b32','#655749');
 const cabinets=[[.25,6.35,2.35,6.90],[11.25,4.45,13.1,5.05],[11.25,5.30,13.10,5.90],[12.52,3.42,13.1,4.45],[12.52,5.9,13.1,6.93],[1.055,5.58,2.005,6.10]];
 for(const item of [...Object.values(arrangements[b?1:0]),...cabinets])a+=rect(item,'#3d3933','#716556',30);
 for(const [l,r,f] of windowsPlan){
  const y=f?10.75:.25;
  a+=rect([l,y-.036,r,y+.036],'#739197','none')
 }
 for(const item of walls)a+=rect(item,'#181716','#62564b');
 if(['ne','se'].includes(c.id))a+=rect([9.8,c.id==='ne'?4:5.30,11.25,c.id==='ne'?5.05:6.35],'#1e1c1a','none');
 if(c.id==='living')a+=rect([6.95,10.71,9.35,10.75],'#ae9676','none');
 a+='</g>'+tileGridSVG(c,true);
 for(const [i,pct] of levels.entries()){
  const v=pct/100;
  a+='<g data-bank="'+i+'"><g opacity="'+v+'" filter="url(#lmBlur)">'+marks[i]+'</g><g opacity="'+(.115+.885*Math.sqrt(v))+'">'+marks[i]+'</g></g>';
 }
 a+='<g font-family="sans-serif" font-size="'+unit+'" fill="#d7c3a6" text-anchor="middle"><text x="'+(X+W/2)+'" y="'+(Y-pad*.32)+'">'+W+' mm</text><text transform="translate('+(X-pad*.33)+' '+(Y+D/2)+') rotate(-90)">'+D+'</text><text x="'+(X+W)+'" y="'+(Y-pad*.32)+'">北 ↑</text></g></svg>';
 return a;
}
function lampPhotoKey(c,b){return c.id==='living'?(b?'B':'A')+c.id:c.id}
function lightHome(i){return ({2:'dining',27:'kitchen',28:'kitchen',6:'dining',3:'office',10:'office',11:'office',20:'office',21:'office',25:'office',7:'hall',29:'hall',4:'porch',19:'porch',13:'sw',14:'sw',30:'sw',15:'ne',26:'ne',16:'se',32:'se',17:'bath',18:'bath',23:'bath'})[i]||'living'}
// 西墙置于图的上方，北在右。按同侧单轴平开示意，未计把手突出和铰链偏移。
function studyDoorDrawing(angle){
 const {depth,clear,runs}=studyUpper;
 const rad=angle*Math.PI/180;
 const reachOf=width=>Math.round(depth+width*Math.sin(rad));
 const [desk,printer]=runs,reach=reachOf(desk.width);
 const scale=820/runs.reduce((sum,r)=>sum+r.pitch*r.count,0);
 const y=102+depth*scale,edge=102+clear*scale;
 const label=(x,y,s,sz,fill='#f8edda',anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+sz+'" fill="'+fill+'">'+s+'</text>';
 let svg='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="书房上柜开到'+angle+'度，书桌门端距墙约'+reach+'毫米，打印柜门端距墙约'+reachOf(printer.width)+'毫米" viewBox="0 0 960 600" font-family="sans-serif">'+
  '<rect width="960" height="600" fill="#232824"/>'+
  label(66,65,'西墙上柜　/　俯视',34,'#fff3db','start')+label(890,63,'北 →　　单位 mm',25,'#d3c6b3','end')+
  '<path d="M70 95H890" stroke="#d8cab1" stroke-width="9"/>';
 // 俯视图北在右，较窄的两扇打印柜门排在左侧。
 let left=70;
 for(const {count,pitch,width} of [printer,desk])for(let i=0;i<count;i++){
  const x=left+(pitch-width)*scale/2,radius=width*scale;
  svg+='<rect x="'+left+'" y="102" width="'+pitch*scale+'" height="'+depth*scale+'" fill="#514537" stroke="#ae9576" stroke-width="2"/>'+
   label(left+pitch*scale/2,155,(width===printer.width?'印':'桌')+(i+1),27,'#ead8bb')+
   '<g transform="translate('+x+' '+y+')"><path d="M0 0H'+radius+' A'+radius+' '+radius+' 0 0 1 0 '+radius+'Z" fill="#f2d19a" fill-opacity=".06" stroke="#b19e81" stroke-width="2.4" stroke-dasharray="7 6"/>'+
   '<path d="M0 0H'+radius+'" stroke="#ffcf80" stroke-width="8" transform="rotate('+angle+')"/><circle r="7" fill="#f9e9c8"/></g>';
  left+=pitch*scale;
 }
 svg+='<path d="M70 '+edge+'H890" stroke="#92d4bb" stroke-width="3" stroke-dasharray="15 8"/>'+
  label(480,edge+43,'距西墙 '+clear+' 以内不设吊灯',28,'#a9e1cb');
 [['门扇位置','门宽','门端距墙','距预留线'],['打印柜',printer.width,reachOf(printer.width),clear-reachOf(printer.width)],['书桌',desk.width,reach,clear-reach]].forEach((row,j)=>{
  row.forEach((v,i)=>svg+=label(156+i*215,432+j*63,v,j===0?27:33,j===0?'#d7cbb7':i===3?'#a9e1cb':'#ffda9f'))
 });
 return svg+'</svg>'
}
// 同一套图文同时供看房 H5 和独立灯光图册使用。房间切换不改变看房页的座位选择。
function showLighting(wanted,mode='photo',b=isB,active=0){
 const rooms=ceilingScheme(b),c=rooms.find(row=>row.id===wanted)||rooms[0];
 if(mode==='swing'&&c.id!=='office')mode='photo';
 let angle=90;
 const spec=lightingBrief(c,b),idx=rooms.indexOf(c),key=lampPhotoKey(c,b);
 const solo=typeof standaloneLights!=='undefined',root=document.getElementById('lampBook')||document.createElement('dialog');
 if(!root.id){
  root.id='lampBook';root.setAttribute('aria-label','全屋吊顶灯光设计');document.body.append(root);
  if(solo)root.addEventListener('cancel',e=>{e.preventDefault();root.classList.remove('lightLarge')})
 }
 if(!solo)togglePlay(false);
 let values=spec.presets[active].slice(1);
 const btn=(name,attr,on)=>'<button type="button" '+attr+(on===undefined?'':' aria-pressed="'+on+'"')+'>'+name+'</button>';
 const roomTabs=rooms.map((room,i)=>btn(room.name,'data-lroom="'+room.id+'"',idx===i)).join('');
 root.innerHTML='<div class="lbHead"><b>原木<span> / </span>吊顶灯光</b><div class="lbLayouts">'+btn('阅读起居','data-lb="a"',!b)+btn('大桌围坐','data-lb="b"',b)+'</div>'+(solo?'':btn('×','id="lbClose" aria-label="返回看房"'))+'</div>'+
 '<div class="lbRooms">'+roomTabs+'</div><div class="lbPage"><div class="lbLeft"><div class="lbPhoto" id="lbStage"></div><div class="lbSwitch">'+btn('写实效果','data-lmode="photo"',mode==='photo')+btn('模型核位','data-lmode="model"',mode==='model')+btn('分组试灯','data-lmode="plan"',mode==='plan')+(c.id==='office'?btn('柜门试开','data-lmode="swing"',mode==='swing'):'')+btn('放大 ↗','id="lbZoom"')+'</div><div class="lbTip" id="lbTip"></div></div>'+
 '<div class="lbSide"><div class="lbKicker">'+String(idx+1).padStart(2,'0')+'　/　'+c.name+(c.grid?' · 集成吊顶':'')+'　·　'+spec.kelvin+'</div><h2>'+spec.heading+'</h2><p>'+spec.idea+'</p><div class="lbRule"></div><div class="lbFlex"><h4>场景调光</h4><small>点击查看灯位变化</small></div><div class="lbPresets">'+spec.presets.map(([title],i)=>btn(title,'data-lpreset="'+i+'"',active===i)).join('')+'</div><div class="lbControls">'+spec.zones.map((name,i)=>'<label><span>'+name+'</span><input type="range" min="0" max="100" value="'+values[i]+'" aria-label="'+name+'亮度" data-lrow="'+i+'"><output>'+values[i]+'%</output></label>').join('')+'</div>'+
 '<div class="lbRule"></div><h4>尺寸与定位　<span>mm</span></h4><p>'+spec.dimensions+'</p><small>层高 3900，建议 Ra≥90。图示为设计尺寸和调光起点，净高、梁位、风口与开孔待现场复核。</small><div class="lbActions">'+(!solo&&typeof createHouse==='function'?btn('仰视漫游','id="lbWalk"'):'')+(c.grid?btn('保存排板图','id="lbSheet"'):'')+(solo?'':btn('全屋灯位图','id="lbWhole"'))+btn('下一间 · '+rooms[(idx+1)%rooms.length].name,'id="lbNext"')+'</div></div></div>';
 const q=sel=>root.querySelector(sel),each=(sel,fn)=>root.querySelectorAll(sel).forEach(fn);
 if(c.id==='office')q('.lbSwitch').style.cssText='flex-wrap:wrap;gap:0 clamp(6px,2.2vw,20px)';
 function switchMode(m){
  mode=m;
  each('[data-lmode]',el=>el.setAttribute('aria-pressed',el.dataset.lmode===m));
  const stage=q('#lbStage');stage.classList.toggle('planOn',m==='plan');
  if(m==='swing'){
   const tip=q('#lbTip');
   tip.innerHTML='<label style="display:flex;align-items:center;gap:12px;color:var(--accent);margin:8px 0">开门角度<input type="range" min="0" max="90" value="'+angle+'" aria-label="开门角度" style="flex:1;min-width:0;accent-color:var(--accent)"><output style="min-width:3em;text-align:right"></output></label>按同侧平开估算。现场还要复核铰链、拉手、收口及门板厚度。';
   const slider=tip.querySelector('input');
   slider.oninput=()=>{
    angle=slider.valueAsNumber;
    tip.querySelector('output').textContent=angle+'°';
    stage.innerHTML=studyDoorDrawing(angle)
   };
   slider.oninput();
   if(stage.getBoundingClientRect().top<q('.lbHead').getBoundingClientRect().bottom)root.scrollTop=0
  }else if(m==='plan'){
   stage.innerHTML=lightingPlan(c,b,values);
   q('#lbTip').textContent='上北下南　·　拖动滑杆预览亮灯分组，亮度示意不代表实测照度。'
  }else{
   const img=new Image();img.alt=c.name+(m==='photo'?'照明效果图':'模型仰视图');img.src=lampAssets[key][m];
   stage.replaceChildren(img);
   q('#lbTip').textContent=m==='photo'?(c.id==='office'?'傍晚照明示意　·　上柜左二右五，门缝和灯位请对照模型与图纸。':'傍晚照明效果　·　灯具位置以模型和灯位图为准。'):'模型固定机位　·　核对灯具与柜体、窗帘和家具的位置。'
  }
 }
 function zoom(on){
  root.classList.toggle('lightLarge',on);q('#lbZoom').textContent=on?'收起 ↙':'放大 ↗';
 }
 function choose(id,newB=b){showLighting(id,mode,newB,id===c.id?active:0)}
 each('[data-lroom]',el=>el.onclick=()=>choose(el.dataset.lroom));
 each('[data-lb]',el=>el.onclick=()=>choose(c.id,el.dataset.lb==='b'));
 each('[data-lmode]',el=>el.onclick=()=>switchMode(el.dataset.lmode));
 each('[data-lpreset]',el=>el.onclick=()=>{
  active=Number(el.dataset.lpreset);values=spec.presets[active].slice(1);
  each('[data-lpreset]',p=>p.setAttribute('aria-pressed',p===el));
  each('[data-lrow]',r=>{r.value=values[r.dataset.lrow];r.nextElementSibling.textContent=r.value+'%'});
  switchMode('plan')
 });
 each('[data-lrow]',el=>el.oninput=()=>{
  values[el.dataset.lrow]=Number(el.value);el.nextElementSibling.textContent=el.value+'%';
  each('[data-lpreset]',p=>p.setAttribute('aria-pressed','false'));switchMode('plan')
 });
 q('#lbStage').onclick=q('#lbZoom').onclick=()=>zoom(!root.classList.contains('lightLarge'));
 root.oncancel=e=>{if(root.classList.contains('lightLarge')){e.preventDefault();zoom(false)}};
 if(c.grid)q('#lbSheet').onclick=()=>{
  download('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(modularSheet()),'厨卫集成吊顶排板.svg')
 };
 if(!solo){
  if(q('#lbWalk'))q('#lbWalk').onclick=()=>{
   root.close();if(isB!==b)switchTo(b);openModel(c.shot);house?.lookUp(c.id);
   $('paneltitle').textContent=c.name+' · 吊顶'
  };
  q('#lbClose').onclick=()=>root.close();
  q('#lbWhole').onclick=()=>{root.close();if(isB!==b)switchTo(b);openPanel('floor','吊顶与灯位');showPlan(3)}
 }
 q('#lbNext').onclick=()=>choose(rooms[(idx+1)%rooms.length].id);
 zoom(false);switchMode(mode);
 if(!root.open)root.showModal();
 root.scrollTop=0;
 const tabs=q('.lbRooms'),tab=tabs.querySelector('[aria-pressed="true"]');
 tabs.scrollLeft=tab.offsetLeft-(tabs.clientWidth-tab.offsetWidth)/2;
 if(solo)history.replaceState(null,'','#'+c.id+(b?'-B':'-A'))
}
if(typeof document!=='undefined'){
 if(typeof standaloneLights!=='undefined'){
  const [id,layout]=location.hash.slice(1).split('-');showLighting(id,'photo',layout!=='A')
 }else{
  $('lighting').onclick=()=>showLighting(lightHome(current));
  if(route.get('mode')==='lights'){
   const room=route.get('room')||lightHome(current),tab=route.get('tab');
   showLighting(room,room==='office'&&['swing','model'].includes(tab)?tab:'photo')
  }
 }
}
