import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  Plus,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../api/axios';
import { useAuthStore } from '../../../store/authStore';
import { hasPermission } from '../../../utils/permissions';

const PRIORITY_CLS = {
  URGENT: 'bg-rose-50 text-rose-700',
  HIGH: 'bg-amber-50 text-amber-700',
  MEDIUM: 'bg-sky-50 text-sky-700',
  LOW: 'bg-slate-100 text-slate-600',
};

export function TeamTasksPanel() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const canTasksOwn = hasPermission(currentUser, 'tasks.own');
  const canTasksManageAll = hasPermission(currentUser, 'tasks.manage_all');
  const canViewTasks = canTasksOwn || canTasksManageAll;

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskStatusFilter, setTaskStatusFilter] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    assignedTo: '',
    dueDate: '',
  });

  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['admin', 'ops-tasks', taskStatusFilter],
    queryFn: async () => {
      const qs = taskStatusFilter ? `?status=${taskStatusFilter}` : '';
      const { data } = await apiClient.get(`/admin/operations/tasks${qs}`);
      return data.data;
    },
    enabled: canViewTasks,
  });

  const { data: staffList = [] } = useQuery({
    queryKey: ['admin', 'staff-assignment-eligible'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/staff-assignment/eligible-staff');
      return data.data?.staff || [];
    },
    enabled: canTasksManageAll,
  });

  const createTaskMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/admin/operations/tasks', payload),
    onSuccess: () => {
      toast.success('Task created!');
      setTaskModalOpen(false);
      setTaskForm({ title: '', description: '', priority: 'MEDIUM', assignedTo: '', dueDate: '' });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to create task'),
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, payload }) => apiClient.patch(`/admin/operations/tasks/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/operations/tasks/${id}`),
    onSuccess: () => {
      toast.success('Task deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
  });

  const tasks = tasksData?.tasks || [];
  const taskSummary = tasksData?.summary || { total: 0, todo: 0, inProgress: 0, done: 0, urgent: 0 };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <CheckSquare className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Team Tasks</h3>
          <div className="flex flex-wrap gap-1.5 sm:ml-2">
            {[
              { id: '', label: `All (${taskSummary.total})` },
              { id: 'TODO', label: `To Do (${taskSummary.todo})` },
              { id: 'IN_PROGRESS', label: `In Progress (${taskSummary.inProgress})` },
              { id: 'DONE', label: `Done (${taskSummary.done})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTaskStatusFilter(f.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  taskStatusFilter === f.id
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {taskSummary.urgent > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700">
              <AlertCircle className="h-3 w-3" /> {taskSummary.urgent} Urgent
            </span>
          )}
        </div>

        {canTasksManageAll && (
          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> New Task
          </button>
        )}
      </div>

      {/* Tasks Grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {loadingTasks ? (
          <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
        ) : tasks.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            No tasks found. Click &ldquo;New Task&rdquo; to assign work to your team.
          </div>
        ) : (
          tasks.map((t) => (
            <div key={t._id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className={`text-sm font-bold ${t.status === 'DONE' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                    {t.title}
                  </h4>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${PRIORITY_CLS[t.priority] || PRIORITY_CLS.MEDIUM}`}>
                    {t.priority}
                  </span>
                </div>
                {t.description && <p className="mt-1 text-xs text-slate-500">{t.description}</p>}
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                  {t.assignedName && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {t.assignedName}
                    </span>
                  )}
                  {t.dueDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {new Date(t.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <select
                  value={t.status}
                  onChange={(e) =>
                    updateTaskMutation.mutate({ id: t._id, payload: { status: e.target.value } })
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
                <div className="flex items-center gap-1">
                  {t.status !== 'DONE' && (
                    <button
                      type="button"
                      onClick={() => updateTaskMutation.mutate({ id: t._id, payload: { status: 'DONE' } })}
                      className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                      title="Mark Done"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {canTasksManageAll && (
                    <button
                      type="button"
                      onClick={() => deleteTaskMutation.mutate(t._id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      title="Delete Task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Task Modal */}
      {taskModalOpen && canTasksManageAll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setTaskModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              createTaskMutation.mutate(taskForm);
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Create Team Task</h2>
              <button type="button" onClick={() => setTaskModalOpen(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <input
              required
              placeholder="Task Title *"
              value={taskForm.title}
              onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={taskForm.description}
              onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
            </div>
            <select
              value={taskForm.assignedTo}
              onChange={(e) => setTaskForm((p) => ({ ...p, assignedTo: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <option value="">-- Unassigned --</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name || s.email}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createTaskMutation.isPending}
                className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
