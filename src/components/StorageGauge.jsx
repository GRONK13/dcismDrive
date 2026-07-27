import React from 'react';
import { Database, Server, Loader2 } from 'lucide-react';
import { formatBytes } from '../utils/fileHelpers';

export default function StorageGauge({ storageData, username, host, isLoading }) {
  // If storage data isn't loaded or is actively fetching initially, render a loading gauge state
  if (!storageData || (isLoading && !storageData.used)) {
    return (
      <div className="p-4 glass-card rounded-2xl border border-border space-y-4 relative overflow-hidden group">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-foreground font-semibold">
            <Database className="w-4 h-4 text-primary" />
            <span>Storage Used</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-amber-500 font-medium bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Calculating...</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden relative">
            <div className="upload-bar-indeterminate h-full bg-primary/60 rounded-full" />
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>Scanning disk...</span>
            <span>10 GB limit</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
          <div className="flex items-center gap-1 min-w-0">
            <Server className="w-3 h-3 text-secondary shrink-0" />
            <span className="font-mono font-medium text-foreground truncate">
              {username || 'Student Drive'}
            </span>
          </div>
          <span className="text-[9px] font-mono">{host}</span>
        </div>
      </div>
    );
  }

  const used = storageData.used || 0;
  const limit = storageData.limit || 10737418240; // 10 GB fallback
  const percentage = storageData.percentage || 0;

  // Determine progress color
  let progressColor = 'bg-primary';
  if (percentage > 85) progressColor = 'bg-destructive';
  else if (percentage > 70) progressColor = 'bg-amber-500';

  return (
    <div className="p-4 glass-card rounded-2xl border border-border space-y-4 hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
      {/* Background soft glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      {/* Header Info */}
      <div className="flex items-center justify-between text-xs relative z-10">
        <div className="flex items-center gap-2 text-foreground font-semibold">
          <Database className="w-4 h-4 text-primary group-hover:scale-110 transition-transform duration-300" />
          <span>Storage Used</span>
        </div>
        <div className="flex items-center gap-1.5">
          {isLoading && (
            <Loader2 className="w-3 h-3 animate-spin text-primary" title="Updating storage..." />
          )}
          <span className="text-[11px] text-primary font-bold">
            {percentage}%
          </span>
        </div>
      </div>

      {/* Progress Bar Container */}
      <div className="space-y-1.5 relative z-10">
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden border border-border/40 relative">
          <div 
            className={`h-full ${progressColor} rounded-full transition-all duration-700 ease-out`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
          <span>{formatBytes(used)}</span>
          <span>{formatBytes(limit)} limit</span>
        </div>
      </div>

      {/* Connection Info footer */}
      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40 relative z-10">
        <div className="flex items-center gap-1 min-w-0">
          <Server className="w-3 h-3 text-secondary shrink-0" />
          <span className="font-mono font-medium text-foreground truncate select-all" title={username}>
            {username}
          </span>
        </div>
        <span className="text-[9px] text-muted-foreground/80 font-mono truncate max-w-[80px]" title={host}>
          {host}
        </span>
      </div>
    </div>
  );
}
