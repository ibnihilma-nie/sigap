'use strict'
const {createHash,timingSafeEqual}=require('node:crypto')
const {check,access}=require('./store')
function settings(env=process.env){
  check(env.SIGAP_QRIS_ENABLED==='true' && env.MIDTRANS_SERVER_KEY && ['sandbox','production'].includes(env.MIDTRANS_MODE),'Pembayaran QRIS belum tersedia.',503)
  return {key:env.MIDTRANS_SERVER_KEY,base:env.MIDTRANS_MODE==='production'?'https://api.midtrans.com':'https://api.sandbox.midtrans.com',sandbox:env.MIDTRANS_MODE==='sandbox'}
}
async function request(config,path,body,transport=fetch){
  const response=await transport(config.base+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(config.key+':').toString('base64'),'Content-Type':'application/json',Accept:'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000),redirect:'error'})
  const data=await response.json()
  if(!body&&String(data.status_code)==='404')return null
  check(response.ok && !['400','401','402','403','406','410','500'].includes(String(data.status_code)),'Penyedia pembayaran belum dapat memproses permintaan.',503)
  return data
}
function money(value){return typeof value==='string'&&/^\d+(?:\.00)?$/.test(value)?Number(value):NaN}
function verifyRecord(order,data){
  check(data && data.order_id===order.id && data.payment_type==='qris' && money(data.gross_amount)===Number(order.amount) && typeof data.transaction_id==='string' && data.transaction_id.length<=100 && (!order.provider_id||data.transaction_id===order.provider_id),'Data transaksi tidak cocok.',409)
}
function signature(body,key){
  if(!['order_id','status_code','gross_amount','signature_key'].every(k=>typeof body[k]==='string')||!/^[a-f0-9]{128}$/i.test(body.signature_key))return false
  const actual=createHash('sha512').update(body.order_id+body.status_code+body.gross_amount+key).digest()
  return timingSafeEqual(actual,Buffer.from(body.signature_key,'hex'))
}
async function reconcile(store,order,data,config){
  verifyRecord(order,data)
  check(order.mode===(config.sandbox?'sandbox':'production'),'Mode transaksi tidak cocok.',409)
  if(order.material)await require('./phase2').lock(store,'seminar:'+order.material)
  let state=({settlement:'paid',expire:'expired',deny:'failed',cancel:'cancelled',refund:'refunded',partial_refund:'review',pending:'pending'})[data.transaction_status]
  check(state,'Status penyedia belum didukung.',409)
  if(state==='paid'){
    check(data.fraud_status===undefined||data.fraud_status==='accept','Transaksi perlu pemeriksaan.',409)
    // Sandbox never grants production entitlements. Expired or revoked purchases are reviewed, not silently granted.
    if(config.sandbox)state='sandbox_paid'
    else if(!order.material&&!await require('./phase2').verifiedLink(store,order.student,order.payer))state='review'
    else if(order.state==='pending' && Date.now()>Number(order.expires))state='review'
  }
  if(['refunded','cancelled','failed','expired','review'].includes(order.state)&&state==='paid')state='review'
  if(order.state==='paid'&&state==='pending')state='paid'
  if(['cancelled','failed','expired','review','sandbox_paid'].includes(order.state)&&state==='pending')state=order.state
  if(order.state==='refunded')state='refunded'
  await store.run('UPDATE individual_orders SET state=?,provider_id=? WHERE id=?',state,data.transaction_id,order.id)
  if(state==='paid'){
    if(order.material){
      const event=await store.get("SELECT m.id,i.capacity FROM materials m JOIN seminar_inventory i ON i.material=m.id WHERE m.id=? AND m.hidden=0 AND m.seminar>=?",order.material,require('./store').day())
      const used=await store.get('SELECT COUNT(*) AS count FROM enrollments WHERE material=?',order.material)
      const already=await store.get('SELECT owner FROM enrollments WHERE material=? AND owner=?',order.material,order.payer)
      if(!already&&(!event||Number(used.count)>=event.capacity)){
        await store.run("UPDATE individual_orders SET state='review' WHERE id=?",order.id)
        return {id:order.id,state:'review'}
      }
      await store.run('INSERT INTO enrollments VALUES(?,?) ON CONFLICT DO NOTHING',order.material,order.payer)
      await store.run('INSERT INTO seminar_tickets VALUES(?,?,?) ON CONFLICT(material,owner) DO NOTHING',order.material,order.payer,require('./store').code(16))
      return {id:order.id,state,ticket:(await store.get('SELECT ticket FROM seminar_tickets WHERE material=? AND owner=?',order.material,order.payer)).ticket}
    }
    const days=require('./phase2').periods[order.product]
    check(days)
    await store.run('INSERT INTO entitlements VALUES(?,?,?,?) ON CONFLICT(order_id) DO NOTHING',order.id,order.student,order.product,Date.now()+days*86400000)
  } else if(state!=='pending'){
    await store.run('DELETE FROM entitlements WHERE order_id=?',order.id)
    if(order.material&&order.state==='paid'){
      await store.run('DELETE FROM seminar_tickets WHERE material=? AND owner=?',order.material,order.payer)
      await store.run('DELETE FROM enrollments WHERE material=? AND owner=?',order.material,order.payer)
    }
  }
  return {id:order.id,state}
}
async function checkout(store,u,b){
  access(u.role==='keluarga')
  const config=settings()
  const order=await store.get('SELECT * FROM individual_orders WHERE id=? AND payer=?',String(b.id||''),u.id)
  access(order)
  await require('./phase2').lock(store,'order:'+order.id)
  const current=await store.get('SELECT * FROM individual_orders WHERE id=?',order.id)
  check(current.mode===(config.sandbox?'sandbox':'production'),'Mode pembayaran berubah.',409)
  if(!current.material)access(await require('./phase2').verifiedLink(store,current.student,u.id))
  let result=await request(config,'/v2/'+encodeURIComponent(current.id)+'/status')
  if(!result){
    if(current.material){
      const event=await store.get('SELECT id FROM materials WHERE id=? AND hidden=0 AND seminar>=?',current.material,require('./store').day())
      check(event,'Seminar tidak tersedia.',409)
    }
    check(current.state==='pending' && current.expires>Date.now() && !current.provider_id,'Pesanan tidak dapat dibayar.',409)
    result=await request(config,'/v2/charge',{payment_type:'qris',transaction_details:{order_id:current.id,gross_amount:current.amount},custom_expiry:{expiry_duration:Math.max(1,Math.floor((current.expires-Date.now())/60000)),unit:'minute'}})
  }
  const status=await reconcile(store,current,result,config)
  // Render only a QR returned by the selected official provider; never accept a client URL.
  const qr=result.actions?.find(a=>a.name==='generate-qr-code-v2'||a.name==='generate-qr-code')
  let qrUrl=null
  if(qr?.url&&status.state==='pending'&&Number(current.expires)>Date.now()){
    const url=new URL(qr.url)
    if(url.origin===config.base && !url.username && !url.password)qrUrl=url.href
  }
  return {...status,qrUrl,sandbox:config.sandbox}
}
async function webhook(store,b,config=settings(),transport=fetch){
  check(signature(b,config.key),'Notifikasi tidak valid.',403)
  await require('./phase2').lock(store,'order:'+b.order_id)
  const order=await store.get('SELECT * FROM individual_orders WHERE id=?',b.order_id)
  check(order,'Pesanan tidak dikenal.',404)
  check(money(b.gross_amount)===Number(order.amount),'Nominal tidak cocok.',409)
  const status=await request(config,'/v2/'+encodeURIComponent(order.id)+'/status',undefined,transport)
  return reconcile(store,order,status,config)
}
module.exports={settings,signature,verifyRecord,reconcile,checkout,webhook}
