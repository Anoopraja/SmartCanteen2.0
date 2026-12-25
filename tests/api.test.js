import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {makeApp} from '../backend/server.js'

function client(base){let cookie='';return async(path,method='GET',body,headers={})=>{const r=await fetch(base+path,{method,headers:{...(cookie?{cookie}:{}),...(method==='GET'?{}:{'content-type':'application/json'}),...headers},...(method==='GET'?{}:{body:JSON.stringify(body??{})})});const c=r.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return {status:r.status,body:await r.json(),cookie:c}}}
async function listen(app){return await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))})}
test('real HTTP: authentication, secure pricing, tenant isolation, vendor workflow, availability and persistence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'smartcanteen-')),dbPath=join(dir,'test.db')
 const runtime=makeApp({dbPath});let server=await listen(runtime.app)
 try {
  const base='http://127.0.0.1:'+server.address().port+'/api',a=client(base),b=client(base),v=client(base),anon=client(base)
  assert.equal((await anon('/orders')).status,401)
  const menu=(await anon('/menu')).body.menu
  assert.ok(menu.length>=8); const item=menu[0]
  const signup=await a('/auth/register','POST',{name:'Student A',email:'a@test.invalid',password:'TestPassword123!',role:'vendor'})
  assert.equal(signup.status,200);assert.equal(signup.body.user.role,'student');assert.match(signup.cookie,/HttpOnly/i);assert.match(signup.cookie,/SameSite=Lax/i);assert.equal(signup.body.user.password,undefined)
  assert.equal((await b('/auth/register','POST',{name:'Student B',email:'b@test.invalid',password:'TestPassword123!'})).status,200)
  assert.equal((await v('/auth/login','POST',{email:'vendor@smartcanteen.test',password:'CanteenDemo123!'})).body.user.role,'vendor')
  assert.equal((await a('/vendor/orders')).status,403)
  assert.equal((await v('/orders','POST',{items:[{id:item.id,qty:1}]})).status,403)
  assert.equal((await a('/orders','POST',{items:[{id:item.id,qty:1}]},{origin:'https://evil.invalid'})).status,403)
  assert.equal((await a('/orders','POST',{items:[{id:item.id,qty:11}]})).status,400)
  const placed=await a('/orders','POST',{items:[{id:item.id,qty:2,price:1}],total:1,note:'Test only'})
  assert.equal(placed.status,201);assert.equal(placed.body.order.total,item.price*2);assert.equal(placed.body.order.pickupCode,undefined)
  const id=placed.body.order.id
  assert.equal((await b('/orders')).body.orders.length,0)
  assert.equal((await b('/orders/'+id+'/cancel','POST')).status,404)
  assert.equal((await a('/vendor/orders/'+id,'PATCH',{status:'preparing'})).status,403)
  assert.equal((await v('/vendor/orders/'+id,'PATCH',{status:'ready'})).status,409)
  assert.equal((await v('/vendor/orders/'+id,'PATCH',{status:'preparing'})).status,200)
  assert.equal((await a('/orders/'+id+'/cancel','POST')).status,409)
  assert.equal((await v('/vendor/orders/'+id,'PATCH',{status:'ready'})).status,200)
  const ready=(await a('/orders')).body.orders[0];assert.equal(ready.status,'ready');assert.match(ready.pickupCode,/^[0-9]{4}$/)
  assert.equal((await v('/vendor/orders')).body.orders[0].pickupCode,undefined)
  assert.equal((await v('/vendor/orders/'+id,'PATCH',{status:'collected',code:'0000'})).status,400)
  assert.equal((await v('/vendor/orders/'+id,'PATCH',{status:'collected',code:ready.pickupCode})).status,200)
  assert.equal((await a('/orders')).body.orders[0].status,'collected')
  const cancel=(await a('/orders','POST',{items:[{id:item.id,qty:1}]})).body.order.id
  assert.equal((await a('/orders/'+cancel+'/cancel','POST')).status,200)
  assert.equal((await v('/vendor/menu/'+item.id,'PATCH',{available:false})).status,200)
  assert.equal((await a('/orders','POST',{items:[{id:item.id,qty:1}]})).status,409)
  assert.equal((await v('/vendor/menu','POST',{name:'Test juice',category:'Drinks',price:20,minutes:3,emoji:'🧃'})).status,201)
  assert.equal((await a('/menu')).body.menu.some(m=>m.name==='Test juice'),true)
  assert.equal((await a('/auth/logout','POST')).status,200)
  assert.equal((await a('/auth/me')).status,401)
 }finally{await new Promise(r=>server.close(r));runtime.db.close()}
 try{
  const next=makeApp({dbPath}); server=await listen(next.app)
  try{const a=client('http://127.0.0.1:'+server.address().port+'/api');assert.equal((await a('/auth/login','POST',{email:'a@test.invalid',password:'TestPassword123!'})).status,200);const o=(await a('/orders')).body.orders;assert.ok(o.some(x=>x.status==='collected'));assert.ok(o.some(x=>x.status==='cancelled'))}
  finally{await new Promise(r=>server.close(r));next.db.close()}
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('hosted demo rejects real email domains and accepts test identities', async () => {
 const runtime=makeApp({dbPath:':memory:',demoMode:true})
 const server=await listen(runtime.app)
 try{
  const a=client('http://127.0.0.1:'+server.address().port+'/api')
  assert.equal((await a('/auth/register','POST',{name:'Real Email',email:'someone@example.com',password:'DemoTestPassword!'})).status,400)
  assert.equal((await a('/auth/register','POST',{name:'Synthetic',email:'student@college.test',password:'DemoTestPassword!'})).status,200)
 }finally{await new Promise(r=>server.close(r));runtime.db.close()}
})
