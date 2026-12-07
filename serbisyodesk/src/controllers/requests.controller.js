const { getDb } = require('../db');
const { ApiError } = require('../utils/httpError');
const { nextReference } = require('../utils/reference');
const {
  validateContent,
  validatePatch,
  statusTransitionError,
} = require('../utils/validate');
const { PRIORITIES, STATUSES, MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE } = require('../config');

const BASE_SELECT = `
  SELECT r.id,
         r.reference_no,
         r.category_id,
         c.name AS category_name,
         r.assigned_staff_id,
         s.full_name AS assigned_staff_name,
         r.requester_name,
         r.contact_number,
         r.purok,
         r.description,
         r.priority,
         r.status,
         r.created_at,
         r.updated_at,
         r.resolved_at,
         r.deleted_at
    FROM requests r
    JOIN categories c ON c.id = r.category_id
    LEFT JOIN staff s ON s.id = r.assigned_staff_id
`;

const SORTABLE = {
  id: 'r.id',
  reference_no: 'r.reference_no',
  created_at: 'r.created_at',
  updated_at: 'r.updated_at',
  priority: 'r.priority',
  status: 'r.status',
};

const NOW = "strftime('%Y-%m-%dT%H:%M:%SZ', 'now')";

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    throw ApiError.badRequest('INVALID_ID', 'The id must be a positive integer.');
  }
  return id;
}

function findById(db, id) {
  return db.prepare(`${BASE_SELECT} WHERE r.id = ?`).get(id);
}

/* ------------------------------------------------------------------ */
/* GET /api/v1/requests                                               */
/* ------------------------------------------------------------------ */
function listRequests(req, res) {
  const db = getDb();
  const { status, priority, q } = req.query;
  const includeDeleted = String(req.query.include_deleted).toLowerCase() === 'true';

  const filters = [];
  const params = [];

  if (!includeDeleted) filters.push('r.deleted_at IS NULL');

  if (status) {
    if (!STATUSES.includes(status)) {
      throw ApiError.badRequest(
        'INVALID_QUERY',
        `status must be one of: ${STATUSES.join(', ')}`
      );
    }
    filters.push('r.status = ?');
    params.push(status);
  }

  if (priority) {
    if (!PRIORITIES.includes(priority)) {
      throw ApiError.badRequest(
        'INVALID_QUERY',
        `priority must be one of: ${PRIORITIES.join(', ')}`
      );
    }
    filters.push('r.priority = ?');
    params.push(priority);
  }

  if (req.query.category_id !== undefined) {
    const categoryId = Number(req.query.category_id);
    if (!Number.isInteger(categoryId) || categoryId < 1) {
      throw ApiError.badRequest('INVALID_QUERY', 'category_id must be a positive integer.');
    }
    filters.push('r.category_id = ?');
    params.push(categoryId);
  }

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    filters.push('(r.description LIKE ? OR r.requester_name LIKE ? OR r.reference_no LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM requests r ${whereSql}`)
    .get(...params);

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const requestedLimit = Number.parseInt(req.query.limit, 10) || DEFAULT_PAGE_SIZE;
  const limit = Math.min(Math.max(requestedLimit, 1), MAX_PAGE_SIZE);
  const offset = (page - 1) * limit;

  const [rawSort] = String(req.query.sort || '-created_at').split(',');
  const descending = rawSort.startsWith('-');
  const sortKey = descending ? rawSort.slice(1) : rawSort;
  const sortColumn = SORTABLE[sortKey];
  if (!sortColumn) {
    throw ApiError.badRequest(
      'INVALID_QUERY',
      `sort must be one of: ${Object.keys(SORTABLE).join(', ')} (prefix with - for descending)`
    );
  }

  const rows = db
    .prepare(
      `${BASE_SELECT} ${whereSql} ORDER BY ${sortColumn} ${descending ? 'DESC' : 'ASC'} LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  res.json({
    data: rows,
    meta: {
      page,
      limit,
      total,
      total_pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/v1/requests/summary                                       */
/* ------------------------------------------------------------------ */
function getSummary(req, res) {
  const db = getDb();

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status IN ('pending', 'in_progress') THEN 1 ELSE 0 END) AS open
         FROM requests
        WHERE deleted_at IS NULL`
    )
    .get();

  const statusRows = db
    .prepare(
      `SELECT status, COUNT(*) AS count
         FROM requests
        WHERE deleted_at IS NULL
        GROUP BY status`
    )
    .all();

  const byStatus = {};
  for (const status of STATUSES) byStatus[status] = 0;
  for (const row of statusRows) byStatus[row.status] = Number(row.count);

  const byCategory = db
    .prepare(
      `SELECT c.id AS category_id, c.name AS category, COUNT(*) AS count
         FROM requests r
         JOIN categories c ON c.id = r.category_id
        WHERE r.deleted_at IS NULL
        GROUP BY c.id
        ORDER BY count DESC`
    )
    .all();

  res.json({
    data: {
      total_requests: Number(totals.total || 0),
      open_requests: Number(totals.open || 0),
      by_status: byStatus,
      by_category: byCategory,
    },
  });
}

/* ------------------------------------------------------------------ */
/* GET /api/v1/requests/:id                                           */
/* ------------------------------------------------------------------ */
function getRequest(req, res) {
  const db = getDb();
  const id = parseId(req.params.id);
  const includeDeleted = String(req.query.include_deleted).toLowerCase() === 'true';

  const row = findById(db, id);
  if (!row || (!includeDeleted && row.deleted_at)) {
    throw ApiError.notFound(`No service request was found with id ${id}.`);
  }

  res.json({ data: row });
}

/* ------------------------------------------------------------------ */
/* POST /api/v1/requests                                              */
/* ------------------------------------------------------------------ */
function createRequest(req, res) {
  const db = getDb();
  const { errors, value } = validateContent(req.body, db);
  if (errors.length) {
    throw ApiError.unprocessable('The request body has invalid or missing fields.', errors);
  }

  const reference = nextReference(db);

  const result = db
    .prepare(
      `INSERT INTO requests
         (reference_no, category_id, assigned_staff_id, requester_name,
          contact_number, purok, description, priority, status,
          created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ${NOW}, ${NOW})`
    )
    .run(
      reference,
      value.category_id,
      value.assigned_staff_id,
      value.requester_name,
      value.contact_number,
      value.purok,
      value.description,
      value.priority
    );

  const created = findById(db, Number(result.lastInsertRowid));
  res.status(201).location(`/api/v1/requests/${created.id}`).json({ data: created });
}

/* ------------------------------------------------------------------ */
/* PUT /api/v1/requests/:id  (full replacement of the content)        */
/* ------------------------------------------------------------------ */
function replaceRequest(req, res) {
  const db = getDb();
  const id = parseId(req.params.id);

  const existing = findById(db, id);
  if (!existing || existing.deleted_at) {
    throw ApiError.notFound(`No service request was found with id ${id}.`);
  }

  const { errors, value } = validateContent(req.body, db);
  if (errors.length) {
    throw ApiError.unprocessable('The request body has invalid or missing fields.', errors);
  }

  if (value.status && value.status !== existing.status) {
    const problem = statusTransitionError(existing.status, value.status);
    if (problem) {
      throw ApiError.conflict('INVALID_STATUS_TRANSITION', problem, [
        { field: 'status', message: problem },
      ]);
    }
  }

  const sets = [
    'category_id = ?',
    'assigned_staff_id = ?',
    'requester_name = ?',
    'contact_number = ?',
    'purok = ?',
    'description = ?',
    'priority = ?',
  ];
  const params = [
    value.category_id,
    value.assigned_staff_id,
    value.requester_name,
    value.contact_number,
    value.purok,
    value.description,
    value.priority,
  ];

  if (value.status && value.status !== existing.status) {
    sets.push('status = ?');
    params.push(value.status);
    if (value.status === 'resolved') {
      sets.push(`resolved_at = ${NOW}`);
    }
  }

  sets.push(`updated_at = ${NOW}`);
  params.push(id);

  const result = db
    .prepare(`UPDATE requests SET ${sets.join(', ')} WHERE id = ?`)
    .run(...params);

  if (result.changes === 0) {
    throw ApiError.notFound(`No service request was found with id ${id}.`);
  }

  res.json({ data: findById(db, id) });
}

/* ------------------------------------------------------------------ */
/* PATCH /api/v1/requests/:id  (partial update, used for status)      */
/* ------------------------------------------------------------------ */
function patchRequest(req, res) {
  const db = getDb();
  const id = parseId(req.params.id);

  const existing = findById(db, id);
  if (!existing || existing.deleted_at) {
    throw ApiError.notFound(`No service request was found with id ${id}.`);
  }

  const { errors, value } = validatePatch(req.body, db);
  if (errors.length) {
    throw ApiError.unprocessable('The request body has invalid or missing fields.', errors);
  }

  let nextStatus = existing.status;
  if (value.status && value.status !== existing.status) {
    const problem = statusTransitionError(existing.status, value.status);
    if (problem) {
      throw ApiError.conflict('INVALID_STATUS_TRANSITION', problem, [
        { field: 'status', message: problem },
      ]);
    }
    nextStatus = value.status;
  }

  const sets = [];
  const params = [];

  for (const field of [
    'category_id',
    'assigned_staff_id',
    'requester_name',
    'contact_number',
    'purok',
    'description',
    'priority',
  ]) {
    if (value[field] !== undefined) {
      sets.push(`${field} = ?`);
      params.push(value[field]);
    }
  }

  if (nextStatus !== existing.status) {
    sets.push('status = ?');
    params.push(nextStatus);
    if (nextStatus === 'resolved') {
      sets.push(`resolved_at = ${NOW}`);
    }
  }

  sets.push(`updated_at = ${NOW}`);
  params.push(id);

  db.prepare(`UPDATE requests SET ${sets.join(', ')} WHERE id = ?`).run(...params);

  res.json({ data: findById(db, id) });
}

/* ------------------------------------------------------------------ */
/* DELETE /api/v1/requests/:id  (soft delete)                         */
/* ------------------------------------------------------------------ */
function deleteRequest(req, res) {
  const db = getDb();
  const id = parseId(req.params.id);

  const existing = db
    .prepare('SELECT id, deleted_at FROM requests WHERE id = ?')
    .get(id);

  if (!existing || existing.deleted_at) {
    throw ApiError.notFound(`No service request was found with id ${id}.`);
  }

  db.prepare(
    `UPDATE requests
        SET deleted_at = ${NOW},
            updated_at = ${NOW}
      WHERE id = ?`
  ).run(id);

  res.status(204).end();
}

module.exports = {
  listRequests,
  getSummary,
  getRequest,
  createRequest,
  replaceRequest,
  patchRequest,
  deleteRequest,
};
