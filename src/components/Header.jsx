import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Pin, PinOff, X, Minus, GripHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import useTaskStore from '../store/taskStore';
import ProgressRing from './ProgressRing';

function getGreeting(date) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 22) return 'Good evening';
  return 'Good night';
}

export default function Header({ onSettings, isPinned, onPinChange, onMinimize }) {
  const [now, setNow] = useState(() => new Date());
  const { getTodaysTasks } = useTaskStore();

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, []);

  const tasks = getTodaysTasks();
  const done = tasks.filter((t) => t.completed).length;
  const total = tasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  async function togglePin(e) {
    e.stopPropagation();
    const next = await window.electronAPI.win.togglePin();
    onPinChange(next);
  }


  return (
    <div className="flex-shrink-0 px-4 pt-3 pb-3 select-none">
      <div className="drag-region flex items-center justify-center gap-1.5 py-1 mb-2 rounded-lg bg-white/[0.03] border border-white/[0.05] cursor-grab active:cursor-grabbing">
        <GripHorizontal size={14} className="text-white/20" />
        <span className="text-[10px] text-white/25 font-medium tracking-wide">Drag to move</span>
        <GripHorizontal size={14} className="text-white/20" />
      </div>

      <div className="no-drag flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-violet to-cyan flex items-center justify-center">
            <span className="text-[10px] font-bold text-white leading-none">F</span>
          </div>
          <span className="text-sm font-bold bg-gradient-to-r from-violet to-cyan bg-clip-text text-transparent">
            FlowTasks
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onSettings(); }}
            className="w-6 h-6 flex items-center justify-center rounded-lg text-white/30 hover:text-white/70 hover:bg-white/8 transition-all"
            title="Settings"
          >
            <Settings size={12} />
          </button>
          <button
            onClick={togglePin}
            className={`w-6 h-6 flex items-center justify-center rounded-lg transition-all
              ${isPinned ? 'text-violet hover:text-violet/70' : 'text-white/30 hover:text-white/70'} hover:bg-white/8`}
            title={isPinned ? 'Pinned — floats above all apps (Win+D safe)' : 'Unpinned — normal window, click to pin on top'}
          >
            {isPinned ? <Pin size={12} /> : <PinOff size={12} />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onMinimize(); }}
            className="w-6 h-6 flex items-center justify-center rounded-lg text-white/30 hover:text-white/60 hover:bg-white/8 transition-all"
            title="Collapse to a slim bar"
          >
            <Minus size={12} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); window.electronAPI.win.quit(); }}
            className="w-6 h-6 flex items-center justify-center rounded-lg text-white/30 hover:text-coral hover:bg-coral/10 transition-all"
            title="Quit"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      <div className="drag-region flex items-center justify-between">
        <div className="pointer-events-none">
          <p className="text-[11px] text-white/35 font-medium tracking-wide uppercase">
            {format(now, 'EEEE')}
          </p>
          <p className="text-white/80 text-sm font-semibold leading-tight">
            {getGreeting(now)} 👋
          </p>
          <p className="text-[11px] text-white/35 mt-0.5">
            {format(now, 'MMM d, yyyy')} · {format(now, 'h:mm a')}
          </p>
        </div>

        {total > 0 && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="no-drag flex flex-col items-center"
          >
            <ProgressRing value={pct} size={52} stroke={4} />
            <p className="text-[10px] text-white/35 mt-1 font-medium">
              {done}/{total} done
            </p>
          </motion.div>
        )}
      </div>

      <div className="mt-3 h-px bg-gradient-to-r from-transparent via-white/8 to-transparent" />
    </div>
  );
}
