const { getDb } = require('../db');

/* GET /api/v1/health */
function getHealth(req, res) {
  const db = getDb();
  const { ok } = db.prepare('SELECT 1 AS ok').get();

  res.json({
    data: {
      status: ok === 1 ? 'ok' : 'degraded',
      service: 'SerbisyoDesk API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    },
  });
}

/* GET /api/v1/categories */
function listCategories(req, res) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, name, slug, description
         FROM categories
        ORDER BY name ASC`
    )
    .all();

  res.json({ data: rows, meta: { total: rows.length } });
}

/* GET /api/v1/staff */
function listStaff(req, res) {
  const db = getDb();
  const onlyActive = String(req.query.active_only).toLowerCase() === 'true';

  const sql = onlyActive
    ? 'SELECT id, full_name, role, is_active FROM staff WHERE is_active = 1 ORDER BY full_name ASC'
    : 'SELECT id, full_name, role, is_active FROM staff ORDER BY full_name ASC';

  const rows = db.prepare(sql).all().map((row) => ({
    ...row,
    is_active: row.is_active === 1,
  }));

  res.json({ data: rows, meta: { total: rows.length } });
}

module.exports = { getHealth, listCategories, listStaff };
