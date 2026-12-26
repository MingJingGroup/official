// 花窗寻径。每关由完整光路和初始偏转组成，路径首格固定为光源，末梢固定为花。
(() => {
  'use strict';
  const levels = [
    { name:'月照梅窗', n:3,
      routes:[[6,3,4,1,0],[1,2],[4,5,8,7]],
      turns:{1:3,4:3,5:3} },
    { name:'曲水流觞', n:4,
      routes:[[4,5,9,10,11,7,3,2],[5,1,0],[9,8,12,13],[10,14,15],[7,6]],
      turns:{1:2,3:3,7:2,8:3,9:2,10:1,11:3,12:2,14:3} },
    { name:'满庭芳华', n:5,
      routes:[[12,7,6,1,0,5,10],[6,11,16,15,20,21],[12,13,8,3,2],
              [3,4,9],[13,14,19,24,23],[12,17,18],[17,22]],
      turns:{0:1,1:2,3:3,4:2,5:1,6:3,7:1,8:2,11:1,13:3,14:2,15:3,16:1,17:1,19:1,20:3,24:3} }
  ];
  // 北、东、南、西分别占一个比特。连通要求相邻窗格的两端都对齐。
  function rotate(bits, turns) {
    const k = turns % 4;
    return ((bits << k) | (bits >> (4 - k))) & 15;
  }
  function puzzle(level) {
    const {n,routes,turns} = level;
    const root = routes[0][0], step = [-n,1,n,-1];
    const goal = Array(n*n).fill(0);
    for (const path of routes) {
      for (let j=1; j<path.length; ++j) {
        const a=path[j-1], b=path[j], d=step.indexOf(b-a);
        goal[a] |= 1 << d;
        goal[b] |= 1 << (d^2);
      }
    }
    const cells = goal.map((bits,i)=>({
      bits, turns:turns[i]||0, sun:i===root, flower:i!==root && !(bits & (bits-1))
    }));
    const flowers=cells.filter(c=>c.flower);
    function trace() {
      for (const c of cells) {
        c.lit=false;
        c.edges=rotate(c.bits,c.turns);
      }
      const order=[root];
      cells[root].lit=true;
      for (const i of order) {
        for (let d=0;d<4;d++) {
          const j=i+step[d];
          if (!(cells[i].edges & (1<<d)) || !cells[j] || cells[j].lit)continue;
          if ((d===1 && j%n===0) || (d===3 && i%n===0))continue;
          if (cells[j].edges & (1<<(d^2))) {
            cells[j].lit=true;
            order.push(j);
          }
        }
      }
      return flowers.filter(c=>c.lit).length;
    }
    return {n,cells,trace,total:flowers.length};
  }

  const style=`
  .mj-lattice{position:absolute;inset:0;overflow:hidden;container:mjl / size;
    --gold:#ffe1a0;--song:"Songti SC",STSong,"Noto Serif CJK SC",serif;
    background:#1f5250;color:#fffae4;isolation:isolate;font:15px/1.55 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
  .mj-lattice *{box-sizing:border-box}
  .mj-lattice svg{width:100%;height:100%;display:block;fill:none;stroke:none;pointer-events:none}
  .mj-lattice .lj-land{position:absolute;inset:0;z-index:-2}
  .mj-lattice:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#052627bd,#0a35365c 47%,transparent 85%),linear-gradient(0deg,#001e21aa,transparent 50%)}
  .mj-lattice .lj-layout{position:absolute;inset:0;display:grid;grid-template-columns:clamp(175px,30cqw,385px) auto;grid-template-rows:auto auto auto auto;place-content:center;align-items:center;column-gap:7cqw;row-gap:clamp(8px,4cqh,32px)}
  .mj-lattice .lj-intro{align-self:end}
  .mj-lattice .lj-ordinal{display:flex;gap:14px;align-items:center;color:var(--gold);font-size:clamp(12px,1.4cqw,16px);letter-spacing:.25em}
  .mj-lattice .lj-ordinal:after{content:"";width:25%;height:1px;background:linear-gradient(90deg,#ffdb9f90,transparent)}
  .mj-lattice .lj-name{font:600 clamp(23px,min(5cqw,9cqh),63px)/1.28 var(--song);letter-spacing:.11em;margin-top:2cqh;color:#fff2ca}
  .mj-lattice .lj-note{font-size:clamp(13px,min(1.8cqw,4cqh),19px);line-height:1.85;text-wrap:balance}
  .mj-lattice .lj-note span{display:inline-block}
  .mj-lattice .lj-status{font-variant-numeric:tabular-nums;color:var(--gold);font-size:clamp(13px,1.6cqw,18px);letter-spacing:.06em}
  .mj-lattice .lj-status b{margin-inline:5px;font-size:1.3em;font-weight:500}
  .mj-lattice .lj-controls{display:flex;gap:10px;align-items:center}
  .mj-lattice button{display:block;position:relative;cursor:pointer;appearance:none;border:0;background:none;font:inherit;color:inherit;touch-action:manipulation;padding:0}
  .mj-lattice button:focus-visible{outline:2px solid var(--gold);outline-offset:-3px}
  .mj-lattice .lj-controls button{border-radius:3em;color:#fff6df;background:#0b2d2e66;border:1px solid #fbe4b577;padding:7px clamp(10px,2cqw,27px);font-size:clamp(13px,1.4cqw,17px);min-height:40px;white-space:nowrap}
  .mj-lattice .lj-controls [data-lattice=next],.mj-lattice .lj-controls [data-lattice=hint]{background:#ffedbb;color:#123f3c;border-color:#ffedbb}
  .mj-lattice .lj-controls button:focus-visible{outline-color:#df8c3c}
  .mj-lattice .lj-controls button:active{transform:translateY(1px)}
  .mj-lattice .lj-board{grid-area:1/2/5/3;position:relative;display:grid;grid-template-columns:repeat(var(--n),1fr);grid-template-rows:repeat(var(--n),1fr);
    width:min(49cqw,85cqh,670px);aspect-ratio:1;padding:2.4%;isolation:isolate;border-radius:3%;border:1px solid #ffdfa5;
    background:linear-gradient(148deg,#51837a,#0a3936 39%,#072d2f 70%,#42655b);
    box-shadow:0 16px 60px #001b20a6,0 2px 0 #0c2726,inset 0 0 0 3px #133632,inset 0 0 0 4px #d6b97b8a,inset 0 0 18px #15372c}
  .mj-lattice .lj-tile{position:relative;min-width:0;min-height:0;border-radius:6%;
    background:radial-gradient(ellipse at 12% -5%,#4e847d,#265855 65%,#184644);box-shadow:inset 0 0 0 1px #0e3939,inset 0 1px 0 1px #d3edce68,inset 0 -2px 0 1px #062d33}
  .mj-lattice .lj-tile.lj-fixed{background:radial-gradient(#336962,#103c3b);box-shadow:inset 0 0 0 1px #113637,inset 0 0 24px #00232542}
  .mj-lattice .lj-tile svg{position:absolute;inset:0;overflow:visible}
  .mj-lattice .lj-tile.lj-lit{background:radial-gradient(#6e8257,#38675a 65%,#1c4d45)}
  .mj-lattice .lj-wire{transform-origin:50% 50%;transform:rotate(var(--a));transition:transform .23s cubic-bezier(.2,.74,.38,1)}
  .mj-lattice .lj-rail{stroke:#0b3636;stroke-width:13;stroke-linecap:butt;stroke-linejoin:round}
  .mj-lattice .lj-thread{stroke:#98cabb;stroke-width:5;stroke-linecap:butt;transition:stroke .18s}
  .mj-lattice .lj-lit .lj-thread{stroke:#fff6bf;filter:drop-shadow(0 0 4px #ffb13f) drop-shadow(0 0 8px #e8ca62)}
  .mj-lattice .lj-bloom{color:#acd5c9;transform-origin:center;transform:scale(.82);transition:transform .5s,color .4s}
  .mj-lattice .lj-lit .lj-bloom{color:#ffdf92;filter:drop-shadow(0 0 8px #ffd164);transform:scale(1)}
  .mj-lattice .lj-solved .lj-board{box-shadow:0 0 50px #ffda7852,inset 0 0 0 3px #15372c,inset 0 0 0 4px #d6b97b}
  .mj-lattice .lj-tile:disabled{opacity:1;cursor:default}
  @media(hover:hover){
    .mj-lattice .lj-tile:enabled:hover{box-shadow:inset 0 0 0 2px #ffdf97,inset 0 0 20px #fbe7ac59}
    .mj-lattice .lj-controls button:hover{filter:brightness(1.12)}
  }
  @container mjl (max-height:350px){
    .mj-lattice .lj-layout{row-gap:6px;column-gap:6cqw;grid-template-columns:36cqw auto}
    .mj-lattice .lj-name{margin-top:2px}
    .mj-lattice .lj-note{font-size:13px;line-height:1.5}
    .mj-lattice .lj-controls{gap:5px}
    .mj-lattice .lj-controls button{min-height:34px;padding:5px 11px}
  }
  @container mjl (max-width:475px) and (min-aspect-ratio:11/10){
    .mj-lattice .lj-controls{gap:4px}
    .mj-lattice .lj-controls button{padding:5px;font-size:12px}
    .mj-lattice .lj-note span{display:inline}
    .mj-lattice .lj-name{letter-spacing:0;font-size:21px}
  }
  @container mjl (max-aspect-ratio:11/10){
    .mj-lattice:before{background:linear-gradient(#032927bb,#03292755 27%,transparent 42%,#031f24cf 78%)}
    .mj-lattice .lj-layout{display:flex;flex-direction:column;justify-content:center;row-gap:clamp(6px,2.8cqh,22px)}
    .mj-lattice .lj-intro{display:flex;align-self:center;align-items:center;gap:17px}
    .mj-lattice .lj-ordinal:after{display:none}
    .mj-lattice .lj-name{font-size:clamp(22px,5cqh,35px);margin:0}
    .mj-lattice .lj-note{text-align:center;width:90%;font-size:clamp(13px,3.8cqw,17px);text-shadow:0 1px 6px #102e2d;line-height:1.6}
    .mj-lattice .lj-board{width:min(90cqw,calc(83cqh - 140px),600px);padding:min(2.3cqw,1.5cqh);flex-shrink:0}
    .mj-lattice .lj-status{font-size:15px}
    .mj-lattice .lj-controls button{padding:7px 23px;font-size:15px}
  }
  @media(prefers-reduced-motion:reduce){.mj-lattice .lj-wire,.mj-lattice .lj-bloom,.mj-lattice .lj-thread{transition:none}}
  `;

  // 自绘远山、湖面、檐影与竹叶，固定种子使每次打开保持同一构图。
  function garden(){
    let seed=785;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const ridge=(y,color)=>{
      let path='M0 760';
      for(let x=0;x<=1400;x+=4){
        const h=y+Math.sin(x/108)*42+Math.sin(x/49)*16+Math.sin(x/17)*4+rand()*9;
        path+='L'+x+' '+Math.round(h);
      }
      return '<path d="'+path+'V760Z" fill="'+color+'"/>';
    };
    const leaves=Array.from({length:6},(_,i)=>{
      const x=1400-i*85, y=48+i*12+Math.sin(i)*24;
      let twig='<path d="M0 0q-22 34-80 32" stroke="#12463f" stroke-width="3"/>';
      for(let i=0;i<10;i++){
        twig+='<path d="M0 0Q-43 3-80 55Q-34 37 0 0" transform="translate('+(-i*8)+' '+(Math.sin(i/6)*32)+') rotate('+Math.floor(rand()*100-45)+')" fill="#103d39"/>';
      }
      return '<g transform="translate('+x+' '+y+')">'+twig+'</g>';
    }).join('');
    const waves=Array.from({length:180},()=>{
      const x=rand()*1400, y=540+rand()*200;
      return '<path d="M'+x.toFixed()+' '+y.toFixed()+'h'+Math.round(rand()*75+4)+'" stroke="#fae3aa" opacity="'+(rand()*.32).toFixed(2)+'"/>';
    }).join('');
    return `<svg class="lj-land" aria-hidden="true" viewBox="0 0 1400 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ljSky" x2="0" y2="1"><stop stop-color="#174247"/><stop offset=".48" stop-color="#9db7a4"/><stop offset=".8" stop-color="#e8c795"/></linearGradient>
        <linearGradient id="ljLake" x2="0" y2="1"><stop stop-color="#7da79e"/><stop offset="1" stop-color="#0b3839"/></linearGradient>
        <radialGradient id="ljGlow"><stop stop-color="#ffc870"/><stop offset="1" stop-color="#ffd686" stop-opacity="0"/></radialGradient>
        <path id="ljWing" d="M-17-8Q-6-11 0 0Q7-7 14-4Q5-3 0 3Q-8-7-17-8" fill="#163e3a"/>
      </defs>
      <path fill="url(#ljSky)" d="M0 0H1400V760H0Z"/>
      <circle cx="648" cy="202" r="258" fill="url(#ljGlow)"/><circle cx="648" cy="202" r="86" fill="#ffebbe"/>
      <use href="#ljWing" x="500" y="135"/><use href="#ljWing" x="532" y="108"/><use href="#ljWing" x="557" y="150"/>
      ${ridge(337,'#738e82')}${ridge(402,'#4f7973')}${ridge(474,'#275c58')}
      <path fill="url(#ljLake)" d="M0 535H1400V760H0Z"/>${waves}
      <g fill="#0d3838"><path d="M0 540Q330 510 440 565Q480 585 0 630ZM1400 505Q1140 562 1170 600L1400 642Z"/>
      <path d="M-10 53Q140 30 350 131Q430 164 600 74Q451 220 322 159Q135 87-10 146Z"/>
      <path d="M0 106H255V137H0ZM215 128h21v440h-21ZM184 138h3v56h-3ZM0 140h70v420H0Z"/>
      <ellipse cx="186" cy="224" rx="28" ry="37" fill="#efae57"/><path d="M173 186h26v8h-26Zm0 68h26v9h-26Zm11 7h4v32h-4Z"/></g>
      <circle cx="186" cy="224" r="84" fill="url(#ljGlow)"/>
      <path d="M1400 45Q1160 131 917 92" stroke="#103d39" stroke-width="7"/>${leaves}
    </svg>`;
  }
  const points=[[50,0],[100,50],[50,100],[0,50]];
  const directions=['上','右','下','左'];
  const corners=[0,90,180,270].map(deg=>`<path transform="rotate(${deg} 50 50)" d="M8 30V8H30M8 19H19V8M13 24H24V13" stroke="#d9ddab" stroke-opacity=".48" stroke-width=".9"/>`).join('');
  const petals=Array.from({length:5},(_,i)=>`<g transform="rotate(${i*72} 50 50)">
    <path d="M50 53C22 31 43 8 50 20C57 8 78 31 50 53" fill="currentColor" stroke="#204a43" stroke-width="1.4"/>
    <path d="M50 49Q42 36 47 30M50 49Q59 36 54 29" stroke="#35655f" stroke-opacity=".55"/></g>`).join('');
  function ornament(cell){
    const ports=points.filter((_,d)=>cell.bits & (1<<d));
    let path=ports.map(p=>'M'+p+'L50 50').join('');
    if(ports.length===2 && ![5,10].includes(cell.bits)){
      const bend=p=>p.map(v=>50+(v-50)*.36);
      path='M'+ports[0]+'L'+bend(ports[0])+'Q50 50 '+bend(ports[1])+'L'+ports[1];
    }
    const wire=`<path class="lj-rail" d="${path}"/><path class="lj-thread" d="${path}"/>`;
    const center=cell.sun ? `<g fill="#ffe6a6" stroke="#fff6bd"><circle cx="50" cy="50" r="25" fill="#365646"/>
      <circle cx="50" cy="50" r="20" stroke-dasharray="1.4 4.88" stroke-width="6" fill="none"/><circle cx="50" cy="50" r="12" style="filter:drop-shadow(0 0 6px gold)"/></g>`
      :cell.flower ? '<g class="lj-bloom">'+petals+'<circle cx="50" cy="50" r="6" fill="#ad7530" stroke="#fff1b9" stroke-width="2"/></g>'
      :ports.length===3 ? '<rect x="45" y="45" width="10" height="10" transform="rotate(45 50 50)" fill="#2a6152" stroke="#e6d498" stroke-width="1.5"/>' : '';
    return `<svg aria-hidden="true" viewBox="0 0 100 100">${corners}<g class="lj-wire">${wire}</g>${center}</svg>`;
  }

  window.MingjingGames.lattice = function(host){
    const game=document.createElement('div');
    game.className='mj-lattice';
    game.innerHTML=`<style>${style}</style>${garden()}<div class="lj-layout">
      <div class="lj-intro"><div class="lj-ordinal"></div><div class="lj-name"></div></div>
      <div class="lj-note"><span>点击窗格旋转光路，</span><span>让阳光照亮每一朵花。</span></div>
      <div class="lj-board" role="group" aria-label="花窗拼图"></div>
      <div class="lj-status" role="status" aria-atomic="true"></div>
      <div class="lj-controls">
        <button type="button" data-lattice="reset">重置</button>
        <button type="button" data-lattice="hint">帮我转一格</button>
        <button type="button" data-lattice="next" hidden></button>
      </div>
    </div>`;
    host.append(game);
    const find=selector=>game.querySelector(selector);
    const board=find('.lj-board'), hint=find('[data-lattice=hint]'), next=find('[data-lattice=next]');
    const events=new AbortController(), opts={signal:events.signal};
    let index,state,tiles,moves,won;
    function update(){
      const count=state.trace();
      won=count===state.total;
      state.cells.forEach((cell,i)=>{
        const tile=tiles[i];
        tile.classList.toggle('lj-lit',cell.lit);
        tile.style.setProperty('--a',cell.turns*90+'deg');
        const ports=directions.filter((_,d)=>cell.edges&(1<<d)).join('、');
        const label=cell.sun?'阳光':cell.flower?'花朵':'可转动窗格';
        tile.setAttribute('aria-label',`${Math.floor(i/state.n)+1}行${i%state.n+1}列，${label}，通向${ports}，${cell.lit?'已亮':'未亮'}`);
        if(!cell.flower&&!cell.sun)tile.disabled=won;
      });
      find('.lj-layout').classList.toggle('lj-solved',won);
      const last=index===levels.length-1;
      const status=won?(last?'三关全通，满庭花开':'花窗已点亮'):`已点亮 <b>${count} / ${state.total}</b> 朵`;
      find('.lj-status').innerHTML=status+'　·　'+moves+' 步';
      hint.hidden=won;
      next.hidden=!won;
      next.textContent=last?'再玩一次':'下一关';
      if(won)next.focus({preventScroll:true});
    }
    function start(at){
      index=at;
      state=puzzle(levels[index]);
      moves=0;
      find('.lj-ordinal').textContent='第'+'一二三'[index]+'关';
      find('.lj-name').textContent=levels[index].name;
      board.style.setProperty('--n',state.n);
      tiles=state.cells.map((cell,i)=>{
        const fixed=cell.sun||cell.flower;
        const node=document.createElement(fixed?'div':'button');
        if(fixed)node.setAttribute('role','img');
        else node.type='button';
        node.className='lj-tile'+(fixed?' lj-fixed':'');
        node.dataset.cell=i;
        node.innerHTML=ornament(cell);
        return node;
      });
      board.replaceChildren(...tiles);
      update();
    }
    function turn(i){
      const cell=state.cells[i];
      if(won||cell.flower||cell.sun)return;
      cell.turns++;
      moves++;
      update();
    }
    board.addEventListener('click',event=>{
      const tile=event.target.closest('button[data-cell]');
      if(tile)turn(Number(tile.dataset.cell));
    },opts);
    hint.addEventListener('click',()=>{
      // 选择仍未对齐的一格，转到设计位置。优先处理正在发光的部分。
      const mismatch=c=>c.bits!==c.edges;
      let i=state.cells.findIndex(c=>c.lit&&mismatch(c));
      if(i<0)i=state.cells.findIndex(mismatch);
      if(i<0)return;
      const cell=state.cells[i];
      do{ cell.turns++; moves++; }while(rotate(cell.bits,cell.turns)!==cell.bits);
      update();
    },opts);
    next.addEventListener('click',()=>{
      start((index+1)%levels.length);
      board.querySelector('button').focus({preventScroll:true});
    },opts);
    find('[data-lattice=reset]').addEventListener('click',()=>start(index),opts);
    start(0);
    return ()=>{events.abort();game.remove()};
  };
})();
