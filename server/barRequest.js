import {barMenu} from '../shared/barMenu.js'

const barToken=/^(?:[0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i
export function validBarOrder(item,token){
 return typeof item==='string'&&Object.hasOwn(barMenu,item)&&typeof token==='string'&&barToken.test(token)
}
