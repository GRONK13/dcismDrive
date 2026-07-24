import React, { useEffect, createContext, useContext, useState, useCallback } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export function useConfirm() {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirm = useCallback(({ title, message, confirmText = 'Delete', cancelText = 'Cancel', destructive = true }) => {
    return new Promise((resolve) => {
      setState({ title, message, confirmText, cancelText, destructive, resolve });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    state?.resolve(true);
    setState(null);
  }, [state]);

  const handleCancel = useCallback(() => {
    state?.resolve(false);
    setState(null);
  }, [state]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && state) {
        handleCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, handleCancel]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-fade-in" onClick={handleCancel}>
          <div className="relative w-full max-w-sm glass-modal rounded-2xl p-6 border border-border shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl border ${state.destructive ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-primary/10 border-primary/20 text-primary'}`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-foreground">{state.title}</h3>
              </div>
              <button onClick={handleCancel} className="p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{state.message}</p>
            <div className="flex items-center gap-2 pt-1">
              <button onClick={handleCancel} className="flex-1 py-2.5 bg-muted hover:bg-muted/80 text-foreground rounded-xl text-xs font-semibold transition cursor-pointer">
                {state.cancelText}
              </button>
              <button onClick={handleConfirm} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${state.destructive ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/25' : 'btn-drive-primary'}`}>
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export default ConfirmProvider;
