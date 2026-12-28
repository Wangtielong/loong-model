import * as T from 'three'

// Gallery daylight. One large area source, a broad diffuse return from the
// opposite side, and a seamless neutral grey ground. Shadow lengths, contact
// radii and penumbra widths are specified in metres for a stable world scale.
export function daylight(canvas,scene,camera){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const gl=renderer.getContext(), info=gl.getExtension('WEBGL_debug_renderer_info')
 const soft=!!info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 const depthTarget=(size,compare=false)=>{
   const depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
   if(compare){depthTexture.compareFunction=T.LessEqualCompare;depthTexture.minFilter=depthTexture.magFilter=T.LinearFilter}
   return new T.WebGLRenderTarget(size,size,{depthTexture,format:compare?T.RGFormat:T.RedFormat,
     minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 }
 const depth=depthTarget(1),shadow=depthTarget(Math.min(soft?2048:3072,renderer.capabilities.maxTextureSize),true)
 const light=new T.OrthographicCamera(-18,18,18,-18,.1,100)
 const keyGallery=new T.Vector3(1.20,1.21,.32).normalize()
 const keyOriginal=new T.Vector3(.92,1.55,.48).normalize()
 const eye=keyGallery.clone()
 // Preserve the hardware depth comparison texture, plus a two-channel depth
 // readout for finding blockers without a second shadow render.
 const blockers=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`void main(){
     float d=gl_FragCoord.z*255.;
     gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
   }`
 })
 const mask=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const u={
   size:{value:new T.Vector2()},metric:{value:new T.Vector3()},
   galleryLight:{value:true},galleryFloor:{value:true},
   worldLight:{value:eye}, lightView:{value:new T.Matrix4()},
   screenZ:{value:depth.depthTexture}, distances:{value:shadow.texture}, atlas:{value:shadow.depthTexture},
   stepM:{value:.01}, moving:{value:0}
 }
 const vertexShader=`
   varying vec3 wp, vn;
   void main(){
     wp=(modelMatrix*vec4(position,1.)).xyz;
     vn=normalMatrix*normal;
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`
 const fragmentShader=`
   precision highp sampler2DShadow;
   varying vec3 wp, vn;
   uniform sampler2D screenZ, distances;
   uniform sampler2DShadow atlas;
   uniform mat4 lightView;
   uniform vec3 metric,worldLight;
   uniform vec2 size;
   uniform float stepM, moving;
   uniform bool galleryLight, galleryFloor;
   const mat2 ROT=mat2(-0.737368879,0.675490294,-0.675490294,-0.737368879);
   // Soft penumbra sampled on a golden-angle disc. Hardware comparison also
   // filters the sub-texel contact at chair feet and cabinet plinths.
   float direct(vec3 n){
     float cosine=clamp(dot(n,worldLight),.0,1.);
     if(cosine<.01)return 0.;
     vec3 clip=(lightView*vec4(wp+n*(stepM*1.32+.001),1.)).xyz*.5+.5;
     if(max(abs(clip.x-.5),abs(clip.y-.5))>.494)return 1.;
     vec2 pix=1./vec2(textureSize(atlas,0));
     float centre=texture(atlas,clip-vec3(0.,0.,.000035));
     float shadowing=0.;
     int count=moving>.5 ? 6 : (galleryLight ? 32 : 24);
     vec2 p=vec2(.8,.6);
     // Derivatives on the receiving plane remove acne when the disc is wide.
     vec3 dx=dFdx(clip),dy=dFdy(clip);
     float det=dx.x*dy.y-dx.y*dy.x;
     vec2 slope=vec2(dx.z*dy.y-dx.y*dy.z,dy.z*dx.x-dy.x*dx.z);
     slope=abs(det)<1.e-15 ? vec2(0.) : clamp(slope/det,vec2(-1.),vec2(1.));
     // Widen the penumbra with the blocker-to-receiver distance. A shadow of
     // the metal foot remains crisp while a tall cabinet casts a broad wash.
     float radius=.074;
     if(galleryLight && moving<.5){
       float weight=.006;
       float total=.0;
       for(int i=0;i<10;i++){
         float t=(float(i)+.12)/10.;
         vec2 d=p*pix*(.12/stepM*t);
         float z=dot(texture2D(distances,clip.xy+d).rg,vec2(1.,1./255.));
         float distanceM=(clip.z+dot(d,slope)-z)*99.9;
         float mask=smoothstep(.008,.033,distanceM);
         total+=mask*clamp(distanceM,0.,1.9);
         weight+=mask;
         p=ROT*p;
       }
       radius=.021+min(.165,total/weight*.099);
     }
     for(int i=0;i<32;i++){
       if(i==count)break;
       float t=(float(i)+.5)/float(count);
       vec2 d=p*pix*(.55+radius/stepM*t);
       shadowing+=texture(atlas,vec3(clip.xy+d,clip.z+dot(slope,d)-.000035));
       p=ROT*p;
     }
     return mix(centre,shadowing/float(count),galleryLight?.975:.90);
   }
   // Two scales of hemispherical occlusion from an orthographic depth pass.
   // Work in view-space metres, with a short cut-off to reject distant occluders.
   float obscurance(vec3 nr){
     vec2 screen=gl_FragCoord.xy/size;
     float mpp=metric.x/size.x;
     vec2 dir=vec2(.788,.616);
     float sum=0.;
     int count=moving>.5?8:32;
     for(int i=0;i<32;i++){
       if(i==count)break;
       float t=(float(i)+.5)/float(count);
       float r=mpp*1.4+.39*t*t;
       vec2 v=screen+dir*r/metric.xy;
       float dz=(gl_FragCoord.z-texture2D(screenZ,v).r)*metric.z;
       vec3 delta=vec3((floor(v*size)+.5-gl_FragCoord.xy)*mpp,dz);
       float dd=dot(delta,delta);
       float horizon=max(0.,dot(nr,delta)-.00095-.21*mpp)*inversesqrt(dd+.0000001);
       sum+=horizon/(1.+dd*13.)*(1.-smoothstep(.24,.62,dd));
       dir=ROT*dir;
     }
     return min(.62,sum/float(count)*1.38);
   }
   void main(){
     vec3 norm=normalize(vn)*(gl_FrontFacing?1.:-1.);
     vec3 n=normalize((vec4(norm,0.)*viewMatrix).xyz);
     float ao=obscurance(norm);
     float lit=direct(n);
     vec3 c;
     #ifdef FLOOR
       vec2 uv=gl_FragCoord.xy/size;
       if(galleryFloor){
         // A seamless stone-grey plane with gentle falloff from upper right.
         vec2 offset=uv-vec2(.76,.72);
         float gray=.774-.043*dot(offset,offset);
         c=vec3(gray+.002,gray+.002,gray-.008);
       }else{
         float ramp=smoothstep(.245,.82,uv.y);
         c=mix(vec3(.868,.868,.85),vec3(.388,.409,.43),ramp);
         c+=.018*uv.x-.041*pow(uv.x-.51,2.);
       }
       if(galleryLight){
         c*=1.-vec3(.193,.181,.158)*(1.-lit);
         c*=1.-.75*ao;
       }else c*=1.-.145*(1.-lit)-.75*ao;
     #else
       float key=max(0.,dot(n,worldLight));
       float front=max(0.,n.z);
       float bounce=max(0.,dot(n,normalize(vec3(-.75,.22,-.7))));
       if(galleryLight){
         float fill=max(0.,dot(n,normalize(vec3(-.66,.35,.69))));
         float tone=.642+.18*max(0.,n.y)+.126*front+.04*fill+.031*bounce;
         tone+=.237*lit*key-.104*max(-n.y,0.);
         // Soft shoulder on near-white bevels.
         tone= tone<.916?tone:.916+.074*(1.-exp((.916-tone)/.074));
         c=vec3(tone+.009,tone+.005,tone-.011);
         c+=vec3(-.018,-.008,.009)*(1.-key*lit);
         c*=1.-.73*ao;
       }else{
         float sky=clamp(n.y*.5+.5,0.,1.);
         float tone=.56+.195*sky+.055*bounce+.067*front;
         tone+=.242*lit*key+.018*max(n.y,0.);
         tone-=.065*max(-n.y,0.);
         tone=tone<.92?tone:.92+.06*(1.-exp((.92-tone)/.06));
         c=vec3(tone+.007,tone+.003,tone-.015);
         c=mix(c,vec3(.89,.945,.99)*tone,.14*(1.-lit));
         c*=1.-.78*ao;
       }
       #ifdef DIM
        c=mix(c,vec3(.54,.58,.61),.66);
       #endif
     #endif
     gl_FragColor=vec4(c,1.);
   }`
 const material=defines=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,defines,side:T.DoubleSide})
 const clay=material({}),fade=material({DIM:1})
 const glass=new T.MeshBasicMaterial({color:0xc1d2dd,transparent:true,opacity:.27,side:T.FrontSide,depthWrite:false})
 const floor=new T.Mesh(new T.PlaneGeometry(500,500),material({FLOOR:1}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.0006
 scene.add(floor)
 let needShadow=true
 // The caller schedules a regular draw after changing either switch.
 function setStyle({galleryLight=true,galleryFloor=true}={}){
   if(u.galleryLight.value!==galleryLight){
     eye.copy(galleryLight?keyGallery:keyOriginal)
     needShadow=true
   }
   u.galleryLight.value=galleryLight
   u.galleryFloor.value=galleryFloor
 }
 function draw(w,h,quick){
   const p=quick?(soft?.75:1):Math.min(Math.max(2,window.devicePixelRatio),Math.sqrt((soft?4900000:6800000)/w/h))
   const width=Math.max(1,Math.round(w*p)),height=Math.max(1,Math.round(h*p))
   if(width!==canvas.width||height!==canvas.height){
     renderer.setSize(width,height,false);depth.setSize(width,height)
   }
   u.size.value.set(width,height);u.moving.value=quick?1:0
   const span=camera.right-camera.left
   u.metric.value.set(span,camera.top-camera.bottom,camera.far-camera.near)
   scene.overrideMaterial=mask
   if(!quick||needShadow){
     const center=new T.Vector3((camera.left+camera.right)/2,(camera.top+camera.bottom)/2,0).applyMatrix4(camera.matrixWorld)
     center.addScaledVector(camera.position,(.6-center.y)/camera.position.y)
     const extent= Math.min(38,Math.hypot(span,camera.top-camera.bottom)*.76+3.2)
     light.left=light.bottom=-extent;light.top=light.right=extent
     light.position.copy(center).addScaledVector(eye,50)
     light.lookAt(center);light.updateMatrixWorld();light.updateProjectionMatrix()
     u.lightView.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
     u.stepM.value=2*extent/shadow.width
     floor.visible=false;scene.overrideMaterial=u.galleryLight.value?blockers:mask
     renderer.setRenderTarget(shadow)
     renderer.setClearColor(0xffffff,1)
     renderer.render(scene,light)
     scene.overrideMaterial=mask
     floor.visible=true;needShadow=false
   }
   camera.layers.set(0)
   renderer.setRenderTarget(depth);renderer.render(scene,camera)
   camera.layers.enable(1);scene.overrideMaterial=null
   renderer.setRenderTarget(null);renderer.render(scene,camera)
 }
 return {draw,clay,fade,glass,soft,setStyle}
}
