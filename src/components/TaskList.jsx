import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Trash2 } from 'lucide-react';
import useTaskStore from '../store/taskStore';
import TaskItem from './TaskItem';
import EmptyState from './EmptyState';

const FILTERS = ['All', 'Todo', 'Done'];

export default function TaskList({ onAdd, onEdit }) {
  const { getTodaysTasks, clearCompleted, tasks } = useTaskStore();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const todayTasks = getTodaysTasks();

  const filtered = useMemo(() => {
    let list = todayTasks;
    if (filter === 'Todo') list = list.filter((t) => !t.completed);
    if (filter === 'Done') list = list.filter((t) => t.completed);
    if (search.trim()) list = list.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [tasks, filter, search, todayTasks]);

  const hasDone = todayTasks.some((t) => t.completed);

  return (
    <div className="no-drag flex-1 flex flex-col overflow-hidden px-4">
      {todayTasks.length > 0 && (
        <div className="flex items-center gap-2 mb-3 flex-shrink-0">
          <div className="relative flex-1">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="ft-input pl-7 py-1.5 text-xs"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1 flex-shrink-0">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                  filter === f
                    ? 'bg-violet/20 text-violet border border-violet/35'
                    : 'text-white/35 hover:text-white/60 border border-transparent'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto overflow-x-hidden pr-0.5">
        {filtered.length === 0 ? (
          <EmptyState onAdd={onAdd} hasSearch={!!search.trim()} />
        ) : (
          <AnimatePresence initial={false}>
            {filtered.map((task) => (
              <TaskItem key={task.id} task={task} onEdit={onEdit} />
            ))}
          </AnimatePresence>
        )}
      </div>

      {hasDone && (
        <motion.button
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={clearCompleted}
          className="flex-shrink-0 mt-2 flex items-center gap-1.5 text-[11px] text-white/25 hover:text-coral/70 transition-colors mx-auto pb-1"
        >
          <Trash2 size={10} />
          Clear completed
        </motion.button>
      )}
    </div>
  );
}
