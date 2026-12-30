import {OFFERS,STORES} from '../shared/store.js'
import {farmOffers,feedOffer} from '../shared/farmStock.js'
import {tackleOffers} from '../shared/tackle.js'
import {baitOffers} from '../shared/huntBait.js'
import {ITEMS} from '../shared/catalog.js'
import {speciesName} from '../shared/hunting.js'
import {barMenu} from '../shared/barMenu.js'
import {boardDrinks} from '../shared/boardTable.js'

const stock=new Map([...OFFERS,...farmOffers,feedOffer,...tackleOffers,...baitOffers].map(o=>[o.id,o]))
const menu=new Map(Object.entries({...barMenu,...boardDrinks}))
const parts={whole:'Pieza de caza',hide:'Piel de caza',meat:'Carne de caza',trophy:'Trofeo de caza',small:'Caza menor'}
const quantity=(name,count)=>Number.isSafeInteger(count)&&count>1?name+' × '+count:name

// Los recibos antiguos de pesca y caza solo identificaban la pieza o el
// lote. Si falta la oferta original no se puede deducir la especie.
function article(id,offer){
 if(id==='henEggs')return 'Huevo de corral'
 if(offer?.group==='seeds')return 'Semillas de '+offer.name.toLowerCase()
 if(offer?.name)return offer.name
 if(id==='crayfish')return ITEMS.crayfish.name
 if(typeof id==='string'&&id.startsWith('fish-'))return 'Pescado'
 if(typeof id==='string'&&id.startsWith('hunt-')){
  const part=id.split('-').at(-1)
  return Object.hasOwn(parts,part)?parts[part]:'Caza'
 }
}

export function shopLabel(receipt,offer=stock.get(receipt.id)){
 if(receipt.fine){
  const name=speciesName(receipt)
  return 'Multa por caza furtiva'+(typeof name==='string'?' · '+name:'')
 }
 const {id,shop,sell=receipt.delta>0,coto}=receipt
 const place=shop==='hunter'?'Cazador':Object.hasOwn(STORES,shop)?STORES[shop].name:'Tienda'
 const action=sell?'Venta':'Compra'
 const name=article(id,offer)
 const count=receipt.count??(sell?offer?.sellCount:offer?.count)
 return place+' · '+action+(name?' · '+quantity(name,count):'')+(coto?.fee?' · Coto descontado':'')
}

export function barLabel(receipt){
 const {item}=receipt
 const name=menu.get(item)?.name??'Consumición'
 return 'Bar Nuevo · '+quantity(name,receipt.quantity)
}
