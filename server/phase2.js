'use strict'
const { randomBytes, createHash } = require('node:crypto')
const areas = ['Jakarta Selatan','Jakarta Timur','Jakarta Barat','Jakarta Utara','Jakarta Pusat','Kota Tangerang Selatan','Kota Tangerang','Kabupaten Tangerang','Kota Depok','Kota Bogor','Kabupaten Bogor','Kota Bekasi','Kabupaten Bekasi','Kabupaten Kepulauan Seribu']
const source = 'https://referensi.data.kemendikdasmen.go.id/satpen/cari'
const norm = s => String(s || '').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
const token = () => randomBytes(20).toString('hex')
const hash = s => createHash('sha256').update(s).digest('hex')
const schema = [
  'CREATE TABLE IF NOT EXISTS school_reference (npsn TEXT PRIMARY KEY,name TEXT NOT NULL,city TEXT NOT NULL,level TEXT NOT NULL,source TEXT NOT NULL,reviewer INTEGER NOT NULL,reviewed BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS guardian_links (student INTEGER NOT NULL REFERENCES users(id),guardian INTEGER NOT NULL REFERENCES users(id),state TEXT NOT NULL,reviewer INTEGER,consented BIGINT,PRIMARY KEY(student,guardian))',
  'CREATE TABLE IF NOT EXISTS guardian_invites (token TEXT PRIMARY KEY,student INTEGER NOT NULL REFERENCES users(id),expires BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS seminar_inventory (material TEXT PRIMARY KEY REFERENCES materials(id),capacity INTEGER NOT NULL,category TEXT NOT NULL, price INTEGER NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS seminar_tickets (material TEXT NOT NULL REFERENCES materials(id),owner INTEGER NOT NULL REFERENCES users(id),ticket TEXT NOT NULL UNIQUE,PRIMARY KEY(material,owner))',
  'CREATE TABLE IF NOT EXISTS individual_orders (id TEXT PRIMARY KEY,payer INTEGER NOT NULL REFERENCES users(id),student INTEGER NOT NULL REFERENCES users(id),product TEXT NOT NULL,amount INTEGER NOT NULL,state TEXT NOT NULL,created BIGINT NOT NULL,expires BIGINT NOT NULL,provider_id TEXT UNIQUE, material TEXT REFERENCES materials(id), mode TEXT NOT NULL DEFAULT \'production\')',
  'CREATE TABLE IF NOT EXISTS entitlements (order_id TEXT PRIMARY KEY REFERENCES individual_orders(id),student INTEGER NOT NULL REFERENCES users(id),product TEXT NOT NULL,expires BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS chat_usage (owner INTEGER NOT NULL REFERENCES users(id),period TEXT NOT NULL,hits INTEGER NOT NULL,PRIMARY KEY(owner,period))'
]
const tables = schema.map(s=>s.split(' ')[5])
async function initialize(run, postgres=false) {
  for (const sql of schema) await run(sql)
  if(postgres) for(const table of tables) {
    await run('ALTER TABLE '+table+' ENABLE ROW LEVEL SECURITY')
    await run('REVOKE ALL ON '+table+' FROM PUBLIC, anon, authenticated, service_role')
  }
}
const productDefaults = {mapping:35000,chat:20000,package:149000,parent_seminar:25000,psychologist:200000}
const periods = {mapping:180,chat:30,package:180}
function price(product) {
  const value = Number(process.env['SIGAP_PRICE_'+product.toUpperCase()] || productDefaults[product])
  if (!Number.isSafeInteger(value)||value<=0) throw new Error('Invalid product price')
  return value
}
async function verifiedLink(store, student, guardian) {
  return store.get("SELECT l.student FROM guardian_links l JOIN users s ON s.id=l.student JOIN users g ON g.id=l.guardian WHERE l.student=? AND l.guardian=? AND l.state='verified' AND s.active=1 AND g.active=1",student,guardian)
}
async function individualPremium(store,u,product='chat') {
  if(u.role!=='siswa')return false
  return !!(await store.get("SELECT e.order_id FROM entitlements e JOIN individual_orders o ON o.id=e.order_id JOIN guardian_links l ON l.student=e.student AND l.guardian=o.payer JOIN users g ON g.id=l.guardian WHERE e.student=? AND (e.product=? OR e.product='package') AND e.expires>? AND o.state='paid' AND l.state='verified' AND g.active=1",u.id,product,Date.now()))
}
async function matchSchool(store,s) {
  const row=await store.get('SELECT * FROM school_reference WHERE npsn=?',s.npsn||'')
  return row && norm(row.name)===norm(s.name) && row.city===s.city && Date.now()-Number(row.reviewed)<365*86400000
}
async function lock(store, key) {if(store.postgres)await store.get('SELECT pg_advisory_xact_lock(3,hashtext(?))',key)}
async function phase2(store,op,b,u) {
  const {check,access,str,oneOf,date,day,code}=require('./store')
  const {get,run,all}=store
  const admin=()=>access(u?.role==='admin')
  const student=()=>access(u?.role==='siswa')
  const guardian=()=>access(u?.role==='keluarga')
  switch(op) {
    case 'school-reference': {
      admin()
      // Only a human-reviewed, publicly accessible official record is accepted.
      const npsn=str(b.npsn,12).toUpperCase()
      check(/^[A-Z0-9]{8}$/.test(npsn),'NPSN harus 8 karakter.')
      check(b.confirm===true && b.source===source,'Periksa catatan resmi sebelum mengimpor.')
      await run('INSERT INTO school_reference VALUES(?,?,?,?,?,?,?) ON CONFLICT(npsn) DO UPDATE SET name=excluded.name,city=excluded.city,level=excluded.level,source=excluded.source,reviewer=excluded.reviewer,reviewed=excluded.reviewed',npsn,str(b.name,100),oneOf(b.city,areas),oneOf(b.level,['SMP','MTs']),source,u.id,Date.now())
      return {}
    }
    case 'guardian-invite': {
      student()
      const invite=token()
      await run('DELETE FROM guardian_invites WHERE student=? OR expires<=?',u.id,Date.now())
      await run('INSERT INTO guardian_invites VALUES(?,?,?)',hash(invite),u.id,Date.now()+600000)
      return {invite}
    }
    case 'guardian-claim': {
      guardian()
      const row=await get('DELETE FROM guardian_invites WHERE token=? AND expires>? RETURNING student',hash(str(b.invite,40)),Date.now())
      check(row,'Kode telah kedaluwarsa atau tidak berlaku.')
      await lock(store,'guardian:'+row.student)
      await run("INSERT INTO guardian_links(student,guardian,state) VALUES(?,?,'pending') ON CONFLICT(student,guardian) DO UPDATE SET state='pending',reviewer=NULL,consented=NULL WHERE guardian_links.state='revoked'",row.student,u.id)
      return {}
    }
    case 'guardian-consent': {
      student()
      await lock(store,'guardian:'+u.id)
      check(b.confirm===true,'Persetujuan siswa diperlukan.')
      const row=await get("UPDATE guardian_links SET state='consented',consented=? WHERE student=? AND guardian=? AND state='pending' RETURNING student",Date.now(),u.id,Number(b.guardian))
      access(row);return {}
    }
    case 'guardian-verify': {
      admin()
      check(b.confirm===true,'Verifikasi identitas dan kewenangan wali secara terpisah wajib dilakukan.')
      await lock(store,'guardian:'+Number(b.student))
      access(await get("UPDATE guardian_links SET state='verified',reviewer=? WHERE student=? AND guardian=? AND state='consented' RETURNING student",u.id,Number(b.student),Number(b.guardian)))
      return {}
    }
    case 'guardian-revoke': {
      access(['siswa','keluarga'].includes(u.role))
      const studentId=u.role==='siswa'?u.id:Number(b.student)
      await lock(store,'guardian:'+studentId)
      access(await get("UPDATE guardian_links SET state='revoked',consented=NULL WHERE student=? AND guardian=? RETURNING student",studentId,u.role==='keluarga'?u.id:Number(b.guardian)))
      return {}
    }
    case 'mapping-revoke': {
      student()
      await run('UPDATE reflections SET summary=NULL,shared=NULL WHERE owner=?',u.id)
      return {}
    }
    case 'seminar-capacity': {
      access(u.role==='bk'||u.role==='admin')
      const material=str(b.id,32)
      await lock(store,'seminar:'+material)
      const row=await get("SELECT id FROM materials WHERE id=? AND seminar IS NOT NULL AND (school=? OR ?='admin')",material,u.school,u.role)
      access(row)
      const capacity=Number(b.capacity)
      const used=await get('SELECT COUNT(*) AS count FROM enrollments WHERE material=?',material)
      check(Number.isSafeInteger(capacity)&&capacity>=Math.max(1,Number(used.count))&&capacity<=10000,'Kapasitas tidak boleh kurang dari peserta terdaftar.')
      const existing=await get('SELECT price FROM seminar_inventory WHERE material=?',material)
      check(!existing||Number(existing.price)===0,'Kapasitas seminar berbayar tidak dapat diubah di sini.')
      await run('INSERT INTO seminar_inventory(material,capacity,category) VALUES(?,?,?) ON CONFLICT(material) DO UPDATE SET capacity=excluded.capacity,category=excluded.category',material,capacity,str(b.category,80))
      return {}
    }
    case 'paid-seminar-create': {
      admin()
      check(date(b.date)>=day())
      const capacity=Number(b.capacity)
      check(Number.isInteger(capacity)&&capacity>=1&&capacity<=10000)
      const id=code()
      await run("INSERT INTO materials(id,school,title,body,url,seminar,audience) VALUES(?,NULL,?,?,?,?,'keluarga')",id,str(b.title,120),str(b.body,1800),'',b.date)
      await run('INSERT INTO seminar_inventory(material,capacity,category,price) VALUES(?,?,?,?)',id,capacity,str(b.category,80),price('parent_seminar'))
      return {id}
    }
    case 'seminar-order': {
      guardian()
      const config=require('./qris').settings()
      const material=str(b.id,32)
      await lock(store,'seminar:'+material)
      const event=await get("SELECT m.id,i.capacity,i.price FROM materials m JOIN seminar_inventory i ON i.material=m.id WHERE m.id=? AND m.school IS NULL AND m.hidden=0 AND m.seminar>=? AND m.audience='keluarga' AND i.price>0",material,day())
      check(event,'Seminar tidak tersedia.',404)
      check(!(await get('SELECT owner FROM enrollments WHERE material=? AND owner=?',material,u.id)),'Kamu sudah terdaftar.',409)
      const existing=await get("SELECT id,amount,state,expires,mode FROM individual_orders WHERE material=? AND payer=? AND state='pending' AND expires>?",material,u.id,Date.now())
      if(existing){check(existing.mode===(config.sandbox?'sandbox':'production'),'Mode pembayaran berubah.',409);return existing}
      const occupied=await get("SELECT (SELECT COUNT(*) FROM enrollments WHERE material=?)+(SELECT COUNT(*) FROM individual_orders WHERE material=? AND state='pending' AND expires>?) AS count",material,material,Date.now())
      check(Number(occupied.count)<event.capacity,'Kursi seminar sudah habis.',409)
      const id='SIGAP-'+token(),expiry=Date.now()+900000
      await run("INSERT INTO individual_orders(id,payer,student,product,amount,state,created,expires,material,mode) VALUES(?,?,?,'parent_seminar',?,'pending',?,?,?,?)",id,u.id,u.id,event.price,Date.now(),expiry,material,config.sandbox?'sandbox':'production')
      return {id,amount:event.price,state:'pending',expires:expiry}
    }
    case 'qris-checkout': return require('./qris').checkout(store,u,b)
    case 'individual-order': {
      guardian()
      const studentId=Number(b.student)
      await lock(store,'guardian:'+studentId)
      access(await verifiedLink(store,studentId,u.id))
      const product=oneOf(b.product,Object.keys(periods))
      const config=require('./qris').settings()
      check(product==='chat','Produk ini belum dapat dibeli sebelum layanan siap.',503)
      const existing=await get("SELECT id,amount,state,mode FROM individual_orders WHERE payer=? AND student=? AND product=? AND state='pending' AND expires>?",u.id,studentId,product,Date.now())
      if(existing){check(existing.mode===(config.sandbox?'sandbox':'production'),'Mode pembayaran berubah.',409);return existing}
      const id='SIGAP-'+token(),amount=price(product)
      await run("INSERT INTO individual_orders(id,payer,student,product,amount,state,created,expires,mode) VALUES(?,?,?,?,?,'pending',?,?,?)",id,u.id,studentId,product,amount,Date.now(),Date.now()+900000,config.sandbox?'sandbox':'production')
      return {id,amount,state:'pending'}
    }
    default: return undefined
  }
}
async function phaseSnapshot(store,u){
  if(!u)return {}
  const {all}=store
  if(u.role==='admin')return {guardianLinks:await all("SELECT student,guardian,state FROM guardian_links WHERE state='consented'"),schoolReference:await all('SELECT npsn,name,city,level,reviewed FROM school_reference ORDER BY city,name')}
  if(u.role==='siswa'||u.role==='keluarga'){
    return {guardianLinks:await all('SELECT l.student,l.guardian,l.state,u.name FROM guardian_links l JOIN users u ON u.id='+ (u.role==='siswa'?'l.guardian':'l.student')+' WHERE '+(u.role==='siswa'?'l.student':'l.guardian')+'=?',u.id),
      individualMapping:await individualPremium(store,u,'mapping'),
      orders:u.role==='keluarga'?await all('SELECT id,student,product,amount,state,expires,material FROM individual_orders WHERE payer=? ORDER BY created DESC',u.id):[]}
  }
  return {}
}
module.exports={schema,tables,initialize,phase2,phaseSnapshot,matchSchool,individualPremium,verifiedLink,areas,source,price,periods,lock}
