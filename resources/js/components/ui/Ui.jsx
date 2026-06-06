import { AlertTriangle, ChevronDown, Clock3, Filter, Search } from 'lucide-react';
import { cx, formatDate } from '../utils';

const badgeClassMap = {
  active: 'bg-success',
  inactive: 'bg-danger',
  planning: 'bg-info text-dark',
  active_status: 'bg-primary',
  completed: 'bg-success',
  archived: 'bg-secondary',
  overdue: 'bg-danger',
  blocked: 'bg-danger',
  high: 'bg-danger',
  medium: 'bg-warning text-dark',
  low: 'bg-secondary',
  to_do: 'bg-info text-dark',
  in_progress: 'bg-primary',
  in_review: 'bg-secondary',
};

export function FilterBar({ filters, setFilters, fields }) {
  return (
    <section className="filter-bar">
      <div>
        <Filter size={18} />
        <strong>Filters</strong>
      </div>
      {fields.map(([key, label, options]) => (
        <div key={key}>
          <label htmlFor={`filter-${key}`}>{label}</label>
          {options ? (
            <select
              id={`filter-${key}`}
              value={filters[key] || ''}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
            >
              <option value="">All {label}</option>
              {options.map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}
            </select>
          ) : (
            <input
              id={`filter-${key}`}
              type="text"
              value={filters[key] || ''}
              onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
              placeholder={`Search ${label}...`}
            />
          )}
        </div>
      ))}
    </section>
  );
}

export function Panel({ title, icon: Icon, children }) {
  return (
    <section className="panel">
      <div className="card-header">
        {Icon && <Icon size={18} />}
        <h2>{title}</h2>
      </div>
      <div className="card-body">{children}</div>
    </section>
  );
}

export function ResponsiveTable({ rows, columns, compact = false }) {
  return (
    <div className='table-shell'>
      <table role="grid">
        <thead>
          <tr>
            {columns.map(([, label]) => (
              <th key={label} scope="col" role="columnheader">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(([key, label, render]) => (
                <td key={key} data-label={label}>
                  {render ? render(row) : row[key] ?? 'N/A'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length ? <EmptyState /> : null}
    </div>
  );
}

export function ProgressRing({ value }) {
  const degrees = Math.max(0, Math.min(100, value)) * 3.6;

  return (
    <div className="progress-wrap d-flex flex-column align-items-center gap-3 text-center">
      <div className="progress-ring" style={{ '--degrees': `${degrees}deg` }}>
        <strong>{value}%</strong>
        <span>complete</span>
      </div>
      <p className="muted mb-0">Completion is calculated from completed tasks across the records available to this role.</p>
    </div>
  );
}

export function ActivityList({ items = [] }) {
  if (!items?.length) return <EmptyState />;

  return (
    <div className="activity-list row g-3">
      {items.map((item, index) => (
        <article className="col-12" key={item.id || item.employee_id || index}>
          <div className="card rounded-3 border">
            <div className="card-body">
              <strong>{item.employee?.name || item.description || 'Activity'}</strong>
              <p className="mb-2 text-muted">{item.logs_count ? `${item.logs_count} logs submitted` : `${item.hours_worked || item.total_hours || 0} hours logged`}</p>
              <span className="text-muted small">{item.created_at ? formatDate(item.created_at) : 'Current period'}</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function StatusPill({ value }) {
  const normalized = String(value).replaceAll('_', '-');
  const classes = badgeClassMap[value] || badgeClassMap[normalized] || 'bg-secondary';
  return <span className={`badge rounded-pill ${classes}`}>{String(value).replaceAll('_', ' ')}</span>;
}

export function EmptyState() {
  return (
    <div className="empty-state card border-0 shadow-sm p-4 text-center">
      <div className="mb-3 d-flex justify-content-center"><Search size={24} /></div>
      <p className="mb-0">No records found.</p>
    </div>
  );
}

export function FormErrorList({ errors }) {
  const entries = Object.entries(errors || {});
  if (!entries.length) return null;

  return (
    <div className="form-errors alert alert-danger">
      {entries.map(([field, messages]) => (
        <p key={field} className="mb-2"><strong>{field.replaceAll('_', ' ')}:</strong> {Array.isArray(messages) ? messages.join(' ') : messages}</p>
      ))}
    </div>
  );
}

export function StateGate({ loading, error, children }) {
  if (loading) return <div className="loading card border-0 shadow-sm p-4 text-center"><ChevronDown size={22} /> Loading workspace data...</div>;
  if (error) return <div className="error-box alert alert-warning d-flex align-items-center gap-2"><AlertTriangle size={21} /> {error}</div>;
  return children;
}
