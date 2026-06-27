import React from 'react';
import { motion } from 'framer-motion';

export default function EmptyState({ onAdd, hasSearch }) {
  if (hasSearch) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-2xl mb-2">🔍</p>
        <p className="text-sm text-white/30 font-medium">No tasks match your search</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-10 text-center"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        className="text-3xl mb-3"
      >
        ✨
      </motion.div>
      <p className="text-sm font-bold text-white/50 mb-1">No tasks for today</p>
      <p className="text-[11px] text-white/25 mb-4">Add your first task to get started</p>
      <button
        onClick={onAdd}
        className="text-[11px] px-3 py-1.5 rounded-lg bg-violet/15 border border-violet/25 text-violet font-semibold hover:bg-violet/25 transition-all"
      >
        + Add task
      </button>
    </motion.div>
  );
}
