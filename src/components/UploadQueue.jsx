import React from 'react';
import { Upload, CheckCircle2, AlertCircle, X, ChevronDown, ChevronUp } from 'lucide-react';
import { formatBytes } from '../utils/fileHelpers';

export default function UploadQueue({ queue, onClear, onClose }) {
  const [collapsed, setCollapsed] = React.useState(false);

  if (!queue || queue.length === 0) return null;

  const completedCount = queue.filter((q) => q.status === 'success').length;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 glass-modal rounded-2xl border border-border shadow-2xl overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="px-4 py-3 bg-card border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-bold text-foreground">
            Upload Queue ({completedCount}/{queue.length})
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 text-muted-foreground hover:text-foreground rounded-lg transition"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Queue Body */}
      {!collapsed && (
        <div className="max-h-60 overflow-y-auto p-3 space-y-2.5 bg-background/80">
          {queue.map((item, idx) => (
            <div key={idx} className="p-2.5 glass-card rounded-xl border border-border space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground truncate max-w-[180px]" title={item.name}>
                  {item.name}
                </span>
                <span className="text-[10px] text-muted-foreground">{formatBytes(item.size)}</span>
              </div>

              {item.status === 'uploading' && (
                <div className="space-y-1">
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden relative">
                    <div className="absolute top-0 bottom-0 left-0 w-1/2 bg-blue-500 rounded-full opacity-75 upload-bar-indeterminate" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-blue-400 font-medium">
                    <span>Uploading...</span>
                  </div>
                </div>
              )}

              {item.status === 'success' && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Upload complete</span>
                </div>
              )}

              {item.status === 'error' && (
                <div className="flex items-center gap-1.5 text-[11px] text-red-400 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{item.error || 'Upload failed'}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
