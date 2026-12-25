import express from 'express'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomInt,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import {mkdirSync,existsSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const safeUser=u=>({id:u.id,name:u.name,email:u.email,role:u.role})
const fail=(status,message)=>Object.assign(new Error(message),{status})
const passwordHash=(password,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(password,salt,64).toString('hex')
const verifyPassword=(password,hash)=>{const [salt,digest]=hash.split(':');return timingSafeEqual(Buffer.from(digest,'hex'),Buffer.from(passwordHash(password,salt).split(':')[1],'hex'))}
const digest=token=>createHash('sha256').update(token).digest('hex')
const cookieValue=req=>{const entry=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('sc_session='));return entry?.substring(11)||''}
const clean=(value,max=100)=>typeof value==='string'?value.trim().slice(0,max):''
const validEmail=email=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const now=()=>new Date().toISOString()
const sessionMs=7*24*60*60*1000
const menuSeed=[
 ['Veg Samosa','Snacks','Crispy golden pastry, spicy potato filling.',15,'🥟','#f5d79d',8],
 ['Masala Chai','Drinks','Ginger, cardamom and a splash of milk.',12,'☕','#e5b99b',5],
 ['Paneer Roll','Snacks','Soft wrap, paneer, onions and tangy chutney.',65,'🌯','#e9dca8',12],
 ['Veg Maggi','Meals','Hot noodles tossed with vegetables and masala.',45,'🍜','#f1d5a5',10],
 ['Aloo Paratha','Meals','Two stuffed parathas with curd and pickle.',55,'🫓','#efcda2',15],
 ['Cold Coffee','Drinks','Creamy chilled coffee, made fresh.',50,'🥤','#d7c6b5',7],
 ['Veg Thali','Meals','Rice, dal, sabzi, roti and salad.',85,'🍛','#d9e7bc',20],
 ['Chocolate Sandwich','Snacks','Toasted bread with rich chocolate spread.',40,'🥪','#e7c9a5',10]
]

export function makeApp({dbPath=process.env.DB_PATH||resolve(root,'data/canteen.db'),vendorEmail=process.env.VENDOR_EMAIL||'vendor@smartcanteen.test',vendorPassword=process.env.VENDOR_PASSWORD||'CanteenDemo123!',production=process.env.NODE_ENV==='production'}={}){
 if(production&&(!process.env.VENDOR_EMAIL||!process.env.VENDOR_PASSWORD||vendorPassword==='CanteenDemo123!'))throw new Error('Set VENDOR_EMAIL and a unique VENDOR_PASSWORD before production startup')
 if(dbPath!==':memory:')mkdirSync(dirname(dbPath),{recursive:true})
 const db=new DatabaseSync(dbPath)
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('student','vendor')));
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS menu(id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>0),emoji TEXT NOT NULL,color TEXT NOT NULL,minutes INTEGER NOT NULL,available INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),status TEXT NOT NULL CHECK(status IN ('placed','preparing','ready','collected','cancelled')),items TEXT NOT NULL,total INTEGER NOT NULL,code TEXT NOT NULL,created TEXT NOT NULL,updated TEXT NOT NULL,eta INTEGER NOT NULL,note TEXT NOT NULL DEFAULT '');
 CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id,created);
 CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status,created);`)
 if(!db.prepare("SELECT id FROM users WHERE role='vendor'").get())db.prepare('INSERT INTO users VALUES(?,?,?,?,?)').run(randomUUID(),'Canteen Manager',vendorEmail.trim().toLowerCase(),passwordHash(vendorPassword),'vendor')
 if(!db.prepare('SELECT COUNT(*) n FROM menu').get().n){const seed=db.prepare('INSERT INTO menu VALUES(?,?,?,?,?,?,?,?,?)');for(const [name,category,description,price,emoji,color,minutes] of menuSeed)seed.run(randomUUID(),name,category,description,price,emoji,color,minutes,1)}
 const app=express();app.disable('x-powered-by');app.use(express.json({limit:'24kb'}))
 app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff')
  if(!['GET','HEAD','OPTIONS'].includes(req.method)){
   const origin=req.headers.origin
   if(origin){const allowed=new Set((process.env.ALLOWED_ORIGINS||'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4000,http://localhost:4000').split(',').map(s=>s.trim()));if(!allowed.has(origin))return next(fail(403,'Origin not allowed'))}
   if(req.headers['sec-fetch-site']==='cross-site')return next(fail(403,'Cross-site request blocked'))
   if(!req.is('application/json'))return next(fail(415,'Send JSON'))
  }
  next()
 })
 const rate=new Map()
 function loginLimit(req,res,next){const key=req.ip;const t=Date.now();for(const [k,v] of rate){if(v.until<=t)rate.delete(k)}let v=rate.get(key);if(!v){v={n:0,until:t+15*60*1000};rate.set(key,v)}if(++v.n>20)return next(fail(429,'Too many attempts. Try again in 15 minutes.'));next()}
 function session(req,res,user){
  const token=randomBytes(32).toString('hex')
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
  const prior=cookieValue(req);if(prior)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(prior))
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),user.id,Date.now()+sessionMs)
  res.cookie('sc_session',token,{httpOnly:true,sameSite:'lax',secure:production,maxAge:sessionMs,path:'/'})
  res.json({user:safeUser(user)})
 }
 function requireUser(req,res,next){const token=cookieValue(req);if(!token||token.length!==64)return next(fail(401,'Sign in first.'))
  const user=db.prepare('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>?').get(digest(token),Date.now())
  if(!user)return next(fail(401,'Session expired. Sign in again.'));req.user=user;next()
 }
 const role=type=>(req,res,next)=>req.user.role===type?next():next(fail(403,'Not allowed'))
 const menuRows=()=>db.prepare('SELECT * FROM menu ORDER BY rowid').all().map(m=>({...m,available:!!m.available}))
 const orderView=(o,vendor=false)=>({id:o.id,status:o.status,items:JSON.parse(o.items),total:o.total,created:o.created,updated:o.updated,eta:o.eta,note:o.note,customer:o.customer,...(!vendor&&o.status==='ready'?{pickupCode:o.code}:{})})
 app.get('/api/health',(req,res)=>res.json({ok:true}))
 app.get('/api/menu',(req,res)=>res.json({menu:menuRows()}))
 app.post('/api/auth/register',loginLimit,(req,res)=>{
  const name=clean(req.body?.name,60),email=clean(req.body?.email,180).toLowerCase(),password=req.body?.password
  if(name.length<2||!validEmail(email)||typeof password!=='string'||password.length<8||password.length>128)throw fail(400,'Enter a name, valid email and password of 8–128 characters.')
  if(db.prepare('SELECT id FROM users WHERE email=?').get(email))throw fail(409,'Email already registered.')
  const user={id:randomUUID(),name,email,role:'student'}
  db.prepare('INSERT INTO users VALUES(?,?,?,?,?)').run(user.id,name,email,passwordHash(password),'student')
  session(req,res,user)
 })
 app.post('/api/auth/login',loginLimit,(req,res)=>{
  const email=clean(req.body?.email,180).toLowerCase(),pass=req.body?.password
  if(typeof pass!=='string'||pass.length>128)throw fail(400,'Enter email and password.')
  const user=db.prepare('SELECT * FROM users WHERE email=?').get(email)
  if(!user||!verifyPassword(pass,user.password))throw fail(401,'Incorrect email or password.')
  session(req,res,user)
 })
 app.get('/api/auth/me',requireUser,(req,res)=>res.json({user:safeUser(req.user)}))
 app.post('/api/auth/logout',(req,res)=>{const token=cookieValue(req);if(token)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token));res.clearCookie('sc_session',{path:'/',httpOnly:true,secure:production,sameSite:'lax'});res.json({ok:true})})
 app.get('/api/orders',requireUser,role('student'),(req,res)=>res.json({orders:db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created DESC').all(req.user.id).map(o=>orderView(o))}))
 app.post('/api/orders',requireUser,role('student'),(req,res)=>{
  const incoming=req.body?.items
  if(!Array.isArray(incoming)||!incoming.length||incoming.length>30)throw fail(400,'Select at least one menu item.')
  const quantities=new Map()
  for(const item of incoming){if(!item||typeof item.id!=='string'||!Number.isInteger(item.qty)||item.qty<1||item.qty>10)throw fail(400,'Invalid quantity.');quantities.set(item.id,(quantities.get(item.id)||0)+item.qty)}
  if([...quantities.values()].some(q=>q>10)||[...quantities.values()].reduce((a,b)=>a+b,0)>30)throw fail(400,'Order limit exceeded.')
  const active=db.prepare("SELECT COUNT(*) n FROM orders WHERE user_id=? AND status IN ('placed','preparing','ready')").get(req.user.id).n
  if(active>=3)throw fail(409,'Collect or cancel an active order first.')
  const items=[];let total=0,eta=0
  for(const [id,qty] of quantities){const m=db.prepare('SELECT * FROM menu WHERE id=?').get(id);if(!m||!m.available)throw fail(409,'An item is no longer available. Refresh the menu.');total+=m.price*qty;eta=Math.max(eta,m.minutes);items.push({id,name:m.name,price:m.price,qty,emoji:m.emoji})}
  const order={id:randomUUID(),user_id:req.user.id,status:'placed',items:JSON.stringify(items),total,code:String(randomInt(1000,10000)),created:now(),updated:now(),eta:Math.min(60,eta+3),note:clean(req.body?.note,200)}
  db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?)').run(order.id,order.user_id,order.status,order.items,total,order.code,order.created,order.updated,order.eta,order.note)
  res.status(201).json({order:orderView(order)})
 })
 app.post('/api/orders/:id/cancel',requireUser,role('student'),(req,res)=>{
  const o=db.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').get(req.params.id,req.user.id)
  if(!o)throw fail(404,'Order not found.')
  if(o.status!=='placed')throw fail(409,'Only unaccepted orders can be cancelled.')
  db.prepare("UPDATE orders SET status='cancelled',updated=? WHERE id=?").run(now(),o.id);res.json({ok:true})
 })
 app.get('/api/vendor/orders',requireUser,role('vendor'),(req,res)=>res.json({orders:db.prepare('SELECT o.*,u.name customer FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created DESC LIMIT 500').all().map(o=>orderView(o,true))}))
 app.patch('/api/vendor/orders/:id',requireUser,role('vendor'),(req,res)=>{
  const o=db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);if(!o)throw fail(404,'Order not found.')
  const status=req.body?.status,transitions={placed:['preparing','cancelled'],preparing:['ready','cancelled'],ready:['collected'],collected:[],cancelled:[]}
  if(!transitions[o.status].includes(status))throw fail(409,'That status change is not allowed.')
  if(status==='collected'&&String(req.body?.code||'')!==o.code)throw fail(400,'Incorrect pickup code.')
  db.prepare('UPDATE orders SET status=?,updated=? WHERE id=?').run(status,now(),o.id);res.json({ok:true})
 })
 app.patch('/api/vendor/menu/:id',requireUser,role('vendor'),(req,res)=>{
  const m=db.prepare('SELECT * FROM menu WHERE id=?').get(req.params.id);if(!m)throw fail(404,'Menu item not found.')
  if(typeof req.body?.available!=='boolean')throw fail(400,'Availability must be true or false.')
  db.prepare('UPDATE menu SET available=? WHERE id=?').run(+req.body.available,m.id);res.json({ok:true})
 })
 app.post('/api/vendor/menu',requireUser,role('vendor'),(req,res)=>{
  const b=req.body||{},name=clean(b.name,60),category=clean(b.category,30),description=clean(b.description,160),price=b.price,minutes=b.minutes,emoji=clean(b.emoji,8)||'🍴'
  if(!name||!['Meals','Snacks','Drinks'].includes(category)||!Number.isInteger(price)||price<1||price>10000||!Number.isInteger(minutes)||minutes<1||minutes>60)throw fail(400,'Enter name, category, rupee price and prep time (1–60).')
  db.prepare('INSERT INTO menu VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(),name,category,description,price,emoji,'#e5dbc3',minutes,1);res.status(201).json({ok:true})
 })
 app.use('/api',(req,res)=>res.status(404).json({message:'Route not found.'}))
 const dist=resolve(root,'frontend/dist')
 if(existsSync(dist)){app.use(express.static(dist));app.get(/.*/,(req,res)=>res.sendFile(resolve(dist,'index.html')))}
 app.use((err,req,res,next)=>{if(err.status>=400&&err.status<500)return res.status(err.status).json({message:err.message});console.error('Server request failed:',err.message);res.status(500).json({message:'Unexpected server error.'})})
 return {app,db}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(existsSync(resolve(root,'.env')))process.loadEnvFile(resolve(root,'.env'));const {app}=makeApp();const port=Number(process.env.PORT||4000);app.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('SmartCanteen API: http://127.0.0.1:'+port))}
