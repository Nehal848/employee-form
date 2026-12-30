import { useState } from 'react';
import { DEPARTMENTS } from './EmployeeForm.jsx';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatDate(isoDate) {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function EmployeeTable({
  employees,
  loading,
  search,
  onSearchChange,
  department,
  onDepartmentChange,
  editingId,
  onEdit,
  onDelete,
  deletingId,
}) {
  const [confirmId, setConfirmId] = useState(null);

  async function handleConfirmDelete(id) {
    await onDelete(id);
    setConfirmId(null);
  }

  return (
    <section className="card table-card" aria-labelledby="directory-heading">
      <div className="card-header table-header">
        <div>
          <h2 id="directory-heading">Employee Records</h2>
          <p className="card-subtitle">
            {loading
              ? 'Loading from database...'
              : `${employees.length} ${employees.length === 1 ? 'employee' : 'employees'} shown`}
          </p>
        </div>

        <div className="filters">
          <input
            type="search"
            className="filter-input"
            placeholder="Search name, email, role..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search employees"
          />
          <select
            className="filter-select"
            value={department}
            onChange={(e) => onDepartmentChange(e.target.value)}
            aria-label="Filter by department"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Fetching employees from the server...</div>
      ) : employees.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">No employees found</p>
          <p className="empty-text">
            {search || department !== 'All'
              ? 'Try clearing your search or department filter.'
              : 'Use the form on the left to add your first employee.'}
          </p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="employee-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Employee</th>
                <th>Department & Role</th>
                <th>Phone</th>
                <th>Salary</th>
                <th>Joined</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const isEditing = editingId === emp.id;
                const isConfirming = confirmId === emp.id;
                const isDeleting = deletingId === emp.id;

                return (
                  <tr key={emp.id} className={isEditing ? 'row-editing' : ''}>
                    <td className="mono muted">#{emp.id}</td>
                    <td>
                      <div className="emp-name">{emp.full_name}</div>
                      <div className="emp-email">{emp.email}</div>
                    </td>
                    <td>
                      <span className="dept-pill">{emp.department}</span>
                      <div className="emp-role">{emp.role}</div>
                    </td>
                    <td className="nowrap">{emp.phone}</td>
                    <td className="nowrap mono">{currencyFormatter.format(emp.salary)}</td>
                    <td className="nowrap muted">{formatDate(emp.join_date)}</td>
                    <td className="actions-col">
                      {isConfirming ? (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleConfirmDelete(emp.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmId(null)}
                            disabled={isDeleting}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onEdit(emp)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => setConfirmId(emp.id)}
                            disabled={isDeleting}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
