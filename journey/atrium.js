// 明境门厅。Blender 中的联动物体按原型实例化，活动玻璃门仍由相机路线控制。
window.installAtrium = (K, host, materials) => {
  'use strict';
  const T = THREE;
  const unpack = (s, Type) => {
    const bytes = atob(s), a = new Uint8Array(bytes.length);
    for (let i=0;i<a.length;i++) a[i]=bytes.charCodeAt(i);
    return new Type(a.buffer);
  };
  // 琉璃内的金属镀层在不同角度映出不同的反光。翼片与灯芯独立，灯芯透过琉璃可见。
  const crystal = new T.ShaderMaterial({
    side:T.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 n, p; varying float v;
      void main() {
        mat4 frame=modelMatrix*instanceMatrix;
        vec4 w=frame*vec4(position,1.);
        p=w.xyz; v=position.y;
        mat3 b=mat3(frame);
        n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec3 n,p; varying float v;
      void main(){
        vec3 look=normalize(cameraPosition-p);
        vec3 r=reflect(-look,normalize(n));
        float rim=pow(1.-abs(dot(normalize(n),look)),2.);
        float haze=pow(max(0.,1.-abs(r.y+.1)),5.);
        float sun=pow(max(dot(r,normalize(vec3(.76,-.32,.5))),0.),18.);
        float stripe=smoothstep(.7,.99,cos(atan(r.z,r.x)*11.))*haze;
        vec3 body=mix(vec3(.48,.235,.087),vec3(1.35,.89,.39),smoothstep(-.24,.2,v));
        body+=vec3(1.,.90,.68)*(.6*rim+.92*stripe+sun*2.+.27*haze);
        gl_FragColor=vec4(body,.54+.35*rim);
      }`
  });
  materials.glass=crystal;
  for(const [tag,coords,normals,indices,poses] of window.MJAtriumMeshes) {
    const pos=Float32Array.from(unpack(coords,Int16Array),p=>p*.0005);
    const geo=new T.BufferGeometry();
    const uv=new Float32Array(pos.length*2/3);
    for(let p=0,q=0;p<pos.length;p+=3){
      uv[q++]=pos[p]*.46+pos[p+2]*.28; uv[q++]=pos[p+1]*.47-pos[p+2]*.12;
    }
    geo.setAttribute('position',new T.BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.BufferAttribute(unpack(normals,Int8Array),3,true));
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setIndex(new T.BufferAttribute(unpack(indices,Uint16Array),1));
    const frame=unpack(poses,Float32Array);
    const obj=new T.InstancedMesh(geo,materials[tag],frame.length/12);
    const matrix=new T.Matrix4();
    for(let i=0;i<obj.count;i++) {
      matrix.set(...frame.subarray(i*12,i*12+12),0,0,0,1);
      obj.setMatrixAt(i,matrix);
    }
    obj.frustumCulled=false;
    obj.name='明境门厅 / '+tag;
    geo.addEventListener('dispose',()=>obj.dispose());
    host.add(obj);
  }
};
