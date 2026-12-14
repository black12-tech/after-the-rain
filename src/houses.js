import * as T from 'three'

// Local +Z faces the street and local X follows the eaves. Distances in metres.
export function plots(center) {
  const heights=[1.18,1.46,1.57,.36,1.42,1.74,1.21,1.07,1.59,1.53,1.37,.52,1.7,1.38,1.44,1.36,1.23,1.16,1.22]
  const out = []
  for (const side of [-1,1]) {
    let end = side < 0 ? 15 : 14
    const sizes = side < 0 ? [8,7,9.2,7.9,10.4,8.8,7.4,10,9,7] : [9.4,8.5,7.9,10.6,8.6,9.3,8.7,9.4,10.5]
    for (let i=0; i<sizes.length; i++) {
      const length=sizes[i], z=end-length/2
      const x=(center(end)+center(end-length))*.5
      const yaw=Math.atan2(center(end)-center(end-length),length)-side*Math.PI/2
      const width=length-[1.22,1.6,1.08,1.72][i%4]
      const front=[3.9,4.46,3.76,4.93,4.3,3.81,4.95][(i+(side===1?2:0))%7]
      const gate=width*[.29,-.29,-.26,.27,.22,-.24,.28][(i+(side===1?2:0))%7]
      const n=out.length, wallHeight=heights[n], tall=n%8!==6
      const offset=n%4===1?.588:.067, gable=n%4===3 || n===10
      const eaves=tall?5.53+1.03*((n*17+5)%29)/29:3.05
      const d=6.1+2*((n*13+7)%19)/19
      const pitch=.314+.152*((n*19+7)%31)/31
      const ridgeHeight=eaves-.043+((gable?width:d)*.5+.751)*Math.tan(pitch)
      out.push({x,z,side,length,yaw,width,front,gate,wallHeight,offset,tall,gable,eaves,d,pitch,ridgeHeight})
      end-=length
    }
  }
  return out
}

// Build mottled plaster, aggregate, tide marks, mildew and timber grain once.
function atlas(w,h,paint) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}

function weather(random,wood=false,block=false,board=false) {
  return atlas(1024,block?320:512,(ctx,w,h)=>{
    ctx.fillStyle=wood?'#b8977c':'#dad7d2'
    ctx.fillRect(0,0,w,h)
    const map=document.createElement('canvas')
    for(const size of [256,96,40,12,5,2,1]){
      map.width=Math.ceil(w/size*(wood?3:1))
      map.height=Math.ceil(h/size/(wood?10:1))
      const m=map.getContext('2d')
      const pic=m.createImageData(map.width,map.height)
      for(let i=0;i<pic.data.length;i+=4){
        const v=random()*255
        pic.data[i]=pic.data[i+1]=pic.data[i+2]=v
        pic.data[i+3]=255
      }
      m.putImageData(pic,0,0)
      ctx.globalAlpha=wood?.22:(block?.16:.09)
      ctx.globalCompositeOperation='overlay'
      ctx.drawImage(map,0,0,w,h)
    }
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=1
    for(let i=0;i<(wood?4200:550);i++){
      const x=random()*w,y=wood?random()*h:-20
      const end=y+random()**3*h
      const grad=ctx.createLinearGradient(x,y,x,end)
      grad.addColorStop(0,wood && random()>.5?'#ead7ae40':'#1c170f29')
      grad.addColorStop(1,'#352b2000')
      ctx.fillStyle=grad
      ctx.fillRect(x,y,random()*(wood?1.6:9),end-y)
    }
    if(wood&&!board) for(let i=0;i<w;i+=28){
      ctx.fillStyle='rgba(36,21,12,'+(random()*.5)+')'
      ctx.fillRect(i,0,28,h)
      ctx.fillStyle='#281b13'
      ctx.fillRect(i,0,2,h)
      ctx.fillStyle='#cca890'
      ctx.fillRect(i+2,0,1,h)
    }
    if(block){
      for(let y=0;y<h;y+=40){
        for(let x=0;x<w;x+=80){
          ctx.fillStyle='rgba(44,39,31,'+random()*.19+')'
          ctx.fillRect(x,y,80,40)
          ctx.fillStyle='#5e5b55'
          ctx.fillRect(x,y,1.8,40)
          ctx.fillRect(x,y,80,1.8)
          ctx.fillStyle='#f3efe1'
          ctx.fillRect(x+2,y+2,77,1.4)
          ctx.fillRect(x+2,y+2,1,37)
        }
      }
      for(let i=0;i<16000;i++){
        const r=random()**4*3
        ctx.fillStyle=random()>.33?'#45453a42':'#2f333076'
        ctx.fillRect(w*random(),h*random(),r,r*.85)
      }
    }
    const ao=ctx.createLinearGradient(0,0,0,h)
    ao.addColorStop(0,'#14172c93');ao.addColorStop(.16,'#14172c00')
    ao.addColorStop(.79,'#20271600');ao.addColorStop(1,'#151804ba')
    ctx.fillStyle=ao;ctx.fillRect(0,0,w,h)
    if(block) for(let i=0;i<7600;i++){
      ctx.fillStyle=random()>.5?'#26352143':'#5a5c2736'
      ctx.fillRect(w*random(),h-h*.21*random()**4,random()*7,random()*11)
    }
  })
}

function drape(random,slats) {
  return atlas(256,256,(ctx,w,h)=>{
    const grad=ctx.createRadialGradient(108,65,0,118,65,185)
    grad.addColorStop(0,'#fff5d6');grad.addColorStop(.6,'#d2b994')
    grad.addColorStop(1,'#65584f')
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    for(let i=0;i<256;i++){
      ctx.fillStyle='rgba(30,17,13,'+(.17+.15*Math.sin(i*.29+Math.sin(i*.08))+.095*random())+')'
      ctx.fillRect(i,0,1,h)
    }
    if(slats) for(let j=8;j<h;j+=21){
      ctx.fillStyle='#332d2799';ctx.fillRect(0,j,w,3)
    }
    for(let i=0;i<65;i++){
      ctx.fillStyle='#1e191109'
      ctx.fillRect(w*random(),0,random()*9,h)
    }
    ctx.fillStyle='#241b16a2'
    ctx.fillRect(slats?176:81,0,4,h)
  })
}

// A pantile cross section and the shadow lip overlapping the row below.
function kawara() {
  const p=[],uv=[],idx=[]
  const heights=[.029,.069,.078,.062,.024,.008,.003,.01,.029]
  for(let i=0;i<heights.length;i++){
    const x=i/8-.5, y=heights[i]
    p.push(x,y-.023,-.59,x,y,.5,x,y-.039,.5)
    uv.push(i/8,1,i/8,0,i/8,0)
    if(i>0){
      const n=i*3
      idx.push(n-3,n-2,n,n,n-2,n+1,n-2,n-1,n+1,n+1,n-1,n+2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.name='kawara'
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

export function houses(scene,center) {
  let seed=3974
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const plaster=weather(rnd),wood=weather(rnd,true),masonry=weather(rnd,false,true)
  const mat=(color,map=null,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({
    color,map,roughness,metalness,...(map?{bumpMap:map,bumpScale:map===masonry?.014:.005}:{})
  })
  const white=mat(0xe7ddc9,plaster)
  const fronts=[white,mat(0xd1c5ab,plaster),mat(0x9baca4,plaster),mat(0xa18d7d,plaster),
    mat(0xa39381,wood),mat(0x827061,wood),mat(0xe1bf91,wood)]
  const board=weather(rnd,true,false,true)
  const panels=[0xa18168,0x755748,0xb0987d,0x836955].map(c=>mat(c,board))
  const blocks=[0xcdcbc7,0xb1b1ab,0xa19b92].map(c=>mat(c,masonry))
  masonry.wrapS=T.RepeatWrapping
  // Preserve 400 × 200 mm joints on walls of different lengths and heights.
  for(const m of blocks){
    m.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec2 wallSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
          vMapUv = uv*vec2(wallSize.x/5.12,min(1.,wallSize.y/1.60));
          vBumpMapUv = vMapUv;
        #endif
      `)
    }
  }
  const cement=mat(0x9a948b,plaster)
  const post=mat(0x89664e,board)
  const charcoal=mat(0x27262a,null,.56,.18)
  const trim=mat(0x392a24), rail=mat(0x504a43,null,.45,.44)
  const siding=mat(0x736057), pale=mat(0xaba698,null,.51,.18)
  const tiles=[0x343842,0x454750,0x423e3d].map(c=>mat(c,null,.34,.13))
  const lamp=new T.MeshBasicMaterial({color:new T.Color(7.6,3.46,.84)})
  const glass=mat(0x263141,null,.253,.46)
  const fabrics=[drape(rnd,false),drape(rnd,true)]
  const windows=[[2.8,1.44,.53],[1.67,.74,.26],[.72,.46,.3],[1.9,1.31,.8],[.16,.17,.20]].map(
    ([r,g,b],i)=>new T.MeshStandardMaterial({color:0x150f0b,emissive:new T.Color(r,g,b),emissiveMap:fabrics[i%2],roughness:.287,metalness:.17}))
  const unit=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,8),tile=kawara()
  const gableGeometry=new T.BufferGeometry()
  gableGeometry.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3))
  gableGeometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
  gableGeometry.computeVertexNormals()
  let group
  function part(geometry,m,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const mesh=new T.Mesh(geometry,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d)
    mesh.rotation.set(rx,ry,rz,'YXZ')
    group.add(mesh)
    return mesh
  }
  const box=(...args)=>part(unit,...args)
  const pipe=(m,x,y,z,r,h,rx=0,rz=0)=>part(cylinder,m,x,y,z,r,h,r,rx,0,rz)
  const lights=scene.userData.lanterns=[]
  function light(x,y,z){
    lights.push(group.localToWorld(new T.Vector3(x,y,z)))
  }
  function roof(x,y,z,w,depth,a,clay,visible,detail=true) {
    const ca=Math.cos(a),sa=Math.sin(a)
    box(trim,x,y-.084,z,w,.136,depth,a)
    box(charcoal,x,y,z,w,.038,depth,a)
    const cols=Math.round(w/.292),rows=Math.max(1,Math.round(depth/.27))
    const dx=w/cols,dz=depth/rows
    if(visible){
      for(let j=0;j<rows;j++){
        const localZ=(j+.5)*dz-depth/2
        for(let k=0;k<cols;k++){
          const m=rnd()<.14?tiles[1]:clay
          const lift=.037+rnd()*.006
          // Above eye level the eave hides the interior of the upper roof.
          // Keep the full silhouette, exposed courses and all lower awnings.
          if(depth>2 && j<rows-2 && k>0 && k<cols-1)continue
          part(tile,m,x+(k+.5)*dx-w*.5,y+lift-sa*localZ,z+ca*localZ,dx,1,dz,a)
        }
      }
    }
    const edgeY=y-sa*depth/2,edgeZ=z+ca*depth/2
    box(post,x,edgeY-.073,edgeZ,w+.04,.165,.074)
    box(charcoal,x,edgeY+.008,edgeZ+.018,w+.09,.048,.078)
    pipe(rail,x,edgeY-.057,edgeZ+.11,.113,w,0,Math.PI*.5)
    if(detail) for(let k=0;k<cols;k++){
      const u=x+(k+.5)*dx-w*.5
      if(k%3===0) box(rail,u,edgeY-.11,edgeZ+.065,.025,.021,.199)
      box(post,u,edgeY-.17,edgeZ-.31,.069,.094,.643,a)
      pipe(clay,u-dx*.25,edgeY+.073,edgeZ+.025,.102,.061,Math.PI*.5)
    }
    for(const s of [-1,1]){
      box(trim,x+s*w*.5,y-.031,z,.074,.187,depth+.08,a)
      box(clay,x+s*w*.5,y+.076,z,.116,.066,depth+.11,a)
    }
    return [edgeY,edgeZ]
  }
  function windowAt(x,y,z,w,h,m,frame,balcony,shade,shoji=false) {
    box(trim,x,y,z+.04,w+.18,h+.15,.098)
    const panes=Math.max(2,Math.round(w/.865))
    for(let j=0;j<panes;j++){
      const u=x-w/2+w/panes*(j+.5)
      const v=z+.102+(j%2)*.018
      box(m,u,y,v,w/panes,h,.024)
      box(frame,u-w/panes*.5,y,v+.024,.055,h,.061)
      if(shoji){
        for(let k=1;k<4;k++) box(frame,u+w/panes*(k/4-.5),y,v+.016,.014,h,.023)
        for(let k=1;k<6;k++) box(frame,u,y+h*(k/6-.5),v+.016,w/panes,.015,.023)
      }
    }
    for(const s of [-1,1]){
      box(frame,x+s*w*.5,y,z+.122,.068,h+.15,.093)
      box(frame,x,y+s*h*.5,z+.138,w+.16,.063,.119)
    }
    box(frame,x,y-h*.17,z+.148,w,.034,.038)
    box(siding,x,y-h*.5-.064,z+.123,w+.24,.056,.258)
    if(shade) {
      box(post,x,y+h*.5+.15,z+.226,w+.4,.09,.53,.18)
      box(rail,x,y+h*.5+.198,z+.231,w+.46,.038,.57,.18)
    }
    if(balcony) {
      const base=y-h*.5-.17,d=.82
      box(trim,x,base,z+d/2,w+.5,.146,d)
      box(rail,x,base+.94,z+d,w+.44,.057,.066)
      box(rail,x,base+.16,z+d,w+.44,.054,.058)
      for(let v=0;v<=Math.ceil(w/.115);v++){
        const dx=x+(v/Math.ceil(w/.115)-.5)*(w+.4)
        box(rail,dx,base+.505,z+d,.024,.865,.031)
      }
      for(const s of [-1,1]){
        const u=x+s*(w+.4)*.5
        box(rail,u,base+.94,z+d/2,.046,.061,d)
        box(rail,u,base+.511,z+d,.06,.945,.066)
        box(rail,u,base+.515,z+.097,.065,.953,.065)
        box(rail,u-s*.15,base-.306,z+.32,.09,.09,.724,.626)
      }
      if(rnd()>.4){
        for(const s of [-1,1]) box(rail,x+s*w*.408,y+h/2,z+.42,.034,.056,.91)
        pipe(pale,x,y+h/2+.045,z+.621,.034,w+.65,0,Math.PI*.5)
      }
    }
  }
  const names=['田中','藤田','佐々木','青木','柳沢','木村','藤本','森田','坂本','杉本','長谷川','中川','橋本','吉野','小林','江口','木下','田村','石川','井上']
  const mailbox=mat(0x812e23,null,.46,.25)
  function label(i,address=false) {
    const texture=atlas(128,256,(ctx,w,h)=>{
      ctx.fillStyle=address?'#176381':i%3===0?'#202221':'#e0d7c3'
      ctx.fillRect(0,0,w,h)
      ctx.fillStyle=address || i%3===0?'#e4e0d0':'#282420'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      if(address){
        ctx.font='bold 48px sans-serif'
        ctx.fillText('三島',w/2,44)
        ctx.font='bold 88px sans-serif'
        ctx.fillText('2',w/2,115)
        ctx.fillRect(12,166,104,3)
        ctx.font='bold 50px sans-serif'
        ctx.fillText('7-'+(i+1),w/2,210,w-14)
      } else {
        const str=names[i]
        ctx.font='bold '+(str.length===2?92:74)+'px serif'
        for(let j=0;j<str.length;j++) ctx.fillText(str[j],w/2,13+(j+.5)*(h-26)/str.length)
      }
    })
    return mat(0xffffff,texture,.51)
  }
  function lantern(x,y,z,m,bright) {
    box(m,x,y-.12,z,.247,.066,.24)
    box(bright?lamp:white,x,y,z,.181,.213,.174)
    box(m,x,y+.123,z,.247,.044,.24)
    box(m,x,y+.151,z,.157,.023,.148)
    for(const u of [-1,1]) for(const v of [-1,1]) box(m,x+.087*u,y,z+.086*v,.014,.231,.014)
    if(bright) light(x,y,z+.155)
  }
  function wallSegment(left,right,h,kind,m,depth,detail) {
    const x=(left+right)/2,w=right-left
    const wooden=kind===1||kind===3
    const open=kind===2&&h>1.15
    const base=wooden?.27:open?h-.22:h
    box(wooden||base<.7?cement:m,x,base*.5,depth,w,base,.158)
    if(wooden) {
      const fence=kind===1?panels[0]:panels[1]
      const spacing=kind===1?.139:.094
      const n=Math.round(w/spacing)
      if(detail){
        for(let k=0;k<n;k++){
          const v=(k+.5)/n-.5
          box(rnd()<.26?panels[k%2+2]:fence,x+v*w,(base+h)/2,depth+(rnd()-.5)*.009,
            w/n-.005,h-base-.01,.074)
        }
      } else box(fence,x,(base+h)/2,depth,w,h-base,.066)
      for(let k=0;k<=Math.ceil(w/1.54);k++){
        const u=x+w*(k/Math.ceil(w/1.54)-.5)
        box(trim,u,(base+h)/2,depth-.048,.098,h-base,.131)
      }
      for(const y of [base+.078,h-.185])box(post,x,y,depth-.037,w,.098,.097)
      box(trim,x,h,depth,w,.066,.155)
      box(charcoal,x,h+.054,depth,w+.012,.045,.217)
    } else {
      if(open){
        const n=Math.max(1,Math.round(w/.44))
        const span=w/n
        box(cement,x,base+.019,depth,w,.038,.153)
        for(let j=0;j<n;j++){
          const u=left+(j+.5)*span
          box(cement,u-span*.5+.032,base+.129,depth,.064,.182,.153)
          for(const dir of [-1,1]) box(cement,u+.026,base+.128,depth,.027,.175,.152,0,0,dir*.79)
        }
      }
      const n=Math.max(1,Math.round(w/.493))
      for(let k=0;k<n;k++){
        const u=x+w*((k+.5)/n-.5)
        box(cement,u,h+.039,depth,w/n-.004,.078,.224)
        box(cement,u,h+.081,depth,w/n-.004,.018,.15)
      }
      if(h<.65) {
        const n=Math.ceil(w/1.28)
        for(let j=0;j<=n;j++)box(rail,left+j*w/n,h+.411,depth,.051,.724,.054)
        for(let j=0;j<4;j++)box(rail,x,h+.221+.182*j,depth,w,.038,.047)
        for(let j=0;j<Math.floor(w/.115);j++) box(rail,left+(j+.5)*.115,h+.493,depth,.018,.549,.026)
      }
    }
  }
  function boundary(p,i,h,kind) {
    const {gate,length,front,z}=p
    const m=blocks[i%blocks.length], timber=kind===1||kind===3
    const depth=-2.586
    const cap=timber?trim:cement,postM=timber?post:cement
    // Intersect the two setback lines, keeping side-by-side lots joined around bends.
    function edge(direction){
      const next=layouts[i-direction*p.side]
      if(!next||next.side!==p.side)return direction*length*.5
      const angle=next.yaw-p.yaw
      if(Math.abs(angle)<.00001)return direction*length*.5
      const projection=(p.x-next.x)*Math.sin(next.yaw)+(p.z-next.z)*Math.cos(next.yaw)
      return (depth*(1-Math.cos(angle))-projection)/Math.sin(angle)
    }
    wallSegment(edge(-1)-.018,gate-.942,h,kind,m,depth,z>-39)
    wallSegment(gate+.942,edge(1)+.018,h,kind,m,depth,z>-39)
    box(cement,gate,.067,-(front+2.5)*.5,1.57,.135,front-2.49)
    const top=Math.max(1.493,h+.076)
    for(const dir of [-1,1]){
      const u=gate+dir*.875
      box(postM,u,top/2,depth,.286,top,.282)
      box(cap,u,top+.043,depth,.337,.078,.346)
      if((dir===1 || i%5===2)&&i%4!==3) lantern(u,top+.201,depth,timber?trim:rail,i%7!==4)
      if(i%4===3){
        box(post,u,1.92,depth,.159,.882,.161)
        box(trim,u,2.265,depth,.259,.118,.772)
      }
    }
    if(i%4===3){
      roof(gate,2.411,depth,2.37,1.07,.19,tiles[0],z>-32,false)
      lantern(gate,2.116,depth,trim,true)
    }
    const u=gate+.875
    box(rail,u,top-.168,depth+.153,.141,.249,.024)
    box(label(i),u,top-.168,depth+.17,.12,.228,.013)
    if(i%2===0){
      box(label(i,true),gate-.875,1.298,depth+.15,.097,.193,.019)
    }
    box(rail,u,top-.456,depth+.157,.112,.182,.039)
    box(charcoal,u,top-.42,depth+.18,.076,.063,.01)
    box(pale,u,top-.501,depth+.18,.048,.027,.011)
    const mx=gate-.875, mail=i%3===0?mailbox:rail
    box(mail,mx,.983,depth+.188,.374,.28,.125)
    box(charcoal,mx,1.032,depth+.252,.323,.055,.017)
    box(mail,mx,1.102,depth+.249,.402,.044,.103,.284)
    box(pale,mx,.927,depth+.255,.098,.028,.014)
    if(i%3!==0) {
      const gateH=timber?1.159:.94, gateM=timber?post:rail
      for(const y of [.198,gateH+.113]) box(gateM,gate,y,depth,1.496,.074,.076)
      for(const s of [-1,0,1]) box(gateM,gate+s*.687,.128+gateH*.5,depth,.074,gateH,.062)
      const n=timber?26:15
      for(let k=0;k<n;k++) box(gateM,gate+((k+.5)/n-.5)*1.369,.128+gateH*.5,depth,timber?.045:.018,gateH,.036)
      box(rail,gate-.073,.846,depth+.045,.144,.032,.088)
    }
  }

  function entrance(p,i,m) {
    const {gate:x,front}=p,z=-front
    box(cement,x,.141,z+.43,2.13,.28,.854)
    box(post,x,1.389,z+.06,1.982,2.292,.171)
    box(i%3===1?glass:windows[i%4],x,1.517,z+.159,1.728,1.894,.036)
    for(let j=0;j<=22;j++){
      box(m,x+(j/22-.5)*1.768,1.385,z+.212,j%11===0?.071:.029,2.197,.091)
    }
    for(const y of [.382,1.028,2.068,2.479])box(m,x,y,z+.198,1.821,.074,.128)
    pipe(pale,x+.08,1.18,z+.273,.046,.362)
    box(trim,x,2.612,z+.417,2.311,.146,.955)
    lantern(x+.694,2.388,z+.446,rail,i%3!==2)
    if(i%3===0) roof(x,2.739,z+.493,2.412,1.05,.143,tiles[1],p.z>-30,false)
  }

  const layouts=plots(center)
  // Transverse house and gate close the cul-de-sac behind the starting point.
  layouts.push({...layouts[3],side:2,x:center(14),z:11.43,yaw:Math.PI,
    gate:.35,length:6.3,width:5.68,front:4.02,wallHeight:1.24})
  const barrier=[0,2,1,0,2,3,0,1,2,1,2,0,1,0,3,0,2,1,0,2]
  const finishes=[2,4,0,6,1,3,0,5,1,2,1,5,0,2,6,1,4,0,3,1]
  layouts.forEach((p,i)=>{
    const {x,z,yaw,width:w,front,gate,length}=p
    group=new T.Group()
    group.position.set(x,0,z);group.rotation.y=yaw
    scene.add(group)
    const f=-front
    const {d,tall,eaves,offset,gable,pitch}=p
    const color=fronts[finishes[i]], lower=i%3===1?color:fronts[4+(i%3)]
    const timber=finishes[i]>=4
    const band=timber||i%2===0
    const frame=band?(i%3===1?post:trim):(i%4===3?pale:rail)
    const clay=tiles[i%3]
    const near=z>-35&&z<12
    const second=f-offset
    box(cement,0,.062,f-d/2+(front-2.661)/2,length,.124,front-2.661+d)
    box(cement,0,.251,f-d/2,w,.51,d)
    // Rear garden wall closes the view through gaps between the houses.
    box(cement,0,1.791,f-d-.39,length+4.6,3.593,.173)
    box(charcoal,0,3.594,f-d-.39,length+4.6,.090,.311)
    box(lower,0,1.759,f-d/2,w,2.546,d)
    if(i%5===0 || i%5===3){
      for(let k=0;k<17;k++)box(siding,0,.59+k*.141,f+.021,w-.19,.132,.056,.123)
    }
    const awning=tall&&i%5!==0
    if(awning)for(const s of [-1,1]){
      const u=s*(w*.5-.183)
      pipe(rail,u,1.366,f+.088,.061,2.73)
      for(const y of [.21,1.321,2.51])pipe(pale,u,y,f+.088,.077,.029)
      pipe(rail,u,2.817,f+.516,.073,.883,1.37)
    }
    if(tall)box(color,0,(eaves+3.015)/2,second-d/2,w,eaves-2.983,d)
    for(const s of [-1,1]){
      const u=s*(w/2-.057)
      box(post,u,1.69,f+.012,.126,2.71,.125)
      if(tall&&band)box(post,u,(3+eaves)*.5,second+.01,.125,eaves-3,.124)
      box(siding,s*(length/2-.071),.614,f-d/2,.108,1.228,d)
      for(const y of [1.831,...(tall?[4.62]:[])]){
        const g=group
        group=new T.Group()
        group.position.set(s*w/2,0,(y>3?second:f)-1.655)
        group.rotation.y=s*Math.PI/2
        g.add(group)
        windowAt(0,y,0,1.41,1.041,rnd()>.74?windows[2]:glass,rail,false,true)
        group=g
      }
    }
    box(post,0,2.969,f+.031,w+.11,.147,.173)
    if(tall){
      const roofWidth=w+.68
      if(awning)roof(0,3.057,second+(f-second+.802)*.5,roofWidth,f-second+.859,.214,clay,near,false)
      if(band) {
        box(post,0,3.114,second+.031,w+.091,.135,.131)
        box(post,0,eaves-.229,second+.031,w+.086,.197,.126)
        box(post,0,(3+eaves)/2,second+.039,.126,eaves-3,.115)
      }
      for(const dir of [-1,1]){
        const balcony=(i+dir===1||i%3===1||dir===1&&i%4===2)
        const variant=(i*3+dir+2)%5
        const h=balcony?1.79+.027*variant:1.274+.065*variant
        const y=balcony?3.396+h/2:4.629+.22*(eaves-5.89)
        const m=(i+dir*2+2)%4===3||rnd()<.321?glass:windows[(i+dir+1)%5]
        const ww=Math.min(w*.409,dir===1?2.719:2.36)
        const u=w*.247*dir
        windowAt(u,y,second,ww,h,m,frame,balcony,i%2===1,band&&i%3===2)
        if(i%4===2&&w>7.5){
          const sx=u+dir*(ww*.5+.344)
          box(panels[(i+dir+1)%4],sx,y,second+.065,.589,h+.169,.145)
          for(let j=0;j<11;j++)box(trim,sx,y+h*(j/10-.5),second+.138,.581,.023,.029)
        }
      }
    }
    entrance(p,i,frame)
    windowAt(-Math.sign(gate)*w*.214,1.721,f,Math.min(3.67,w*.483),1.538,
      i%4===3?glass:windows[(i+1)%4],frame,false,i%4!==1,band)
    const anchor=group
    const ridgeZ=second-d/2, span=(gable?w:d)*.5+.751
    const width=(gable?d:w)+1.012
    const rise=span*Math.tan(pitch)
    const top=eaves-.043+rise
    for(const dir of [-1,1]){
      group=new T.Group()
      group.position.z=ridgeZ
      group.rotation.y=(gable?Math.PI/2:0)+(dir<0?Math.PI:0)
      anchor.add(group)
      const [edgeY,edgeZ]=roof(0,eaves-.043+rise*.5,span*.5,width,span/Math.cos(pitch),pitch,clay,
        near&&(gable||dir===1),near)
      const wallG=new T.Group()
      // Each roof slope owns the gable to its right.
      wallG.position.x=(width-1.012)*.5
      wallG.rotation.y=Math.PI/2
      group.add(wallG)
      group=wallG
      const gableHeight=rise-.029
      part(gableGeometry,color,0,eaves-.071,0,span*2,gableHeight,1)
      box(post,0,eaves-.011,.041,(span-.688)*2,.171,.121)
      box(post,0,eaves+gableHeight*.5-.071,.051,.137,gableHeight,.128)
      for(const s of [-1,1])box(post,s*span*.5,eaves+gableHeight*.5-.18,.031,span/Math.cos(pitch),.142,.16,0,0,-s*pitch)
      if(gable){
        box(charcoal,0,eaves+.525,.084,.844,.466,.119)
        for(let j=0;j<7;j++)box(trim,0,eaves+.302+j*.072,.148,.931,.036,.084)
      }
      group=wallG.parent
      if(dir===1||gable){
        const u=(width*.5-.338)*(gate<0?1:-1)
        pipe(rail,u,edgeY-.211,edgeZ+.1,.093,.334)
        const v=span-.672
        pipe(rail,u,edgeY-.631,(v+edgeZ+.1)/2,.091,Math.hypot(edgeZ+.1-v,.558),Math.atan2(edgeZ+.1-v,.558))
        pipe(rail,u,(edgeY-.91)/2,v,.09,edgeY-.91)
        for(let j=.515;j<edgeY-.91;j+=1.315)pipe(pale,u,j,v,.116,.042)
      }
    }
    group=anchor
    for(let j=0;j<3;j++)box(clay,0,top+.048+.063*j,ridgeZ,gable?.286:width+.219,.069,gable?width+.219:.286)
    pipe(clay,0,top+.269,ridgeZ,.188,width+.299,gable?Math.PI/2:0,gable?0:Math.PI/2)
    boundary(p,i,p.wallHeight,barrier[i])
  })
}
