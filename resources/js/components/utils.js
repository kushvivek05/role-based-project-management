import { useEffect, useState } from 'react';

export const roleLabels = {
  admin: 'Admin',
  project_manager: 'Project Manager',
  employee: 'Employee',
};

export const demoCredentials = {
  admin: 'admin@example.com',
  project_manager: 'manager@example.com',
  employee: 'employee@example.com',
};

export function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatNumber(value) {
  if (value === null || value === undefined) return '0';
  return new Intl.NumberFormat().format(Number(value) || 0);
}

export function formatDate(value) {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

export function friendlyError(message) {
  if (!message) return 'Something went wrong.';
  if (/SQLSTATE|Connection:|select \*/i.test(message)) {
    return 'The application database is not initialized yet. Run migrations and seeders, then try again.';
  }

  return message;
}

export function useTheme() {
  const [theme, setTheme] = useState(localStorage.getItem('pm_theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('pm_theme', theme);
  }, [theme]);

  return [theme, setTheme];
}
