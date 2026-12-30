import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createEmployee,
  deleteEmployee,
  fetchEmployees,
  getHealth,
  updateEmployee,
} from './api.js';
import EmployeeForm from './components/EmployeeForm.jsx';
import EmployeeTable from './components/EmployeeTable.jsx';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export default function App() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking'); // checking | online | offline
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadHealth = useCallback(async () => {
    try {
      await getHealth();
      setApiStatus('online');
    } catch {
      setApiStatus('offline');
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEmployees({ search, department });
      setEmployees(data);
      setApiStatus('online');
    } catch (err) {
      setApiStatus('offline');
      showToast(
        err.message || 'Could not reach backend server. Make sure Node.js API is running.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [search, department, showToast]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEmployees();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadEmployees]);

  async function handleFormSubmit(payload) {
    setIsSubmitting(true);
    try {
      if (editingEmployee) {
        const updated = await updateEmployee(editingEmployee.id, payload);
        showToast(`Updated ${updated.full_name} successfully.`);
        setEditingEmployee(null);
      } else {
        const created = await createEmployee(payload);
        showToast(`Added ${created.full_name} to the database.`);
      }
      await loadEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to save employee.', 'error');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    try {
      await deleteEmployee(id);
      if (editingEmployee?.id === id) {
        setEditingEmployee(null);
      }
      showToast('Employee deleted from the database.');
      await loadEmployees();
    } catch (err) {
      showToast(err.message || 'Failed to delete employee.', 'error');
    } finally {
      setDeletingId(null);
    }
  }

  const stats = useMemo(() => {
    const count = employees.length;
    const departments = new Set(employees.map((e) => e.department)).size;
    const avgSalary =
      count > 0 ? employees.reduce((sum, e) => sum + Number(e.salary || 0), 0) / count : 0;
    return { count, departments, avgSalary };
  }, [employees]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div>
            <h1>Employee Directory</h1>
            <p className="header-subtitle">
              React Form &rarr; Node.js / Express REST API &rarr; SQLite Database
            </p>
          </div>
          <div className={`status-pill status-${apiStatus}`}>
            <span className="status-dot" />
            {apiStatus === 'online'
              ? 'API & SQL Connected'
              : apiStatus === 'offline'
                ? 'API Offline'
                : 'Connecting...'}
          </div>
        </div>
      </header>

      <main className="main-container">
        {toast && (
          <div
            role="status"
            className={`toast toast-${toast.type}`}
            onClick={() => setToast(null)}
          >
            <span>{toast.message}</span>
            <button type="button" className="toast-close" aria-label="Dismiss notification">
              &times;
            </button>
          </div>
        )}

        <section className="stats-grid" aria-label="Summary statistics">
          <div className="stat-card">
            <span className="stat-label">Employees Shown</span>
            <strong className="stat-value">{stats.count}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Active Departments</span>
            <strong className="stat-value">{stats.departments}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Average Salary</span>
            <strong className="stat-value">
              {stats.count > 0 ? currencyFormatter.format(stats.avgSalary) : '—'}
            </strong>
          </div>
        </section>

        <div className="workspace-grid">
          <EmployeeForm
            editingEmployee={editingEmployee}
            onSubmit={handleFormSubmit}
            onCancel={() => setEditingEmployee(null)}
            isSubmitting={isSubmitting}
          />
          <EmployeeTable
            employees={employees}
            loading={loading}
            search={search}
            onSearchChange={setSearch}
            department={department}
            onDepartmentChange={setDepartment}
            editingId={editingEmployee?.id ?? null}
            onEdit={setEditingEmployee}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
        </div>
      </main>
    </div>
  );
}
