import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Power, Pin, Bell, Moon, Info } from 'lucide-react';

export default function Settings({ onClose, onSettingsChange }) {
  const [settings, setSettings] = useState({ alwaysOnTop: false, autoStart: false, opacity: 1 });
  const [sliderPct, setSliderPct] = useState(100);
  const [loading, setLoading] = useState(true);
  const [autoStartAvailable, setAutoStartAvailable] = useState(true);
  const settingsRef = useRef(settings);

  settingsRef.current = settings;

  useEffect(() => {
    Promise.all([
      window.electronAPI.settings.get(),
      window.electronAPI.settings.getAutoStart(),
      window.electronAPI.settings.canAutoStart?.() ?? Promise.resolve({ available: true }),
    ]).then(([saved, autoStartEnabled, autoStartInfo]) => {
      const merged = { ...saved, autoStart: autoStartEnabled };
      setSettings(merged);
      setSliderPct(Math.round((saved.opacity ?? 1) * 100));
      setAutoStartAvailable(autoStartInfo?.available !== false);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  async function update(key, value) {
    const next = { ...settingsRef.current, [key]: value };
    setSettings(next);
    onSettingsChange?.({ [key]: value });

    const result = await window.electronAPI.settings.save(next);
    if (result?.settings) setSettings(result.settings);
  }

  function handleOpacitySlide(pct) {
    setSliderPct(pct);
    onSettingsChange?.({ opacity: pct / 100 });
  }

  async function commitOpacity() {
    const opacity = sliderPct / 100;
    const next = { ...settingsRef.current, opacity };
    setSettings(next);
    await window.electronAPI.settings.save(next);
  }

  return (
    <div className="modal-backdrop no-drag">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        className="ft-modal-panel"
      >
        <div className="ft-modal-header">
          <p className="text-sm font-bold text-white/85">Settings</p>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-white/35 hover:text-white/70 hover:bg-white/8 transition-all">
            <X size={14} />
          </button>
        </div>

        {!loading && (
          <div className="px-4 py-4 space-y-1">
            {[
              ...(autoStartAvailable
                ? [{
                    icon: Power,
                    key: 'autoStart',
                    label: 'Launch on startup',
                    sub: settings.autoStart
                      ? 'Starts with Windows when you sign in'
                      : 'Start FlowTasks automatically on boot',
                  }]
                : []),
              { icon: Pin, key: 'alwaysOnTop', label: 'Always on top (Pin)', sub: 'Float above all apps · survives Win+D' },
            ].map(({ icon: Icon, key, label, sub, disabled }) => (
              <div key={key} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/3 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 flex items-center justify-center rounded-lg bg-violet/15">
                    <Icon size={13} className="text-violet" />
                  </div>
                  <div>
                    <p className="text-[13px] text-white/80 font-semibold">{label}</p>
                    <p className="text-[11px] text-white/30">{sub}</p>
                  </div>
                </div>
                <Toggle value={settings[key]} disabled={disabled} onChange={(v) => update(key, v)} />
              </div>
            ))}

            <div className="p-3 rounded-xl hover:bg-white/3 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-7 h-7 flex items-center justify-center rounded-lg bg-violet/15">
                  <Moon size={13} className="text-violet" />
                </div>
                <div>
                  <p className="text-[13px] text-white/80 font-semibold">Solidness</p>
                  <p className="text-[11px] text-white/30">{sliderPct}% — higher = less see-through</p>
                </div>
              </div>
              <input
                type="range"
                min="30"
                max="100"
                step="5"
                value={sliderPct}
                onChange={(e) => handleOpacitySlide(Number(e.target.value))}
                onMouseUp={commitOpacity}
                onTouchEnd={commitOpacity}
                className="w-full"
                style={{ accentColor: '#7B61FF' }}
              />
            </div>

            <div className="p-3 rounded-xl bg-white/3">
              <div className="flex items-center gap-2 mb-2">
                <Bell size={11} className="text-violet/60" />
                <p className="text-[11px] text-white/40 font-semibold uppercase tracking-wide">Keyboard shortcuts</p>
              </div>
              {[
                ['Ctrl+Shift+T', 'Show / focus widget'],
                ['Ctrl+N', 'New task'],
                ['Esc', 'Close settings'],
              ].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between py-0.5">
                  <span className="text-[11px] text-white/35">{label}</span>
                  <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-white/45 font-mono">
                    {key}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 px-1 pt-1">
              <Info size={10} className="text-white/20" />
              <p className="text-[10px] text-white/20 leading-relaxed">
                Pin = float on top · Unpin = normal window · − = collapse to bar ·
                Tray = hide/show
                {autoStartAvailable ? ' · Auto-start enabled on install' : ''}
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

function Toggle({ value, onChange, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); if (!disabled) onChange(!value); }}
      className={`relative w-9 h-5 rounded-full transition-all duration-200 flex-shrink-0 ${value ? 'bg-violet' : 'bg-white/10'} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
      aria-pressed={value}
    >
      <div
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${value ? 'left-[18px]' : 'left-0.5'}`}
      />
    </button>
  );
}
