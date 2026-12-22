// Private print for the village opponent, in the same bind-pose panels as player outfits.
export const fieldColors=['#9c503a','#60613c','#d7bb8e']

export function paintEchato({rect,line,path,pocket,snap}){
 const [shirt,trousers]=fieldColors
 // Faded flannel. The two sides hang unevenly over the belly.
 for(let i=0;i<1024;i+=53){
  rect(i,0,17,620,'#241f2060')
  rect(i+22,0,3,620,'#f9d5a78c')
  rect(i+33,0,2,620,'#341d1a85')
  if(i<600){
   rect(0,i,1024,17,'#261e235e')
   rect(0,i+22,1024,3,'#f9d5a78c')
   rect(0,i+33,1024,2,'#341d1a85')
  }
 }
 // Sun-browned chest, a few grey hairs and shadows under the placket.
 path('#652f21',142,0,312,0,330,147,315,212,329,264,292,359,310,399,299,474,323,556,309,620,118,620,156,530,155,475,173,423,144,387,118,260,139,273,120,190)
 path('#b57755',150,0,299,0,315,142,303,240,311,262,280,356,295,400,286,485,306,558,293,620,139,620,171,531,170,473,181,422,157,376,131,284,156,298,135,190)
 path('#d99a71',160,0,292,0,295,195,286,262,265,366,280,412,276,489,299,571,271,620,159,620,191,510,192,419,158,308,163,264,145,175)
 path('#98583866',155,210,177,230,199,234,228,224,256,236,281,231,300,215,286,238,262,246,228,233,200,243,175,236)
 for(let i=0;i<160;i++){
  const y=82+i*1.41,x=228+Math.sin(i*81)*Math.sin(i*7)*(10+47*Math.sin(i*.02))
  path(i%5?'#512f235c':'#f3dbb993',x,y,x+2,y-3,x+4,y+6,x+1,y+11,x+2,y+5)
 }
 path('#83472e',217,471,223,468,237,470,231,476,223,477)
 path('#efb98d',219,478,233,477,226,481)
 for(const s of [-1,1]){
  const x=d=>228+s*d
  const h=s>0?22:-5
  path('#492a23',x(66),0,x(142),88+h,x(115),181+h,x(101),136,x(77),267,x(82),112)
  path('#ad5c42',x(65),0,x(136),78+h,x(116),162+h,x(99),124,x(76),237,x(84),98)
  path('#e2ae7b',x(61),0,x(66),0,x(87),98,x(76),237,x(82),96)
 }
 pocket(317,259,76,102)
 for(const [x,y] of [[120,227],[138,384],[138,512]])snap(x,y,5)
 function tear(x,y,w){
  path('#e3be8c',x,y,x+w*.28,y+6,x+w*.69,y-20,x+w*.58,y-4,x+w,y-16,x+w*.72,y+11,x+w*.54,y+49,x+w*.46,y+21,x+5,y+31)
  path('#462b23',x+2,y+2,x+w*.33,y+7,x+w*.58,y-8,x+w*.52,y+3,x+w-6,y-11,x+w*.55,y+34,x+w*.42,y+17,x+8,y+25)
  path('#c78861',x+8,y+8,x+w*.36,y+12,x+w*.85,y-3,x+w*.55,y+28,x+w*.41,y+14,x+11,y+21)
  for(const k of [.32,.41,.76])rect(x+k*w,y+2,1.8,24,'#fde1b78c')
 }
 for(const a of [[53,245,79],[82,286,48],[71,441,97],[312,340,81],[310,473,84],[324,516,46],
   [714,158,105],[733,202,62],[515,422,99],[583,485,68],[906,168,75],[948,244,71]])tear(...a)
 rect(896,340,128,282,'#c88762')
 for(let i=896;i<1024;i+=16){
  const tip=388+33*Math.sin(i*3)
  path('#5b3325',i,339,i+9,tip,i+16,339)
  path(shirt,i,337,i+8,tip-7,i+16,337)
 }
 // Split hem, heavy canvas trousers, knee patches and leather belt.
 for(let i=0;i<870;i+=33){
  if(i>135&&i<293)continue
  path('#543323',i,621,i+9,563+44*Math.sin(i),i+15,601,i+23,579,i+33,621)
  path(trousers,i+3,621,i+10,574+44*Math.sin(i),i+15,606,i+23,585,i+32,621)
 }
 for(const x of [65,253,516,702]){
  rect(x,702,134,69,'#3b412a');rect(x+3,703,128,63,'#727049')
  line(x+8,706,118,56,'#b2a778',1.5)
  rect(x,702,134,15,'#505332');snap(x+67,710)
 }
 for(const x of [59,262]){
  rect(x,797,132,71,'#484830');line(x+6,800,120,64,'#99936d')
  rect(x+7,804,118,57,'#706c48')
 }
 rect(0,617,896,17,'#482b20')
 for(const x of [132,320,565,755])rect(x,615,16,21,'#858159')
 rect(202,617,52,17,'#bd9861');rect(207,620,42,11,'#4e3226')
 for(const [x,w,h] of [[37,113,48],[300,126,32],[460,363,39]]){
  for(let i=x;i<x+w;i+=3){
   const t=(i-x)/w
   const end=629+h*(.58+.31*Math.sin(t*14)+.13*Math.cos(i*.38))-(t>.69&&t<.76?23:0)
   rect(i,605,3,end-600,'#392622')
   rect(i,605,3,end-605,shirt)
   if(i%53<17)rect(i,605,3,end-605,'#241f2060')
   if(i%53>=22&&i%53<25)rect(i,605,3,end-605,'#f9d5a78c')
   if(end>636)rect(i,636,3,Math.min(11,end-636),'#301d1a70')
  }
 }
}
