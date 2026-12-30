'use strict'
const { randomBytes, scrypt, createHash, timingSafeEqual } = require('node:crypto')
const derive = require('node:util').promisify(scrypt)
const { groups, scheduledGroups } = require('./mapping')
const phase = require('./phase2')
const code = (size = 8) => randomBytes(size).toString('hex').toUpperCase()
const digest = (s) => createHash('sha256').update(s).digest('hex')
const day = (offset = 0) => new Date(Date.now() + 7 * 3600000 + offset * 86400000).toISOString().slice(0, 10)
const dateLabel = (d) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  })
function check(ok, message = 'Data tidak valid.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, sigap: true })
}
function str(s, max, min = 1) {
  check(typeof s === 'string' && s.trim().length >= min && s.length <= max, 'Periksa kembali isianmu.')
  return s.trim()
}
function oneOf(value, list) {
  check(list.includes(value))
  return value
}
function date(d) {
  check(
    typeof d === 'string' &&
      /^20\d\d-\d\d-\d\d$/.test(d) &&
      Number.isFinite(Date.parse(d)) &&
      new Date(d).toISOString().startsWith(d),
    'Tanggal tidak valid.'
  )
  return d
}
function access(ok) {
  check(ok, 'Kamu tidak memiliki akses untuk tindakan ini.', 403)
}
function canAttend(user, audience) {
  return user.role === audience && (audience === 'siswa' || (audience === 'keluarga' && user.plan === 'premium'))
}
function validatePassword(password) {
  check(
    typeof password === 'string' &&
      password.length >= 10 &&
      password.length <= 128 &&
      password.trim().length >= 10,
    'Gunakan 10–128 karakter untuk kata sandi.'
  )
}
async function hash(password, salt) {
  validatePassword(password)
  return derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
}
async function openStore(filename, adminPassword) {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(filename)
  const get = (sql, ...params) => db.prepare(sql).get(...params)
  const all = (sql, ...params) => db.prepare(sql).all(...params)
  const run = (sql, ...params) => db.prepare(sql).run(...params)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY, name TEXT, city TEXT, email TEXT, contact TEXT, listed INTEGER,
      requested TEXT, plan TEXT DEFAULT 'free', status TEXT DEFAULT 'pending', member TEXT UNIQUE, invite TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, login TEXT UNIQUE, name TEXT, salt TEXT, password BLOB,
      role TEXT, school INTEGER REFERENCES schools, active INTEGER DEFAULT 1, skin TEXT DEFAULT 'auto'
    );
    CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, owner INTEGER REFERENCES users, expires INTEGER);
    CREATE TABLE IF NOT EXISTS chats (id TEXT PRIMARY KEY, owner INTEGER REFERENCES users, updated INTEGER, data TEXT);
    CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, owner INTEGER REFERENCES users, school INTEGER, data TEXT, file BLOB, mime TEXT);
    CREATE TABLE IF NOT EXISTS materials (id TEXT PRIMARY KEY, school INTEGER, title TEXT, body TEXT, url TEXT, pdf BLOB, seminar TEXT, hidden INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS schedules (id TEXT PRIMARY KEY, school INTEGER UNIQUE, start TEXT, end TEXT, token TEXT, groupsJson TEXT);
    CREATE TABLE IF NOT EXISTS reflections (schedule TEXT, owner INTEGER REFERENCES users, school INTEGER, completed INTEGER DEFAULT 0, summary TEXT, shared TEXT, PRIMARY KEY(schedule,owner));
    CREATE TABLE IF NOT EXISTS consultations (id TEXT PRIMARY KEY, school INTEGER, owner INTEGER REFERENCES users, topic TEXT, date TEXT, time TEXT, confirmed INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS enrollments (material TEXT, owner INTEGER REFERENCES users, PRIMARY KEY(material,owner));
    CREATE TABLE IF NOT EXISTS upload_parts (id TEXT PRIMARY KEY,owner INTEGER REFERENCES users,kind TEXT,expires INTEGER,part BLOB,UNIQUE(owner,kind));
  `)
  if (!all("PRAGMA table_info(materials)").some((c) => c.name === 'audience')) {
    db.exec(`ALTER TABLE materials ADD COLUMN audience TEXT CHECK (audience IN ('siswa','keluarga'));
      UPDATE materials SET audience='keluarga' WHERE seminar IS NOT NULL;`)
  }
  const schoolColumns = all("PRAGMA table_info(schools)").map(x=>x.name)
  if (!schoolColumns.includes('npsn')) db.exec('ALTER TABLE schools ADD COLUMN npsn TEXT')
  await phase.initialize(run)
  const store = makeStore({ get, all, run })
  await store.bootstrap(adminPassword)
  let pending = Promise.resolve()
  // Serialize SQLite transactions across async password hashing.
  function transaction(work) {
    const result = pending.then(async () => {
      db.exec('BEGIN IMMEDIATE')
      try {
        const value = await work(store)
        db.exec('COMMIT')
        return value
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    })
    pending = result.catch(() => {})
    return result
  }
  return { transaction, close: () => db.close() }
}

function makeStore({ get, run, all }, identity, cleanup = []) {
  async function createAccount(login, name, password, role, school) {
    validatePassword(password)
    if (identity) {
      const user = await identity.create(password)
      cleanup.push({ id: user.id, nonce: user.nonce })
      return (
        await get(
          'INSERT INTO users(login,name,auth_id,auth_email,role,school) VALUES(?,?,?,?,?,?) RETURNING id',
          login,
          name,
          user.id,
          user.email,
          role,
          school
        )
      ).id
    }
    const salt = code(16)
    return (
      await get(
        'INSERT INTO users(login,name,salt,password,role,school) VALUES(?,?,?,?,?,?) RETURNING id',
        login,
        name,
        salt,
        await hash(password, salt),
        role,
        school
      )
    ).id
  }
  async function bootstrap(adminPassword) {
    if (adminPassword && !(await get("SELECT id FROM users WHERE role='admin'"))) {
      await createAccount('admin', 'Admin', adminPassword, 'admin', null)
    }
  }
  async function session(key) {
    const user = await get(
      `SELECT u.id,u.name,u.role,u.school,u.skin,s.name AS "schoolName",s.plan
      FROM sessions x JOIN users u ON x.owner=u.id LEFT JOIN schools s ON u.school=s.id
      WHERE x.key=? AND x.expires>? AND u.active=1 AND (u.school IS NULL OR s.status='active')`,
      digest(key),
      Date.now()
    )
    if(user && await phase.individualPremium({get},user)) user.plan='premium'
    return user
  }
  async function findSchool(token, teacher = false) {
    const school = await get(
      teacher
        ? "UPDATE schools SET invite=NULL WHERE status='active' AND invite=? RETURNING id,name,city,npsn"
        : "SELECT id,name,city,npsn FROM schools WHERE status='active' AND member=?",
      str(token, 32).toUpperCase()
    )
    check(school && await phase.matchSchool({get},school), 'Kode sekolah atau undangan tidak berlaku atau referensi sekolah perlu diverifikasi ulang.')
    return school.id
  }
  async function auth(register, b) {
    const name = str(b.name, 48, 2).normalize('NFKC').replace(/\s+/g, ' ')
    const login = name.toLowerCase()
    validatePassword(b.password)
    const found = await get('SELECT * FROM users WHERE login=?', login)
    let id
    if (register) {
      check(
        login !== 'admin' && !found,
        'Nama pengguna sudah dipakai. Tambahkan angka atau pilih nama lain.',
        409
      )
      const role = oneOf(b.role, ['siswa', 'keluarga', 'bk'])
      const school = role === 'bk' || b.code ? await findSchool(b.code, role === 'bk') : null
      id = await createAccount(login, name, b.password, role, school)
    } else {
      const active =
        found?.active &&
        (!found.school || (await get("SELECT id FROM schools WHERE id=? AND status='active'", found.school)))
      const valid = identity
        ? active && (await identity.verify(found, b.password))
        : timingSafeEqual(
            await hash(b.password, found?.salt || code(16)),
            found?.password || Buffer.alloc(64)
          )
      check(active && valid, 'Nama atau kata sandi salah, atau akses nonaktif.', 401)
      id = found.id
    }
    const key = code(32)
    await run('DELETE FROM sessions WHERE expires<=?', Date.now())
    await run('INSERT INTO sessions VALUES(?,?,?)', digest(key), id, Date.now() + 8 * 3600000)
    return key
  }
  async function snapshot(u) {
    const data = {
      user: u || null,
      today: day(),
      partners: await all(
        "SELECT name,city FROM schools WHERE listed=1 AND status='active' AND plan='premium' ORDER BY name"
      ),
      hidden: JSON.parse((await get("SELECT value FROM settings WHERE key='hidden'"))?.value || '[]')
    }
    if (!u) return data
    Object.assign(data, await phase.phaseSnapshot({all,get},u))
    const { role, school, id } = u
    if (role === 'admin') {
      data.schools = await all('SELECT * FROM schools ORDER BY id DESC')
      data.accounts = await all(
        `SELECT u.id,u.name,u.role,u.active,s.name AS "schoolName" FROM users u LEFT JOIN schools s ON s.id=u.school ORDER BY u.id DESC`
      )
    }
    if (['siswa', 'keluarga'].includes(role)) {
      data.chats = await all(
        'SELECT id,updated FROM chats WHERE owner=? ORDER BY updated DESC LIMIT ?',
        id,
        u.plan === 'premium' ? 20 : 1
      )
    }
    if (role === 'bk') {
      data.member = (await get('SELECT member FROM schools WHERE id=?', school)).member
      data.groups = groups.map((g) => ({ id: g.id, title: g.title, count: g.questions.length }))
      data.checks = await all(
        "SELECT u.name,r.summary,r.shared AS date FROM reflections r JOIN users u ON r.owner=u.id WHERE r.school=? AND r.summary IS NOT NULL AND r.summary NOT LIKE 'PRIORITAS KEAMANAN:%' ORDER BY r.rowid DESC",
        school
      )
    }
    if (school && ['bk', 'siswa'].includes(role)) {
      const s = await get('SELECT * FROM schedules WHERE school=?', school)
      if (s) {
        const chosen = scheduledGroups(s.groupsJson)
        data.schedule = {
          id: s.id,
          start: s.start,
          end: s.end,
          remind: s.start === day(3),
          titles: chosen.map((g) => g.title),
          count: chosen.reduce((n, g) => n + g.questions.length, 0)
        }
        if (role === 'siswa')
          data.schedule.done = !!(
            await get('SELECT completed FROM reflections WHERE schedule=? AND owner=?', s.id, id)
          )?.completed
      }
      data.reports = (
        await all(
          `SELECT r.id,r.data,u.name FROM reports r JOIN users u ON u.id=r.owner
        WHERE r.school=? AND (?='bk' OR r.owner=?) ORDER BY r.rowid DESC`,
          school,
          role,
          id
        )
      ).map((r) => {
        const details = JSON.parse(r.data)
        return { ...details, id: r.id, own: role === 'siswa', name: details.anon ? 'Tanpa nama' : r.name }
      })
    }
    if (school && ['bk', 'keluarga'].includes(role)) {
      data.appointments = await all(
        `SELECT c.id,c.topic,c.date,c.time,c.confirmed,u.name FROM consultations c JOIN users u ON u.id=c.owner
        WHERE c.school=? AND (?='bk' OR c.owner=?) ORDER BY c.date,c.time`,
        school,
        role,
        id
      )
    }
    const materials = await all(
      `SELECT m.id,m.school,m.title,m.body,m.url,m.pdf IS NOT NULL AS "hasPdf",m.seminar,m.audience,m.hidden,i.capacity,i.category,COALESCE(i.price,0) AS price FROM materials m LEFT JOIN seminar_inventory i ON i.material=m.id
      WHERE (?='admin' OR ((m.school IS NULL OR m.school=?) AND (m.hidden=0 OR (?='bk' AND m.school=?)))) ORDER BY m.rowid DESC`,
      role,
      school,
      role,
      school
    )
    data.materials = materials.filter(m =>
      !m.seminar || role === 'admin' || role === 'bk' || canAttend(u, m.audience) || (role==='keluarga' && Number(m.price)>0 && m.school===null)
    )
    const available = new Set(data.materials.filter(m => m.seminar && !m.hidden).map(m => m.id))
    data.events = (await all('SELECT material FROM enrollments WHERE owner=?', id)).map((e) => e.material).filter(key => available.has(key))
    data.tickets=await all('SELECT material,ticket FROM seminar_tickets WHERE owner=?',id)
    return data
  }
  return { get, all, run, session, findSchool, auth, snapshot, bootstrap, postgres: !!identity }
}
module.exports = {
  makeStore,
  canAttend,
  openStore,
  code,
  digest,
  day,
  dateLabel,
  date,
  str,
  oneOf,
  check,
  access
}
