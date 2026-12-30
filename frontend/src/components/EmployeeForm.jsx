import { useEffect, useState } from 'react';

export const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Human Resources',
  'Finance',
  'Marketing',
  'Operations',
  'Sales',
];

const EMPTY_FORM = {
  full_name: '',
  email: '',
  phone: '',
  department: 'Engineering',
  role: '',
  salary: '',
  join_date: new Date().toISOString().slice(0, 10),
};

function validateClient(values) {
  const errors = {};
  if (values.full_name.trim().length < 2) {
    errors.full_name = 'Full name must be at least 2 characters.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!/^[+\d()\s-]{7,20}$/.test(values.phone.trim())) {
    errors.phone = 'Please enter a valid phone number (7–20 characters).';
  }
  if (!values.department.trim()) {
    errors.department = 'Department is required.';
  }
  if (!values.role.trim()) {
    errors.role = 'Role / job title is required.';
  }
  const salaryNum = Number(values.salary);
  if (values.salary === '' || !Number.isFinite(salaryNum) || salaryNum < 0) {
    errors.salary = 'Salary must be a valid non-negative number.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.join_date)) {
    errors.join_date = 'Please select a valid join date.';
  }
  return errors;
}

export default function EmployeeForm({ editingEmployee, onSubmit, onCancel, isSubmitting }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingEmployee) {
      setValues({
        full_name: editingEmployee.full_name || '',
        email: editingEmployee.email || '',
        phone: editingEmployee.phone || '',
        department: editingEmployee.department || 'Engineering',
        role: editingEmployee.role || '',
        salary: String(editingEmployee.salary ?? ''),
        join_date: editingEmployee.join_date || new Date().toISOString().slice(0, 10),
      });
    } else {
      setValues({
        ...EMPTY_FORM,
        join_date: new Date().toISOString().slice(0, 10),
      });
    }
    setErrors({});
  }, [editingEmployee]);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function handleReset() {
    if (editingEmployee) {
      onCancel();
    } else {
      setValues({
        ...EMPTY_FORM,
        join_date: new Date().toISOString().slice(0, 10),
      });
      setErrors({});
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateClient(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const payload = {
      ...values,
      full_name: values.full_name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      department: values.department.trim(),
      role: values.role.trim(),
      salary: Number(values.salary),
    };

    try {
      await onSubmit(payload);
      if (!editingEmployee) {
        setValues({
          ...EMPTY_FORM,
          join_date: new Date().toISOString().slice(0, 10),
        });
      }
      setErrors({});
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setErrors(err.fields);
      }
    }
  }

  const isEditing = Boolean(editingEmployee);

  return (
    <section className="card form-card" aria-labelledby="form-heading">
      <div className="card-header">
        <div>
          <h2 id="form-heading">{isEditing ? 'Edit Employee' : 'Add New Employee'}</h2>
          <p className="card-subtitle">
            {isEditing
              ? `Updating record #${editingEmployee.id}`
              : 'Enter employee details to save to SQLite via the REST API.'}
          </p>
        </div>
        {isEditing && <span className="badge badge-amber">Editing #{editingEmployee.id}</span>}
      </div>

      <form className="employee-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field field-full">
            <label htmlFor="full_name">
              Full Name <span className="required">*</span>
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              placeholder="e.g. Aarav Sharma"
              value={values.full_name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.full_name)}
              disabled={isSubmitting}
            />
            {errors.full_name && <span className="field-error">{errors.full_name}</span>}
          </div>

          <div className="field">
            <label htmlFor="email">
              Email Address <span className="required">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="name@company.com"
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              disabled={isSubmitting}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="field">
            <label htmlFor="phone">
              Phone Number <span className="required">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="+1 555 234 5678"
              value={values.phone}
              onChange={handleChange}
              aria-invalid={Boolean(errors.phone)}
              disabled={isSubmitting}
            />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
          </div>

          <div className="field">
            <label htmlFor="department">
              Department <span className="required">*</span>
            </label>
            <select
              id="department"
              name="department"
              value={values.department}
              onChange={handleChange}
              aria-invalid={Boolean(errors.department)}
              disabled={isSubmitting}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {errors.department && <span className="field-error">{errors.department}</span>}
          </div>

          <div className="field">
            <label htmlFor="role">
              Role / Job Title <span className="required">*</span>
            </label>
            <input
              id="role"
              name="role"
              type="text"
              placeholder="e.g. Software Engineer"
              value={values.role}
              onChange={handleChange}
              aria-invalid={Boolean(errors.role)}
              disabled={isSubmitting}
            />
            {errors.role && <span className="field-error">{errors.role}</span>}
          </div>

          <div className="field">
            <label htmlFor="salary">
              Annual Salary (USD) <span className="required">*</span>
            </label>
            <input
              id="salary"
              name="salary"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 75000"
              value={values.salary}
              onChange={handleChange}
              aria-invalid={Boolean(errors.salary)}
              disabled={isSubmitting}
            />
            {errors.salary && <span className="field-error">{errors.salary}</span>}
          </div>

          <div className="field">
            <label htmlFor="join_date">
              Join Date <span className="required">*</span>
            </label>
            <input
              id="join_date"
              name="join_date"
              type="date"
              value={values.join_date}
              onChange={handleChange}
              aria-invalid={Boolean(errors.join_date)}
              disabled={isSubmitting}
            />
            {errors.join_date && <span className="field-error">{errors.join_date}</span>}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing
                ? 'Saving Changes...'
                : 'Adding Employee...'
              : isEditing
                ? 'Save Changes'
                : 'Add Employee'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={isSubmitting}
          >
            {isEditing ? 'Cancel Edit' : 'Clear Form'}
          </button>
        </div>
      </form>
    </section>
  );
}
