/**
 * Deletes the database file and rebuilds it from schema.sql + seed.sql.
 * Run with:  npm run db:reset
 */
const fs = require('node:fs');
const path = require('node:path');

const { DB_PATH } = require('../src/config');

for (const suffix of ['', '-journal', '-wal', '-shm']) {
  const file = DB_PATH + suffix;
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
    console.log('removed', path.basename(file));
  }
}

// Requiring the module now creates a fresh database and seeds it.
require('../src/db').getDb();

console.log('database rebuilt at', DB_PATH);
