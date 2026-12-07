/**
 * Builds the next human-readable reference number, e.g. SR-2026-0007.
 * The sequence follows the record id so the numbers stay in filing order.
 */
function nextReference(db) {
  const year = new Date().getFullYear();
  const { next } = db
    .prepare('SELECT COALESCE(MAX(id), 0) + 1 AS next FROM requests')
    .get();

  let sequence = Number(next);
  for (;;) {
    const candidate = `SR-${year}-${String(sequence).padStart(4, '0')}`;
    const taken = db
      .prepare('SELECT 1 AS ok FROM requests WHERE reference_no = ?')
      .get(candidate);
    if (!taken) return candidate;
    sequence += 1;
  }
}

module.exports = { nextReference };
