const express = require('express');
const cors = require('cors');
const { db, dbPath } = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

// Handle malformed JSON request bodies cleanly
app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  return next(err);
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d()\s-]{7,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateEmployeePayload(body = {}) {
  const fields = {};

  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const department = typeof body.department === 'string' ? body.department.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim() : '';
  const joinDate = typeof body.join_date === 'string' ? body.join_date.trim() : '';

  const salaryRaw = body.salary;
  const salary =
    salaryRaw === '' || salaryRaw === null || salaryRaw === undefined
      ? NaN
      : Number(salaryRaw);

  if (fullName.length < 2) {
    fields.full_name = 'Full name must be at least 2 characters.';
  }
  if (!EMAIL_RE.test(email)) {
    fields.email = 'Please enter a valid email address.';
  }
  if (!PHONE_RE.test(phone)) {
    fields.phone = 'Please enter a valid phone number (7–20 characters).';
  }
  if (!department) {
    fields.department = 'Department is required.';
  }
  if (!role) {
    fields.role = 'Role / job title is required.';
  }
  if (!Number.isFinite(salary) || salary < 0) {
    fields.salary = 'Salary must be a valid non-negative number.';
  }
  if (!DATE_RE.test(joinDate)) {
    fields.join_date = 'Join date must be in YYYY-MM-DD format.';
  } else {
    const parsed = new Date(`${joinDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== joinDate) {
      fields.join_date = 'Please enter a valid calendar date.';
    }
  }

  return {
    valid: Object.keys(fields).length === 0,
    fields,
    data: {
      full_name: fullName,
      email,
      phone,
      department,
      role,
      salary,
      join_date: joinDate,
    },
  };
}

function parseId(param) {
  if (!/^\d+$/.test(param)) return null;
  const id = Number(param);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function isUniqueEmailError(err) {
  return (
    err &&
    typeof err.message === 'string' &&
    err.message.includes('UNIQUE constraint failed') &&
    err.message.includes('email')
  );
}

// Health check
app.get('/api/health', (_req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS count FROM employees').get();
  res.json({
    status: 'ok',
    database: 'sqlite',
    dbPath,
    employeeCount: row.count,
  });
});

// List employees with optional search & department filters
app.get('/api/employees', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';

  const clauses = [];
  const params = [];

  if (search) {
    clauses.push('(full_name LIKE ? OR email LIKE ? OR role LIKE ? OR phone LIKE ?)');
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  if (department && department !== 'All') {
    clauses.push('department = ?');
    params.push(department);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM employees ${where} ORDER BY id DESC`)
    .all(...params);

  res.json(rows);
});

// Get single employee by id
app.get('/api/employees/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid employee ID.' });
  }

  const employee = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
  if (!employee) {
    return res.status(404).json({ error: 'Employee not found.' });
  }

  return res.json(employee);
});

// Create employee
app.post('/api/employees', (req, res) => {
  const { valid, fields, data } = validateEmployeePayload(req.body);
  if (!valid) {
    return res.status(400).json({ error: 'Validation failed.', fields });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO employees (full_name, email, phone, department, role, salary, join_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.full_name,
      data.email,
      data.phone,
      data.department,
      data.role,
      data.salary,
      data.join_date
    );

    const created = db
      .prepare('SELECT * FROM employees WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json(created);
  } catch (err) {
    if (isUniqueEmailError(err)) {
      return res.status(409).json({
        error: 'An employee with this email already exists.',
        fields: { email: 'Email is already registered.' },
      });
    }
    throw err;
  }
});

// Update employee
app.put('/api/employees/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid employee ID.' });
  }

  const existing = db.prepare('SELECT id FROM employees WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Employee not found.' });
  }

  const { valid, fields, data } = validateEmployeePayload(req.body);
  if (!valid) {
    return res.status(400).json({ error: 'Validation failed.', fields });
  }

  try {
    db.prepare(`
      UPDATE employees
      SET full_name = ?,
          email = ?,
          phone = ?,
          department = ?,
          role = ?,
          salary = ?,
          join_date = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      data.full_name,
      data.email,
      data.phone,
      data.department,
      data.role,
      data.salary,
      data.join_date,
      id
    );

    const updated = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    return res.json(updated);
  } catch (err) {
    if (isUniqueEmailError(err)) {
      return res.status(409).json({
        error: 'An employee with this email already exists.',
        fields: { email: 'Email is already registered.' },
      });
    }
    throw err;
  }
});

// Delete employee
app.delete('/api/employees/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid employee ID.' });
  }

  const result = db.prepare('DELETE FROM employees WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Employee not found.' });
  }

  return res.json({ message: 'Employee deleted successfully.', id });
});

// Catch-all for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Employee API server running at http://localhost:${PORT}`);
  console.log(`SQLite database file: ${dbPath}`);
});
