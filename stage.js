import {studioLight} from './studio-motion-light.js'
import {motionControls} from './motion-controls.js'
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';

const eight = f => Array.from({length:8}, (_,i) => f(i));
function halton(index, base) {
  let value=0, factor=1;
  for (;index;index=Math.floor(index/base)) {
    factor/=base;
    value+=(index%base)*factor;
  }
  return value;
}

// The preview has a private, normalized coordinate system. Original units, materials,
// local transforms and userData remain on the caller's model for GLB export.
export function createStage(canvas,onPick) {
  const view=canvas;
  const messageParent=view.parentElement;
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.autoClear=false;
  const context=renderer.getContext(),ext=context.getExtension('WEBGL_debug_renderer_info');
  const software=!!ext && /SwiftShader|llvmpipe/.test(context.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  const small=software || matchMedia('(pointer:coarse)').matches;
  const steps=software?8:small?14:24;
  const focus=new T.Vector3();
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,1,-1,.01,80);
  const az=T.MathUtils.degToRad(30),el=T.MathUtils.degToRad(23);
  const home=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(16);
  camera.position.copy(home);
  const orbit=new OrbitControls(camera,view);
  orbit.target.copy(focus);
  orbit.enablePan=false;
  orbit.maxPolarAngle=Math.PI/2;
  orbit.minZoom=.65;
  orbit.maxZoom=5;
  orbit.zoomSpeed=.72;
  orbit.rotateSpeed=.72;
  orbit.update();
  const size=new T.Vector2();
  const depthCamera=new T.OrthographicCamera(-1.7,1.7,1.7,-1.7,.04,7);
  const casts=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
  // Eight directional depth maps packed into one atlas. A smaller atlas is enough
  // during gestures; idle refinement uses the full resolution with jittered lights.
  function shadowSet(preferred) {
    const tile=Math.min(preferred,Math.floor(renderer.capabilities.maxTextureSize/4));
    const w=tile*4,h=tile*2;
    const target=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),format:T.RedFormat});
    return {tile,target,directions:eight(()=>new T.Vector3()),matrices:eight(()=>new T.Matrix4())};
  }
  const moving=shadowSet(small?256:384),refine=shadowSet(small?512:896);
  const u={
    res:{value:size}, shadows:{value:null}, lightVP:{value:[]}, lightDir:{value:[]},
    previous:{value:null}, weight:{value:1}
  };
  const vertexShader=`
    varying vec3 wp,wn;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      wn=normalize((vec4(normalMatrix*normal,0.) * viewMatrix).xyz);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`;
  const fragmentShader=`
    varying vec3 wp,wn;
    uniform vec3 clay;
    uniform vec2 res;
    uniform sampler2D shadows,previous;
    uniform mat4 lightVP[8];
    uniform vec3 lightDir[8];
    uniform float weight;
    float visibility(int i,vec3 n){
      vec3 q=(lightVP[i]*vec4(wp+n*0.0022,1.)).xyz*.5+.5;
      if(any(lessThan(q,vec3(.0001))) || any(greaterThan(q,vec3(.9999))))return 1.;
      vec2 coord=(q.xy+vec2(i%4,i/4))/vec2(4.,2.);
      float delta=(q.z-texture2D(shadows,coord).x)*6.96;
      return 1.-smoothstep(.0009,.0037,delta);
    }
    void main(){
      vec3 normal=normalize(wn);
      float key=0.,back=0.,sky=0.;
      for(int i=0;i<8;i++){
        float d=max(0.,dot(normal,lightDir[i]));
        float lit=visibility(i,normal);
        #ifdef FLOOR
          d=1.;
        #endif
        if(i<3) key+=d*lit/3.;
        else if(i<5) back+=d*lit/2.;
        else sky+=d*lit/3.;
      }
      vec3 col;
      #ifdef FLOOR
        vec2 uv=gl_FragCoord.xy/res-.5;
        float shade=.08+.28*key+.29*back+.35*sky;
        float tone=.73+.06*uv.x-.15*uv.y-.26*dot(uv,uv);
        col=pow(vec3(tone-.045,tone,tone+.044),vec3(2.2))*shade;
      #else
        // Cool ground bounce, warm softbox, cooler rim, and occluded skylight.
        vec3 illum=vec3(.231,.242,.262)
          +vec3(.61,.584,.538)*key
          +vec3(.34,.365,.405)*back
          +vec3(.384,.397,.422)*sky;
        illum+=.12*max(0.,dot(normal,normalize(vec3(1.,.25,.46))));
        illum-=.085*max(-normal.y,0.);
        col=clay*illum;
        vec3 hi=max(vec3(0.),col-.76);
        col=col-hi+.215*(1.-exp(-hi/.215));
      #endif
      if(weight<.999)col=mix(texture2D(previous,gl_FragCoord.xy/res).rgb,col,weight);
      gl_FragColor=vec4(col,1.);
    }
  `;
  function clay(color,floor=false) {
    return new T.ShaderMaterial({
      vertexShader,fragmentShader,defines:floor?{FLOOR:1}:{},
      uniforms:{...u,clay:{value:color}}
    });
  }
  const floor=new T.Mesh(new T.PlaneGeometry(150,150),clay(new T.Color(),true));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.0002;
  scene.add(floor);
  const plaster=clay(new T.Color(.827,.816,.795));
  const staticGround=floor.material
  let stable,interactive=false
  const panes=[]
  const glass=new T.MeshBasicMaterial({color:0xd9e5eb,opacity:.235,transparent:true,depthWrite:false,side:T.FrontSide})
  function bake(atlas,step){
    panes.forEach(o=>o.visible=false)
    const {tile,target,directions,matrices}=atlas;
    scene.overrideMaterial=casts;
    floor.visible=false;
    renderer.setRenderTarget(target);
    renderer.clear();
    for(let i=0;i<8;i++){
      const l=directions[i];
      const phase=halton(step+1,2);
      if (i<5) {
        const idx=i<3?i:i-3;
        const count=i<3?3:2;
        const t=(idx+phase)*Math.PI*2/count;
        const r=(i<3?.28:.375)*Math.sqrt(halton(step*count+idx+1,3));
        if(i<3)l.set(-.45,.697,.488); else l.set(.25,.735,-.54);
        l.add(new T.Vector3(Math.cos(t)*r,0,Math.sin(t)*r)).normalize();
      } else {
        const t=(i-5+((step*.618034+.24)%1))*Math.PI*2/3;
        const y=.10+.9*halton(step*3+i-4,2);
        const r=Math.sqrt(1-y*y);
        l.set(r*Math.cos(t),y,r*Math.sin(t));
      }
      depthCamera.position.copy(l).multiplyScalar(3.5).add(focus);
      depthCamera.lookAt(focus);depthCamera.updateMatrixWorld();
      matrices[i].multiplyMatrices(depthCamera.projectionMatrix,depthCamera.matrixWorldInverse);
      renderer.setViewport((i%4)*tile,Math.floor(i/4)*tile,tile,tile);
      renderer.render(scene,depthCamera);
    }
    floor.visible=true;panes.forEach(o=>o.visible=true)
    scene.overrideMaterial=null;
    renderer.setRenderTarget(null);
    renderer.setViewport(0,0,size.x,size.y);
  }

  const rgba=renderer.extensions.has('EXT_color_buffer_float')&&!small?T.HalfFloatType:T.UnsignedByteType;
  const targets=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:rgba,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
  const screen=new T.Scene(), screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const output=new T.ShaderMaterial({
    uniforms:{frame:{value:null}},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D frame;
      void main(){
        vec4 data=texture2D(frame,v);
        vec2 uv=v-.5;
        float tone=.73+.06*uv.x-.15*uv.y-.26*dot(uv,uv);
        vec3 c=data.a>.5 ? pow(max(vec3(0.),data.rgb),vec3(.454545))
          : vec3(tone-.045,tone,tone+.044);
        float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        gl_FragColor=vec4(c+dither/255.,1.);
      }`,
    depthWrite:false,depthTest:false
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),output));
  renderer.setClearColor(0,0);
  let model=null,dimensions=null,geometries=new Set(),width=0,height=0;
  let frameId,delay,step=0,dirty=true;
  function draw(print=false){
    if(!model || !width || !height || context.isContextLost())return;
    if(interactive){
      stable.draw(dirty)
      dirty=false
      if(!motion.animating())view.dataset.ready='1'
      return
    }
    const atlas=step===0?moving:refine;
    if(step>0 || dirty)bake(atlas,step);
    dirty=false;
    const dest=targets[step%2];
    u.shadows.value=atlas.target.depthTexture;
    u.lightDir.value=atlas.directions;
    u.lightVP.value=atlas.matrices;
    u.previous.value=targets[1-step%2].texture;
    u.weight.value=1/(step+1);
    glass.opacity=.24/(step+1);
    renderer.setRenderTarget(dest);
    renderer.clear();
    if(step)camera.setViewOffset(size.x,size.y,halton(step,2)-.5,halton(step,3)-.5,size.x,size.y);
    renderer.render(scene,camera);
    if(step)camera.clearViewOffset();
    renderer.setRenderTarget(null);
    output.uniforms.frame.value=dest.texture;
    renderer.render(screen,screenCam);
    step++;
    if(print===true)return;
    if(step===1)delay=setTimeout(()=>frameId=requestAnimationFrame(draw),135);
    else if(step<steps)frameId=requestAnimationFrame(draw);
    else view.dataset.ready='1';
  }
  function update(){
    step=0;
    delete view.dataset.ready;
    clearTimeout(delay);
    cancelAnimationFrame(frameId);
    if(model && width && height)frameId=requestAnimationFrame(draw);
  }

  // Project the bounds onto the camera's two plane axes, including depth at oblique
  // angles. A bounding-box projection is constant-time even while sliders are moving.
  function fit(){
    if(!model || !width || !height)return;
    const {x,y,z}=envelope.getSize(span),mid=envelope.getCenter(centre);
    const a=orbit.getAzimuthalAngle(),b=orbit.getPolarAngle();
    const ca=Math.abs(Math.cos(a)),sa=Math.abs(Math.sin(a));
    const spanX=ca*x+sa*z;
    const spanY=Math.sin(b)*y+Math.abs(Math.cos(b))*(sa*x+ca*z);
    const restX=ca*dimensions.x+sa*dimensions.z;
    const restY=Math.sin(b)*dimensions.y+Math.abs(Math.cos(b))*(sa*dimensions.x+ca*dimensions.z);
    const halfWidth=.5*Math.max(restX*1.20,restY*1.24*width/height,spanX*1.09,spanY*1.13*width/height);
    camera.updateMatrixWorld()
    mid.applyMatrix4(camera.matrixWorldInverse)
    camera.left=mid.x-halfWidth;
    camera.right=mid.x+halfWidth;
    camera.top=mid.y+halfWidth*height/width;
    camera.bottom=mid.y-halfWidth*height/width;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    update();
  }
  function resize(){
    width=view.clientWidth;
    height=view.clientHeight;
    if(!width || !height){update();return;}
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt((software?860000:small?1800000:3700000)/(width*height)));
    renderer.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)),false);
    renderer.getDrawingBufferSize(size);
    for(const target of targets)target.setSize(size.x,size.y);
    fit();
  }
  function setModel(group){
    const instance=group.clone(true);
    const bounds=new T.Box3().setFromObject(instance);
    if(bounds.isEmpty())throw new Error('柜体模型中没有可显示的几何体');
    const dims=bounds.getSize(new T.Vector3());
    const unit=3.1/dims.length();
    const incoming=new Set();panes.length=0;
    instance.traverse(obj=>{
      if(!obj.isMesh)return;
      if(!obj.geometry.attributes.normal){
        obj.geometry=obj.geometry.clone();
        obj.geometry.computeVertexNormals();
      }
      if(obj.material?.transparent&&obj.material.opacity<.65){obj.material=glass;panes.push(obj)}
      else obj.material=plaster;
      incoming.add(obj.geometry);
    });
    if(model)scene.remove(model);
    // Repeated door / panel meshes can share a buffer, even across updates.
    for(const geometry of geometries)if(!incoming.has(geometry))geometry.dispose();
    geometries=incoming;
    dimensions=dims.multiplyScalar(unit);
    model=new T.Group();
    model.add(instance);
    model.scale.setScalar(unit);
    model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-unit);
    model.updateMatrixWorld(true);
    floor.position.y=-dimensions.y*.5-.0002;
    scene.add(model);
    envelope.setFromCenterAndSize(focus,dimensions);
    const controls=motion.reset(model)
    interactive=controls.length>0
    if(interactive){
      // Reserve the entire sweep once, before the model becomes visible. Do
      // not re-fit either camera to moving door corners or changing handles.
      for(const t of [0,.28,.5,.74,1]){
        for(const a of controls)a.seek(t)
        model.updateMatrixWorld(true)
        envelope.expandByObject(model)
      }
      for(const a of controls)a.seek(a.initial)
      model.updateMatrixWorld(true)
      stable??=studioLight(renderer,scene,camera,floor,glass,panes,size,small)
      stable.fit(envelope)
      floor.material=stable.ground
      instance.traverse(o=>{if(o.isMesh&&o.material===plaster)o.material=stable.material})
    }else floor.material=staticGround
    dirty=true;
    fit();
  }
  function pointCamera(direction){
    orbit.target.copy(focus);
    camera.position.copy(direction);
    camera.zoom=1;
    orbit.update();
    fit();
  }
  function reset(){pointCamera(home);}
  function front(){pointCamera(new T.Vector3(0,0,16));}
  const envelope=new T.Box3(),span=new T.Vector3(),centre=new T.Vector3();
  const motion=motionControls(view,camera,onPick,()=>{
    model.updateMatrixWorld(true);
    dirty=true;
    update();
  });
  const observer=new ResizeObserver(resize);
  observer.observe(messageParent);
  orbit.addEventListener('change',fit);
  view.addEventListener('webglcontextrestored',()=>{dirty=true;resize();});
  resize();
  // Render directly into the poster at a fixed aspect ratio. Keep the
  // orientation and joint angles but fit the entire object, even on phones.
  function capture(){
    if(!model||context.isContextLost())throw Error('模型尚未就绪')
    const zoom=camera.zoom
    const image=document.createElement('canvas')
    image.width=1440;image.height=1120
    try{
      width=image.width;height=image.height
      camera.zoom=.94
      renderer.setSize(width,height,false)
      renderer.getDrawingBufferSize(size)
      if(!interactive)for(const target of targets)target.setSize(width,height)
      fit();cancelAnimationFrame(frameId)
      dirty=true
      for(let n=0;n<(interactive?1:5);n++)draw(true)
      image.getContext('2d').drawImage(view,0,0)
    }finally{
      camera.zoom=zoom
      dirty=true;resize()
    }
    return image
  }
  return {setModel,reset,front,motion,capture,top:()=>pointCamera(new T.Vector3(0,16,.0001))};
}
