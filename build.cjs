const fs=require('node:fs'),es=require('esbuild')
const get=f=>fs.readFileSync(f,'utf8'),font=(family,w)=>'data:font/woff2;base64,'+fs.readFileSync('node_modules/@fontsource/'+family+'/files/'+family+'-latin-'+w+'-normal.woff2').toString('base64')
const testing=process.argv.includes('test')
const out=testing?'test-build/':'public/'
fs.mkdirSync(out,{recursive:true})
const opts={bundle:true,loader:{'.jpg':'dataurl','.glb':'dataurl','.mp3':'dataurl'},logLevel:'info'}
es.buildSync({...opts,entryPoints:{server:'server/index.js',match:'server/match.js',service:'server/service.js'},platform:'node',external:['mongodb','socket.io','express'],target:'node22',format:'esm',outdir:'dist',outExtension:{'.js':'.mjs'}})
if(process.argv.includes('server'))process.exit(0)
// Las dos versiones web descargan cada pista solo al necesitarla y
// comparten la misma URL en caché al cambiar de modo.
function audioTrack(file){
 const tag=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,8).toUpperCase()
 const url='relief/'+require('node:path').basename(file,'.mp3')+'-'+tag+'.mp3'
 fs.copyFileSync(file,out+url)
 return url
}
fs.mkdirSync(out+'relief',{recursive:true})
const tracks={radio:audioTrack('assets/radio/bar-pop.mp3'),ambience:audioTrack('assets/bar-ambiente.mp3'),
 vehicles:audioTrack('assets/radio/casa-las-pulgas-fm.mp3'),
 charanga:audioTrack('assets/amapola.mp3'),tangana:audioTrack('assets/radio/demasiadas-mujeres.mp3'),
 bisbal:audioTrack('assets/radio/ave-maria.mp3'),montero:audioTrack('assets/radio/una-paloma-blanca.mp3'),
 pedalo:audioTrack('assets/radio/ella-y-yo.mp3'),crayfish:audioTrack('assets/radio/el-hombre-y-la-tierra.mp3')}
const client={...opts,minify:true,target:'es2020',define:{TESTMODE:String(testing),SOUND_TRACKS:JSON.stringify(tracks)}}
// Keep optional detail maps out of the multiplayer bundle. A low-detail
// client never requests them. The downloadable solo HTML stays self-contained.
// The wardrobe and the match share Three.js, the character models and animation
// code. Opening the wardrobe doesn't request the town or its surface textures.
const online={...client,loader:{'.jpg':'file','.glb':'file','.mp3':'file'},
 publicPath:'/',assetNames:'relief/[name]-[hash]'}
es.buildSync({...online,format:'esm',splitting:true,chunkNames:'relief/chunk-[hash]',
 entryPoints:{game:'main.js',avatarView:'online/avatarView.js'},outdir:out})
es.buildSync({...online,external:['./game.js','./avatarView.js'],entryPoints:['online/lobby.js'],outfile:out+'lobby.js'})
const {houses,roads}=JSON.parse(get('data.json'))
// Conservar el índice de cada parcela para distinguir los solares del caserío.
const outlines=houses.map((h,i)=>i!==60&&(i<379||i>385)&&i!==396&&i!==397?h.pts:null)
const review=es.buildSync({...client,entryPoints:['recorrido.js'],write:false,define:{OUTLINES:JSON.stringify(outlines),ROADS:JSON.stringify(roads.map(({name,type,pts})=>({name,type,pts})))}}).outputFiles[0].text
fs.writeFileSync(out+'recorrido.html',get('recorrido.html').replace('MAP_SCRIPT',()=>review.replace(/<\/script/gi,'<\\/script')))
const css=files=>[...files,'carHud.css','gamepad.css','mission.css','missionHistory.css','captureHistory.css','fishSpace.css','store.css','barDining.css','barGames.css','vega.css','hunting.css','restartBanner.css'].map(get).join('\n').replace('FONTBARLOW',font('barlow',600)).replace('FONTCOND',font('barlow-condensed',700)).replace('FONTHEAVY',font('barlow-condensed',800))
es.buildSync({...client,entryPoints:['panel/panel.js'],outfile:'dist/panel/panel.js'})
fs.copyFileSync('panel/index.html','dist/panel/index.html')
fs.writeFileSync('dist/panel/panel.css',get('panel/panel.css')
 .replace('FONTBARLOW',font('barlow',600)).replace('FONTHEAVY',font('barlow-condensed',800)))
const licenses=['three','earcut','@fontsource/barlow','@fontsource/barlow-condensed','socket.io-client','engine.io-client','socket.io-parser','engine.io-parser'].flatMap(x=>{
 const f=['LICENSE','LICENSE.md','LICENSE.txt'].find(n=>fs.existsSync('node_modules/'+x+'/'+n))
 return f?[x+'\n'+get('node_modules/'+x+'/'+f)]:[]
}).concat(get('assets/people/LICENSE.md'),get('assets/people/MESHOPT-LICENSE.md'),get('assets/vehicles/CREDITS.md'),get('assets/birds/CREDITS.md')).join('\n')
const onlineCSS=css(['style.css','online/hud.css','online/activityNotices.css','online/status.css','online/bag.css','online/sales.css','salesIntro.css','online/wood.css','online/lobby.css','online/roster.css','meteo.css','online/duel.css','online/streaks.css','online/wardrobe.css','online/history.css','online/wallet.css','online/shop.css','online/progress.css','online/barVoice.css','kart.css','kartGarage.css'])+'\n'+get('online/queueInvites.css')+'\n'+get('online/personalInvite.css')
fs.writeFileSync(out+'licenses.txt',licenses)
fs.writeFileSync(out+'index.html',get('ui.html').replace('STYLES',()=>onlineCSS+'\n'+get('julesShop.css')+'\n'+get('bikeShop.css')+'\n'+get('pigShop.css')+'\n'+get('henShop.css')).replace('LOBBY_MARKUP',()=>get('online/lobby.html')))
const js=es.buildSync({...client,entryPoints:['solo/main.js'],legalComments:'inline',write:false}).outputFiles[0].text
const standalone=get('solo/ui.html')
 .replaceAll('robledo-royale.svg','data:image/svg+xml,'+encodeURIComponent(get('public/robledo-royale.svg')))
 .replace('robledo-royale-180.png','data:image/png;base64,'+fs.readFileSync('public/robledo-royale-180.png').toString('base64'))
 .replace('STYLES',()=>css(['style.css','meteo.css'])+'\n'+get('online/personalInvite.css')).replace('BUNDLE',()=>js.replace(/<\/script/gi,'<\\/script'))
const page=standalone+'\n<!--\n'+licenses.replaceAll('--','—')+'\n-->'
fs.writeFileSync(out+'individual-web.html',page)
// Conservar el HTML autónomo para jugar desde el disco sin servidor.
let offline=page
for(const url of Object.values(tracks))offline=offline.replace(url,()=>'data:audio/mpeg;base64,'+fs.readFileSync(out+url,'base64'))
fs.writeFileSync(out+'individual.html',offline)
