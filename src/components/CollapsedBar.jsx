import React from 'react';
import { ChevronDown, Pin, PinOff, X } from 'lucide-react';
import useTaskStore from '../store/taskStore';

export default function CollapsedBar({ onExpand, isPinned, onPinChange }) {
  const { getTodaysTasks } = useTaskStore();
  const tasks = getTodaysTasks();
  const done = tasks.filter((t) => t.completed).length;
  const total = tasks.length;

  async function togglePin(e) {
    e.stopPropagation();
    const next = await window.electronAPI.win.togglePin();
    onPinChange(!!next);
  }

  return (
    <div className="drag-region h-full w-full flex items-center gap-2 px-3 select-none">
      <div className="w-5 h-5 rounded-md bg-gradient-to-br from-violet to-cyan flex items-center justify-center flex-shrink-0">
        <span className="text-[10px] font-bold text-white leading-none">F</span>
      </div>

      <button
        onClick={onExpand}
        className="no-drag flex items-center gap-2 flex-1 min-w-0 text-left"
        title="Expand"
      >
        <span className="text-sm font-bold bg-gradient-to-r from-violet to-cyan bg-clip-text text-transparent flex-shrink-0">
          FlowTasks
        </span>
        <span className="text-[11px] text-white/40 font-medium truncate">
          {total > 0 ? `${done}/${total} done` : 'No tasks today'}
        </span>
      </button>

      <div className="no-drag flex items-center gap-1 flex-shrink-0">
        <button
          onClick={onExpand}
          className="w-6 h-6 flex items-center justify-center rounded-lg text-white/40 hover:text-white/80 hover:bg-white/8 transition-all"
          title="Expand"
        >
          <ChevronDown size={13} />
        </button>
        <button
          onClick={togglePin}
          className={`w-6 h-6 flex items-center justify-center rounded-lg transition-all hover:bg-white/8
            ${isPinned ? 'text-violet hover:text-violet/70' : 'text-white/30 hover:text-white/70'}`}
          title={isPinned ? 'Pinned — floats above all apps' : 'Unpinned — normal window'}
        >
          {isPinned ? <Pin size={12} /> : <PinOff size={12} />}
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
  );
}
