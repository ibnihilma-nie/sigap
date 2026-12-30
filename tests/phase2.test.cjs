'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {openStore}=require('../server/store')
const {api}=require('../server/api')
const {webhook,signature,settings}=require('../server/qris')
const {individualPremium}=require('../server/phase2')
// Isolated ephemeral database, synthetic identities and stubbed payment transport ONLY.
test('Verified gateway settlement, replay, wrong amount, sandbox, refund and revocation',async t=>{
  const db=await openStore(':memory:')
  t.after(()=>db.close())
  const config={key:'test-only',base:'https://api.sandbox.midtrans.com',sandbox:false}
  const order={id:'TEST-ORDER',amount:20000}
  const body={order_id:order.id,status_code:'200',gross_amount:'20000.00'}
  body.signature_key=createHash('sha512').update(body.order_id+body.status_code+body.gross_amount+config.key).digest('hex')
  const response={...body,payment_type:'qris',transaction_id:'TEST-TXN',transaction_status:'settlement',fraud_status:'accept'}
  const transport=async()=>Response.json(response)
  assert.equal(signature(body,config.key),true)
  assert.equal(signature({...body,gross_amount:'1'},config.key),false)
  assert.throws(()=>settings({}),{status:503})
  await db.transaction(async s=>{
    await s.run("INSERT INTO users(id,login,name,role) VALUES(1,'a','Student','siswa'),(2,'b','Guardian','keluarga')")
    await s.run("INSERT INTO guardian_links(student,guardian,state) VALUES(1,2,'verified')")
    await s.run("INSERT INTO individual_orders(id,payer,student,product,amount,state,created,expires) VALUES(?,2,1,'chat',20000,'pending',?,?)",order.id,Date.now(),Date.now()+900000)
    await assert.rejects(webhook(s,{...body,signature_key:'a'.repeat(128)},config,transport),{status:403})
    await assert.rejects(webhook(s,body,config,async()=>Response.json({...response,gross_amount:'1.00'})),{status:409})
    await s.run("UPDATE individual_orders SET mode='sandbox' WHERE id=?",order.id)
    await webhook(s,body,{...config,sandbox:true},transport)
    const u={id:1,role:'siswa'}
    assert.equal(await individualPremium(s,u),false)
    // Reset fixture to simulate a separate production order (not a real payment).
    await s.run("UPDATE individual_orders SET state='pending',mode='production' WHERE id=?",order.id)
    await webhook(s,body,config,transport)
    const grant=await s.get('SELECT * FROM entitlements WHERE order_id=?',order.id)
    assert.equal(await individualPremium(s,u),true)
    await webhook(s,body,config,transport)
    assert.equal((await s.get('SELECT * FROM entitlements WHERE order_id=?',order.id)).expires,grant.expires)
    await s.run("UPDATE guardian_links SET state='revoked' WHERE student=1 AND guardian=2")
    assert.equal(await individualPremium(s,u),false)
    await webhook(s,body,config,async()=>Response.json({...response,transaction_status:'refund'}))
    assert.equal((await s.get('SELECT state FROM individual_orders WHERE id=?',order.id)).state,'refunded')
    assert.equal(await s.get('SELECT * FROM entitlements WHERE order_id=?',order.id),undefined)
  })
})

test('Paid seminar holds prevent overbooking; no tickets until verified settlement; refund frees seat',async t=>{
  const db=await openStore(':memory:')
  t.after(()=>db.close())
  const old={enabled:process.env.SIGAP_QRIS_ENABLED,key:process.env.MIDTRANS_SERVER_KEY,mode:process.env.MIDTRANS_MODE}
  process.env.SIGAP_QRIS_ENABLED='true';process.env.MIDTRANS_SERVER_KEY='test-only';process.env.MIDTRANS_MODE='production'
  t.after(()=>{for(const [key,v] of [['SIGAP_QRIS_ENABLED',old.enabled],['MIDTRANS_SERVER_KEY',old.key],['MIDTRANS_MODE',old.mode]])if(v===undefined)delete process.env[key];else process.env[key]=v})
  const config={key:'test-only',base:'https://api.midtrans.com',sandbox:false}
  const call=(s,op,b,u)=>api(s,op,b,u)
  const admin={id:1,role:'admin'}, a={id:2,role:'keluarga'}, b={id:3,role:'keluarga'}
  await db.transaction(async s=>{
    await s.run("INSERT INTO users(id,login,name,role) VALUES(1,'a','Admin','admin'),(2,'b','Parent 1','keluarga'),(3,'c','Parent 2','keluarga')")
    const event=await call(s,'paid-seminar-create',{date:require('../server/store').day(1),title:'Test only',body:'Test only',category:'Test only',capacity:1},admin)
    const order=await call(s,'seminar-order',event,a)
    assert.equal((await call(s,'seminar-order',event,a)).id,order.id)
    await assert.rejects(call(s,'seminar-order',event,b),{status:409})
    assert.equal(await s.get('SELECT * FROM seminar_tickets'),undefined)
    const notice={order_id:order.id,status_code:'200',gross_amount:order.amount+'.00'}
    notice.signature_key=createHash('sha512').update(notice.order_id+notice.status_code+notice.gross_amount+config.key).digest('hex')
    const details={...notice,payment_type:'qris',transaction_id:'TEST-PAID-SEMINAR',transaction_status:'settlement'}
    const ticket=await webhook(s,notice,config,async()=>Response.json(details))
    assert.ok(ticket.ticket)
    assert.equal((await webhook(s,notice,config,async()=>Response.json(details))).ticket,ticket.ticket)
    await assert.rejects(call(s,'seminar-order',event,b),{status:409})
    await webhook(s,notice,config,async()=>Response.json({...details,transaction_status:'refund'}))
    assert.equal(await s.get('SELECT * FROM seminar_tickets'),undefined)
    assert.ok((await call(s,'seminar-order',event,b)).id)
  })
})

test('Free chat persistence quota cannot be bypassed using client safety flag',async t=>{
  const db=await openStore(':memory:')
  t.after(()=>db.close())
  const old=process.env.SIGAP_FREE_CHAT_DAILY
  process.env.SIGAP_FREE_CHAT_DAILY='1'
  t.after(()=>{if(old===undefined)delete process.env.SIGAP_FREE_CHAT_DAILY;else process.env.SIGAP_FREE_CHAT_DAILY=old})
  const u={id:1,role:'siswa'}
  await db.transaction(s=>s.run("INSERT INTO users(id,login,name,role) VALUES(1,'test','Student','siswa')"))
  const body={chats:[['uji','10:00',true]],step:'start',safe:false}
  const thread=await db.transaction(s=>api(s,'chat',body,u))
  await assert.rejects(db.transaction(s=>api(s,'chat',{...body,...thread,safe:true},u)),{status:429})
})
