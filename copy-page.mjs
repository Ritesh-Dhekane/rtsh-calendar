#!/usr/bin/env node
// rtsh-calendar <folder>: puts the calendar page and its data in a folder the app serves, e.g. public/calendar.
import { cpSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const folder = process.argv[2]
if (!folder) {
  console.error('Usage: rtsh-calendar <folder>')
  process.exit(1)
}
const from = (file) => fileURLToPath(new URL(file, import.meta.url))
cpSync(from('page/index.html'), join(folder, 'index.html'))
for (const file of ['index.js', 'festivals.js', 'tithi.js', 'tithi-data.js']) cpSync(from(file), join(folder, 'data', file))
