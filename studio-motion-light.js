// Fixed area-light samples for articulated objects. The same pass is used
// on every frame, including the first frame and the final still. No history
// buffer, jitter, timer or resolution change participates in this pass.
import * as T from 'three'

export function studioLight(renderer,scene,camera,floor,glass,panes,size,small){
  const tile=Math.min(small?768:1280,Math.floor(renderer.capabilities.maxTextureSize/2))
  const depth=new T.DepthTexture(tile*2,tile*2,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  const target=new T.WebGLRenderTarget(tile*2,tile*2,{
    depthTexture:depth,format:T.RGFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const cast=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`void main(){
       float z=gl_FragCoord.z*255.;
       gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);
    }`
  })
  const dirs=[[-.46,.79,.53],[.35,.80,-.57],[.62,.60,.48],[-.17,1.,-.09]].map(v=>new T.Vector3(...v).normalize())
  const maps=dirs.map(()=>new T.Matrix4())
  const cameras=dirs.map(()=>new T.OrthographicCamera(-2,2,2,-2,.1,12.1))
  const u={
    depthMap:{value:depth},blockers:{value:target.texture},maps:{value:maps},dirs:{value:dirs},
    radius:{value:2},pixel:{value:4/tile},size:{value:size}
  }
  const vertexShader=`
    varying vec3 wp,wn;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      wn=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`
  const fragmentShader=`
    precision highp sampler2DShadow;
    varying vec3 wp,wn;
    uniform sampler2DShadow depthMap;
    uniform sampler2D blockers;
    uniform mat4 maps[4];
    uniform vec3 dirs[4];
    uniform vec2 size;
    uniform float radius,pixel;
    const mat2 R=mat2(-.737368879,.675490294,-.675490294,-.737368879);

    // Blocker distance controls the penumbra. Rotate a fixed disc in light
    // space, never in screen space or with time. Each tap uses hardware PCF.
    float visible(int i, vec3 n, float cosine){
      if(cosine<=.001)return 1.;
      mat4 m=maps[i];
      vec3 q=(m*vec4(wp+n*(pixel*1.25+.00028),1.)).xyz*.5+.5;
      if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.;
      vec2 base=vec2(i%2,i/2)*.5;
      vec2 centre=base+q.xy*.5;
      vec2 lo=base+(.28*pixel/radius),hi=base+.5-(.28*pixel/radius);
      // Plane depth is linear in an orthographic projection. Correct the
      // comparison depth of each tap analytically, even at thin shelf edges.
      vec2 slope=(m*vec4(n,0.)).xy*radius/max(cosine,.065);
      vec2 dir=vec2(.8,.6);
      float sum=.0,weight=.08;
      for(int j=0;j<7;j++){
        vec2 off=dir*(.006+float(j)*.011);
        vec2 uv=clamp(centre+off/(4.*radius),lo,hi);
        float z=dot(texture2D(blockers,uv).rg,vec2(1.,1./255.));
        float dz=(q.z-z)*12.+dot(slope,off);
        float w=smoothstep(.001,.012,dz);
        sum+=w*clamp(dz,0.,.9);
        weight+=w;
        dir=R*dir;
      }
      float distance=sum/weight;
      float penumbra=pixel*1.3+.004+min(i==0?.108:.095,distance*(i==0?.19:.32));
      // The return lights contribute short-range contact, without casting
      // multiple long hard shadows across the floor.
      #ifdef FLOOR
        float influence=i==0?1.:1.-smoothstep(.055,.57,distance);
      #else
        float influence=i==0?1.:1.-.34*smoothstep(.18,.8,distance);
      #endif
      float light=.0;
      int count=i==0?KEY_SAMPLES:BOUNCE_SAMPLES;
      for(int j=0;j<KEY_SAMPLES;j++){
        if(j>=count)break;
        float k=(float(j)+.45)/float(count);
        vec2 off=dir*(penumbra*k);
        vec2 uv=clamp(centre+off/(4.*radius),lo,hi);
        float ref=q.z+(dot(slope,off)-.00037)/12.;
        light+=texture(depthMap,vec3(uv,ref));
        dir=R*dir;
      }
      float edge=smoothstep(.0,.055,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
      return mix(1.,light/float(count),edge*influence);
    }
    void main(){
      vec3 n=normalize(wn);
      vec4 d=vec4(.0),v=vec4(1.);
      for(int i=0;i<4;i++){
        d[i]=max(0.,dot(n,dirs[i]));
        v[i]=visible(i,n,d[i]);
      }
      vec3 color;
      #ifdef FLOOR
        vec2 uv=gl_FragCoord.xy/size-.5;
        float gray=.73+.06*uv.x-.15*uv.y-.26*dot(uv,uv);
        color=vec3(gray-.045,gray,gray+.044)*sqrt(.27+dot(v,vec4(.265,.12,.13,.215)));
      #else
        vec4 lit=d*v;
        vec3 light=vec3(.259,.268,.282)
          +vec3(.538,.522,.493)*lit.x+vec3(.31,.329,.368)*lit.y
          +vec3(.185,.188,.197)*lit.z+vec3(.255,.26,.279)*lit.w;
        light+=.086*max(0.,dot(n,normalize(vec3(1.,.25,.46))));
        light-=.073*max(-n.y,0.);
        vec3 c=vec3(.827,.816,.795)*light;
        vec3 hi=max(vec3(0.),c-.76);
        color=pow(max(vec3(0.),c-hi+.215*(1.-exp(-hi/.215))),vec3(.454545));
      #endif
      gl_FragColor=vec4(color,1.);
    }`
  const clay=ground=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,
    defines:{KEY_SAMPLES:small?15:22,BOUNCE_SAMPLES:small?8:12,...ground?{FLOOR:1}:{}}})
  const material=clay(false),ground=clay(true)
  function fit(bounds){
    const center=bounds.getCenter(new T.Vector3())
    const r=bounds.getSize(new T.Vector3()).length()*.52+.17
    u.radius.value=r;u.pixel.value=2*r/tile
    for(const [i,c] of cameras.entries()){
      c.left=c.bottom=-r;c.right=c.top=r
      c.position.copy(center).addScaledVector(dirs[i],6.1)
      c.lookAt(center);c.updateMatrixWorld();c.updateProjectionMatrix()
      maps[i].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
  }
  const bg=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  bg.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{size:u.size},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform vec2 size;
    void main(){
      vec2 uv=gl_FragCoord.xy/size-.5;
      float gray=.73+.06*uv.x-.15*uv.y-.26*dot(uv,uv);
      gl_FragColor=vec4(gray-.045,gray,gray+.044,1.);
    }`
  })))
  function draw(dirty){
    if(dirty){
      for(const pane of panes)pane.visible=false
      floor.visible=false
      scene.overrideMaterial=cast
      renderer.setRenderTarget(target)
      renderer.setClearColor(0xffffff,1);renderer.clear()
      for(const [i,c] of cameras.entries()){
        renderer.setViewport(i%2*tile,Math.floor(i/2)*tile,tile,tile)
        renderer.render(scene,c)
      }
      renderer.setRenderTarget(null)
      renderer.setViewport(0,0,size.x,size.y)
      renderer.setClearColor(0,0)
      scene.overrideMaterial=null
      floor.visible=true
      for(const pane of panes)pane.visible=true
    }
    glass.opacity=.24
    renderer.clear()
    renderer.render(bg,ortho)
    renderer.render(scene,camera)
  }
  return {fit,draw,material,ground}
}
