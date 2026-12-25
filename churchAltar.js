// Presbiterio de la Purísima. Todas las piezas se agrupan con el interior
// estático. El entablado, encajes, bordados y pintura comparten una textura.
import {frame,face,tint,blob,materials,addTex} from './geometry.js'
import {prng} from './world.js'

const tau=Math.PI*2, gold=0xc99343, light=0xffdb87, bronze=0x875021
const ivory=0xfff9e9, stone=0xe6cfad, walnut=0x472a21, silver=0xac9f87
const atlas='churchAltar', boards=[2,2,1020,524], lace=[3,545,506,132]
const mantle=[536,544,484,474], painting=[3,707,340,306], sign=[367,724,142,58]

function finishes(){
  if(materials[atlas])return
  addTex(atlas,1024,1024,g=>{
    const r=prng(3307)
    function oval(x,y,w,h,c,a=0){
      g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fillStyle=c;g.fill()
    }
    g.fillStyle='#4b3228';g.fillRect(0,0,1024,1024)
    for(let i=0;i<64;i++){
      const x=i*16,n=Math.floor(r()*27)
      g.fillStyle='rgb('+(123+n)+','+(88+n)+','+(66+n)+')'
      g.fillRect(x+1,0,15,534)
      g.fillStyle='#ffe2be3d';g.fillRect(x+1,0,1,534)
      for(let j=0;j<20;j++){
        const k=x+2+r()*13
        g.strokeStyle=j%3?'#3f210f27':'#ffedd529';g.lineWidth=.25+r()*.9
        g.beginPath();g.moveTo(k,0);g.bezierCurveTo(k+3,218,k-3,274,k,534);g.stroke()
      }
      for(let j=0;j<4;j++){
        const k=x+4+8*r(),y=r()*524
        oval(k,y,3,6+r()*7,'#4c230e31');oval(k,y,1+r(),2+r()*4,'#3216097a')
      }
    }
    // Penumbra bajo las ménsulas y luz cálida de los apliques de los lados.
    g.save();g.beginPath();g.rect(0,0,1024,532);g.clip()
    function glow(x,y,w,h,colour){
      g.save();g.translate(x,y);g.scale(w,h)
      const shade=g.createRadialGradient(0,0,0,0,0,1)
      shade.addColorStop(0,colour);shade.addColorStop(1,colour.slice(0,7)+'00')
      g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
    }
    glow(512,0,1024,91,'#25160f98');glow(512,528,1024,237,'#2c1a17cf')
    for(const s of [-1,1]){
      glow(512+s*496,337,203,148,'#ffc47199')
      glow(512+s*343,291,54,132,'#23141084')
      glow(512+s*343,353,64,33,'#21130ca3')
      glow(512+s*144,329,72,109,'#271b1689')
    }
    g.restore()
    // Motivo repetido del mantel calado, con sus vainicas y orla.
    g.fillStyle='#ebeae5';g.fillRect(0,538,518,150)
    g.fillStyle='#ffffff';for(const y of [550,555,660,665])g.fillRect(0,y,518,2)
    for(let x=0;x<515;x+=5)for(let y=564;y<662;y+=5)oval(x,y,1,1,'#968c7d80')
    for(let x=45;x<510;x+=84){
      for(let j=0;j<10;j++){
        const a=tau*j/10
        oval(x+Math.sin(a)*16,611+Math.cos(a)*21,6,16,'#fffefa',-a)
      }
      oval(x,611,6,6,'#cfbda5')
    }
    // Bordado del manto. La costura de la textura cae a la espalda.
    g.fillStyle='#18141a';g.fillRect(528,536,496,488)
    for(const s of [-1,1]){
      g.save();g.translate(778,544);g.scale(s,1)
      g.strokeStyle='#dca549';g.lineWidth=3
      for(const x of [49,54,211])g.strokeRect(x,0,1,456)
      for(const y of [13,437,446,456])g.strokeRect(0,y,243,1)
      for(const x of [26,107,178])for(let y=77;y<437;y+=89){
        g.save();g.translate(x,y);g.scale(x===26?.55:.82,.87)
        g.beginPath();g.moveTo(-26,12);g.bezierCurveTo(35,12,25,-40,1,-29)
        g.bezierCurveTo(-16,-23,-1,-10,3,-17);g.stroke()
        for(let i=-1;i<=1;i++)oval(-11+i*9,-3-i,4,10,'#ffe9a1',i*.66)
        for(let i=0;i<6;i++)oval(10,26,3,11,'#ebc763',i*Math.PI/6)
        oval(10,26,4,4,'#fff4cd');g.restore()
      }
      g.restore()
    }
    // Pintura en el frontal del sagrario.
    g.save();g.translate(0,704);g.beginPath();g.rect(0,0,346,312);g.clip()
    const sky=g.createRadialGradient(159,79,6,158,130,220)
    sky.addColorStop(0,'#fff5b4');sky.addColorStop(.52,'#dabb8d');sky.addColorStop(1,'#657887')
    g.fillStyle=sky;g.fillRect(0,0,346,312)
    for(let i=0;i<70;i++)oval(r()*346,188+125*r(),13+39*r(),23*r(),i%3?'#fff5da68':'#65637360')
    oval(162,68,31,34,'#f9dfa1');oval(168,76,23,31,'#64372b');oval(156,73,14,18,'#deb183')
    oval(157,167,41,79,'#fff7e6',.08)
    g.fillStyle='#314466';g.beginPath();g.moveTo(168,92)
    g.bezierCurveTo(254,131,185,158,252,239);g.bezierCurveTo(183,283,133,224,132,180)
    g.quadraticCurveTo(182,164,168,92);g.fill()
    oval(150,129,10,37,'#e1cfb1',-.74);oval(156,123,9,24,'#edc49d',-.35)
    g.restore()
    g.fillStyle='#efe2b9';g.fillRect(362,717,155,72);g.fillStyle='#422719'
    g.font='bold 46px serif';g.fillText('INRI',379,770)
  })
  materials[atlas].emissiveMap=materials[atlas].map
  materials[atlas].emissive.setScalar(.18)
}

function panel(p,points,c,area){
  const [x,y,w,h]=area,l=x/1024,r=(x+w)/1024,b=1-(y+h)/1024,t=1-y/1024
  face(points.map(q=>p.pt(...q)),c,atlas,[l,b,r,b,r,t,l,t])
}

// Torneados y pliegues. Cada anillo da altura, radio, fondo y desplazamientos.
function rings(p,x,y,z,rows,c,n=10,cloth=false){
  let prev
  for(const [h,a,b=a,dx=0,dz=0] of rows){
    const row=[]
    for(let i=0;i<=n;i++){
      const angle=tau*(i/n-.5),f=cloth?1-.054*(i%2):1
      row.push(p.pt(x+dx+Math.sin(angle)*a*f,y+h,z+dz+Math.cos(angle)*b*f))
      if(i&&prev){
        const pts=[prev[i-1],prev[i],row[i],row[i-1]]
        if(cloth){
          const [u,v,w,k]=mantle,L=(u+w*(i-1)/n)/1024,R=(u+w*i/n)/1024
          const B=1-(v+k*(1-prev.h/rows.at(-1)[0]))/1024,T=1-(v+k*(1-h/rows.at(-1)[0]))/1024
          face(pts,c,atlas,[L,B,R,B,R,T,L,T])
        }else face(pts,tint(c,.86+.13*Math.cos(angle)+.07*Math.sin(angle*3)))
      }
    }
    row.h=h;prev=row
  }
}

function wall(p){
  panel(p,[[-4.108,0,.01],[4.108,0,.01],[4.108,5.27,.01],[-4.108,5.27,.01]],0xffffff,boards)
  const bottom=1.31,top=4.55
  face([p.pt(-1.04,bottom,.04),p.pt(1.04,bottom,.04),p.pt(.74,top,.04),p.pt(-.74,top,.04)],
    0xffefd0,'plaster',[0,0,2,0,2,3,0,3])
  p.box(0,4.63,.085,2.54,.21,.15,walnut)
  p.box(0,4.74,.083,2.61,.035,.16,0x714734)
  for(let i=-3;i<=3;i++)blob(...p.pt(i*.37,4.63,.16),.045,.055,.045,0x281b15)
  for(const s of [-1,1]){
    const edge=(x,h,d)=>[s*(x+(h===top?.74:1.04)),h,d]
    panel(p,[edge(0,bottom,.13),edge(.21,bottom,.13),edge(.21,top,.13),edge(0,top,.13)],0x91786e,[220,4,25,510])
    for(const x of [0,.21]){
      face([edge(x,bottom,.01),edge(x,bottom,.13),edge(x,top,.13),edge(x,top,.01)].map(q=>p.pt(...q)),walnut)
      p.rod(...edge(x,bottom,.13),...edge(x,top,.13),.013,0x382119,4)
    }
    for(let i=0;i<4;i++)for(const [dx,dy] of [[0,.13],[-.046,0],[.046,0]]){
      const y=1.68+.78*i+dy
      blob(...p.pt(s*(1.145-.3*(y-bottom)/(top-bottom)+dx),y,.135),.021,.025,.021,0x261712)
    }
  }
}

function crucifix(p){
  p.box(0,3.04,.105,.139,2.66,.111,walnut)
  p.box(0,3.84,.113,1.56,.156,.118,walnut)
  panel(p,[[-.118,4.10,.177],[.115,4.13,.177],[.112,4.23,.177],[-.12,4.2,.177]],0xf8ddaa,sign)
  const skin=0xc58c63, hair=0x422516
  // El tronco y las piernas se inclinan en direcciones distintas.
  rings(p,0,0,.297,[[2.96,.122,.089,.033],[3.14,.122,.082,.021],[3.26,.15,.096],
    [3.39,.166,.11],[3.51,.173,.102],[3.575,.126,.069],[3.59,.052,.054]],skin,14)
  for(const s of [-1,1]){
    const end=s*.58
    p.rod(s*.116,3.49,.284,s*.36,3.645,.249,.075,skin,9,.044)
    p.rod(s*.344,3.635,.248,s*.418,3.689,.236,.041,skin,8,.052)
    p.rod(s*.418,3.689,.236,end,3.82,.198,.052,skin,8,.026)
    blob(...p.pt(end+s*.018,3.829,.197),.045,.045,.032,skin)
    for(let j=-1;j<3;j++)p.rod(end+s*.027,3.828+.013*j,.195,end+s*(.075-.006*Math.abs(j)),3.846+.014*j,.19,.007,skin,4)
    blob(...p.pt(end+s*.016,3.84,.221),.013,.013,.013,0x342119)
    const knee=.061*s+.056,ankle=.021*s-.016
    rings(p,0,0,.3,[[2.31,.031,.034,ankle,-.073+.024*s],[2.5,.04,.046,knee*.35,-.044],
      [2.615,.058,.054,knee*.67,-.015],[2.698,.05,.058,knee,.031],[2.84,.079,.07,.049+.07*s,.02],
      [3.01,.087,.089,.03+.067*s]],skin,9)
    p.rod(ankle,2.344,.223+.024*s,-.024,2.243,.308+.024*s,.032,skin,7,.045)
  }
  blob(...p.pt(-.024,2.26,.356),.016,.013,.016,walnut)
  rings(p,.034,0,.307,[[2.835,.141,.097,.022],[2.925,.185,.122],[3.02,.16,.124],[3.097,.142,.109]],ivory,14)
  for(const [x,y,X,Y] of [[-.101,3.09,.075,3],[.159,3.08,.029,3.003],[-.08,3.022,.083,2.896],[.2,2.98,.077,2.897]])
    p.rod(x,y,.385,X,Y,.436,.017,0xecd8b9,5,.008)
  rings(p,-.102,0,.314,[[2.66,.067,.064,-.021],[2.77,.051,.056],[2.952,.052,.05,.014]],0xead6b9,8)
  p.rod(-.007,3.52,.305,-.036,3.674,.365,.061,skin,7)
  blob(...p.pt(-.042,3.69,.363),.113,.13,.105,hair,1)
  for(const s of [-1,1])p.rod(-.04+s*.071,3.705,.376,s*.117,3.471,.355,.043,hair,7,.015)
  blob(...p.pt(-.054,3.66,.413),.083,.095,.075,skin,1)
  p.rod(-.057,3.624,.446,-.067,3.537,.423,.059,hair,8,.028)
  for(const s of [-1,1])p.rod(-.055+s*.018,3.664+s*.006,.486,-.055+s*.053,3.67+s*.012,.47,.004,hair,4)
  blob(...p.pt(-.059,3.641,.482),.012,.025,.014,skin)
  p.rod(-.151,3.702,.432,.048,3.75,.438,.015,walnut,6)
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    const a=1.08*i+j*.107
    p.rod(-.042,3.68,.383,-.042+Math.sin(a)*.215,3.68+Math.cos(a)*.215,.39,.008,gold,4,.002)
  }
}

function bouquet(p,x,y,z,low=false){
  const r=prng(3865+Math.round(x*117)),w=low?.44:.301,h=low?.397:.647
  for(let i=0;i<38;i++){
    const a=i*2.4,t=.15+r()*.85,X=x+w*t*Math.cos(a),Y=y+h*(.12+r()*(1-.64*t)),Z=z+.142*t*Math.sin(a)
    const d=.037+r()*.029,c=i%4?0x355738:0x72804b
    const top=p.pt(X,Y,Z),base=p.pt(x,y,z),l=p.pt(X-d,Y-.093,Z-.018),b=p.pt(X+d,Y-.093,Z-.018)
    face([base,l,top],c);face([base,top,b],tint(c,.73))
  }
  for(let i=0;i<16;i++){
    const a=i*2.4,X=x+Math.sin(a)*w*.85,Y=y+h*(.27+.68*i/16)*(1-.32*Math.abs(Math.sin(a))),Z=z+.111*Math.cos(a)
    const center=p.pt(X,Y,Z),color=low&&i%4===0?0xf9cfcb:i%3?ivory:0xffe6a8
    face([p.pt(x-.009,y,z),p.pt(x+.009,y,z),center],0x526330)
    for(let j=0;j<6;j++){
      const b=j*tau/6+a,l=.05+.036*r()
      const point=(k,d,f)=>p.pt(X+Math.cos(b+k)*d,Y+Math.sin(b+k)*d-f*.34,Z+f)
      face([center,point(-.48,l*.67,.016),point(0,l,.04),point(.48,l*.67,.021)],tint(color,.9+r()*.2))
    }
    blob(...p.pt(X,Y,Z+.012),.016,.016,.016,gold)
  }
}

function linen(p,x,h,z,w,d,drop,swags){
  p.box(x,h-.014,z,w,.028,d,ivory)
  // Ondas del encaje y faldones laterales plisados hasta media altura.
  const N=swags*4
  for(let i=0;i<N;i++){
    const corner=(j,b)=>p.pt(x+w*(j/N-.5),h-b*(.217+.028*Math.sin(Math.PI*j/2)),z+d/2+b*(.024+.008*Math.cos(j)))
    const u=j=>(lace[0]+lace[2]*j/12)/1024
    face([corner(i,1),corner(i+1,1),corner(i+1,0),corner(i,0)],0xffffff,atlas,
      [u(i%12),.34,u(i%12+1),.34,u(i%12+1),.467,u(i%12),.467])
  }
  for(const s of [-1,1])for(let i=0;i<16;i++){
    const point=(j,b)=>[x+s*(w/2+b*(.044+.022*Math.sin(j*1.5))),h-b*(drop+.028*Math.sin(j*1.2)),z+d*(j/16-.5)]
    panel(p,[point(i,1),point(i+1,1),point(i+1,0),point(i,0)],i%3?0xfffefa:0xe9e5e3,[3+31*i,545,31,132])
  }
}

function tabernacle(p){
  p.box(0,.614,.399,2.886,1.214,.694,stone)
  p.box(0,.095,.395,2.98,.19,.758,0xc89068)
  for(const s of [-1,1]){
    p.box(s*1.01,.697,.751,.738,.916,.035,0xab724f)
    p.box(s*1.01,.697,.766,.698,.876,.024,0xeca87c)
    p.box(s*1.415,.68,.75,.112,1.12,.054,ivory)
  }
  p.box(0,.661,.757,1.037,.869,.036,gold)
  panel(p,[[-.492,.248,.779],[.492,.248,.779],[.492,1.076,.779],[-.492,1.076,.779]],0xffffff,painting)
  p.box(0,1.235,.40,3.33,.119,.738,0xc8ab88)
  linen(p,0,1.32,.401,3.36,.764,.239,14)
  p.box(0,1.54,.373,.456,.434,.31,bronze)
  p.box(0,1.535,.528,.437,.406,.049,light)
  p.box(0,1.528,.552,.27,.39,.028,bronze)
  p.box(0,1.481,.569,.216,.239,.018,0xbc802d)
  p.box(0,1.342,.395,.506,.039,.384,light)
  p.box(0,1.759,.39,.506,.049,.368,gold)
  p.box(0,1.784,.39,.46,.017,.333,light)
  for(const s of [-1,1]){
    rings(p,s*.18,1.358,.557,[[0,.047],[.048,.047],[.065,.024],[.304,.024],[.335,.046],[.372,.046]],gold,8)
    p.rod(s*.194,1.788,.503,s*.194,1.87,.503,.023,light,6,.003)
    p.rod(s*.121,1.358,.585,s*.121,1.6,.585,.011,light,5)
    rings(p,s*1.12,1.32,.422,[[0,.136],[.032,.128],[.052,.07],[.108,.06],[.149,.104],
      [.453,.129],[.465,.143],[.488,.14],[.488,.12]],0xfffefe,12)
    bouquet(p,s*1.12,1.766,.422)
  }
  for(let i=0;i<12;i++){
    const point=j=>[.121*Math.cos(j*Math.PI/12),1.6+.121*Math.sin(j*Math.PI/12),.585]
    p.rod(...point(i),...point(i+1),.011,light,4)
  }
  for(const [y,d] of [[1.586,.6],[1.833,.405]]){
    for(let i=0;i<18;i++){
      const angle=i*tau/18,R=i%2?.077:.094
      face([p.pt(0,y+.016,d),p.pt(0,y-.016,d-.013),p.pt(R*Math.cos(angle),y+R*Math.sin(angle),d)],light)
    }
    p.rod(0,y,d-.016,0,y,d+.015,.052,gold,14)
    p.rod(0,y,d+.015,0,y,d+.02,.042,light,14)
    p.box(0,y,d+.024,.008,.057,.006,bronze)
    p.box(0,y+.01,d+.024,.038,.007,.006,bronze)
  }
}

function book(p,x,y,z,s=1){
  // Misal abierto sobre atril inclinado, con lomo, páginas y cinta.
  const at=(u,d,v)=>[x+u*s,y+(.095+.5*d+v)*s,z+d*s]
  for(const side of [-1,1]){
    p.rod(...at(.133*side,.107,-.145),...at(.133*side,.107,0),.011,gold,5)
    p.rod(...at(.133*side,-.13,-.03),...at(.133*side,-.13,0),.011,gold,5)
    for(const [w,d,h,tone] of [[.205,.162,0,walnut],[.191,.15,.016,0xa4482c],[.184,.145,.028,ivory]]){
      const edge=w*side
      face([at(0,-d,h),at(edge,-d,h+.02),at(edge,d,h+.02),at(0,d,h)].map(q=>p.pt(...q)),tone)
      if(h)face([at(0,d,0),at(edge,d,.02),at(edge,d,h+.02),at(0,d,h)].map(q=>p.pt(...q)),tone)
    }
    for(let i=-5;i<6;i++){
      const d=.021*i
      face([at(.02*side,d,.032),at(.16*side,d,.047),at(.16*side,d+.005,.047),at(.02*side,d+.005,.032)].map(q=>p.pt(...q)),i===-5?0x9b3732:0xbba78b)
    }
  }
  p.rod(...at(.013,.146,.039),...at(.013,.171,-.105),.005,0xa82421,4)
}

function table(p){
  for(const s of [-1,1]){
    for(const [y,h,w] of [[.055,.11,.359],[.137,.054,.299],[.193,.065,.253],[.823,.074,.298],[.884,.054,.343]])
      p.box(.642*s,y,2.7,w,h,w,stone)
    rings(p,.642*s,.215,2.7,[[0,.122],[.038,.106],[.555,.106],[.603,.13]],stone,16)
    for(let j=0;j<12;j++){
      const x=.642*s+.105*Math.cos(j*tau/12),z=2.7+.105*Math.sin(j*tau/12)
      p.rod(x,.255,z,x,.77,z,.011,0xf4debc,4)
    }
    for(const x of [.621*s,.875*s]){
      rings(p,x,1.03,2.803,[[0,.083],[.011,.083],[.024,.048],[.054,.018],[.102,.031],
        [.151,.012],[.306,.012],[.343,.052],[.353,.052],[.356,.028],[.403,.026]],silver,8)
      p.rod(x,1.431,2.803,x,1.746,2.803,.019,0xffefc6,8)
      p.rod(x,1.746,2.803,x,1.759,2.803,.003,walnut,4)
    }
  }
  p.box(0,.948,2.7,2.056,.116,.784,stone)
  linen(p,0,1.03,2.7,2.072,.824,.731,9)
  book(p,.345,1.031,2.629)
  rings(p,.006,1.03,2.917,[[0,.048],[.012,.051],[.042,.011],[.173,.011],[.186,.026],[.202,.013]],gold,8)
  p.box(.006,1.268,2.917,.012,.124,.012,light);p.box(.006,1.282,2.917,.081,.012,.012,light)
  p.box(0,.056,3.31,.642,.112,.228,0x524431)
  bouquet(p,0,.074,3.31,true)
}

function carving(p,x,y,z,robe,black=false){
  const flesh=0xe6b389
  if(black){
    rings(p,x,y,z,[[0,.388,.292],[.104,.394,.288],[.316,.337,.256],[.776,.255,.239],
      [1.124,.233,.172],[1.235,.169,.149],[1.368,.116,.107],[1.426,.078,.073]],0xffffff,40,true)
    rings(p,x,y,z,[[.019,.391,.295],[.039,.398,.296]],gold,32)
  }else{
    rings(p,x,y,z,[[0,.215,.157],[.159,.191,.144,.012],[.623,.149,.112,-.022],
      [.886,.133,.115],[1.095,.185,.136],[1.164,.166,.098],[1.214,.074,.059]],robe,16)
    for(let i=-3;i<=3;i++)
      p.rod(x+.052*i,y+.014,z+.156-.027*Math.abs(i),x-.041+.034*i,y+.923,z+.095-.022*Math.abs(i),.023,tint(robe,.81+i*.04),5,.013)
    p.rod(x-.103,y+1.178,z+.094,x+.142,y+.613,z+.05,.086,ivory,8,.029)
  }
  // Toca, talla del rostro y manos cruzadas delante del pecho.
  const H=y+(black?1.293:1.291),d=z+(black?.114:.035)
  blob(...p.pt(x,H,d-.023),.117,.151,.117,black?ivory:walnut,1)
  rings(p,x,H,d,[[-.11,.031,.04,0,.03],[-.077,.063,.071,0,.031],
    [-.026,.082,.08,0,.042],[.045,.084,.085,0,.031],[.083,.076,.064,0,.021],[.108,.039,.037]],flesh,12)
  blob(...p.pt(x,H-.031,d+.122),.013,.028,.016,0xe3a67e)
  p.rod(x-.019,H-.063,d+.106,x+.019,H-.063,d+.106,.005,0xa35745,5)
  for(const s of [-1,1]){
    p.rod(x+.014*s,H+.011,d+.116,x+.052*s,H+.021,d+.095,.005,0x6a4631,5)
    p.rod(x+.017*s,H-.011,d+.122,x+.05*s,H-.006,d+.108,.004,0x442d28,5)
    if(black){
      p.rod(x+.064*s,H+.087,d+.045,x+.136*s,H-.19,d+.01,.033,ivory,6,.046)
      p.rod(x+.136*s,H-.19,d+.01,x+.071*s,H-.257,d+.091,.046,ivory,6,.035)
    }
    const Z=z+(black?.205:.126)
    p.rod(x+.16*s,y+1.085,z+.043,x+.169*s,y+.901,Z-.029,.066,robe,7,.051)
    p.rod(x+.169*s,y+.901,Z-.029,x+.049*s,y+.958,Z+.052,.054,black?ivory:robe,7,.038)
    p.rod(x+.052*s,y+.954,Z+.052,x-.037*s,y+.998+s*.024,Z+.067,.027,flesh,7,.019)
    p.rod(x+.068*s,y+.943,Z+.037,x+.046*s,y+.956,Z+.057,.041,gold,7)
  }
  if(black){
    rings(p,x,y+1.38,d-.047,[[0,.097],[.037,.103],[.096,.129],[.107,.11]],gold,16)
    for(let i=0;i<14;i++){
      const a=i*tau/14
      p.rod(x+.121*Math.sin(a),y+1.472,d-.047+.121*Math.cos(a),
        x+.038*Math.sin(a),y+1.54,d-.047+.038*Math.cos(a),.011,light,4,.005)
    }
    blob(...p.pt(x,y+1.533,d-.047),.041,.033,.041,gold)
    p.box(x,y+1.596,d-.047,.013,.087,.015,light)
    p.box(x,y+1.612,d-.047,.062,.015,.015,light)
  }else{
    for(let i=0;i<16;i++){
      const halo=j=>[x+.167*Math.sin(j*tau/16),H+.167*Math.cos(j*tau/16),z-.056]
      p.rod(...halo(i),...halo(i+1),.01,gold,4)
    }
  }
}

function images(p){
  const x=-3.236,z=3.32
  p.box(x,.302,z,1.121,.604,.721,0x590f1b)
  for(const [y,w,h,d,c] of [[.633,1.227,.061,.849,walnut],[.682,1.19,.042,.8,bronze],
    [.796,1.151,.214,.79,0x4d2216],[.915,1.193,.043,.823,0x7d4924],[.973,1.118,.077,.73,walnut]])
    p.box(x,y,z,w,h,d,c)
  for(const k of [-1,0,1]){
    const X=x+.449*k,w=k?.172:.643
    p.box(X,.795,z+.402,w,.127,.019,gold)
    p.box(X,.795,z+.412,w-.026,.103,.015,0x471f18)
    if(k)blob(...p.pt(X,.795,z+.421),.054,.046,.026,light)
  }
  for(const s of [-1,1]){
    p.rod(x+s*.494,.934,z+.323,x+s*.494,1.066,z+.323,.038,walnut,8,.019)
    blob(...p.pt(x+s*.494,1.056,z+.323),.043,.044,.043,gold)
  }
  carving(p,x,1.011,z,0x231e21,true)
  // Las dos imágenes pequeñas del fondo van sobre ménsulas, sin ocupar suelo.
  for(const s of [-1,1]){
    rings(p,s*2.761,1.419,.305,[[0,.026],[.146,.122],[.223,.232],[.277,.257],[.313,.289]],0xc5a270,10)
    p.box(s*2.761,1.753,.305,.624,.076,.559,gold)
    p.box(s*2.761,1.806,.305,.671,.042,.586,ivory)
    carving(p,s*2.761,1.827,.323,s<0?0xba5740:0x68849a)
  }
}

function furniture(p){
  // Ambón de piedra clara, en el lado izquierdo de las gradas.
  const x=-2.03,z=3.41
  for(const [h,w,d,t] of [[.034,.477,.418,.068],[.094,.402,.349,.052],[1,.414,.36,.069],
    [1.059,.521,.424,.057],[1.105,.634,.508,.04]])
    p.box(x,h,z,w,t,d,ivory)
  p.box(x,.548,z,.275,.862,.274,0xe6d7bf)
  for(let i=-3;i<=3;i++)p.box(x+i*.042,.549,z+.138,.023,.852,.021,ivory)
  book(p,x,1.126,z,.731)

  // Pila con brocal redondeado y cavidad, mesa de las vinajeras delante.
  rings(p,2.86,0,1.565,[[0,.314],[.052,.318],[.094,.231],[.138,.193],[.348,.175],
    [.402,.203],[.467,.24],[.544,.369],[.683,.474],[.792,.509],[.819,.547],
    [.858,.55],[.881,.53],[.884,.459],[.854,.44],[.726,.399],[.645,.312],[.599,.01]],stone,22)
  p.rod(2.86,.646,1.565,2.86,.652,1.565,.317,0x728a8a,22)
  p.box(2.704,.304,2.331,.714,.608,.483,ivory)
  linen(p,2.704,.624,2.331,.746,.511,.59,5)
  p.rod(2.704,.624,2.33,2.704,.643,2.33,.183,silver,14)
  for(const s of [-1,1]){
    rings(p,2.704+s*.076,.643,2.33,[[0,.045],[.051,.062],[.089,.049],[.129,.019],[.164,.021],
      [.17,.029],[.181,.022]],s<0?0x692c30:0xc2d5d9,9)
    blob(...p.pt(2.704+s*.076,.835,2.33),.023,.022,.023,light)
  }
  // Dos sillas al fondo y mesa auxiliar con su paño.
  for(const X of [-3.23,2.141,3.319]){
    for(const s of [-1,1]){
      p.box(X+s*.205,.511,.295,.043,1.022,.043,walnut)
      p.box(X+s*.205,.22,.71,.043,.44,.043,walnut)
      p.box(X,.846+s*.093,.294,.437,.056,.042,walnut)
    }
    p.box(X,.433,.505,.472,.074,.478,walnut)
    p.box(X,.484,.527,.442,.065,.449,0x712331)
    p.box(X,.843,.287,.348,.193,.041,0x652534)
  }
  p.box(-2.413,.414,.51,.788,.828,.601,0xece7df)
  linen(p,-2.413,.846,.51,.819,.635,.811,6)
  for(let i=0;i<3;i++){
    p.box(-2.43,.864+i*.037,.517,.342,.035,.23,i%2?walnut:0x953929)
    p.box(-2.43,.864+i*.037,.523,.332,.024,.232,stone)
  }
  rings(p,2.717,0,.499,[[0,.172],[.045,.139],[.069,.038],[.843,.026],[.938,.071],[.961,.104]],gold,9)
  p.box(2.717,.972,.499,.454,.039,.31,walnut)
  book(p,2.717,.992,.499,.78)
}

// La imagen y los ramos descansan sobre el arcón bajo el coro.
export function choirShrine(w){
  linen(w,7.138,1.19,.815,1.718,.873,.158,8)
  rings(w,7.138,1.19,.745,[[0,.232],[.052,.232],[.078,.207]],walnut,12)
  carving(w,7.138,1.268,.745,0x557064)
  for(const x of [6.65,7.626]){
    rings(w,x,1.191,.902,[[0,.087],[.122,.12],[.2,.061]],bronze,9)
    bouquet(w,x,1.391,.902,true)
  }
}

export function churchAltar(f){
  finishes()
  // El origen local está en el eje del testero. X hacia la derecha visto
  // desde la entrada, Y desde la tarima y Z hacia los bancos.
  const origin=f.pt(23.41,.45,-4.268),right=f.pt(23.41,.45,-3.268)
  const p=frame(...origin,right[0]-origin[0],right[2]-origin[2])
  wall(p)
  crucifix(p)
  tabernacle(p)
  table(p)
  images(p)
  furniture(p)
}
