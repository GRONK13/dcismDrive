import React from 'react';
import { Download, Trash2, X, CheckSquare, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SelectionBar({
  selectedCount,
  onClearSelection,
  onBulkDownload,
  onBulkDelete,
  onBulkRestore,
  isTrashView = false
}) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
        >
          <div className="flex items-center gap-3 px-5 py-3 glass-modal rounded-2xl border border-primary/40 shadow-2xl backdrop-blur-xl bg-card/95 text-foreground">
            <div className="flex items-center gap-2 pr-3 border-r border-border">
              <div className="p-1.5 rounded-lg bg-primary/20 text-primary">
                <CheckSquare className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-foreground">
                {selectedCount} item{selectedCount > 1 ? 's' : ''} selected
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isTrashView ? (
                <button
                  onClick={onBulkRestore}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-primary/20"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              ) : (
                <button
                  onClick={onBulkDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-primary/20"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download ZIP</span>
                </button>
              )}

              <button
                onClick={onBulkDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isTrashView ? 'Delete Permanently' : 'Delete'}</span>
                <kbd className="px-1.5 py-0.5 bg-background/50 text-[10px] font-mono text-muted-foreground rounded border border-border/50 ml-1">Del</kbd>
              </button>

              <button
                onClick={onClearSelection}
                title="Deselect All"
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
