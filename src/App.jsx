import React, { useEffect, useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import Header from './components/Header';
import TaskList from './components/TaskList';
import AddTaskModal from './components/AddTaskModal';
import Settings from './components/Settings';
import CollapsedBar from './components/CollapsedBar';
import useTaskStore from './store/taskStore';
import { glassShellStyle } from './utils/opacity';

export default function App() {
  const { loadTasks } = useTaskStore();
  const [showModal, setShowModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [shellOpacity, setShellOpacity] = useState(1);
  const [isPinned, setIsPinned] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => { loadTasks(); }, []);

  useEffect(() => {
    window.electronAPI?.settings.get().then((s) => {
      setShellOpacity(s.opacity ?? 1);
      setIsPinned(!!s.alwaysOnTop);
    });
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        if (collapsed) {
          setCollapsed(false);
          window.electronAPI?.win.setCollapsed(false);
        }
        setEditingTask(null);
        setShowModal(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [collapsed]);

  const handleSettingsChange = useCallback((partial) => {
    if (partial.opacity != null) setShellOpacity(partial.opacity);
    if (partial.alwaysOnTop != null) setIsPinned(!!partial.alwaysOnTop);
  }, []);

  function openEdit(task) {
    setEditingTask(task);
    setShowModal(true);
  }

  async function toggleCollapse() {
    const next = !collapsed;
    setCollapsed(next);
    await window.electronAPI.win.setCollapsed(next);
  }

  return (
    <div className="h-screen w-full overflow-hidden font-display relative">
      <div
        className="glass-shell h-full flex flex-col"
        style={glassShellStyle(shellOpacity)}
      >
        {collapsed ? (
          <CollapsedBar
            onExpand={toggleCollapse}
            isPinned={isPinned}
            onPinChange={setIsPinned}
          />
        ) : (
          <>
            <Header
              onSettings={() => setShowSettings(true)}
              isPinned={isPinned}
              onPinChange={setIsPinned}
              onMinimize={toggleCollapse}
            />

            <TaskList onAdd={() => { setEditingTask(null); setShowModal(true); }} onEdit={openEdit} />

            <div className="no-drag px-4 pb-4 pt-2 flex-shrink-0">
              <button
                onClick={() => { setEditingTask(null); setShowModal(true); }}
                className="ft-add-task-btn w-full flex items-center justify-between gap-3 py-2.5 px-4 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet/20 to-cyan/10 border border-violet/border hover:border-violet/50 text-white/70 hover:text-white transition-all duration-200 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-base leading-none">+</span>
                  <span>Add task</span>
                </span>
                <span className="text-[10px] text-white/30 font-normal flex-shrink-0">Ctrl+N</span>
              </button>
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {showModal && (
          <AddTaskModal
            key="add-modal"
            task={editingTask}
            onClose={() => { setShowModal(false); setEditingTask(null); }}
          />
        )}
        {showSettings && (
          <Settings
            key="settings"
            onClose={() => setShowSettings(false)}
            onSettingsChange={handleSettingsChange}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
