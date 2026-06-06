import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, BriefcaseBusiness, CalendarClock, CheckCircle2, ClipboardList, Clock3, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useApi } from '../useApi';
import { api } from '../api';
import { roleLabels, formatDate, formatNumber } from '../utils';
import { FilterBar, FormErrorList, Panel, ResponsiveTable, ProgressRing, ActivityList, StatusPill, EmptyState, StateGate } from '../ui/Ui';

const projectStatuses = ['planning', 'active', 'completed', 'archived'];
const taskPriorities = ['low', 'medium', 'high', 'critical'];
const taskStatusValues = ['to_do', 'in_progress', 'in_review', 'completed', 'blocked'];

export function ViewRouter({ view, user }) {
  switch (view) {
    case 'dashboard':
      return <Dashboard user={user} />;
    case 'projects':
      return <Projects user={user} />;
    case 'tasks':
      return <Tasks user={user} />;
    case 'logs':
      return <Logs user={user} />;
    case 'reports':
      return <Reports />;
    case 'users':
      return <UsersView user={user} />;
    default:
      return <Audit />;
  }
}

function Dashboard({ user }) {
  const { loading, error, data } = useApi('/dashboard', []);
  const role = user.role?.name;
  const cards = dashboardCards(role, data || {});

  return (
    <section className="view-stack container-fluid">
      <HeroBand user={user} />
      <StateGate loading={loading} error={error}>
        <div className="metric-grid row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
          {cards.map(([label, value, Icon, tone]) => <MetricCard key={label} label={label} value={value} icon={Icon} tone={tone} />)}
        </div>
        <div className="content-grid row row-cols-1 row-cols-md-2 g-3 mt-3">
          <div className="col"><Panel title="Progress Overview" icon={BarChart3}><ProgressRing value={data?.progress?.completion_percent || 0} /></Panel></div>
          <div className="col"><Panel title={role === 'employee' ? 'Recent Activity' : 'Productivity Signals'} icon={Sparkles}><ActivityList items={role === 'employee' ? data?.recent_activity_logs : data?.employee_productivity} /></Panel></div>
        </div>
      </StateGate>
    </section>
  );
}

function dashboardCards(role, data) {
  if (role === 'admin') {
    return [
      ['Total Projects', data.total_projects, BriefcaseBusiness, 'blue'],
      ['Total Tasks', data.total_tasks, ClipboardList, 'green'],
      ['Active Employees', data.active_employees, Users, 'violet'],
      ['Overdue Tasks', data.overdue_tasks, AlertTriangle, 'red'],
      ['Completed Tasks', data.completed_tasks, CheckCircle2, 'yellow'],
    ];
  }

  if (role === 'project_manager') {
    return [
      ['Managed Projects', data.managed_projects, BriefcaseBusiness, 'blue'],
      ['Active Tasks', data.active_tasks, ClipboardList, 'green'],
      ['Upcoming Deadlines', data.upcoming_deadlines, CalendarClock, 'yellow'],
      ['Productivity Records', data.employee_productivity?.length || 0, Users, 'violet'],
    ];
  }

  return [
    ['Assigned Tasks', data.assigned_tasks, ClipboardList, 'blue'],
    ['Due Soon', data.tasks_due_soon, CalendarClock, 'yellow'],
    ['Completed', data.completed_tasks, CheckCircle2, 'green'],
    ['Recent Logs', data.recent_activity_logs?.length || 0, Clock3, 'violet'],
  ];
}

function HeroBand({ user }) {
  return (
    <section className="hero-band">
      <div>
        <p className="eyebrow">{roleLabels[user.role?.name]}</p>
        <h2>Everything that needs attention, scoped to your role.</h2>
      </div>
      <div className="hero-cardlets">
        <span><Users size={17} /> RBAC Active</span>
        <span><CalendarClock size={17} /> Deadline Watch</span>
      </div>
    </section>
  );
}

function MetricCard({ label, value, icon: Icon, tone }) {
  return (
    <article className={`metric-card ${tone || ''}`}>
      <div className="metric-header">
        <Icon size={20} aria-hidden="true" />
        <span className="metric-label">{label}</span>
      </div>
      <strong className="metric-value">{formatNumber(value)}</strong>
    </article>
  );
}

function Projects({ user }) {
  const isAdmin = user.role?.name === 'admin';
  const [filters, setFilters] = useState({ status: '', manager_id: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [managers, setManagers] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'planning',
    manager_id: '',
  });

  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { loading, error, data } = useApi(`/projects${query ? `?${query}` : ''}`, [query, refreshKey]);

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    api.get('/users?role=project_manager&per_page=100')
      .then((result) => setManagers(result.data || []))
      .catch(() => setManagers([]));
  }, [isAdmin, refreshKey]);

  function openProjectForm(project = null) {
    setEditingProject(project);
    setFormErrors({});
    setProjectForm({
      name: project?.name || '',
      description: project?.description || '',
      start_date: project?.start_date ? project.start_date.slice(0, 10) : '',
      end_date: project?.end_date ? project.end_date.slice(0, 10) : '',
      status: project?.status || 'planning',
      manager_id: project?.manager_id ? String(project.manager_id) : '',
    });
    setFormVisible(true);
  }

  async function saveProject(event) {
    event?.preventDefault();
    setSaving(true);
    setFormErrors({});

    try {
      const payload = {
        ...projectForm,
        manager_id: Number(projectForm.manager_id),
      };

      if (editingProject) {
        await api.patch(`/projects/${editingProject.id}`, payload);
      } else {
        await api.post('/projects', payload);
      }

      setFormVisible(false);
      setEditingProject(null);
      setRefreshKey((current) => current + 1);
    } catch (err) {
      if (err.details) {
        setFormErrors(err.details);
      } else {
        alert(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(project) {
    if (!window.confirm('Delete this project? This will remove all related task data.')) {
      return;
    }

    await api.delete(`/projects/${project.id}`);
    setRefreshKey((current) => current + 1);
  }

  async function archiveProject(project) {
    if (!window.confirm(`Archive ${project.name}?`)) {
      return;
    }

    await api.post(`/projects/${project.id}/archive`);
    setRefreshKey((current) => current + 1);
  }

  const columns = [
    ['name', 'Project'],
    ['status', 'Status', (row) => <StatusPill value={row.status} />],
    ['manager', 'Manager', (row) => row.manager?.name || 'Unassigned'],
    ['dates', 'Timeline', (row) => `${formatDate(row.start_date)} - ${formatDate(row.end_date)}`],
    ['progress', 'Progress', (row) => `${row.completed_tasks_count || 0}/${row.tasks_count || 0} tasks`],
  ];

  if (isAdmin) {
    columns.push(['actions', 'Actions', (row) => (
      <div className="row-actions d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => openProjectForm(row)}>Edit</button>
        <button type="button" className="btn btn-outline-warning btn-sm" onClick={() => archiveProject(row)}>Archive</button>
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => deleteProject(row)}>Delete</button>
      </div>
    )]);
  }

  return (
    <section className="view-stack container-fluid">
      <div className="view-toolbar d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-3">
        <FilterBar
          filters={filters}
          setFilters={setFilters}
          fields={[
            ['status', 'Status', projectStatuses],
            ['manager_id', 'Manager ID', null],
          ]}
        />
        {isAdmin ? (
          <button className="btn btn-primary" type="button" onClick={() => openProjectForm()}>New Project</button>
        ) : null}
      </div>

      {formVisible ? (
        <Panel title={editingProject ? 'Edit Project' : 'New Project'} icon={BriefcaseBusiness}>
          <form className="stack-form row g-3" onSubmit={saveProject}>
            <FormErrorList errors={formErrors} />
            <div className="col-12 col-md-6">
              <label className="form-label">Name</label>
              <input className="form-control" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} required />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Start Date</label>
              <input className="form-control" type="date" value={projectForm.start_date} onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">End Date</label>
              <input className="form-control" type="date" value={projectForm.end_date} onChange={(e) => setProjectForm({ ...projectForm, end_date: e.target.value })} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Status</label>
              <select className="form-select" value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}>
                {projectStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Manager</label>
              <select className="form-select" value={projectForm.manager_id} onChange={(e) => setProjectForm({ ...projectForm, manager_id: e.target.value })} required>
                <option value="">Select manager</option>
                {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}
              </select>
            </div>
            <div className="col-12 d-flex flex-wrap gap-2 justify-content-end">
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Project'}</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => { setFormVisible(false); setEditingProject(null); }}>Cancel</button>
            </div>
          </form>
        </Panel>
      ) : null}

      <StateGate loading={loading} error={error}>
        <ResponsiveTable rows={data?.data || []} columns={columns} />
      </StateGate>
    </section>
  );
}

function Tasks({ user }) {
  const canManage = ['admin', 'project_manager'].includes(user.role?.name);
  const [filters, setFilters] = useState({ status: '', priority: '', employee_id: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const [formVisible, setFormVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    project_id: '',
    name: '',
    description: '',
    priority: 'medium',
    status: 'to_do',
    deadline: '',
    employee_id: '',
    estimated_hours: '',
  });
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(null);

  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
  const { loading, error, data } = useApi(`/tasks${query ? `?${query}` : ''}`, [query, refreshKey]);

  useEffect(() => {
    if (!canManage) {
      return;
    }

    api.get('/projects?per_page=100')
      .then((result) => setProjects(result.data || []))
      .catch(() => setProjects([]));

    api.get('/employees')
      .then((result) => setEmployees(result || []))
      .catch(() => setEmployees([]));
  }, [canManage, refreshKey]);

  function openTaskForm(task = null) {
    setEditingTask(task);
    setFormErrors({});
    setTaskForm({
      project_id: task?.project_id ? String(task.project_id) : '',
      name: task?.name || '',
      description: task?.description || '',
      priority: task?.priority || 'medium',
      status: task?.status || 'to_do',
      deadline: task?.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : '',
      employee_id: task?.assignment?.employee_id ? String(task.assignment.employee_id) : '',
      estimated_hours: task?.estimated_hours ? String(task.estimated_hours) : '',
    });
    setFormVisible(true);
  }

  async function saveTask(event) {
    event?.preventDefault();
    setSaving(true);
    setFormErrors({});

    try {
      const payload = {
        project_id: Number(taskForm.project_id),
        name: taskForm.name,
        description: taskForm.description,
        priority: taskForm.priority,
        status: taskForm.status,
        deadline: taskForm.deadline,
        employee_id: taskForm.employee_id ? Number(taskForm.employee_id) : null,
        estimated_hours: taskForm.estimated_hours ? Number(taskForm.estimated_hours) : null,
      };

      if (editingTask) {
        await api.patch(`/tasks/${editingTask.id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }

      setFormVisible(false);
      setEditingTask(null);
      setRefreshKey((current) => current + 1);
    } catch (err) {
      if (err.details) {
        setFormErrors(err.details);
      } else {
        alert(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteTask(task) {
    if (!window.confirm('Delete this task?')) {
      return;
    }

    await api.delete(`/tasks/${task.id}`);
    setRefreshKey((current) => current + 1);
  }

  async function updateStatus(task, status) {
    setUpdating(task.id);

    try {
      await api.patch(`/tasks/${task.id}/status`, { status });
      setRefreshKey((current) => current + 1);
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(null);
    }
  }

  return (
    <section className="view-stack container-fluid">
      <div className="view-toolbar d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-3">
        <FilterBar
          filters={filters}
          setFilters={setFilters}
          fields={[
            ['status', 'Status', taskStatusValues],
            ['priority', 'Priority', taskPriorities],
            ['employee_id', 'Employee ID', null],
          ]}
        />
        {canManage ? (
          <button className="btn btn-primary" type="button" onClick={() => openTaskForm()}>New Task</button>
        ) : null}
      </div>

      {formVisible ? (
        <Panel title={editingTask ? 'Edit Task' : 'New Task'} icon={ClipboardList}>
          <form className="stack-form row g-3" onSubmit={saveTask}>
            <FormErrorList errors={formErrors} />
            <div className="col-12 col-md-6">
              <label className="form-label">Project</label>
              <select className="form-select" value={taskForm.project_id} onChange={(e) => setTaskForm({ ...taskForm, project_id: e.target.value })} required>
                <option value="">Select project</option>
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Name</label>
              <input className="form-control" value={taskForm.name} onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })} required />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Priority</label>
              <select className="form-select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                {taskPriorities.map((priority) => <option key={priority} value={priority}>{priority.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Status</label>
              <select className="form-select" value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
                {taskStatusValues.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Employee</label>
              <select className="form-select" value={taskForm.employee_id} onChange={(e) => setTaskForm({ ...taskForm, employee_id: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Deadline</label>
              <input className="form-control" type="datetime-local" value={taskForm.deadline} onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Estimated Hours</label>
              <input className="form-control" type="number" min="0" step="0.25" value={taskForm.estimated_hours} onChange={(e) => setTaskForm({ ...taskForm, estimated_hours: e.target.value })} />
            </div>
            <div className="col-12 d-flex flex-wrap gap-2 justify-content-end">
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Task'}</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => { setFormVisible(false); setEditingTask(null); }}>Cancel</button>
            </div>
          </form>
        </Panel>
      ) : null}

      <StateGate loading={loading} error={error}>
        <div className="task-grid row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {(data?.data || []).map((task) => (
            <article className="task-card card h-100" key={task.id}>
              <div className="card-body d-flex flex-column h-100">
                <div className="task-head d-flex justify-content-between align-items-center mb-3">
                  <StatusPill value={task.priority} />
                  <span className="text-muted"><CalendarClock size={15} /> {formatDate(task.deadline)}</span>
                </div>
                <h3 className="h5">{task.name}</h3>
                <p className="text-muted mb-3">{task.description || 'No description provided.'}</p>
                <div className="task-meta d-flex flex-wrap gap-2 text-muted mb-3">
                  <span>{task.project?.name}</span>
                  <span>{task.assignment?.employee?.name || 'Unassigned'}</span>
                </div>
                <div className="task-actions mt-auto d-flex flex-column gap-3">
                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    <StatusPill value={task.status} />
                    {user.role?.name === 'employee' ? (
                      <select className="form-select form-select-sm w-auto" disabled={updating === task.id} value={task.status} onChange={(e) => updateStatus(task, e.target.value)}>
                        {taskStatusValues.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                      </select>
                    ) : null}
                  </div>
                  {canManage ? (
                    <div className="row-actions d-flex flex-wrap gap-2">
                      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => openTaskForm(task)}>Edit</button>
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => deleteTask(task)}>Delete</button>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </StateGate>
    </section>
  );
}

function Logs({ user }) {
  const [taskId, setTaskId] = useState('');
  const [form, setForm] = useState({ description: '', hours_worked: '1' });
  const { loading, error, data } = useApi('/tasks?per_page=50', []);
  const selectedTask = taskId || data?.data?.[0]?.id;
  const logs = useApi(selectedTask ? `/tasks/${selectedTask}/work-logs` : '/tasks/0/work-logs', [selectedTask]);

  async function submit(event) {
    event.preventDefault();
    await api.post(`/tasks/${selectedTask}/work-logs`, form);
    setForm({ description: '', hours_worked: '1' });
    window.location.reload();
  }

  return (
    <section className="content-grid logs-layout row row-cols-1 row-cols-lg-2 g-3">
      <div className="col">
        <Panel title="Task Logs" icon={Clock3}>
          <StateGate loading={loading || logs.loading} error={error || logs.error}>
            <div className="mb-3">
              <label className="form-label">Task</label>
              <select className="form-select" value={selectedTask || ''} onChange={(e) => setTaskId(e.target.value)}>
                {(data?.data || []).map((task) => <option value={task.id} key={task.id}>{task.name}</option>)}
              </select>
            </div>

            <div className="activity-list row g-3">
              {(logs.data?.data || []).map((log) => (
                <article className="col-12" key={log.id}>
                  <div className="card rounded-3 border">
                    <div className="card-body">
                      <strong>{log.employee?.name}</strong>
                      <p>{log.description}</p>
                      <span className="text-muted small">{log.hours_worked} hours • {formatDate(log.created_at)}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </StateGate>
        </Panel>
      </div>

      {user.role?.name === 'employee' ? (
        <div className="col">
          <Panel title="Submit Work Log" icon={ClipboardList}>
            <form className="stack-form row g-3" onSubmit={submit}>
              <div className="col-12">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </div>
              <div className="col-12">
                <label className="form-label">Hours</label>
                <input className="form-control" type="number" min="0.25" step="0.25" value={form.hours_worked} onChange={(e) => setForm({ ...form, hours_worked: e.target.value })} required />
              </div>
              <div className="col-12">
                <button className="btn btn-primary">Submit Log</button>
              </div>
            </form>
          </Panel>
        </div>
      ) : (
        <div className="col">
          <Panel title="Manager Review" icon={ShieldCheck}>
            <p className="muted">Open a task log from the list to review employee progress and reply through the API.</p>
          </Panel>
        </div>
      )}
    </section>
  );
}

function Reports() {
  const projects = useApi('/reports/projects', []);
  const employees = useApi('/reports/employees', []);

  return (
    <section className="view-stack container-fluid">
      <div className="content-grid row row-cols-1 row-cols-md-2 g-3">
        <div className="col">
          <Panel title="Project Report" icon={BriefcaseBusiness}>
            <StateGate loading={projects.loading} error={projects.error}>
              <ResponsiveTable
                rows={projects.data?.data || []}
                columns={[
                  ['name', 'Project'],
                  ['completion_percent', 'Completion', (row) => `${row.completion_percent}%`],
                  ['total_tasks', 'Total'],
                  ['completed_tasks', 'Done'],
                  ['pending_tasks', 'Pending'],
                ]}
                compact
              />
            </StateGate>
          </Panel>
        </div>
        <div className="col">
          <Panel title="Employee Report" icon={Users}>
            <StateGate loading={employees.loading} error={employees.error}>
              <ResponsiveTable
                rows={employees.data?.data || []}
                columns={[
                  ['name', 'Employee'],
                  ['assigned_tasks', 'Assigned'],
                  ['completed_tasks', 'Completed'],
                  ['total_hours_logged', 'Hours'],
                  ['avg_completion_hours', 'Avg Hours'],
                ]}
                compact
              />
            </StateGate>
          </Panel>
        </div>
      </div>
    </section>
  );
}

function UsersView({ user }) {
  const isAdmin = user.role?.name === 'admin';
  const [refreshKey, setRefreshKey] = useState(0);
  const [formVisible, setFormVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role_id: '',
    is_active: true,
  });

  const { loading, error, data } = useApi('/users?per_page=50', [refreshKey]);

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

    api.get('/roles')
      .then((result) => setRoles(result || []))
      .catch(() => setRoles([]));
  }, [isAdmin, refreshKey]);

  function openUserForm(userRecord = null) {
    setEditingUser(userRecord);
    setFormErrors({});
    setUserForm({
      name: userRecord?.name || '',
      email: userRecord?.email || '',
      password: '',
      role_id: userRecord?.role?.id ? String(userRecord.role.id) : '',
      is_active: userRecord ? Boolean(userRecord.is_active) : true,
    });
    setFormVisible(true);
  }

  async function saveUser(event) {
    event?.preventDefault();
    setSaving(true);
    setFormErrors({});

    try {
      const payload = {
        name: userForm.name,
        email: userForm.email,
        role_id: Number(userForm.role_id),
        is_active: Boolean(userForm.is_active),
      };

      if (userForm.password) {
        payload.password = userForm.password;
      }

      if (editingUser) {
        await api.patch(`/users/${editingUser.id}`, payload);
      } else {
        await api.post('/users', { ...payload, password: userForm.password || 'password' });
      }

      setFormVisible(false);
      setEditingUser(null);
      setRefreshKey((current) => current + 1);
    } catch (err) {
      if (err.details) {
        setFormErrors(err.details);
      } else {
        alert(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function deactivateUser(userRecord) {
    if (!window.confirm(`Deactivate ${userRecord.name}?`)) {
      return;
    }

    await api.delete(`/users/${userRecord.id}`);
    setRefreshKey((current) => current + 1);
  }

  const columns = [
    ['name', 'Name'],
    ['email', 'Email'],
    ['role', 'Role', (row) => roleLabels[row.role?.name] || row.role?.name],
    ['is_active', 'Status', (row) => <StatusPill value={row.is_active ? 'active' : 'inactive'} />],
  ];

  if (isAdmin) {
    columns.push(['actions', 'Actions', (row) => (
      <div className="row-actions d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => openUserForm(row)}>Edit</button>
        <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => deactivateUser(row)}>Deactivate</button>
      </div>
    )]);
  }

  return (
    <section className="view-stack container-fluid">
      {isAdmin ? (
        <div className="view-toolbar d-flex justify-content-end mb-3">
          <button className="btn btn-primary" type="button" onClick={() => openUserForm()}>New User</button>
        </div>
      ) : null}

      {formVisible ? (
        <Panel title={editingUser ? 'Edit User' : 'New User'} icon={Users}>
          <form className="stack-form row g-3" onSubmit={saveUser}>
            <FormErrorList errors={formErrors} />
            <div className="col-12 col-md-6">
              <label className="form-label">Name</label>
              <input className="form-control" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Email</label>
              <input className="form-control" type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Role</label>
              <select className="form-select" value={userForm.role_id} onChange={(e) => setUserForm({ ...userForm, role_id: e.target.value })} required>
                <option value="">Select role</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.label || role.name}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label">Password</label>
              <input
                className="form-control"
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                placeholder={editingUser ? 'Leave blank to keep current password' : 'Password'}
                {...(editingUser ? {} : { required: true })}
              />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="isActive"
                  checked={userForm.is_active}
                  onChange={(e) => setUserForm({ ...userForm, is_active: e.target.checked })}
                />
                <label className="form-check-label" htmlFor="isActive">Active account</label>
              </div>
            </div>
            <div className="col-12 d-flex flex-wrap gap-2 justify-content-end">
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save User'}</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => { setFormVisible(false); setEditingUser(null); }}>Cancel</button>
            </div>
          </form>
        </Panel>
      ) : null}

      <StateGate loading={loading} error={error}>
        <ResponsiveTable
          rows={data?.data || []}
          columns={columns}
        />
      </StateGate>
    </section>
  );
}

function Audit() {
  const { loading, error, data } = useApi('/audit-logs', []);

  return (
    <StateGate loading={loading} error={error}>
      <ResponsiveTable
        rows={data?.data || []}
        columns={[
          ['action', 'Action'],
          ['user', 'User', (row) => row.user?.name || 'System'],
          ['entity_type', 'Entity', (row) => row.entity_type?.split('\\').pop() || 'N/A'],
          ['created_at', 'Time', (row) => formatDate(row.created_at)],
        ]}
      />
    </StateGate>
  );
}
