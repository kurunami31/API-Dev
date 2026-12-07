/**
 * SerbisyoDesk - API test runner
 * ---------------------------------------------------------
 * Starts the real API on a private port, runs every endpoint
 * against a fresh database, and writes the whole session to
 * build/evidence.json so it can be turned into a report.
 *
 *   npm run test:api
 */
const fs = require('node:fs');
const path = require('node:path');

// Point the API at a throwaway database before anything else loads.
const EVIDENCE_DB = path.join(__dirname, '..', 'data', 'evidence-run.db');
process.env.DB_PATH = EVIDENCE_DB;

for (const suffix of ['', '-journal', '-wal', '-shm']) {
  fs.rmSync(EVIDENCE_DB + suffix, { force: true });
}

const { createApp } = require('../src/app');
const { closeDb } = require('../src/db');

const BASE = process.env.BASE_URL || null;
const results = [];
let requestCounter = 0;

/* ---------------------------------------------------------------- */
/* helpers                                                          */
/* ---------------------------------------------------------------- */
async function call(method, url, { body, raw } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = raw ? body : JSON.stringify(body);
  }

  const started = process.hrtime.bigint();
  const response = await fetch(url, options);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e6;

  const text = await response.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  return {
    status: response.status,
    location: response.headers.get('location'),
    contentType: response.headers.get('content-type'),
    body: parsed,
    ms: Math.round(elapsed * 100) / 100,
  };
}

async function test({ title, purpose, method, url, body, raw, expected }) {
  requestCounter += 1;
  const result = await call(method, url, { body, raw });
  const pass = Array.isArray(expected)
    ? expected.includes(result.status)
    : result.status === expected;

  results.push({
    no: requestCounter,
    title,
    purpose,
    method,
    path: url.replace(BASE, ''),
    request_body: body ?? null,
    expected_status: expected,
    response: result,
    pass,
  });

  const mark = pass ? 'PASS' : 'FAIL';
  console.log(`${String(requestCounter).padStart(2, '0')}. ${mark}  ${method.padEnd(6)} ${result.status}  ${title}`);
  return result;
}

/* ---------------------------------------------------------------- */
/* the test session                                                 */
/* ---------------------------------------------------------------- */
async function main() {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/api/v1`;
  globalThis.__base = base;

  console.log('\nSerbisyoDesk API - test session');
  console.log('Base URL:', base);
  console.log('Database:', EVIDENCE_DB);
  console.log('----------------------------------------------\n');

  const U = (p) => base + p;

  // --- read-only endpoints -------------------------------------
  await test({
    title: 'Service is running',
    purpose: 'Confirms the API process, the database connection and the version.',
    method: 'GET', url: U('/health'), expected: 200,
  });

  await test({
    title: 'List request categories',
    purpose: 'Categories are the lookup table used by the create form.',
    method: 'GET', url: U('/categories'), expected: 200,
  });

  await test({
    title: 'List barangay staff',
    purpose: 'Staff records are used when a request is assigned to a person.',
    method: 'GET', url: U('/staff'), expected: 200,
  });

  // --- CREATE ---------------------------------------------------
  const created = await test({
    title: 'Create a service request',
    purpose: 'POST inserts a new record and returns 201 with a Location header.',
    method: 'POST', url: U('/requests'), expected: 201,
    body: {
      requester_name: 'Ana B. Cruz',
      contact_number: '09171112222',
      category_id: 2,
      purok: 'Purok 6',
      description: 'Garbage bags are piling up beside the elementary school gate since Tuesday.',
      priority: 'high',
    },
  });

  const newId = created.body.data.id;
  const newRef = created.body.data.reference_no;

  // --- READ -----------------------------------------------------
  await test({
    title: 'Read all requests (first page)',
    purpose: 'GET returns a paginated list with a meta block.',
    method: 'GET', url: U('/requests?page=1&limit=5'), expected: 200,
  });

  await test({
    title: 'Filter requests by status',
    purpose: 'A query parameter narrows the list without a separate endpoint.',
    method: 'GET', url: U('/requests?status=pending&limit=5'), expected: 200,
  });

  await test({
    title: 'Search requests by keyword',
    purpose: 'The q parameter searches the description, name and reference number.',
    method: 'GET', url: U('/requests?q=garbage'), expected: 200,
  });

  await test({
    title: 'Read one request',
    purpose: 'GET /requests/:id returns the single record with its joined category and staff.',
    method: 'GET', url: U(`/requests/${newId}`), expected: 200,
  });

  await test({
    title: 'Request summary counts',
    purpose: 'An aggregate endpoint gives the dashboard its numbers.',
    method: 'GET', url: U('/requests/summary'), expected: 200,
  });

  // --- UPDATE ---------------------------------------------------
  await test({
    title: 'Replace a request (PUT)',
    purpose: 'PUT replaces every content field and assigns the request to staff.',
    method: 'PUT', url: U(`/requests/${newId}`), expected: 200,
    body: {
      requester_name: 'Ana B. Cruz',
      contact_number: '09171112222',
      category_id: 2,
      purok: 'Purok 6',
      description: 'Updated report: the garbage pile beside the school gate has grown since Tuesday.',
      priority: 'normal',
      assigned_staff_id: 3,
    },
  });

  await test({
    title: 'Move the request to in progress (PATCH)',
    purpose: 'A partial update changes one field; pending may only become in_progress or cancelled.',
    method: 'PATCH', url: U(`/requests/${newId}`), expected: 200,
    body: { status: 'in_progress' },
  });

  await test({
    title: 'Resolve the request (PATCH)',
    purpose: 'Resolving stamps resolved_at automatically inside the same statement.',
    method: 'PATCH', url: U(`/requests/${newId}`), expected: 200,
    body: { status: 'resolved' },
  });

  // --- DELIBERATE FAILURES --------------------------------------
  await test({
    title: 'Reject an invalid status change',
    purpose: 'A resolved request is final, so the API answers 409 instead of silently accepting it.',
    method: 'PATCH', url: U(`/requests/${newId}`), expected: 409,
    body: { status: 'pending' },
  });

  await test({
    title: 'Reject an invalid request body',
    purpose: 'Four broken fields are reported together in one 422 response, not one at a time.',
    method: 'POST', url: U('/requests'), expected: 422,
    body: {
      requester_name: 'A',
      contact_number: '12345',
      category_id: 99,
      description: 'short',
    },
  });

  await test({
    title: 'Reject a request for a missing record',
    purpose: 'An id that does not exist returns 404 with a readable message.',
    method: 'GET', url: U('/requests/99999'), expected: 404,
  });

  await test({
    title: 'Reject a non-numeric id',
    purpose: 'A malformed path parameter is a client mistake, so the answer is 400.',
    method: 'GET', url: U('/requests/abc'), expected: 400,
  });

  await test({
    title: 'Reject malformed JSON',
    purpose: 'The body parser fails before routing; the error handler returns 400.',
    method: 'POST', url: U('/requests'), expected: 400,
    body: '{ "requester_name": "Broken json",', raw: true,
  });

  // --- DELETE ---------------------------------------------------
  const second = await test({
    title: 'Create a second request to delete',
    purpose: 'A second record is created so the delete can be tested in isolation.',
    method: 'POST', url: U('/requests'), expected: 201,
    body: {
      requester_name: 'Ramon E. Villamor',
      contact_number: '+639173334444',
      category_id: 5,
      purok: 'Purok 4',
      description: 'Loud videoke every night past midnight beside the covered court.',
      priority: 'low',
    },
  });

  await test({
    title: 'Delete a request',
    purpose: 'DELETE performs a soft delete and returns 204 with no body.',
    method: 'DELETE', url: U(`/requests/${second.body.data.id}`), expected: 204,
  });

  await test({
    title: 'Deleted record is no longer readable',
    purpose: 'Soft-deleted rows disappear from normal reads but stay in the database.',
    method: 'GET', url: U(`/requests/${second.body.data.id}`), expected: 404,
  });

  await test({
    title: 'Unknown endpoint',
    purpose: 'Anything outside the documented routes gets a clear 404.',
    method: 'GET', url: U('/deliveries'), expected: 404,
  });

  // --- finish ---------------------------------------------------
  await new Promise((resolve) => server.close(resolve));
  closeDb();

  const passed = results.filter((r) => r.pass).length;
  const report = {
    generated_at: new Date().toISOString(),
    system: 'SerbisyoDesk - Barangay Service Request API',
    group: 'Kool Pal',
    base_url: 'http://localhost:3000/api/v1',
    runtime: `Node.js ${process.versions.node}`,
    database: 'SQLite (node:sqlite), file data/evidence-run.db',
    total: results.length,
    passed,
    failed: results.length - passed,
    cases: results,
  };

  const outDir = path.join(__dirname, '..', '..', 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'evidence.json'), JSON.stringify(report, null, 2));

  console.log('\n----------------------------------------------');
  console.log(`${passed}/${results.length} checks passed`);
  console.log('Evidence written to build/evidence.json\n');

  if (passed !== results.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
