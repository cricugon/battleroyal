import test from 'node:test'
import assert from 'node:assert/strict'
import {detectDevice} from '../server/device.js'
import {touchDevice} from '../touchDevice.js'

test('Chrome de tablet en modo escritorio comparte el criterio de los controles con el listado',()=>{
 const ua='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
 const headers={'user-agent':ua,'sec-ch-ua-platform':'"Linux"','sec-ch-ua-mobile':'?0'}
 const browser={navigator:{userAgent:ua,platform:'Linux x86_64',maxTouchPoints:5},matchMedia:()=>({matches:false})}
 const icon=()=>detectDevice(headers,{touchDevice:touchDevice(browser)})
 assert.equal(icon(),'mobile')
 browser.navigator.maxTouchPoints=0
 assert.equal(icon(),'pc')
 browser.matchMedia=()=>({matches:true})
 assert.equal(icon(),'mobile')
 assert.equal(detectDevice(headers,{touchDevice:'true'}),'pc')
 browser.matchMedia=()=>({matches:false})
 Object.assign(browser.navigator,{platform:'Win32',maxTouchPoints:10})
 assert.equal(icon(),'pc')
})

test('El listado reconoce teléfonos y tabletas aunque pidan la versión de escritorio',()=>{
 for(const ua of [
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Android 14; Tablet; rv:130.0) Gecko/130.0 Firefox/130.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (iPad; CPU OS 16_1 like Mac OS X) AppleWebKit/605.1.15',
  'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
 ])assert.equal(detectDevice({'user-agent':ua,'sec-ch-ua-mobile':'?0'}),'mobile')
 assert.equal(detectDevice({'sec-ch-ua-mobile':'?1'}),'mobile')
 assert.equal(detectDevice({'sec-ch-ua-mobile':'?0','sec-ch-ua-platform':'"Android"'}),'mobile')
})

test('El mismo navegador de escritorio distingue un iPad táctil de un Mac',()=>{
 const headers={'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15'}
 assert.equal(detectDevice(headers,{macTouch:true}),'mobile')
 assert.equal(detectDevice(headers,{macTouch:false}),'pc')
 assert.equal(detectDevice(headers,{macTouch:'true'}),'pc')
 assert.equal(detectDevice(headers),'pc')
})

test('Los navegadores de PC y los portátiles táctiles conservan su icono',()=>{
 for(const ua of [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Touch) AppleWebKit/537.36 Chrome/132.0 Safari/537.36 Edg/132.0',
  'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0',
  'Mozilla/5.0 (X11; CrOS x86_64 15886.0.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
 ])assert.equal(detectDevice({'user-agent':ua},{macTouch:true}),'pc')
 assert.equal(detectDevice({},null),'pc')
 assert.equal(detectDevice(undefined,{macTouch:true}),'pc')
})
