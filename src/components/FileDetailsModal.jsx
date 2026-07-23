import React, { useEffect } from 'react';
import { Info, X, Shield, Clock, HardDrive, FileText } from 'lucide-react';
import { getFileDetails, formatBytes, formatDate } from '../utils/fileHelpers';

export default function FileDetailsModal({ item, onClose }) {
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

  const isDir = item.type === 'd';
  const fileInfo = getFileDetails(item.name, isDir);
  const Icon = fileInfo.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md glass-modal rounded-2xl p-6 border border-slate-700/80 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
              <Info className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-100">Item Properties</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Icon & Name Header */}
        <div className="flex items-center gap-3.5 p-3 glass-card rounded-xl border border-slate-800">
          <div className={`p-3 rounded-xl ${fileInfo.bgColor}`}>
            <Icon className={`w-6 h-6 ${fileInfo.color}`} />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-100 truncate" title={item.name}>
              {item.name}
            </h4>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${fileInfo.badgeColor}`}>
              {fileInfo.typeLabel}
            </span>
          </div>
        </div>

        {/* Property List */}
        <div className="space-y-2.5 text-xs text-slate-300">
          <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl">
            <span className="text-slate-400 flex items-center gap-2 shrink-0">
              <HardDrive className="w-3.5 h-3.5 text-blue-400" />
              Remote Path
            </span>
            <span className="font-mono text-slate-200 truncate max-w-[220px] ml-3" title={item.path}>
              {item.path}
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl">
            <span className="text-slate-400 flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              File Size
            </span>
            <span className="font-mono text-slate-200">
              {isDir ? 'Directory' : formatBytes(item.size)}
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl">
            <span className="text-slate-400 flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              Last Modified
            </span>
            <span className="text-slate-200">
              {formatDate(item.modifyTime)}
            </span>
          </div>

          {item.rights && (
            <div className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl">
              <span className="text-slate-400 flex items-center gap-2">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                Permissions
              </span>
              <span className="font-mono text-slate-200">
                User: {item.rights.user} | Group: {item.rights.group}
              </span>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
