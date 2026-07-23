import React from 'react';
import { Download, Trash2, X, CheckSquare } from 'lucide-react';

export default function SelectionBar({
  selectedCount,
  onClearSelection,
  onBulkDownload,
  onBulkDelete
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
      <div className="flex items-center gap-3 px-5 py-3 glass-modal rounded-2xl border border-[hsl(156,65%,40%)]/40 shadow-2xl backdrop-blur-xl bg-[hsl(156,35%,7%)]/95 text-slate-100">
        <div className="flex items-center gap-2 pr-3 border-r border-slate-700/80">
          <div className="p-1.5 rounded-lg bg-[hsl(156,65%,40%)]/20 text-[hsl(156,65%,40%)]">
            <CheckSquare className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold text-slate-100">
            {selectedCount} item{selectedCount > 1 ? 's' : ''} selected
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onBulkDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[hsl(156,65%,40%)] hover:bg-[hsl(156,65%,35%)] text-[hsl(156,45%,4%)] rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-[hsl(156,65%,40%)]/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download ZIP</span>
          </button>

          <button
            onClick={onBulkDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>

          <button
            onClick={onClearSelection}
            title="Deselect All"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
