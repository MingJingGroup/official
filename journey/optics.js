// 全分辨率后处理。使用深度差给交界处加阴影，颜色只做局部细节与色阶调整。
window.createOptics = renderer => {
  const T = THREE, gl = renderer.getContext();
  const direct = {render:stage=>renderer.render(stage.scene,stage.camera),dispose(){}};
  if(!renderer.capabilities.isWebGL2 || gl.getParameter(gl.MAX_SAMPLES)<2) return direct;
  const target = new T.WebGLMultisampleRenderTarget(1,1,{
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,stencilBuffer:false,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  target.samples = Math.min(4,renderer.capabilities.maxSamples || 4);
  const size=new T.Vector2(), scene=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={
    image:{value:target.texture},depth:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},clip:{value:new T.Vector2()},amount:{value:1}
  };
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D image,depth;
      uniform vec2 pixel,clip;
      uniform float amount;
      varying vec2 coord;
      float eyeZ(vec2 at){
        float d=texture2D(depth,at).r;
        return clip.x/(1.-d*(1.-clip.x/clip.y));
      }
      float bounce(float z,vec2 dir){
        vec2 delta=vec2(z-eyeZ(coord+dir),z-eyeZ(coord-dir))/z;
        vec2 ramp=smoothstep(vec2(.002),vec2(.022),delta)*(1.-smoothstep(vec2(.035),vec2(.19),abs(delta)));
        // 仅考虑折角，倾斜平面上的前后深度差互相抵消
        return max(ramp.x,ramp.y)*smoothstep(.001,.018,delta.x+delta.y);
      }
      void main(){
        float z=eyeZ(coord);
        vec2 r=pixel*(.009/pixel.y);
        float occlusion=0.;
        if(z<48.){
          occlusion=bounce(z,r*vec2(.61,.19))+bounce(z,r*vec2(-.17,.64))
            +bounce(z,r*vec2(-1.35,.87))+bounce(z,r*vec2(.85,1.46));
        }
        vec3 c=texture2D(image,coord).rgb;
        vec3 around=(texture2D(image,coord+vec2(pixel.x,0.)).rgb+
          texture2D(image,coord-vec2(pixel.x,0.)).rgb+
          texture2D(image,coord+vec2(0.,pixel.y)).rgb+
          texture2D(image,coord-vec2(0.,pixel.y)).rgb)*.25;
        c+=clamp((c-around)*.30,vec3(-.034),vec3(.034));
        c*=1.-.063*occlusion*amount;
        c=mix(c,c*c*(3.-2.*c),.22);
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(c,vec3(l),.065);
        c+=vec3(-.014,.004,.016)*(1.-l)+vec3(.013,.001,-.011)*l;
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
        gl_FragColor=vec4(c+grain*.012,1.);
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;scene.add(quad);
  let fast=false;
  function render(stage) {
    renderer.getDrawingBufferSize(size);
    // 超高像素密度屏直接在原生多重采样画布上渲染，避免双份显存。
    if(fast||size.x*size.y>4608000)return direct.render(stage);
    if(size.x!==target.width||size.y!==target.height){
      target.setSize(size.x,size.y);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      renderer.setRenderTarget(target);
      fast=gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE;
      renderer.setRenderTarget(null);
      if(fast)return direct.render(stage);
    }
    const c=stage.camera;
    uniforms.clip.value.set(c.near,c.far);
    renderer.setRenderTarget(target);
    renderer.render(stage.scene,c);
    renderer.setRenderTarget(null);
    renderer.render(scene,ortho);
  }
  return {render,dispose(){target.dispose();material.dispose();quad.geometry.dispose()}};
};
