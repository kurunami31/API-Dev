const { createApp } = require('./src/app');
const { PORT, API_PREFIX } = require('./src/config');
const { getDb } = require('./src/db');

// Open (or create) the database before accepting requests.
getDb();

const app = createApp();

app.listen(PORT, () => {
  console.log('');
  console.log('  SerbisyoDesk API');
  console.log('  ------------------------------------------');
  console.log(`  Base URL : http://localhost:${PORT}${API_PREFIX}`);
  console.log(`  Demo app : http://localhost:${PORT}`);
  console.log('  Press Ctrl+C to stop.');
  console.log('');
});
