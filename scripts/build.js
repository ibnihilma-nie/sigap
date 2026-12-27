'use strict'
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const output = path.join(root, 'dist')
fs.rmSync(output, { recursive: true, force: true })
fs.mkdirSync(output)
// Copy only the static website, never server code, SQL, .env files or local data.
for (const item of ['assets', 'js', 'styles', 'index.html']) {
  fs.cpSync(path.join(root, item), path.join(output, item), { recursive: true })
}
