const path = require('node:path');

const ROOT = path.join(__dirname, '..');

const PRIORITIES = ['low', 'normal', 'high'];
const STATUSES = ['pending', 'in_progress', 'resolved', 'cancelled'];

/**
 * Which status changes are allowed.
 * A request cannot jump from "pending" straight to "resolved" -
 * someone has to actually work on it first.
 */
const STATUS_TRANSITIONS = {
  pending: ['in_progress', 'cancelled'],
  in_progress: ['resolved', 'cancelled'],
  resolved: [],
  cancelled: [],
};

module.exports = {
  ROOT,
  PORT: Number(process.env.PORT) || 3000,
  API_PREFIX: '/api/v1',
  DB_PATH: process.env.DB_PATH || path.join(ROOT, 'data', 'serbisyodesk.db'),
  PRIORITIES,
  STATUSES,
  STATUS_TRANSITIONS,
  MAX_PAGE_SIZE: 50,
  DEFAULT_PAGE_SIZE: 10,
};
