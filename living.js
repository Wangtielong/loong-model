import {joinery} from './casework.js'
import {articulate} from './kinematics.js'
// Original procedural furniture. Metres; +Y up and +Z toward the user.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const {sin,cos,PI,abs,pow}=Math, tau=2*PI, sides=[-1,1];
const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n,i));
const signedPow=(x,p)=>Math.sign(x)*pow(abs(x),p);
const V=(...q)=>new T.Vector3(...q);
function material(name,color,roughness){
  return new T.MeshStandardMaterial({name,color,roughness});
}
const plaster=material('Chalk',0xebeae7,.79), fabric=material('Upholstery',0xe7e5e1,.93);
const satin=material('Satin white',0xdddcd8,.5), stone=material('Porcelain',0xf0efec,.45);
const inset=material('Pearl',0xd6d4cf,.68);

// Closed loop loft, including softly rounded end sections. Winding is determined
// from the enclosed signed volume so mirrored left/right parts remain front-facing.
function loft(rows){
  const n=rows[0].length, xyz=rows.flat(2), idx=[];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
    const a=i*n+j,b=i*n+(j+1)%n;
    idx.push(a,a+n,b+n, a,b+n,b);
  }
  for(const end of [0,rows.length-1]){
    const c=xyz.length/3, row=rows[end];
    for(let k=0;k<3;k++)xyz.push(row.reduce((s,p)=>s+p[k],0)/n);
    for(let j=0;j<n;j++){
      const a=end*n+j,b=end*n+(j+1)%n;
      if(end===0)idx.push(c,a,b);else idx.push(c,b,a);
    }
  }
  let volume=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    volume+=xyz[a]*(xyz[b+1]*xyz[c+2]-xyz[b+2]*xyz[c+1])
           +xyz[a+1]*(xyz[b+2]*xyz[c]-xyz[b]*xyz[c+2])
           +xyz[a+2]*(xyz[b]*xyz[c+1]-xyz[b+1]*xyz[c]);
  }
  if(volume<0)for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

export function make(id,variant=null){
  const root=new T.Group(); root.name='living-'+id;
  const add=(label,geom,m,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(geom,m);obj.name=label;
    obj.position.set(x,y,z);root.add(obj);return obj;
  };
  function box(label,x,y,z,w,h,d,r=.006,m=plaster,n=2){
    return add(label,new RoundedBoxGeometry(w,h,d,n,Math.min(r,w*.49,h*.49,d*.49)),m,x,y,z);
  }
  function rod(a,b,r,rt=r,m=satin,n=12,label='Support'){
    const delta=V(...b).sub(V(...a)),p=V(...a).lerp(V(...b),.5);
    const obj=add(label,new T.CylinderGeometry(rt,r,delta.length(),n),m,p.x,p.y,p.z);
    obj.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return obj;
  }
  function tube(label,pts,r,m=satin,steps=16){
    const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
    const g=new T.TubeGeometry(curve,steps,r,10,false);
    const rows=Array.from({length:steps+1},(_,i)=>circle(10,(_,j)=>V().fromBufferAttribute(g.attributes.position,i*11+j).toArray()));
    g.dispose();return add(label,loft(rows),m);
  }
  function lathe(label,x,z,profile,m=plaster,n=48,aspect=1,ripple=null){
    return add(label,loft(profile.map(([y,r],i)=>circle(n,t=>{
      const rad=r+(ripple?ripple(t,i):0);
      return [rad*cos(t),y,aspect*rad*sin(t)];
    }))),m,x,0,z);
  }
  // Crown, softened shoulders, and a slight seat pan, all in the actual surface.
  function pad(label,x,y,z,w,h,d,m=fabric,p=.57,dish=.005){
    const section=[[-.98,.45],[-.94,.76],[-.84,.875],[-.66,.95],[-.39,.986],[0,1],
      [.39,.986],[.66,.95],[.84,.88],[.96,.75],[1,.59],[1,.40],[.99,.23],[.98,.09]];
    return add(label,loft(section.map(([v,k])=>circle(48,t=>{
      const a=signedPow(cos(t),p),b=signedPow(sin(t),p);
      return [w*.5*k*a*(1+.035*k*b),h*.5*v-(v>0?dish*(1-k*k):0),d*.5*k*b];
    }))),m,x,y,z);
  }
  // Bent upholstered or plywood shell. Side wings narrow and lower toward the front.
  function wrap(label,rx,rz,z0,half,thick,base,top,drop,tilt,m=fabric,soft=.46,edge=.022){
    const rows=[], narrow=Math.min(.18,edge/Math.max(rx,rz));
    function slice(t,s){
      const fraction=abs(t/half), lower=base+.009*fraction*fraction;
      const upper=top-drop*pow(fraction,1.8), mid=(upper+lower)*.5;
      const bulge=1-.14*fraction*fraction;
      return circle(24,q=>{
        const dy=signedPow(sin(q),soft)*((upper-lower)*.5-edge*(1-s));
        const dr=signedPow(cos(q),soft)*thick*.5*s*bulge;
        const height=mid+dy;
        const flare=(height-base)*tilt;
        return [(rx+dr+flare*.44)*sin(t),height,z0-(rz+dr+flare)*cos(t)];
      });
    }
    for(const u of [.12,.5,.81,.95])rows.push(slice(-half+narrow*(1-Math.sqrt(1-u*u)),u));
    for(let i=0;i<=36;i++)rows.push(slice((half-narrow)*(i/18-1),1));
    for(const u of [.95,.81,.5,.12])rows.push(slice(half-narrow*(1-Math.sqrt(1-u*u)),u));
    return add(label,loft(rows),m);
  }
  // Milled surface with an independent corner radius and small rolled bevel.
  function board(label,x,y,z,w,h,d,corner,edge,m=plaster){
    const r=Math.min(corner,d*.49,w*.49),e=Math.min(edge,h*.47,r*.8);
    const outline=(v,f)=>Array.from({length:4},(_,j)=>Array.from({length:10},(_,i)=>{
      const t=(j+i/9)*PI*.5;
      return [(j===0||j===3?1:-1)*(w*.5-r)+(r-f)*cos(t),v,
        (j===0||j===1?1:-1)*(d*.5-r)+(r-f)*sin(t)];
    })).flat();
    const rows=[];
    for(let i=0;i<=3;i++){
      const t=i*PI/6;rows.push(outline(-h/2+e*(1-cos(t)),e*(1-sin(t))));
    }
    for(let i=0;i<=3;i++){
      const t=i*PI/6;rows.push(outline(h/2-e*(1-sin(t)),e*(1-cos(t))));
    }
    return add(label,loft(rows),m,x,y,z);
  }
  function legs(x,z,h,splay,r,rt,m=satin,offset=0){
    for(const i of sides)for(const j of sides){
      const a=[i*(x+splay),.004,offset+j*(z+splay)], b=[i*x,h,offset+j*z];
      rod(a,b,r,rt,m,14,'Tapered leg');
      rod([a[0],0,a[2]],[a[0],.011,a[2]],r*1.02,r*1.01,inset,14,'Foot');
    }
  }
  function disc(x,z,y,r,h,m=stone){
    const e=Math.min(.009,h*.2);
    return lathe('Chamfered top',x,z,[[y-h,r-.038],[y-h+.003,r-.025],[y-h+e*1.6,r-.005],
      [y-h+e*2,r-.001],[y-e,r],[y-.002,r-.002],[y,r-.007],[y,r-.03]],m,72);
  }
  switch(id){
    case 4:{
      lathe('Swivel plinth',0,0,[[0,.282],[.008,.295],[.06,.304],[.08,.3]],inset,56,.945);
      pad('Upholstered base',0,.19,0,.805,.272,.735,fabric,.83,0);
      wrap('Envelope',.342,.297,.036,2.27,.168,.169,.817,.25,.145,fabric,.57,.048);
      pad('Seat cushion',0,.357,.103,.62,.164,.584,plaster,.79,.013).rotation.x=-.046;
      pad('Lumbar cushion',0,.538,-.106,.476,.142,.262,fabric,.61,.008).rotation.x=1.265;
      break;
    }
    case 5:{
      for(const s of sides){
        const x=s*.318;
        rod([x,.008,.327],[s*.296,.555,.223],.013,.019,satin,14,'Front post');
        rod([x,.008,-.338],[s*.296,.549,-.152],.013,.019,satin,14,'Rear post');
        for(const z of [.327,-.338])rod([x,0,z],[x,.018,z],.0132,.013,inset);
        const arm=board('Arm rest',s*.296,.56,.01,.065,.037,.544,.031,.012);
        arm.rotation.x=.045;
        rod([s*.296,.294,-.29],[s*.296,.32,.3],.017,.017,satin);
        rod([s*.258,.243,-.254],[s*.258,.692,-.352],.015,.014,satin);
      }
      for(const z of [-.249,.243])rod([-.307,.31,z],[.307,.31,z],.015);
      pad('Inclined seat',0,.367,.041,.587,.139,.605,fabric,.52,.012).rotation.x=-.089;
      pad('Inclined back',0,.565,-.254,.587,.156,.555,fabric,.56,.006).rotation.x=1.32;
      break;
    }
    case 6:{
      lathe('Low drum',-.273,.064,[[0,.288],[.01,.298],[.024,.299],[.035,.342],[.05,.351],[.216,.293],[.23,.294],[.248,.332],[.257,.345],[.264,.345]],plaster,60);
      disc(-.273,.064,.308,.464,.051);
      lathe('High drum',.365,-.096,[[0,.171],[.005,.183],[.022,.183],[.035,.174],[.24,.122],[.32,.124],[.354,.15],[.37,.193],[.383,.201]],plaster,60);
      disc(.365,-.096,.426,.341,.047);
      break;
    }
    case 7:{
      const profile=[[.306,.89],[.307,.917],[.314,.96],[.327,.994],[.336,1],[.354,1],[.36,.995],[.364,.984],[.365,.95]];
      add('River stone',loft(profile.map(([y,k])=>circle(84,t=>{
        const r=k*(1+.121*cos(3*t+.6)+.056*sin(2*t-.4)-.026*cos(4*t));
        return [.626*r*cos(t),y,.412*r*sin(t)];
      }))),stone);
      for(const [x,z,s,a] of [[-.355,.055,1.04,-.28],[.16,-.205,.88,.64],[.202,.205,.75,-.35]]){
        const base=lathe('Pebble',x,z,[[0,.119],[.009,.145],[.034,.171],[.098,.18],[.171,.163],[.246,.121],[.295,.105],[.311,.11]],plaster,44,.772);
        base.scale.x=base.scale.z=s;base.rotation.y=a;
      }
      break;
    }
    case 8:{
      lathe('Turned pedestal',0,0,[[0,.14],[.008,.153],[.022,.157],[.037,.151],[.076,.12],[.136,.081],[.223,.045],[.289,.034],[.355,.032],[.415,.036],[.456,.051],[.483,.083],[.496,.133]],plaster,52);
      lathe('Recessed tray',0,0,[[.486,.092],[.489,.145],[.496,.195],[.507,.221],[.518,.229],[.536,.23],[.541,.228],[.542,.224],[.54,.22],[.533,.218],[.526,.21],[.524,.202],[.524,.17]],stone,64);
      break;
    }
    case 9:{
      const d=variant??1.5,r=d/2,b=.166+.113*d;
      const prof=[[0,b*.84],[.014,b*.84],[.018,b*.96],[.028,b],[.045,b],[.062,b-.004],[.59,b*.685],[.635,b*.674],[.655,b*.679],[.679,b*.7],[.692,b*.86],[.701,b*.97]];
      lathe('Fluted trumpet base',0,0,prof,plaster,160,1,(t,i)=>i>=5&&i<=7?.004*cos(t*32):0);
      lathe('Undercut rim',0,0,[[.685,r-.174],[.689,r-.119],[.698,r-.085],[.711,r-.078],[.716,r-.077]],satin,72);
      disc(0,0,.756,r,.045);
      break;
    }
    case 10:{
      const w=variant??2,d=w>=2.4?1.02:w>=2?.965:.895;
      board('Oval corner slab',0,.732,0,w,.048,d,.235,.009,stone);
      board('Recessed skirt',0,.697,0,w-.168,.027,d-.147,.183,.006,satin);
      for(const s of sides){
        const base=lathe('Oval pedestal',s*(w*.5-.391),0,[[0,.121],[.011,.125],[.025,.131],[.04,.132],[.49,.098],[.591,.098],[.636,.105],[.667,.13],[.689,.141]],plaster,56,2.09);
        base.rotation.y=.17*s;
      }
      break;
    }
    case 11:{
      legs(.17,.151,.424,.043,.012,.023,plaster,.008);
      pad('Seat rail',0,.397,0,.486,.062,.45,satin,.59,0);
      pad('Upholstered seat',0,.448,.026,.493,.101,.447,fabric,.59,.007);
      wrap('Wraparound back',.232,.208,.004,1.727,.064,.382,.819,.204,.16,fabric,.46,.024);
      break;
    }
    case 12:{
      legs(.171,.153,.431,.044,.009,.014,satin);
      for(const s of sides){
        tube('Back stay',[[s*.173,.398,-.152],[s*.17,.477,-.163],[s*.171,.613,-.156],[s*.18,.752,-.158]],.011,satin);
        rod([s*.17,.422,-.16],[s*.17,.422,.16],.012);
      }
      rod([-.175,.422,.094],[.175,.422,.094],.012);
      pad('Thin seat shell',0,.447,.015,.45,.047,.426,plaster,.51,.008);
      wrap('Bent back shell',.235,.195,-.018,1.32,.034,.644,.808,.046,.104,plaster,.36,.013);
      break;
    }
    case 13:{
      legs(.144,.134,.696,.063,.012,.016,satin);
      for(const s of sides){
        rod([s*.186,.23,-.177],[s*.186,.23,.177],.01);
        rod([-.186,.23,s*.177],[.186,.23,s*.177],s>0?.014:.01,undefined,satin,16,'Foot rail');
      }
      pad('Bar seat pan',0,.685,0,.432,.057,.404,satin,.71,0);
      pad('Bar seat',0,.738,.018,.434,.088,.401,fabric,.69,.005);
      wrap('Low back',.205,.18,0,1.68,.057,.688,.974,.141,.176,fabric,.45,.016);
      break;
    }
    case 14:{
      const w=variant??2.4,n=Math.round(w/.6),step=(w-.124)/n;
      box('Plinth',0,.049,.094,w-.197,.098,.56,.008,inset);
      const {caseBox,tray}=joinery(root,plaster)
      caseBox(0,.087,.424,w-.106,.76,.668)
      for(let i=1;i<n;i++)box('Divider',-w/2+.062+i*step,.467,.093,.017,.725,.659,.003)
      for(const s of sides)box('Waterfall end',s*(w/2-.026),.431,0,.052,.862,.932,.006,stone);
      box('Reveal',0,.849,.087,w-.097,.036,.681,.004,inset);
      board('Countertop',0,.883,0,w,.046,.94,.018,.005,stone);
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*step;
        if(i===0||i===n-1){
          const s=i===0?-1:1
          const door=box('Cabinet door',x,.458,.439,step-.004,.724,.028,.004)
          articulate(door,{kind:'hinge',label:i===0?'左柜门':'右柜门',pivot:[x+s*(step/2-.005),.458,.45],axis:'y',angle:s*94})
          box('Shelf',x,.437,.073,step-.03,.017,.585,.002)
        }else{
          for(const [y,h,label] of [[.215,.237,'下抽'],[.472,.242,'中抽'],[.72,.2,'上抽']]){
            const face=box('Drawer front',x,y,.439,step-.004,h,.028,.004)
            tray([face],x,y-h/2+.023,.425,step-.055,h-.071,.556,'第'+i+'列 · '+label)
          }
        }
        box('Rear panel',x,.469,-.253,step-.004,.749,.024,.004);
      }
      break;
    }
    case 22:{
      const w=variant??1.5,d=w<1.45?.625:.703;
      board('Writing top',0,.734,0,w,.036,d,.061,.008,stone);
      const x=w/2-.073;
      for(const s of sides){
        for(const j of sides){
          rod([s*(x+.023),.004,j*(d/2-.048)],[s*x,.715,j*(d/2-.098)],.013,.024,satin,16);
          rod([s*(x+.023),0,j*(d/2-.048)],[s*(x+.023),.012,j*(d/2-.048)],.013,.014,inset);
        }
        box('End rail',s*x,.697,0,.045,.042,d-.135,.009,satin);
      }
      box('Apron',0,.688,-d/2+.093,w-.137,.067,.04,.007,satin);
      const dw=Math.min(.421,w*.287),dx=-x+dw/2+.045;
      const {caseBox,tray}=joinery(root)
      caseBox(dx,.509,d/2-.074,dw,.208,d-.157,.012)
      for(const y of [.562,.661]){
        const start=root.children.length
        board('Drawer',dx,y,d/2-.061,dw-.012,.092,.024,.009,.004,plaster);
        rod([dx-.047,y+.018,d/2-.041],[dx+.047,y+.018,d/2-.041],.007,undefined,satin);
        for(const s of sides)rod([dx+s*.042,y+.018,d/2-.052],[dx+s*.042,y+.018,d/2-.04],.004);
        tray(root.children.slice(start),dx,y-.034,d/2-.073,dw-.036,.063,d-.19,y>.6?'上抽屉':'下抽屉')
      }
      lathe('Cable port',x-.132,-d/2+.089,[[.75,.031],[.755,.031],[.756,.029],[.756,.025],[.754,.024],[.753,.023]],inset,32);
      break;
    }
    case 23:{
      for(let i=0;i<5;i++){
        const t=tau*i/5+.18,x=.304*sin(t),z=.304*cos(t),a=.015*cos(t),b=-.015*sin(t);
        for(const s of sides)rod([x+s*a*.28,.032,z+s*b*.28],[x+s*a*1.32,.032,z+s*b*1.32],.032,.032,satin,20,'Caster');
        rod([x,.026,z],[x,.091,z],.014,.016,inset);
        rod([x,.083,z],[0,.128,0],.017,.028,satin,14,'Five-star arm');
      }
      lathe('Gas lift',0,0,[[.092,.042],[.115,.05],[.151,.049],[.162,.039],[.291,.037],[.298,.033],[.298,.023],[.383,.023]],satin,32);
      const chair=root.children.length
      box('Tilt control',0,.373,-.019,.246,.05,.257,.018,satin);
      pad('Seat pan',0,.415,.012,.484,.074,.45,satin,.595,0);
      pad('Contoured seat',0,.463,.022,.518,.113,.489,fabric,.567,.016);
      tube('Back spine',[[0,.376,-.121],[0,.372,-.215],[0,.404,-.277],[0,.553,-.296],[0,.734,-.298]],.026,satin,20);
      const rows=[];
      for(let i=0;i<=24;i++){
        const t=(i+.25)/24.5, y=.482+.552*t;
        const taper=pow(1-pow(abs(t*2-1),6),.22);
        const w=(.238+.018*sin(PI*t)-.025*t)*taper;
        rows.push(circle(48,q=>{
          const a=signedPow(cos(q),.59),b=signedPow(sin(q),.59);
          return [w*a,y,-.245-.06*t+.04*sin(tau*t)+.051*a*a+.049*b*taper];
        }));
      }
      add('Lumbar backrest',loft(rows),fabric);
      for(const s of sides){
        tube('Arm support',[[s*.175,.408,0],[s*.273,.422,0],[s*.294,.472,0],[s*.289,.658,-.017]],.016,satin);
        board('Arm pad',s*.289,.663,-.013,.071,.038,.243,.034,.012,fabric);
      }
      articulate(root.children.slice(chair),{kind:'rotate',label:'座面旋转',axis:'y',angle:180})
      break;
    }
    default:throw new Error('Unsupported living asset '+id);
  }
  const bounds=new T.Box3().setFromObject(root,true),center=bounds.getCenter(new T.Vector3());
  root.position.set(-center.x,-bounds.min.y,-center.z)
  root.updateMatrixWorld(true);
  return root;
}
