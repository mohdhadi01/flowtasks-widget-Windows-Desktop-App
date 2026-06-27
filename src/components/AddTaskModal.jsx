import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Clock, Tag, RotateCcw } from 'lucide-react';
import useTaskStore from '../store/taskStore';

const CATEGORIES = [
  { id: 'work',     label: '💼 Work',     color: '#3B82F6' },
  { id: 'study',    label: '📚 Study',    color: '#7B61FF' },
  { id: 'personal', label: '🏠 Personal', color: '#00E5A0' },
  { id: 'health',   label: '❤️ Health',   color: '#FF5F9E' },
  { id: 'other',    label: '⚡ Other',    color: '#FFB547' },
];

const PRIORITIES = [
  { id: 'high',   label: 'High',   color: '#FF5F5F' },
  { id: 'medium', label: 'Med',    color: '#FFB547' },
  { id: 'low',    label: 'Low',    color: '#00E5A0' },
];

const RECURRINGS = [
  { id: 'none',     label: 'Once'     },
  { id: 'daily',    label: 'Daily'    },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekends', label: 'Weekends' },
];

export default function AddTaskModal({ task, onClose }) {
  const { addTask, updateTask } = useTaskStore();
  const titleRef = useRef(null);

  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    startTime: task?.startTime ?? '',
    endTime: task?.endTime ?? '',
    priority: task?.priority ?? 'medium',
    category: task?.category ?? 'personal',
    recurring: task?.recurring ?? 'none',
    tags: task?.tags?.join(', ') ?? '',
  });

  useEffect(() => { titleRef.current?.focus(); }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  function handleSubmit() {
    if (!form.title.trim()) return;
    const data = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      startTime: form.startTime || null,
      endTime: form.endTime || null,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (task) updateTask(task.id, data);
    else addTask(data);
    onClose();
  }

  function set(key, val) { setForm((f) => ({ ...f, [key]: val })); }

  return (
    <div className="modal-backdrop no-drag">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 8 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="ft-modal-panel"
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSubmit(); }}
      >
        <div className="ft-modal-header">
          <p className="text-sm font-bold text-white/85">{task ? 'Edit task' : 'New task'}</p>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-white/35 hover:text-white/70 hover:bg-white/8 transition-all">
            <X size={14} />
          </button>
        </div>

        <div className="ft-modal-body">
          <div>
            <label className="ft-label">Title</label>
            <input
              ref={titleRef}
              className="ft-input font-semibold"
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
            />
          </div>

          <div>
            <label className="ft-label">Description</label>
            <input
              className="ft-input text-xs"
              placeholder="Optional details..."
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>

          <div>
            <label className="ft-label">Time</label>
            <div className="flex items-center gap-2">
              <Clock size={12} className="text-white/30 flex-shrink-0" />
              <input
                type="time"
                className="ft-input flex-1 text-xs"
                value={form.startTime}
                onChange={(e) => set('startTime', e.target.value)}
              />
              <span className="text-white/25 text-xs">→</span>
              <input
                type="time"
                className="ft-input flex-1 text-xs"
                value={form.endTime}
                onChange={(e) => set('endTime', e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="ft-label">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set('category', c.id)}
                  className={`ft-chip ${form.category === c.id ? 'is-active' : ''}`}
                  style={form.category === c.id ? { background: `${c.color}22`, borderColor: `${c.color}55` } : {}}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="ft-label">Priority</label>
            <div className="flex gap-1.5">
              {PRIORITIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => set('priority', p.id)}
                  className={`ft-chip flex-1 text-center ${form.priority === p.id ? 'is-active' : ''}`}
                  style={form.priority === p.id ? { background: `${p.color}20`, borderColor: `${p.color}45` } : {}}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="ft-label">
              <RotateCcw size={9} className="inline mr-1 opacity-60" />
              Repeat
            </label>
            <div className="flex flex-wrap gap-1.5">
              {RECURRINGS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => set('recurring', r.id)}
                  className={`ft-chip ${form.recurring === r.id ? 'is-active bg-violet/20 border-violet/35 text-violet' : ''}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="ft-label">
              <Tag size={9} className="inline mr-1 opacity-60" />
              Tags
            </label>
            <input
              className="ft-input text-xs"
              placeholder="react, urgent, meeting..."
              value={form.tags}
              onChange={(e) => set('tags', e.target.value)}
            />
          </div>
        </div>

        <div className="ft-modal-footer">
          <button type="button" onClick={onClose} className="ft-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!form.title.trim()}
            className="ft-btn-primary"
          >
            {task ? 'Save' : 'Add task'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
