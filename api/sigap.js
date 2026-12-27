'use strict'
const { handler } = require('../server/handler')
const { openSupabase } = require('../server/supabase')

// A warm function may handle concurrent requests. Share only the database pool.
let pending
function database() {
  if (!pending)
    pending = openSupabase(process.env).catch((error) => {
      pending = null
      throw error
    })
  return pending
}
module.exports = handler(database, { hosted: true, origin: process.env.SIGAP_ORIGIN })
