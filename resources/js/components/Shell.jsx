import { useState } from 'react';
import { Activity, BarChart3, BriefcaseBusiness, ClipboardList, Clock3, LayoutDashboard, LogOut, Menu, Moon, Sun, ShieldCheck, Users, X } from 'lucide-react';
import { roleLabels, useTheme } from './utils';
import { ViewRouter } from './views/Views';

const navMap = {
  dashboard: ['Dashboard', LayoutDashboard],
  projects: ['Projects', BriefcaseBusiness],
  tasks: ['Tasks', ClipboardList],
  logs: ['Work Logs', Clock3],
  reports: ['Reports', BarChart3],
  users: ['Users', Users],
  audit: ['Audit', Activity],
};

export function Shell({ user, onLogout }) {
  const [view, setView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useTheme();

  const navItems = [
    'dashboard',
    'projects',
    'tasks',
    'logs',
    'reports',
    ...(user.role?.name === 'admin' ? ['users', 'audit'] : []),
  ];

  async function logout() {
    await fetch('/api/logout', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('pm_token')}` } }).catch(() => null);
    localStorage.removeItem('pm_token');
    localStorage.removeItem('pm_user');
    onLogout();
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="side-brand">
          <div className="brand-mark">
            <ShieldCheck size={20} />
          </div>
          <div>
            <strong>Workflow</strong>
            <span>{roleLabels[user.role?.name] || 'RBAC'}</span>
          </div>
          <button className="close-only icon-button" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav aria-label="Main navigation">
          {navItems.map((key) => {
            const [label, Icon] = navMap[key];
            return (
              <button
                key={key}
                className={`${view === key ? 'active' : ''}`}
                type="button"
                onClick={() => { setView(key); setSidebarOpen(false); }}
                aria-current={view === key ? 'page' : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>{navMap[view]?.[0] || 'Dashboard'}</h1>
          </div>
          <div className="top-actions">
            <button
              className="icon-button menu-button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <button
              className="icon-button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="user-chip">
              <span>{user.name?.slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{user.name}</strong>
              </div>
            </div>
            <button
              className="btn btn-outline-danger btn-sm"
              onClick={logout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div>
          <ViewRouter view={view} user={user} />
        </div>
      </section>
    </main>
  );
}
