import {guard, link, transfer, wait} from './mj-transfer.js?v=5';

const MB=1024*1024;
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;
});
async function crc32(blob,signal){
  let crc=-1;
  for(let offset=0;offset<blob.size;offset+=MB){
    guard(signal);
    const b=new Uint8Array(await blob.slice(offset,offset+MB).arrayBuffer());
    guard(signal);
    for(let i=0;i<b.length;i++)crc=crcTable[(crc^b[i])&255]^(crc>>>8);
    if(offset+MB<blob.size)await wait(0,signal);
  }
  return ~crc;
}

// ZIP32 STORE。写盘时只保留中央目录，Blob 回退时仍需保留全部输出。
function archive(writer,date,signal){
  const bin=(...n)=>new Uint8Array(n),u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
  const stamp=[...u16((date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1)),
    ...u16(((date.getFullYear()-1980)<<9)|((date.getMonth()+1)<<5)|date.getDate())];
  const out=[],dir=[];
  let offset=0,size=0;
  async function write(data){
    guard(signal);
    if(!writer)out.push(data);
    else if(data instanceof Blob){
      for(let i=0;i<data.size;i+=MB){
        guard(signal);
        await writer.write(data.slice(i,i+MB));
      }
    }else await writer.write(data);
    guard(signal);
  }
  return {
    async add(path,file){
      guard(signal);
      const n=encoder.encode(path),crc=await crc32(file,signal);
      if(n.length>65535||dir.length>=65534||offset+30+n.length+file.size>=0xffffffff)
        throw Error('超出 ZIP32 限制');
      const h=[20,0,0,8,0,0,...stamp,...u32(crc),...u32(file.size),...u32(file.size),...u16(n.length),0,0];
      const local=bin(80,75,3,4,...h,...n),c=bin(80,75,1,2,20,0,...h,0,0,0,0,0,0,0,0,0,0,...u32(offset),...n);
      await write(local);
      await write(file);
      dir.push(c);size+=c.length;offset+=local.length+file.size;
    },
    async finish(){
      if(offset+size+22>=0xffffffff)throw Error('超出 ZIP32 限制');
      const count=u16(dir.length);
      await write(new Blob(dir));
      await write(bin(80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0));
      guard(signal);
      return writer?null:new Blob(out,{type:'application/zip'});
    }
  }
}
// 将看房网页改为使用压缩包中的图片，避免再打包一份图片或包含登录凭证。
async function offline(src,data,names){
 if(!['index.html','js/assets.js','js/app.js'].includes(src))return data;
 let text=await data.text();
 if(src==='index.html'){
  text=text.replace('href="../"','href="https://mingjinggroup.github.io/official/"')
   .replace('href="../studio/"','href="https://mingjinggroup.github.io/official/studio/"')
   .replace('./construction/','06 施工明细/施工合订本.pdf')
   .replace(/ data-library="[^"]*"/,'')
   .replace('<script src="./js/app.js','<script src="./js/surfaces.js"></script><script src="./js/app.js')
   .replace(/<script defer src="\.\.\/member\.js[^"]*"><\/script>/,'<script>window.mjExport=fn=>fn()</script>')
 }else if(src==='js/app.js')text=text.replace(/<button [^>]*data-mj-pack>[^<]*<\/button>/g,'');
 text=text.replace(/img\/[\w-]+\.webp/g,p=>names.get(p)||p);
 return new Blob([text])
}

function dataURL(blob,type,signal){
  return new Promise((resolve,reject)=>{
    guard(signal);
    const reader=new FileReader();
    const abort=()=>reader.abort();
    const cleanup=()=>signal.removeEventListener('abort',abort);
    reader.onload=()=>{cleanup();resolve(reader.result)};
    reader.onerror=()=>{cleanup();reject(reader.error)};
    reader.onabort=()=>{cleanup();reject(new DOMException('已取消下载','AbortError'))};
    signal.addEventListener('abort',abort,{once:true});
    try{reader.readAsDataURL(new Blob([blob],{type}))}
    catch(e){cleanup();reject(e)}
  })
}

// 会员资料和静态看房页分别部署。仅允许整套使用同一版本的书房资料。
const priorStudyHashes={
  "A.csv": "1e50b56684d649a380ffc288c6d01b096624ef75d57aceb7ab864f00518dc25b",
  "A01.pdf": "f6e0732ea78a3d4d58067b85451d8e16d1793587fc1c76e3b0209dcfcb9a862e",
  "A01a.svg": "dee5662f586ecb5226d63059c67daf7e0a55b2d452aad920db972e3d5443404a",
  "A01b.svg": "adab0755cd4a067c02e3c89b6c2dbf30dff133ad92dd0deb7f6c211ef968b8d5",
  "B.csv": "84084044b92c3d03855863b098ddd2b22af34908a4d244179e5e9e82cd648378",
  "E01.pdf": "1c087deac0a2adfdf43504bfa02add339bfc59a2394e1b036eb298cdd434c9c2",
  "E01a.svg": "18bea3f1acb2422f20602f7351f78682c409679a10494981cee1ab823ceb297a",
  "H01.pdf": "cb8525b6cb0485b1b3daaae038bdaeb6e6c25faace69e1bd2251fa1d85967158",
  "H01a.svg": "ae245e1523f4037e274f40f5e2a31dcc38d331202f271049d9726d9ed549da13",
  "L01.pdf": "76e025c88a294e7be58665b0a8cbee3b03d643fe911f23ed6ec8c23f021bf0ea",
  "L01a.svg": "b405f8299d614daf81d6e3eb03ac12a390fb7ced23f004a215dc54e1f6264933",
  "L01b.svg": "559a01e0010bf1fdd9d413af2955b98b94e5ce178e255504309842f9bddab3d2",
  "M01.pdf": "a48e0b14474a1c4da2aaa073d1498a012c61e874ae3ae55c3392f2163828a3a9",
  "M01a.svg": "89d191971d092d5a65e9ad74640c9deed38a739ed18dd4ac1e7699c0400d2598",
  "P01.pdf": "aa1557d2ed9a60bbd141b242ba62c91b8a9aac4afea61dc0e93ab61e2be88e1f",
  "P01a.svg": "08b29a92d0d54ac9e9488e6793d4e811f9152daf8261da8c9d4e4475ee90c6af",
  "V01.pdf": "34cf39bb0c6f17f9ad69a8daa754096ce319418e574aa9af77046c6bb7e92aae",
  "V01a.svg": "a4ac4c26e4d3c51681407403642b3fe43599d1a96356de8043df52104f756dd0",
  "W01.pdf": "b0c209db5485c3b48e73af4914be33305f8fa281d290518468b088d1fcd327ac",
  "W01a.svg": "4f35d4714253fa64766ad2d2018c7b12959f0bde582302874e2c3f4aef874d50",
  "all.pdf": "2f05315e3e3d3488cd44d3df14498ecab34d22085cc3f39b874408f8797cffda",
  "furniture.csv": "dc15de6d46e2c3cef1d09810ff22d7a6acfb39227b0da02577ead6f043e2b080",
  "sheets.zip": "2ee1863da6ac5b74dd31bd120c6ea7b62d99019fc0c5d07d3d9c90a2f944d787"
};

async function verify(blob,expected,target,signal,prior){
  guard(signal);
  const buffer=await blob.arrayBuffer();
  guard(signal);
  const digest=await crypto.subtle.digest('SHA-256',buffer);
  guard(signal);
  const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
  if(hex===expected)return 'current';
  if(prior && hex===prior)return 'previous';
  throw Error('文件校验失败，请刷新重试（'+target+'）');
}

// 第五个参数可选。传入文件句柄时成功关闭后返回 null，原四参数调用返回 Blob。
export async function build(site,readFile,parent,progress,handle,onCommit=()=>{}){
  guard(parent);
  if(!globalThis.crypto?.subtle)throw Error('需要支持 SHA-256 的安全环境，请使用 HTTPS 打开页面');
  const controller=new AbortController(),signal=controller.signal;
  const unlink=link(parent,controller);
  const names=new Map(manifest.map(([src,target])=>[src,target]));
  const surfaces={};
  let writer,done=0,studyVersion;
  async function load([src,,,privateFile]){
    guard(signal);
    if(privateFile)return readFile(src,signal);
    return transfer(new URL('dongmazhai-home/'+src,site),{cache:'default'},
                    {signal,timeout:45000,format:'blob',retry:true});
  }
  async function append(zip,[src,target,expected,privateFile],file){
    const prior=privateFile && priorStudyHashes[src];
    const version=await verify(file,expected,target,signal,prior);
    if(prior){
      if(studyVersion && studyVersion!==version)throw Error('书房图纸正在更新，请稍后重新下载。');
      studyVersion=version;
    }
    const output=await offline(src,file,names);
    await zip.add(target,output);
    const material=/^09 材质\/(oak|garden)\.jpg$/.exec(target);
    if(material){
      surfaces[material[1]]=await dataURL(output,'image/jpeg',signal);
    }else if(target.startsWith('03 全景/')){
      const data=await dataURL(output,'image/webp',signal);
      const path='js/'+target.split('/')[1].slice(0,3)+'.js';
      // dataURL 来自固定 MIME 类型与 base64，可直接拆成 Blob 部件。
      await zip.add(path,new Blob(['document.currentScript.dataset.pano="',data,'"']));
    }
    guard(signal);
    progress('正在校验并打包 '+(++done)+' / '+manifest.length+' · 点 × 可取消。');
  }
  try{
    progress('正在准备全套素材，请保持页面打开…');
    if(handle){
      try{writer=await handle.createWritable()}
      catch(e){
        if(!['NotAllowedError','SecurityError','NotSupportedError'].includes(e.name))throw e;
        progress('无法直接写入，将在打包后提供保存链接。');
      }
    }
    guard(signal);
    const zip=archive(writer,new Date(),signal);
    // 仅并发拉取相邻的两项公开资源。私有文件独占窗口，SHA 与编码始终串行。
    for(let i=0;i<manifest.length;){
      guard(signal);
      const width=!manifest[i][3] && i+1<manifest.length && !manifest[i+1][3]?2:1;
      const batch=manifest.slice(i,i+width);
      const pending=batch.map(load);
      let files;
      try{files=await Promise.all(pending)}
      catch(error){
        controller.abort();
        await Promise.allSettled(pending);
        throw error;
      }
      for(let j=0;j<batch.length;j++){
        await append(zip,batch[j],files[j]);
        files[j]=null;
      }
      i+=width;
    }
    guard(signal);
    if(done!==manifest.length)throw Error('素材未收齐，请重试');
    if(Object.keys(surfaces).length){
      await zip.add('js/surfaces.js',new Blob(['window.mjSurfaces='+JSON.stringify(surfaces)]));
    }
    const notice=studyVersion==='previous'
      ?'西北书房更新说明\r\n本包施工资料为上版。书房已改为四边回光、中央留白，打印柜上方补两扇门，共七扇。请勿按旧版书房图纸下单或施工，请联系明境核对新版。\r\n\r\n':'';
    await zip.add('阅读说明.txt',new Blob([notice,'明境 · 原木家宅\r\n请先完整解压，保留目录结构，用桌面 Chrome 打开 index.html。全景和漫游需要 WebGL。\r\n01–05 为原始 WebP 图片。A 为阅读起居和共用机位，B 为大桌围坐差异机位。\r\n06–08 含各工种施工说明、矢量图和家具清单。户型、灯位、门厅排砖、厨卫排板可在看房页另存。施工前请现场复尺并由专业人员复核。\r\n']));
    const result=await zip.finish();
    guard(signal);
    if(writer){
      onCommit();
      await writer.close();
      writer=null;
    }
    return result;
  }catch(error){
    controller.abort();
    if(writer){try{await writer.abort()}catch{ /* 保留最初的失败原因 */ }}
    guard(parent);
    throw error;
  }finally{unlink()}
}
// FILE LIST
const manifest=[["img/oak.jpg", "09 材质/oak.jpg", "11142deac770aaf632802893d798c589c435b7b5ecc72edfde76b5fab83e12fc", false], ["img/garden.jpg", "09 材质/garden.jpg", "0f7f5a1c36d32174775e217ab25560d8e173f78b8486d559218b89c884737786", false], ["img/A00-darkthumb.webp", "看房缩略图/A00-darkthumb.webp", "8fccb9758b22e9c5c1a4587182f6b202e199450c037ccdd042c61c0956d5a46f", false], ["img/A00-night.webp", "02 夜景写实/A00-客厅正视.webp", "6569ca710a4927a9817c3942a9c4c70394be8ab74c2d3117719dfba3cfbfc205", false], ["img/A00-sphere.webp", "03 全景/A00-客厅正视.webp", "ce7706e9bd32dd3daf7bd73b31fccb733a13e9b9d77e0af8ce1317147f1c2a82", false], ["img/A00-still.webp", "01 日景写实/A00-客厅正视.webp", "30937bb55685ff97157b2471bf91f27c8fb28a6399c0dc0bb21e2105ea2f9f78", false], ["img/A00-thumb.webp", "看房缩略图/A00-thumb.webp", "176aeb471e9a8c81d3cf40823a6e19f187227a753eb0bb21c527e7259693319b", false], ["img/A01-darkthumb.webp", "看房缩略图/A01-darkthumb.webp", "7f2fa8c5241340362d05050cda0ebaeb89c6fb5306b7743f25a86ec3b7cd76f0", false], ["img/A01-night.webp", "02 夜景写实/A01-书架与茶.webp", "ea98c0232a8bdd8264aa8708ec0dd99f9bc5c2994a5411dba0e27d9c51ceb694", false], ["img/A01-sphere.webp", "03 全景/A01-书架与茶.webp", "eb41917abf7930864e8b86bcf09d8a93ecf4fd1c430aa8e4838cb79955695b54", false], ["img/A01-still.webp", "01 日景写实/A01-书架与茶.webp", "cb5622850e0fe1d52dab517104dde821259c798007073faaeb329cd6c9f77241", false], ["img/A01-thumb.webp", "看房缩略图/A01-thumb.webp", "6c712817ca5cd2753f83fb9007c7a367c35d2162fdf0219a191470b9c1d5b9ab", false], ["img/A02-darkthumb.webp", "看房缩略图/A02-darkthumb.webp", "e03824476515677013092c2b437abc7f5ecc3f92c8570c642b44fec1d4a11f26", false], ["img/A02-night.webp", "02 夜景写实/A02-餐厨移门.webp", "3352e40ab6b0c06975cadefd324b2c3bc5f43346f2dd9bb0fb708bed47e2979d", false], ["img/A02-sphere.webp", "03 全景/A02-餐厨移门.webp", "e476bbcb7b5f41a93d26efc3c36f1209936e1ab3f32290cc9559c97f770076a6", false], ["img/A02-still.webp", "01 日景写实/A02-餐厨移门.webp", "7498682eadcff2d3ab819d92a30e285b6d53ec16da870f42d24e6770319e462b", false], ["img/A02-thumb.webp", "看房缩略图/A02-thumb.webp", "35ee39463e35df1ffd200e12d613474baa2287258fbbb2829da04d073a732051", false], ["img/A03-darkthumb.webp", "看房缩略图/A03-darkthumb.webp", "ec8d7b97f843814b5cb7cd4ba8c4e1c8808ee51ed2c0f4b24389e6549b7f6d45", false], ["img/A03-night.webp", "02 夜景写实/A03-西北书房.webp", "4537f037331e1ef4d0282fbd9ef3c226601b1023a0bbc18194fca4cc48c1df20", false], ["img/A03-sphere.webp", "03 全景/A03-西北书房.webp", "77fc610a2ecd0dfaf041cf1f3529496d976e15a5d75adcf0e214d3d4b088dce7", false], ["img/A03-still.webp", "01 日景写实/A03-西北书房.webp", "d7ece9d774fb377484468f3b3c011d6360bd609ed81081321b413b22e57791c5", false], ["img/A03-thumb.webp", "看房缩略图/A03-thumb.webp", "74ce328c9ef4eeebd16ba137004737850aab4d95a0694790b8424d5d1c31b65e", false], ["img/A04-darkthumb.webp", "看房缩略图/A04-darkthumb.webp", "362fc96c083baf3e6a8dee804610b2cff026f92a0c26268b4cb2f2576ae9c03e", false], ["img/A04-night.webp", "02 夜景写实/A04-门厅绿植.webp", "78e630b10baf674354ad25910365a13a1d1e6ad11f24c0ac5636e172afee7dae", false], ["img/A04-sphere.webp", "03 全景/A04-门厅绿植.webp", "c91a47bc152672eb89ee6e56ef4c3af1d14eaa3a81bf1a57482dc8ca1dbc0a52", false], ["img/A04-still.webp", "01 日景写实/A04-门厅绿植.webp", "08916b45954f00ec39a05ed4db93884102be546a550bc0110cb9b856ddd2a7ef", false], ["img/A04-thumb.webp", "看房缩略图/A04-thumb.webp", "cb525fe2c4affaefda5747e5a3f61bdef62f7af84f828cb5ec9bf435d54a6ec5", false], ["img/A05-sphere.webp", "03 全景/A05-客厅夜景.webp", "d538a4813919796281676afcfa559e78e80a9bd30a459d67dab8b74fc7c51b40", false], ["img/A06-darkthumb.webp", "看房缩略图/A06-darkthumb.webp", "38cae5dc06aa8d9a4a5897be98950383746dd86aebe55f1b3248d6b8c964ebcd", false], ["img/A06-night.webp", "02 夜景写实/A06-两侧餐边柜.webp", "6a09ff62096deab9cc8615d6e15acd73c553a34414fa934bde4bb5548fb297ff", false], ["img/A06-sphere.webp", "03 全景/A06-两侧餐边柜.webp", "1ed46cadb8653cf98313f26092bf4cd1c645d2c931480d43f329026122ea9bd9", false], ["img/A06-still.webp", "01 日景写实/A06-两侧餐边柜.webp", "e6f49b9f6b4762cf0fbf128d65443d501941f28d82c8375e1a319c327069e784", false], ["img/A06-thumb.webp", "看房缩略图/A06-thumb.webp", "e299bcaced263b66dc4d6ba3751ccc623983b038956b9909c13fd18bc8f615dc", false], ["img/A07-darkthumb.webp", "看房缩略图/A07-darkthumb.webp", "98af3ce2744c5296b21cdb0804fc02805d75da7f54d866e946b0aa9dceb99684", false], ["img/A07-night.webp", "02 夜景写实/A07-东侧过道.webp", "c64b457d16abdf9e4b901393c97f32b3e50414cbe1cd1870f16239b2a636b162", false], ["img/A07-sphere.webp", "03 全景/A07-东侧过道.webp", "3896c0fad3b388de539e6d73f3ea9db749cf85587a965838f4709a4a2303f1ea", false], ["img/A07-still.webp", "01 日景写实/A07-东侧过道.webp", "a0f84b060c235062323a2f1e0b8177f5822a3210db0771ea25884a90ce2fdc06", false], ["img/A07-thumb.webp", "看房缩略图/A07-thumb.webp", "b3571153911b2e61ef3c30fd1a73c8f537c122ed65770689f6e45e48b0ac2965", false], ["img/A08-darkthumb.webp", "看房缩略图/A08-darkthumb.webp", "250763a1b0dd922a46817622f83b347d3a1e37ac938ae4986a34c6ca60802095", false], ["img/A08-night.webp", "02 夜景写实/A08-回望南门.webp", "81a7852c44ab514416a5ded526939fa1856106fd4561d269788b7cedad01ba72", false], ["img/A08-sphere.webp", "03 全景/A08-回望南门.webp", "da3204c4c0d851ece398037adcb08ce2a416e321d7924be9acce5428c6aa5115", false], ["img/A08-still.webp", "01 日景写实/A08-回望南门.webp", "2209d33971782adf0b104f4fafa066a3347f9a30d46fa5ee90c4a47fd5718000", false], ["img/A08-thumb.webp", "看房缩略图/A08-thumb.webp", "2e62bfb8a406dc02bbd52d2da870f7321a94bcb9a6c35d34b3bd36b4ecaa1c32", false], ["img/A09-darkthumb.webp", "看房缩略图/A09-darkthumb.webp", "340584a59f16703ba4887ad94ee2298307f279a4466f306b7aeb359218ed905e", false], ["img/A09-night.webp", "02 夜景写实/A09-东墙与电视.webp", "8ac645d8287f8b15cb94d944a511a8925effa0cc1d3eb7ac621f10423eba487d", false], ["img/A09-sphere.webp", "03 全景/A09-东墙与电视.webp", "5c5516ae6a8c926edb2eae0cdca0f039426910cc3884c6ac8edcccc24653c1f7", false], ["img/A09-still.webp", "01 日景写实/A09-东墙与电视.webp", "cc9af6baf6944cc6bbf6493c1542b2246f3582b2ae9ac2c4b2cb1233979b2b95", false], ["img/A09-thumb.webp", "看房缩略图/A09-thumb.webp", "ba73fdf45e45af1adf17555e21138aa4cc696335b5669310ca03df0e4a626a67", false], ["img/A10-darkthumb.webp", "看房缩略图/A10-darkthumb.webp", "9bbc93347d86157b6de39da05623a4b46bf67650eb4b37f89b55e3d7a008a0ee", false], ["img/A10-night.webp", "02 夜景写实/A10-书桌坐姿.webp", "c85d4a5e036dd7d2c0d4385ad9ac31d37ac48b6df56db6590705d7783b69e95b", false], ["img/A10-sphere.webp", "03 全景/A10-书桌坐姿.webp", "9ac3a576615deef4df17fb64553bb53d9c24412dcbb849dec8534837ab98d87c", false], ["img/A10-still.webp", "01 日景写实/A10-书桌坐姿.webp", "8d3297e5a9b958ccd3dacc231b198c5f72d7948ee9b65a3263ef1bd711ec71ec", false], ["img/A10-thumb.webp", "看房缩略图/A10-thumb.webp", "a9281b0f6073b76547c289b9028d65f63f7e8c8c4fafa34ddfe71faa1a397ca8", false], ["img/A11-darkthumb.webp", "看房缩略图/A11-darkthumb.webp", "c46f9bbacd65608baf3dd68244b8ad9d6516a5e501d19d9dceaa906379de46f2", false], ["img/A11-night.webp", "02 夜景写实/A11-书房会客.webp", "62f9a973aa75e5cab93761e6dc4e270a883e6ffdce4d2487d30f1954afe21c3d", false], ["img/A11-sphere.webp", "03 全景/A11-书房会客.webp", "3e590321b5b8c92b926d597ddf8d13950583bcdf7b0a67a950bf9af2847bfeff", false], ["img/A11-still.webp", "01 日景写实/A11-书房会客.webp", "a00cfc690a09f8e8fa5e2a7586c49378796b96d451a7961b64eb7d778d2b07af", false], ["img/A11-thumb.webp", "看房缩略图/A11-thumb.webp", "e0ab0d30a48f79da21758049d8f42ed5f03f040f1488d1b27812c2a9243ce533", false], ["img/A12-darkthumb.webp", "看房缩略图/A12-darkthumb.webp", "8a36b23ac4c1ffd4efec8bbe3c0e806c23d74d690b7d2347272c8d15bb6706f7", false], ["img/A12-night.webp", "02 夜景写实/A12-客厅正中心.webp", "498703a7c9aeebaed20babc05e7f7446205870a26d575aa19649de444d678256", false], ["img/A12-sphere.webp", "03 全景/A12-客厅正中心.webp", "ce8e8691a942ae44dcec06878f5d7caa087d4e08ee97e2dee33c4ada31392f0f", false], ["img/A12-still.webp", "01 日景写实/A12-客厅正中心.webp", "aed50e18875cb4430ce91331fecc68c55fc87e39b70e5c92a188c779af51571d", false], ["img/A12-thumb.webp", "看房缩略图/A12-thumb.webp", "2e10b74fd89f3c75dc915fb5d5ae000faf6aae7c5d789aa3a0dc4ccb89a24a14", false], ["img/A13-darkthumb.webp", "看房缩略图/A13-darkthumb.webp", "7a6d1d55a80f5337698c7efd6cc9718794cfd5016d6e20d23a0ece3fd789ebb7", false], ["img/A13-night.webp", "02 夜景写实/A13-西南卧室.webp", "913a61a2e1f39e0c836da9494a9d503d3a74ab10f3ee3ec107a387b947d8f5df", false], ["img/A13-sphere.webp", "03 全景/A13-西南卧室.webp", "32775cd671143d5b202aab453aab803e5a0b6d9ad1912d6ca104b711d17352cf", false], ["img/A13-still.webp", "01 日景写实/A13-西南卧室.webp", "af7feb3cfbd33a0a17cf80f70e3cf83d5f5207a0a93f83829cd0194b9ec34acd", false], ["img/A13-thumb.webp", "看房缩略图/A13-thumb.webp", "2e9a5aa8a0d464ad5924058e1af1ab8095b08c9ae55ac6866f1767796ef14323", false], ["img/A14-darkthumb.webp", "看房缩略图/A14-darkthumb.webp", "27958b9d7085a200ccf466e8e3222b65a9d0b60139ac4d03f883928b2e21f1ea", false], ["img/A14-night.webp", "02 夜景写实/A14-窗边榻榻米.webp", "b99d737d2f0aa4ee718b096811b36f602227daeaf11af19275e43b46f9307f26", false], ["img/A14-sphere.webp", "03 全景/A14-窗边榻榻米.webp", "e1a180728ca7e746e3c25a8f534d05d15615ad063540f4a72d95c81a1be2cb01", false], ["img/A14-still.webp", "01 日景写实/A14-窗边榻榻米.webp", "58dec97e15702b644e3b49dc9fb138a5db298bf2c7be9d5ecfaae3113dc525f1", false], ["img/A14-thumb.webp", "看房缩略图/A14-thumb.webp", "2445f72d296b17d05c97aa5f9bafdeafde3090b056578d536fe75e074fd42a96", false], ["img/A15-darkthumb.webp", "看房缩略图/A15-darkthumb.webp", "0d66ba2d940ca185dc197efb45486fe9a03bd7b152a6ac716597d553ef56e2be", false], ["img/A15-night.webp", "02 夜景写实/A15-东北卧室.webp", "b46f2fb22e0b9212171563d3e0768f64895f00fc801c8e00f5fcac475d3be6eb", false], ["img/A15-sphere.webp", "03 全景/A15-东北卧室.webp", "65cffaf28f6010ccea8d0973c8b8dd4803cd6003fa885b7952f7e3d4afbeb61b", false], ["img/A15-still.webp", "01 日景写实/A15-东北卧室.webp", "40f88d7f2fbeb5e3d9142d94255e7d4025122795d86cb255972690f5cf3f1cdd", false], ["img/A15-thumb.webp", "看房缩略图/A15-thumb.webp", "eb8315e61675f136dcf26b40a18cb641329aec65578024950f2228a6b1a976dc", false], ["img/A16-darkthumb.webp", "看房缩略图/A16-darkthumb.webp", "3b8b05c0c28789901c493868b32cf40773c315fba3750bfaa4a4d9819bea43ed", false], ["img/A16-night.webp", "02 夜景写实/A16-东南卧室.webp", "3803f36ae410b24adece713b73e44c9d9cb762c3ac235a37abd2d101e078c0de", false], ["img/A16-sphere.webp", "03 全景/A16-东南卧室.webp", "04ffe78595334d2dc5fccb1ad06edacc288098ee471b9cbaaf25b8c67f7eb8cf", false], ["img/A16-still.webp", "01 日景写实/A16-东南卧室.webp", "1554bf146d72f78b53dec18750650d51066bd9c3b993a42f5685ba072d59b2d2", false], ["img/A16-thumb.webp", "看房缩略图/A16-thumb.webp", "2ddf2d8004b1cd984e637b133d7a4ea27627e95f6c8833645f1cb5fb852329e8", false], ["img/A17-darkthumb.webp", "看房缩略图/A17-darkthumb.webp", "c5e00381ac12a02e5470d8ee7e26aeab252e150f9a02858edad8738012d039ae", false], ["img/A17-night.webp", "02 夜景写实/A17-卫浴移门.webp", "bc61e2a07645c5b4b6fe92f189f8e64a8848b9733e85b442253e6c6d5b7423e4", false], ["img/A17-sphere.webp", "03 全景/A17-卫浴移门.webp", "2386d3f206944a3e223e836a2270093af574c8a1e85b48a6780fdbae4a865984", false], ["img/A17-still.webp", "01 日景写实/A17-卫浴移门.webp", "dee1a5e93634918dc7085075b48381ef3c0b2005e0b2c51019e7df32c73f66ab", false], ["img/A17-thumb.webp", "看房缩略图/A17-thumb.webp", "9bfe225a33cf0ba29c86a4331e30f936ced4a266932700def2678b61fdaa4d1d", false], ["img/A18-darkthumb.webp", "看房缩略图/A18-darkthumb.webp", "6f51b37353feccc2e25ab6ee7ee7302e77e3bb3ad4e55852da255f71269d05da", false], ["img/A18-night.webp", "02 夜景写实/A18-卫生间.webp", "e145fc170c090d19bbd50e8cc619c4035d899298c02fa9c299e6c01487d2c3e1", false], ["img/A18-sphere.webp", "03 全景/A18-卫生间.webp", "cd9b5f6fa9ee09df7fd570c7af51154e016461973a946dfc98e5fe7f3f94e88b", false], ["img/A18-still.webp", "01 日景写实/A18-卫生间.webp", "0f8ef063a6edcf7992bdc3077e32b87a248c2c9a20187df6fefa809a62dbf4d5", false], ["img/A18-thumb.webp", "看房缩略图/A18-thumb.webp", "1b73e883d7c2e89297fecb9e8b0155b1beb545c64c509e64b3c71dc16bdb974e", false], ["img/A19-darkthumb.webp", "看房缩略图/A19-darkthumb.webp", "02de899c3d3401f4f22b77dbd560f06d5602943230aaf331e7c6cce3f3761c42", false], ["img/A19-night.webp", "02 夜景写实/A19-南门七级台阶.webp", "df313f7624d35dbb439f27ac204f5486633aac197bfa67b4a7e7472f7bb60582", false], ["img/A19-sphere.webp", "03 全景/A19-南门七级台阶.webp", "1dedf6306cfe8311efda6c29f941d132d209f96d6128f7ed5759047f3bf830c3", false], ["img/A19-still.webp", "01 日景写实/A19-南门七级台阶.webp", "012eb83c669cc3e5aa5cb4d2b468215f3336641535375eb78be1f668b51c4c58", false], ["img/A19-thumb.webp", "看房缩略图/A19-thumb.webp", "3745de2d106b48e376473f287555e96f2e7ff4ee3858ba889281b728b10a8c8a", false], ["img/A20-darkthumb.webp", "看房缩略图/A20-darkthumb.webp", "343118fdf986de8b596e3d485bcc9d092047d15c994c20cf91d699a1655b8c2b", false], ["img/A20-night.webp", "02 夜景写实/A20-书房窗侧.webp", "e69e4c0e34f5d4ecb5e454c5b1c0449008ca64e330d49551b236c39c863b11b6", false], ["img/A20-sphere.webp", "03 全景/A20-书房窗侧.webp", "3615951f55227dbcb5a280988e9213d2220d3ce0bb923b9f6fb86ffaa1223bc8", false], ["img/A20-still.webp", "01 日景写实/A20-书房窗侧.webp", "8195528c2767d55189c6673dde5189a1cbe63edf7143a627d331f1d38a06b667", false], ["img/A20-thumb.webp", "看房缩略图/A20-thumb.webp", "4383bc21946744e8ab9dff2a06e7f31bbcc8e6608ae54e5f74dfd0db17099eab", false], ["img/A21-darkthumb.webp", "看房缩略图/A21-darkthumb.webp", "505f28cb2a94b6d818e3e40ef612b8ebdba30d3a94b92b04894447e4adeae050", false], ["img/A21-night.webp", "02 夜景写实/A21-正对书桌.webp", "562b71d4903ca18c58688632dd689296aef039b9f92467b4b3d1eeb984ba05d0", false], ["img/A21-sphere.webp", "03 全景/A21-正对书桌.webp", "aa9ebef2f4a188cb53bddd157bb5fbc6104899256a22da27474dae69e2f932ef", false], ["img/A21-still.webp", "01 日景写实/A21-正对书桌.webp", "be4f6c7afe917534f36dc893449399bcb5a954404269c66e8b634d0b68d237b3", false], ["img/A21-thumb.webp", "看房缩略图/A21-thumb.webp", "a6053efb6df1c91413cff01da72f229ee0fd8072bccf3af12a58e1e6e240d688", false], ["img/A22-darkthumb.webp", "看房缩略图/A22-darkthumb.webp", "4d53678598231cf29af6928ffc2610fe93d9f59f1c0926eea3c46887cac039f2", false], ["img/A22-night.webp", "02 夜景写实/A22-客厅东北角.webp", "e80c40c7f9ff2e8ad59f0677720a82f597a64c5f0ca7c295bf09e0eaf7fa8a5f", false], ["img/A22-sphere.webp", "03 全景/A22-客厅东北角.webp", "2e420588b6af1b77e10d4ec49bb03f730bb75795149051fa3ec0c303c247d53a", false], ["img/A22-still.webp", "01 日景写实/A22-客厅东北角.webp", "6a60712f1972593caeeb396210b132eefe6aa037d561161c41192f0330da194f", false], ["img/A22-thumb.webp", "看房缩略图/A22-thumb.webp", "f38477cd136a6d82cabbd39bcd52c76b88323aa7fe1f6350da93e60d9a5562b3", false], ["img/A23-darkthumb.webp", "看房缩略图/A23-darkthumb.webp", "b71182f6e4a58f8de0310f81e1b4613f09c93a8ad9db8c2d10767227b2cd3dc8", false], ["img/A23-night.webp", "02 夜景写实/A23-淋浴与洗衣.webp", "42be9d3e7d844a5fe7079f7a85f1911bf02ad81b39f22f62d08ce36089da4691", false], ["img/A23-sphere.webp", "03 全景/A23-淋浴与洗衣.webp", "8eebf38e6820a0e722dea55e619571fb16ff79f1167accedbbcc3ba84e631848", false], ["img/A23-still.webp", "01 日景写实/A23-淋浴与洗衣.webp", "d87e95d2263fe476e1291b22d17d68ce9b048f4acb20a89a54eafe258d12487e", false], ["img/A23-thumb.webp", "看房缩略图/A23-thumb.webp", "dbb07dde8fb52d572b6dc50af5e3543955cd69029c7393d1883bee8640a5b7f8", false], ["img/A24-darkthumb.webp", "看房缩略图/A24-darkthumb.webp", "224c6fcbdd7c06bf80234151d692678575d4efdd9c2e11fe062871070b42a3e6", false], ["img/A24-night.webp", "02 夜景写实/A24-客厅看吊顶.webp", "adff7ed6de8af244502bbb7983e13ad52cc1d7cb64e9a6f129bbf97ba3e2aa29", false], ["img/A24-sphere.webp", "03 全景/A24-客厅看吊顶.webp", "7a64d7d2a6934b018ea41874d52d9300ad103eb16ac8713e11159076ec6d186f", false], ["img/A24-still.webp", "01 日景写实/A24-客厅看吊顶.webp", "dc76d1ce01d54734a788741dd6b2f977b9f3ce55330f9f3e78ffb911677164b7", false], ["img/A24-thumb.webp", "看房缩略图/A24-thumb.webp", "6c897c4ec869e08fbd5337694276f74d80c8b675dc252d9f9945707dc7e44c86", false], ["img/A25-darkthumb.webp", "看房缩略图/A25-darkthumb.webp", "017b30bba369a86ca9050191600d5a9e22502c516f819cd89743b6422368f0a5", false], ["img/A25-night.webp", "02 夜景写实/A25-书房西北角.webp", "5f9d14e63107fb7116832532f76f5a342cc694bfab0c53d4250cb0bef73710b3", false], ["img/A25-sphere.webp", "03 全景/A25-书房西北角.webp", "3e55608091172b69a305c608693aad3c1c8cd854d26c7d301d022040dc7e2fd7", false], ["img/A25-still.webp", "01 日景写实/A25-书房西北角.webp", "55024123e5a57aec108b0ca53437fcd6c58329473dde1f85a6bae13b17bb7ade", false], ["img/A25-thumb.webp", "看房缩略图/A25-thumb.webp", "874ae47d34dba530fd048923b53600c7362b504bd74381af23f2db4d9cdb2c55", false], ["img/A26-darkthumb.webp", "看房缩略图/A26-darkthumb.webp", "279c74057332da8a2124ee6f6a714862125b32a3d3d8244033fe94d217975ce6", false], ["img/A26-night.webp", "02 夜景写实/A26-东北卧衣柜.webp", "ca5708bbd6c4a5575a6390efdeeb8c1720f049b79629ad23aedf616077a33f9c", false], ["img/A26-sphere.webp", "03 全景/A26-东北卧衣柜.webp", "394b8438aa726405517856231d068ce7e06cb531f216d1602322d01ac6197b94", false], ["img/A26-still.webp", "01 日景写实/A26-东北卧衣柜.webp", "5771a24789c4ce4a76f3949a8ed4dc7722bc5dc7cc67a641521eb1bf0554284e", false], ["img/A26-thumb.webp", "看房缩略图/A26-thumb.webp", "4aac2eca6c6bebe85786799f2ca4040b5fdc0b990414c24e5e37c560fdfc18f2", false], ["img/A27-darkthumb.webp", "看房缩略图/A27-darkthumb.webp", "88e328baba2e21b5afd6c85d6637cfb8af21d49955d14fb99f8c38d261602d3e", false], ["img/A27-night.webp", "02 夜景写实/A27-厨房看冰箱.webp", "5c2aba5998f51dc8483cd8aa8dded7ee3c2944bcce7f4c927444fca92bc8bbc4", false], ["img/A27-sphere.webp", "03 全景/A27-厨房看冰箱.webp", "84b3222774d5506b19be684892c3aa6bb595977d5afb9e9264ef2507d3719b78", false], ["img/A27-still.webp", "01 日景写实/A27-厨房看冰箱.webp", "b942fbac9e47533a45f6c129d518da3182844da7dc85a2b336b4c9026e77024a", false], ["img/A27-thumb.webp", "看房缩略图/A27-thumb.webp", "f678665d2437327ac091a900c198e0317536ede3ab451a7ec87deaa895d92a98", false], ["img/A28-darkthumb.webp", "看房缩略图/A28-darkthumb.webp", "b27b0743c682abb6d73825e9d6fab02dc8eb151d968d0e51c7299c99417e4fc3", false], ["img/A28-night.webp", "02 夜景写实/A28-厨房看北窗.webp", "bb32f72a0c03295f20e7a1f2683b259324ab449a3f44dac2dad2d25ae6a0f7cd", false], ["img/A28-sphere.webp", "03 全景/A28-厨房看北窗.webp", "ea962d1b70e5c9605db7571b2177500efd3b4a899653afa40c55305da22f29f7", false], ["img/A28-still.webp", "01 日景写实/A28-厨房看北窗.webp", "7dfaecb10fa43de87289a313dc8a17f63101af2f906a0b5ef4e55169e892ac23", false], ["img/A28-thumb.webp", "看房缩略图/A28-thumb.webp", "6d6c6485b40affa746935fe1981c488bd901ae8eaa9a7a0977625f57c5286a60", false], ["img/A29-darkthumb.webp", "看房缩略图/A29-darkthumb.webp", "848fcee830fa1c01537649066cf26d0388ddf88cd8362c471b499292460c3380", false], ["img/A29-night.webp", "02 夜景写实/A29-横廊看西侧.webp", "9dbac5f88a51a5ce8f0c5eb0a8263c409c7507288e5cda0a49e57127d0c11584", false], ["img/A29-sphere.webp", "03 全景/A29-横廊看西侧.webp", "e82633b7c6e2fd9f37776d5f6b6e7e8bc47abb657e2c13f3faa38835a299c535", false], ["img/A29-still.webp", "01 日景写实/A29-横廊看西侧.webp", "dc1080d01263a5ae9a70e03a93773fc5e9d00bcaccaae8b786c78f31267d53f9", false], ["img/A29-thumb.webp", "看房缩略图/A29-thumb.webp", "6b769073fba6363f052c8be94616f454e24b75b186033ec1d1a5827bba72b62c", false], ["img/A30-darkthumb.webp", "看房缩略图/A30-darkthumb.webp", "17110894a99f4a920eb1e0848961217582c7ccf67503dbd87ddb7b5efbbcd0be", false], ["img/A30-night.webp", "02 夜景写实/A30-西南卧回望.webp", "5eae4e87ac827c827d0496fc70553ba2dd758e2b6f8ff5d8f11b53337a733eb6", false], ["img/A30-sphere.webp", "03 全景/A30-西南卧回望.webp", "95508689b8c19843f8421adba10fcbb4670e7ba86b333c0198b3e70770e4031f", false], ["img/A30-still.webp", "01 日景写实/A30-西南卧回望.webp", "92f5d49e1b75aec9fdae11f6d9365063d15ef66a9bb104849ed51948d20af415", false], ["img/A30-thumb.webp", "看房缩略图/A30-thumb.webp", "7b95fc53a01382333611deecc2735ff9e41eabf48d5a421488be68ba73c38c77", false], ["img/A31-darkthumb.webp", "看房缩略图/A31-darkthumb.webp", "adf49d63eb7332cca1afce82a1402df37bef0ae2f8e5488e0a3966aac286a7ae", false], ["img/A31-night.webp", "02 夜景写实/A31-南窗看客厅.webp", "2c46eec9412ec3bde896d64ef0f4615477203b93fd748b9a6fe030bbd517d2d2", false], ["img/A31-sphere.webp", "03 全景/A31-南窗看客厅.webp", "0c33b1762c8a289b90280b10337342539c0ad938f53197e5ed33e9a2a1f31482", false], ["img/A31-still.webp", "01 日景写实/A31-南窗看客厅.webp", "d8be3e215820b43d9ec468c6f40c3b5aa2e6ad70dfd6813f78659d240b5047be", false], ["img/A31-thumb.webp", "看房缩略图/A31-thumb.webp", "3c6264fbb202169f4a3ac7cbf5dc2624875cc9d771ef254ffa71a1f6acd5c730", false], ["img/A32-darkthumb.webp", "看房缩略图/A32-darkthumb.webp", "363cccef7abca42e6d56468550019acc5844a73b9acf48eb74b085e994454659", false], ["img/A32-night.webp", "02 夜景写实/A32-东南卧衣柜.webp", "9f4c6aae7700bbb07a336499e24f58c4cc0b6b5ed9e083298b04b75eec6a45ac", false], ["img/A32-sphere.webp", "03 全景/A32-东南卧衣柜.webp", "87697c2caa690492668df4b16c1ecf37a18162477c65a7bf4829c77adade28ba", false], ["img/A32-still.webp", "01 日景写实/A32-东南卧衣柜.webp", "45a5775563d136f84439d0623e38d75216b58e9bcefaa1d7fba6a1c84cb85dcb", false], ["img/A32-thumb.webp", "看房缩略图/A32-thumb.webp", "f21b3ea61a7e050e00710502ec2d5017547ddbac199149d1172f248322c3c3c4", false], ["img/B00-darkthumb.webp", "看房缩略图/B00-darkthumb.webp", "30f3f5277cd00bce2167b11af954a44e49d2f996c80d39ff8607fb41f71ceb0e", false], ["img/B00-night.webp", "02 夜景写实/B00-客厅正视.webp", "a8d64873ea8aab9b14476afcd1e340b05f7ce51d47e201123f6eba698194e276", false], ["img/B00-sphere.webp", "03 全景/B00-客厅正视.webp", "b030883eac8878e17d42554d5fa499214b9a50d8fb63c6576f2b2c35dae643b4", false], ["img/B00-still.webp", "01 日景写实/B00-客厅正视.webp", "a673707a6012d0b8de58f9a69d78e0f99d3c0db69b5c7468a85af6def21e368a", false], ["img/B00-thumb.webp", "看房缩略图/B00-thumb.webp", "794cabd618dd11c3219563c6779ebdbfefa660bb2f72941c94630d143cc52f86", false], ["img/B01-darkthumb.webp", "看房缩略图/B01-darkthumb.webp", "ec4a72fedd2e77ee474f3ea5709c6ca73d6fed4b98d68270c280c1adae636177", false], ["img/B01-night.webp", "02 夜景写实/B01-书架与茶.webp", "46580fa1ae63bdd1b7c357916937ec2250e892fd312ad4bad91938e2677b9c2b", false], ["img/B01-sphere.webp", "03 全景/B01-书架与茶.webp", "1f674b68d31f3c8fefbb86442d29b5c18490c2dd0a020b33982d51da77fe6131", false], ["img/B01-still.webp", "01 日景写实/B01-书架与茶.webp", "fd9a4a9f8d0e876580a23e769b668613dbc80ac05cf791f462f476b3c326b9e5", false], ["img/B01-thumb.webp", "看房缩略图/B01-thumb.webp", "e5af5ef89fd92f4a18fcc02784827a4e11757b857ad4b0ac2b948fb582eb755b", false], ["img/B05-sphere.webp", "03 全景/B05-客厅夜景.webp", "24b53106779520e6353bbac3a5fbf926ef39494330f9e18a9fe4a0811464387b", false], ["img/B08-darkthumb.webp", "看房缩略图/B08-darkthumb.webp", "7dd0646d6cb6419da936cfba769f8cb0d115bd69b940ff478b94781c742f9281", false], ["img/B08-night.webp", "02 夜景写实/B08-回望南门.webp", "3c5ce26350b76e2d1a0b6634d0bae9373056b945d87586700bb527514ce7c472", false], ["img/B08-sphere.webp", "03 全景/B08-回望南门.webp", "e41e9f319d11ac2fe5b10a3ba134c70e4681b9216e91effa3d3ac66cabb38b1e", false], ["img/B08-still.webp", "01 日景写实/B08-回望南门.webp", "6bf91f3a3e908f97b41ae31ce98a3bdf460598f030ab7b95a42d5a79d2a76168", false], ["img/B08-thumb.webp", "看房缩略图/B08-thumb.webp", "e696c94711a98837ccdd7c66044b6257ce1456580f4e4e78b7e7bab30ff3a8ea", false], ["img/B09-darkthumb.webp", "看房缩略图/B09-darkthumb.webp", "77a273bc22c1a0b25c4fa669f9927f73c0ca9f3255ef2db442703453e47fa02a", false], ["img/B09-night.webp", "02 夜景写实/B09-东墙与电视.webp", "51b2a21825de1be544c162177ef37a6b8073dff4574339c12fc17e0e488732e7", false], ["img/B09-sphere.webp", "03 全景/B09-东墙与电视.webp", "8daac42f3bffda1c7c92847c39bbb693599f6f00a709d27f4fc56c710b9cf408", false], ["img/B09-still.webp", "01 日景写实/B09-东墙与电视.webp", "db19563645bf5b94b51bb3ce7c857d702f81d3951649df3b809465e3a6a95177", false], ["img/B09-thumb.webp", "看房缩略图/B09-thumb.webp", "0a48b05d11ce00c4823af224db333c5f42e98a35aaa23cf73dba4276421bac8e", false], ["img/B12-darkthumb.webp", "看房缩略图/B12-darkthumb.webp", "9a7862b4fcddbedbbf5c25dd83be0cd1361f576641211b1d4661b85385950333", false], ["img/B12-night.webp", "02 夜景写实/B12-客厅正中心.webp", "ef5910e7c8b73ea3f2c4d48f5357938f0f0426139f9c5868e042983c63eecf47", false], ["img/B12-sphere.webp", "03 全景/B12-客厅正中心.webp", "05965b58e8f887db4d71b0f62cff1d71ca7dc4196e16c5980df260666e349b15", false], ["img/B12-still.webp", "01 日景写实/B12-客厅正中心.webp", "ccbf274f2301a2cc1dd39d6346f5f16bd8682d66d9492443db1111becd926390", false], ["img/B12-thumb.webp", "看房缩略图/B12-thumb.webp", "7de51dd04a3cae464c19e65ce730f0899f909d4ff5397098cc9350be8765aff4", false], ["img/B22-darkthumb.webp", "看房缩略图/B22-darkthumb.webp", "10a3f5ec33394cac4cd5fd0faf1f31426613f6d2779a2233b0fd1446867e701e", false], ["img/B22-night.webp", "02 夜景写实/B22-客厅东北角.webp", "9e67898cde1615aac4cbfa387593f00370fdc33c4fa0d9b0de7e9539c708ca92", false], ["img/B22-sphere.webp", "03 全景/B22-客厅东北角.webp", "a946b0685d77445114bafd4d6f6ed60b187a081cd3728150332870c546d80b7b", false], ["img/B22-still.webp", "01 日景写实/B22-客厅东北角.webp", "2b1d009bc0616ee8cd332a94e907e735fb82c90ed09cf055f03f5be325076897", false], ["img/B22-thumb.webp", "看房缩略图/B22-thumb.webp", "cf49f2ec61dfc0d638598ff192aa13fe7018c64b632643e524c513a82caa0807", false], ["img/B24-darkthumb.webp", "看房缩略图/B24-darkthumb.webp", "15068fbed9182701068e2b30c8de08616d0b0bcecc4c9658293fdeec4f06b920", false], ["img/B24-night.webp", "02 夜景写实/B24-客厅看吊顶.webp", "5502c1ed3cd4c47f28fe8b4ff198a603166d4b75f591a96af405b75bb947bd03", false], ["img/B24-sphere.webp", "03 全景/B24-客厅看吊顶.webp", "dd9bd19a99f9e9b52c237ae525e7717a90a1da53ec1fc7400a8011036dbb217e", false], ["img/B24-still.webp", "01 日景写实/B24-客厅看吊顶.webp", "29e92dd043ce1d2da35d36f3fd142be0e22c39e2a64d657270e3e09a91761dd2", false], ["img/B24-thumb.webp", "看房缩略图/B24-thumb.webp", "ebc34832a27df31f4e859b76a9ceef7633842cb8d6396119699fc4bfbeee3905", false], ["img/B31-darkthumb.webp", "看房缩略图/B31-darkthumb.webp", "aae81e25428333f82ab912ffd2cba751049902c41293ad42c991b6732a44cff6", false], ["img/B31-night.webp", "02 夜景写实/B31-南窗看客厅.webp", "2f9bf6a961c25389bf47b7114b0509f1c8eff35effa51a8af247b76b4a7bdf85", false], ["img/B31-sphere.webp", "03 全景/B31-南窗看客厅.webp", "70ffaa529171b336c6c3b1a690fa7c735bbb2cce8d12c8c767dedaa5c8c72687", false], ["img/B31-still.webp", "01 日景写实/B31-南窗看客厅.webp", "6cddb6c9d84181a1307ea90b01a261b4d4f6dee1f22df3747baac6b12b4442dd", false], ["img/B31-thumb.webp", "看房缩略图/B31-thumb.webp", "33bdabbb54eb56801c8bf8c78e092cd6f7bc82f0b1834c9ce7e858eea0c191f0", false], ["img/compare0-still.webp", "05 沙发比选/compare0-still.webp", "821dcacfbc5188961def4362962079c11c4229d40dd770d1e975402e862c967e", false], ["img/compare1-still.webp", "05 沙发比选/compare1-still.webp", "548751410d43a07e43a0e1dd5c479f5fa80b324d3a0d605159c34d2cf2541cba", false], ["img/compare2-still.webp", "05 沙发比选/compare2-still.webp", "d998d2bf1c63081f7d074e61761ea745ae0cf5f09d8145e289e8aa19e31b5f8b", false], ["img/lamp-Aliving-model.webp", "04 灯光对照/阅读起居-模型.webp", "96b43a0cad362377b28968d5954b86d3886159df68eb2997d85dfd7a1aef16d8", false], ["img/lamp-Aliving-photo.webp", "04 灯光对照/阅读起居-写实.webp", "082817f815cf379fc3eebec66a4c573aae3ca0d59a0331d2e4130c9e79ce0e8a", false], ["img/lamp-Bliving-model.webp", "04 灯光对照/大桌围坐-模型.webp", "6950a545ec8f5cdb30628f5b1c6afa23040b46f2b3deb6e72519ec9e4410a5b0", false], ["img/lamp-Bliving-photo.webp", "04 灯光对照/大桌围坐-写实.webp", "015154980b225b8cf48f5ec3919a6f9e8a0884359f457fd64d5403d1f175f773", false], ["img/lamp-bath-model.webp", "04 灯光对照/卫浴-模型.webp", "456ac60ba00c0c3519e65be62895d05d7846bcc06c65c3ed3843a3a608a90d60", false], ["img/lamp-bath-photo.webp", "04 灯光对照/卫浴-写实.webp", "aadbad323d30c2b8f296d1e4349cf6c852c0c1822c510d7b0acfdc02f5b4923b", false], ["img/lamp-dining-model.webp", "04 灯光对照/餐厅-模型.webp", "d3a264fc4376ad0bbd7e19efa020c8133a0b2dd0c1e05a9e84fcf3fe558b6a66", false], ["img/lamp-dining-photo.webp", "04 灯光对照/餐厅-写实.webp", "074f7f2659b4ad49bb81bd516f0d076548b5713ebde37e5cad0b7890b6eb26c2", false], ["img/lamp-hall-model.webp", "04 灯光对照/过道-模型.webp", "76f52545a56be70a51f1ccb84f5e03e421b8134e49759cf2c308902f5749746e", false], ["img/lamp-hall-photo.webp", "04 灯光对照/过道-写实.webp", "2d7742e0dd5cd2c5f1dde202af952b145e0ea96674f82934eab93d9d3ce4e4de", false], ["img/lamp-kitchen-model.webp", "04 灯光对照/厨房-模型.webp", "3302244929b3fa4d6ce4e017a55c86b23da9c23b1d298048b08db2268f9256c1", false], ["img/lamp-kitchen-photo.webp", "04 灯光对照/厨房-写实.webp", "afc649198a964650a211f7f66ddc67ca5ecd48e0f2b77fdef81c3ee200df9814", false], ["img/lamp-ne-model.webp", "04 灯光对照/东北卧-模型.webp", "cb679f943a45e37b39ebc06051f7b99378a49e10d139732456ceb67a0ae56c97", false], ["img/lamp-ne-photo.webp", "04 灯光对照/东北卧-写实.webp", "28ff78cd6ca322f3691710154ce092b3b631c923d42482f89ce49a11f1861998", false], ["img/lamp-office-model.webp", "04 灯光对照/书房-模型.webp", "f8b10dad5c80008f578907c68c7c8325bd80bdafab11054bdf38bb831fa7fe84", false], ["img/lamp-office-photo.webp", "04 灯光对照/书房-写实.webp", "bba4b941cba7500ee23c987222ab47e311d784b3021bf4bea84aa33589766a6f", false], ["img/lamp-porch-model.webp", "04 灯光对照/门厅-模型.webp", "6a2ae6dcf58c02eb03c5954b12d8aab57c84b970d309e66c7c3254b7e79972eb", false], ["img/lamp-porch-photo.webp", "04 灯光对照/门厅-写实.webp", "d525359fa6c49d753ec556b8a0375ceb0f091b4a18541124f1c02c770c290dfd", false], ["img/lamp-se-model.webp", "04 灯光对照/东南卧-模型.webp", "d203eaab88398660ff255a136138bf77330c275afc967facad4a5f59fd760c2a", false], ["img/lamp-se-photo.webp", "04 灯光对照/东南卧-写实.webp", "5d7ed3d404ac42605985c67bf00a22bc78bba14b7b5eed950fa4366f74899945", false], ["img/lamp-sw-model.webp", "04 灯光对照/西南卧-模型.webp", "f3a050ea08ead629563644c8cfb179191fbe2ae0dfbe69af591441d556fd8184", false], ["img/lamp-sw-photo.webp", "04 灯光对照/西南卧-写实.webp", "31fb02ec002ac3cdd9b3ed801e7d87697554c4e5dd13bd79eaa01d30be6ef0eb", false], ["index.html", "index.html", "1f560bc27d2fc9df8e5b2a58eab7e355d1d2cc03d25b89614a52837cf63a7a9e", false], ["style.css", "style.css", "a9fe07ddcdf41717ca14d82d7ac8bbb009dedff3bbed2caa21bf00f5f897e8e6", false], ["js/app.js", "js/app.js", "c9aeff7fd876df5f95dc1668b1284454767f85598aeec2adc6d7bbbf48af8e09", false], ["js/assets.js", "js/assets.js", "d67e75668b4e4146a360f9feb8ede4fdcdb872c5b2aefc4f79d425935fc74eb6", false], ["js/craftA.js", "js/craftA.js", "fb3a9a26523c15e68c1715f89db48ee5056c467da4a83ed11faa9d69aa795efb", false], ["js/craftB.js", "js/craftB.js", "e678e53a590331281f4605248485b9fbce5347afae7318b724845df586c603e9", false], ["js/three.min.js", "js/three.min.js", "3fdadd9786bcc2044a800cb441559e6026a61f54955f456e3ae3689f8e489aea", false], ["A.csv", "08 家具清单/阅读起居.csv", "cbac6a4a432ab2baf9b87df0f8dffffc98767d561954b1b1eb15fa6c44ab0d3b", true], ["A01.pdf", "06 施工明细/A01.pdf", "b7299559408926a7c9feb78898feb3762562b178d1a5d8ff85e07991817e3d50", true], ["A01a.svg", "07 矢量图纸/A01a.svg", "95ba573e12b47c5af8a4bc6226491fe3781275c7f6cded42c905e1778e76ae2d", true], ["A01b.svg", "07 矢量图纸/A01b.svg", "f7e888b1732be9f889bf4db6b01dc1431483791f3414f3fc3f82c80bbf93f86b", true], ["B.csv", "08 家具清单/大桌围坐.csv", "4f6f3e52b3fa78a04625e2c7192bbbbb8f2de1d801d9a1df349038867422863e", true], ["C1.svg", "07 矢量图纸/C1.svg", "da919d9704385864549aedcf3986a44a290bcc129943d39360d27bcf438cb6ea", true], ["C2.svg", "07 矢量图纸/C2.svg", "8ece0fb04ae5c3d9a7c276d3dc71ea95e949aec922bc698ea548387b96c549b6", true], ["C3.svg", "07 矢量图纸/C3.svg", "5a5b3f8f4dcd961be825245c20ae4996fbb9562ff45b307dbcc3c814f9850b17", true], ["C6.svg", "07 矢量图纸/C6.svg", "fce42fd5b91e7b9dbedd06a4582d9ecaf3d78fb65ac4849d876c72c56670eb07", true], ["E01.pdf", "06 施工明细/E01.pdf", "1f29799ab55b1005701942620a489ba311702546780d43e378bb94c2e68d73de", true], ["E01a.svg", "07 矢量图纸/E01a.svg", "c40ea7fd8708860c5b0d9be184b3263521dfb53374620f5e1f883819b926a085", true], ["H01.pdf", "06 施工明细/H01.pdf", "b14ac34a56797e5f01d722a53b6e0654fbb0c8bbe5f70359b6dd9ae3f2d377eb", true], ["H01a.svg", "07 矢量图纸/H01a.svg", "715a3a1cfa138b5d3a5a59d1e72834859f4250f5c73721093beddbf88bfb5423", true], ["H02.svg", "07 矢量图纸/H02.svg", "3f1f772401af6f40e1439108019fe3218d2497038bab3cad3d20ebe0c789752f", true], ["L01.pdf", "06 施工明细/L01.pdf", "e94d3bcec140cf7491b7c764a135c115f75a6897e0a68681de72dd8565677b21", true], ["L01a.svg", "07 矢量图纸/L01a.svg", "7c80b86ae46c2055897e42836d691a44c5d3f34384237854d91646d6656f023c", true], ["L01b.svg", "07 矢量图纸/L01b.svg", "9b0549a55c07e27613bed92ae14aa75a1533aeaa819257e64e10d280b3241ff7", true], ["L03.svg", "07 矢量图纸/L03.svg", "e19d797a9c422cf7e1f795755ab49a0500955042afb9242c0635769a404f0919", true], ["M01.pdf", "06 施工明细/M01.pdf", "651a75ecbb88fe1529ff1c9c174ac2d2fb3a1b4f120e3ea299946d928ed25b7d", true], ["M01a.svg", "07 矢量图纸/M01a.svg", "f46dc5db76abe5ef759e4d822cdc85c9d463909f3090d589639417d4bd0fef6f", true], ["M02.svg", "07 矢量图纸/M02.svg", "2497467c4795f213c00d1b1bee6f5e08fd9614821103625f9314c3ccabb0c810", true], ["P01.pdf", "06 施工明细/P01.pdf", "b9f846b72e4cd86fe20a8f6130789f8b861aa4908c458f5c61136843127c230d", true], ["P01a.svg", "07 矢量图纸/P01a.svg", "69b8c2732ea77d7e84fa447617bbba5a84f77b67a63e11de0966999bedccb5f4", true], ["V01.pdf", "06 施工明细/V01.pdf", "93f571c8eb1d9902903f83fa96c2059a321c446ac6050faaeee5b8ca8df7bf9b", true], ["V01a.svg", "07 矢量图纸/V01a.svg", "6f771ecb286bc3cdab8e1ff038aff45a5f2c5adcb55b4554a87c558ed64422d7", true], ["W01.pdf", "06 施工明细/W01.pdf", "f93d8f3966b625cca0e4c5fac5b63c68842f23607ba30ff25a2b28168276dce8", true], ["W01a.svg", "07 矢量图纸/W01a.svg", "d6efdd6a36fb3de57368c41f4e42365e6f0f88d498938ffec1218deefb6cba1e", true], ["W02.svg", "07 矢量图纸/W02.svg", "e867f87865213db8fceba96b18cb7cdf72fcd2ade14a77fe42f66dcca67616fa", true], ["W03.svg", "07 矢量图纸/W03.svg", "f9d14001fb4397af5749a9505c2d9f9150486f45a0d47b15f2ee8a389d2333c5", true], ["all.pdf", "06 施工明细/施工合订本.pdf", "587b897849d318ca8020c00b570bf5b5247e1dbe75092c219f857f97ced3af26", true], ["furniture.csv", "08 家具清单/家具总表.csv", "8685f086f9ab50893db182dcf5ab53f52073bd579c11c39531782af5d1456039", true], ["sheets.zip", "07 矢量图纸/图纸与清单原包.zip", "572794cad400fdd9bcfb7743eb55560fc2d4cb78fcce46f5ff60b5aeb8abe401", true]];
