import React from 'react';

export default function LoadingSkeleton() {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Folder Skeletons Section */}
      <div className="space-y-3">
        <div className="h-4 w-28 bg-muted rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={`folder-${i}`} className="glass-card p-4 rounded-2xl border border-border flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 bg-muted rounded-md animate-pulse" />
                <div className="h-2.5 w-1/2 bg-muted/60 rounded-md animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* File Skeletons Section */}
      <div className="space-y-3">
        <div className="h-4 w-20 bg-muted rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={`file-${i}`} className="glass-card p-4 rounded-2xl border border-border flex flex-col justify-between h-44">
              <div className="flex items-center justify-between">
                <div className="h-5 w-16 bg-muted rounded-lg animate-pulse" />
                <div className="w-6 h-6 bg-muted/50 rounded-lg animate-pulse" />
              </div>
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-muted animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3.5 w-4/5 bg-muted rounded-md animate-pulse" />
                <div className="flex justify-between">
                  <div className="h-2.5 w-12 bg-muted/60 rounded-md animate-pulse" />
                  <div className="h-2.5 w-20 bg-muted/60 rounded-md animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shimmer overlay effect */}
      <style>{`
        @keyframes skeleton-shimmer {
          0% { opacity: 0.5; }
          50% { opacity: 1; }
          100% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
