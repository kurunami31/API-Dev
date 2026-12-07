const { PRIORITIES, STATUSES, STATUS_TRANSITIONS } = require('../config');

const PHONE_PATTERN = /^(09\d{9}|\+639\d{9})$/;

const CONTENT_FIELDS = [
  'requester_name',
  'contact_number',
  'purok',
  'description',
  'priority',
  'category_id',
  'assigned_staff_id',
];

function asText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function asId(value) {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

/**
 * Checks one field and pushes a message if it is wrong.
 * Keeping the messages short makes the 422 response easy to read.
 */
function checkText(errors, field, raw, { required, min, max }) {
  const value = asText(raw);
  if (!value) {
    if (required) errors.push({ field, message: 'is required' });
    return null;
  }
  if (min && value.length < min) {
    errors.push({ field, message: `must be at least ${min} characters` });
  }
  if (max && value.length > max) {
    errors.push({ field, message: `must be at most ${max} characters` });
  }
  return value;
}

/**
 * Full validation used by POST and PUT.
 * Both create and replace need the same required content fields.
 */
function validateContent(body, db) {
  const errors = [];
  const value = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'must be a JSON object' }], value };
  }

  value.requester_name = checkText(errors, 'requester_name', body.requester_name, {
    required: true, min: 2, max: 80,
  });

  const contact = asText(body.contact_number);
  if (!contact) {
    errors.push({ field: 'contact_number', message: 'is required' });
  } else if (!PHONE_PATTERN.test(contact)) {
    errors.push({
      field: 'contact_number',
      message: 'must be a valid PH mobile number, e.g. 09171234567 or +639171234567',
    });
  }
  value.contact_number = contact || null;

  value.description = checkText(errors, 'description', body.description, {
    required: true, min: 10, max: 500,
  });

  value.purok = checkText(errors, 'purok', body.purok, { required: false, max: 60 });

  const priority = asText(body.priority).toLowerCase() || 'normal';
  if (!PRIORITIES.includes(priority)) {
    errors.push({ field: 'priority', message: `must be one of: ${PRIORITIES.join(', ')}` });
  }
  value.priority = priority;

  const categoryId = asId(body.category_id);
  if (categoryId === null) {
    errors.push({ field: 'category_id', message: 'is required and must be a number' });
  } else if (!db.prepare('SELECT 1 AS ok FROM categories WHERE id = ?').get(categoryId)) {
    errors.push({ field: 'category_id', message: 'does not match any category' });
  }
  value.category_id = categoryId;

  let staffId = null;
  if (body.assigned_staff_id !== undefined && body.assigned_staff_id !== null) {
    staffId = asId(body.assigned_staff_id);
    if (staffId === null) {
      errors.push({ field: 'assigned_staff_id', message: 'must be a number or null' });
    } else {
      const staff = db.prepare('SELECT is_active FROM staff WHERE id = ?').get(staffId);
      if (!staff) {
        errors.push({ field: 'assigned_staff_id', message: 'does not match any staff member' });
      } else if (staff.is_active !== 1) {
        errors.push({ field: 'assigned_staff_id', message: 'staff member is not active' });
      }
    }
  }
  value.assigned_staff_id = staffId;

  // Only PUT uses this. A new request always starts as "pending",
  // so POST ignores anything sent here.
  if (body.status !== undefined) {
    const status = asText(body.status).toLowerCase();
    if (!STATUSES.includes(status)) {
      errors.push({ field: 'status', message: `must be one of: ${STATUSES.join(', ')}` });
    }
    value.status = status;
  }

  return { errors, value };
}

/**
 * Partial validation used by PATCH. Only the fields that were sent
 * are checked, but they are checked as strictly as in POST.
 */
function validatePatch(body, db) {
  const errors = [];
  const value = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'must be a JSON object' }], value };
  }

  const sent = Object.keys(body);
  if (sent.length === 0) {
    return { errors: [{ field: 'body', message: 'must contain at least one field to update' }], value };
  }

  const unknown = sent.filter((key) => ![...CONTENT_FIELDS, 'status'].includes(key));
  for (const key of unknown) {
    errors.push({ field: key, message: 'is not a recognised field' });
  }

  if ('requester_name' in body) {
    value.requester_name = checkText(errors, 'requester_name', body.requester_name, {
      required: true, min: 2, max: 80,
    });
  }

  if ('contact_number' in body) {
    const contact = asText(body.contact_number);
    if (!PHONE_PATTERN.test(contact)) {
      errors.push({ field: 'contact_number', message: 'must be a valid PH mobile number' });
    }
    value.contact_number = contact || null;
  }

  if ('description' in body) {
    value.description = checkText(errors, 'description', body.description, {
      required: true, min: 10, max: 500,
    });
  }

  if ('purok' in body) {
    value.purok = checkText(errors, 'purok', body.purok, { required: false, max: 60 });
  }

  if ('priority' in body) {
    const priority = asText(body.priority).toLowerCase();
    if (!PRIORITIES.includes(priority)) {
      errors.push({ field: 'priority', message: `must be one of: ${PRIORITIES.join(', ')}` });
    }
    value.priority = priority;
  }

  if ('category_id' in body) {
    const categoryId = asId(body.category_id);
    if (categoryId === null) {
      errors.push({ field: 'category_id', message: 'must be a number' });
    } else if (!db.prepare('SELECT 1 AS ok FROM categories WHERE id = ?').get(categoryId)) {
      errors.push({ field: 'category_id', message: 'does not match any category' });
    }
    value.category_id = categoryId;
  }

  if ('assigned_staff_id' in body) {
    if (body.assigned_staff_id === null) {
      value.assigned_staff_id = null;
    } else {
      const staffId = asId(body.assigned_staff_id);
      if (staffId === null) {
        errors.push({ field: 'assigned_staff_id', message: 'must be a number or null' });
      } else if (!db.prepare('SELECT 1 AS ok FROM staff WHERE id = ?').get(staffId)) {
        errors.push({ field: 'assigned_staff_id', message: 'does not match any staff member' });
      }
      value.assigned_staff_id = staffId;
    }
  }

  if ('status' in body) {
    const status = asText(body.status).toLowerCase();
    if (!STATUSES.includes(status)) {
      errors.push({ field: 'status', message: `must be one of: ${STATUSES.join(', ')}` });
    }
    value.status = status;
  }

  return { errors, value };
}

/**
 * Returns an error message when a status change is not allowed,
 * or null when it is fine. Same status is treated as a no-op.
 */
function statusTransitionError(current, next) {
  if (!next || next === current) return null;
  const allowed = STATUS_TRANSITIONS[current] || [];
  if (allowed.includes(next)) return null;

  if (allowed.length === 0) {
    return `a request that is already "${current}" can no longer change status`;
  }
  return `cannot move from "${current}" to "${next}"; allowed next status: ${allowed.join(', ')}`;
}

module.exports = {
  validateContent,
  validatePatch,
  statusTransitionError,
  CONTENT_FIELDS,
};
