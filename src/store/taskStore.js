import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

const DEFAULT_TASK = {
  title: '',
  description: '',
  startTime: null,
  endTime: null,
  priority: 'medium',
  category: 'personal',
  completed: false,
  completedAt: null,
  recurring: 'none',
  tags: [],
};

function minutesFromMidnight(time24) {
  if (!time24) return null;
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}

/** Incomplete first, then by start time (soonest upcoming first), no-time last. */
function sortByUpcomingTime(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;

    const aM = minutesFromMidnight(a.startTime);
    const bM = minutesFromMidnight(b.startTime);

    if (aM === null && bM === null) {
      return (a.title || '').localeCompare(b.title || '');
    }
    if (aM === null) return 1;
    if (bM === null) return -1;
    if (aM !== bM) return aM - bM;

    return (a.title || '').localeCompare(b.title || '');
  });
}

const useTaskStore = create((set, get) => ({
  tasks: [],
  loading: true,

  loadTasks: async () => {
    if (!window.electronAPI?.tasks) {
      set({ tasks: [], loading: false });
      return;
    }
    const tasks = await window.electronAPI.tasks.get();
    set({ tasks, loading: false });
  },

  _persist: async (tasks) => {
    if (window.electronAPI?.tasks) {
      await window.electronAPI.tasks.save(tasks);
    }
    set({ tasks });
  },

  addTask: (data) => {
    const task = {
      ...DEFAULT_TASK,
      id: uuidv4(),
      targetDate: format(new Date(), 'yyyy-MM-dd'),
      createdAt: new Date().toISOString(),
      ...data,
    };
    get()._persist([...get().tasks, task]);
    return task;
  },

  updateTask: (id, updates) => {
    get()._persist(get().tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  },

  toggleTask: (id) => {
    get()._persist(
      get().tasks.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
          : t
      )
    );
  },

  deleteTask: (id) => {
    get()._persist(get().tasks.filter((t) => t.id !== id));
  },

  duplicateTask: (id) => {
    const src = get().tasks.find((t) => t.id === id);
    if (!src) return;
    get()._persist([
      ...get().tasks,
      {
        ...src,
        id: uuidv4(),
        title: src.title + ' (copy)',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
    ]);
  },

  getTodaysTasks: () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const dow = new Date().getDay();
    const todayTasks = get().tasks.filter((t) => {
      if (t.recurring === 'daily') return true;
      if (t.recurring === 'weekdays' && dow >= 1 && dow <= 5) return true;
      if (t.recurring === 'weekends' && (dow === 0 || dow === 6)) return true;
      return t.targetDate === today;
    });
    return sortByUpcomingTime(todayTasks);
  },

  clearCompleted: () => {
    const completedTodayIds = new Set(
      get().getTodaysTasks().filter((t) => t.completed).map((t) => t.id)
    );
    get()._persist(get().tasks.filter((t) => !completedTodayIds.has(t.id)));
  },
}));

export default useTaskStore;
