import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Clock, Edit3, Trash2, Copy, AlertTriangle } from 'lucide-react';
import useTaskStore from '../store/taskStore';

/* ── constants ── */
const CATEGORY_SPINE = {
  work:     'from-[#3B82F6] to-[#3B82F6]/0',
  study:    'from-[#7B61FF] to-[#7B61FF]/0',
  personal: 'from-[#00E5A0] to-[#00E5A0]/0',
  health:   'from-[#FF5F9E] to-[#FF5F9E]/0',
  other:    'from-[#FFB547] to-[#FFB547]/0',
};

const CATEGORY_BADGE = {
  work:     'bg-blue-500/10 text-blue-300 border border-blue-500/20',
  study:    'bg-violet/15 text-violet border border-violet/25',
  personal: 'bg-emerald/10 text-emerald-300 border border-emerald-500/20',
  health:   'bg-pink-500/10 text-pink-300 border border-pink-500/20',
  other:    'bg-amber/10 text-amber border border-amber/20',
};

const CATEGORY_LABEL = { work: 'Work', study: 'Study', personal: 'Personal', health: 'Health', other: 'Other' };

const PRIORITY_DOT = {
  high:   { bg: '#FF5F5F', glow: '0 0 6px #FF5F5F' },
  medium: { bg: '#FFB547', glow: '0 0 6px #FFB547' },
  low:    { bg: '#00E5A0', glow: '0 0 6px #00E5A0' },
};

/* ── helpers ── */
function fmt12(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${p}`;
}

function isOverdue(task) {
  if (!task.startTime || task.completed) return false;
  const [h, m] = task.startTime.split(':').map(Number);
  const t = new Date(); t.setHours(h, m, 0, 0);
  return new Date() > t;
}

function overdueLabel(startTime) {
  const [h, m] = startTime.split(':').map(Number);
  const t = new Date(); t.setHours(h, m, 0, 0);
  const mins = Math.floor((Date.now() - t) / 60000);
  return mins < 60 ? `${mins}m overdue` : `${Math.floor(mins / 60)}h ${mins % 60}m overdue`;
}

/* ── component ── */
export default function TaskItem({ task, onEdit }) {
  const { toggleTask, deleteTask, duplicateTask } = useTaskStore();
  const [overdue, setOverdue] = useState(() => isOverdue(task));
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setOverdue(isOverdue(task)), 15000);
    return () => clearInterval(t);
  }, [task]);

  const spine = CATEGORY_SPINE[task.category] ?? CATEGORY_SPINE.other;
  const dot = PRIORITY_DOT[task.priority] ?? PRIORITY_DOT.medium;
  const badge = CATEGORY_BADGE[task.category] ?? CATEGORY_BADGE.other;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0, overflow: 'hidden' }}
      className={`task-card mb-2 pl-3 pr-3 py-3 pb-7 ${overdue && !task.completed ? 'is-overdue' : ''} ${task.completed ? 'is-done' : ''} ${hovered ? 'pr-[4.5rem]' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Focus spine */}
      <div className={`focus-spine bg-gradient-to-b ${spine}`} />

      <div className="flex items-start gap-2.5">
        {/* Checkbox */}
        <button
          onClick={() => toggleTask(task.id)}
          className={`
            mt-0.5 flex-shrink-0 w-[18px] h-[18px] rounded-full
            flex items-center justify-center
            border-2 transition-all duration-200
            ${task.completed
              ? 'border-emerald bg-emerald/20'
              : overdue
                ? 'border-coral/60 hover:border-coral'
                : 'border-white/20 hover:border-violet/60'
            }
          `}
        >
          <AnimatePresence>
            {task.completed && (
              <motion.div
                initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                className="animate-check-pop"
              >
                <Check size={9} strokeWidth={3} className="text-emerald" />
              </motion.div>
            )}
          </AnimatePresence>
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={`text-[13px] font-semibold leading-snug ${task.completed ? 'line-through text-white/30' : 'text-white/90'}`}>
            {task.title}
          </p>

          {/* Time + category + priority */}
          <div className="flex items-center flex-wrap gap-1.5 mt-1">
            {task.startTime && (
              <div className={`flex items-center gap-1 text-[11px] font-medium ${overdue && !task.completed ? 'text-coral/80' : 'text-white/40'}`}>
                <Clock size={9} />
                {fmt12(task.startTime)}{task.endTime ? ` – ${fmt12(task.endTime)}` : ''}
              </div>
            )}
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${badge}`}>
              {CATEGORY_LABEL[task.category] ?? 'Other'}
            </span>
          </div>

          {/* Description snippet */}
          {task.description && !task.completed && (
            <p className="text-[11px] text-white/30 mt-1 truncate">{task.description}</p>
          )}

          {/* Overdue warning */}
          <AnimatePresence>
            {overdue && !task.completed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-1 mt-1.5 text-coral text-[10px] font-semibold"
              >
                <AlertTriangle size={9} />
                {overdueLabel(task.startTime)}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tags */}
          {task.tags?.length > 0 && (
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {task.tags.map((tag) => (
                <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/30 border border-white/8">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom-right status blink — priority color, coral when overdue */}
      {!task.completed && !hovered && (
        <span
          className="status-blink"
          style={{ color: overdue ? '#FF5F5F' : dot.bg, background: overdue ? '#FF5F5F' : dot.bg }}
          title={overdue ? 'Overdue' : `${task.priority} priority`}
        />
      )}

      {/* Hover action bar */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
            className="task-actions absolute top-2 right-2 flex gap-0.5"
          >
            {[
              { icon: Edit3, label: 'Edit', onClick: () => onEdit(task), cls: 'hover:bg-violet/20 hover:text-violet' },
              { icon: Copy,  label: 'Dup',  onClick: () => duplicateTask(task.id), cls: 'hover:bg-white/10 hover:text-white/70' },
              { icon: Trash2,label: 'Del',  onClick: () => deleteTask(task.id), cls: 'hover:bg-coral/20 hover:text-coral' },
            ].map(({ icon: Icon, label, onClick, cls }) => (
              <button
                key={label}
                onClick={onClick}
                title={label}
                className={`w-6 h-6 flex items-center justify-center rounded-lg text-white/25 transition-all duration-150 ${cls}`}
              >
                <Icon size={11} />
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
