import React from 'react';
import { Database, Server } from 'lucide-react';
import { formatBytes } from '../utils/fileHelpers';

export default function StorageGauge({ storageData, username, host }) {
  // If storage data isn't loaded or available yet, render a premium pulsing skeleton indicator
  if (!storageData) {
    return (
      <div className="p-4 glass-card rounded-2xl border border-border space-y-4 animate-pulse relative overflow-hidden">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-muted rounded-full" />
            <div className="h-3 w-20 bg-muted rounded-md" />
          </div>
          <div className="h-3.5 w-8 bg-muted rounded-md" />
        </div>
        <div className="space-y-2">
          <div className="w-full h-1.5 bg-muted rounded-full" />
          <div className="flex justify-between">
            <div className="h-2.5 w-12 bg-muted rounded-md" />
            <div className="h-2.5 w-16 bg-muted rounded-md" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <div className="w-16 h-3 bg-muted rounded-md" />
          <div className="w-12 h-2.5 bg-muted rounded-md" />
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
        <span className="text-[11px] text-primary font-bold">
          {percentage}%
        </span>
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
