import React, { useState, useEffect, useRef } from 'react';
import { Edit2, X } from 'lucide-react';

export default function RenameModal({ item, onClose, onRename }) {
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (item) {
      setNewName(item.name);
      setLoading(false);
      setTimeout(() => {
        const input = inputRef.current;
        if (input) {
          input.focus();
          // Select just the filename part (before extension) for convenience
          const dotIndex = item.name.lastIndexOf('.');
          if (dotIndex > 0 && item.type !== 'd') {
            input.setSelectionRange(0, dotIndex);
          } else {
            input.select();
          }
        }
      }, 100);
    }
  }, [item]);

  // Escape key handler
  useEffect(() => {
    if (!item) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newName.trim() || newName.trim() === item.name) return;
    setLoading(true);
    try {
      await onRename(item, newName.trim());
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const unchanged = newName.trim() === item.name;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md glass-modal rounded-2xl p-6 border border-slate-700/80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
              <Edit2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-100">Rename Item</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              New Name
            </label>
            <input
              ref={inputRef}
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-slate-100 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !newName.trim() || unchanged}
              className="px-5 py-2 btn-drive-primary rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Renaming...' : 'Rename'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
