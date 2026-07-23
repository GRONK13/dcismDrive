import React from 'react';
import { ChevronRight, HardDrive, Folder } from 'lucide-react';

export default function Breadcrumb({ currentPath, userHomePath, onNavigate }) {
  // Normalize base home path
  const homePath = userHomePath || '';
  
  // Calculate relative subpath inside student's home folder
  let subPath = currentPath;
  if (currentPath.startsWith(homePath)) {
    subPath = currentPath.substring(homePath.length);
  }

  const parts = subPath.split('/').filter(Boolean);

  return (
    <div className="flex items-center gap-1.5 py-2 px-3 bg-slate-900/60 border border-slate-800/80 rounded-xl overflow-x-auto text-sm">
      {/* Root "My Drive" button -> always navigates to student's user home directory */}
      <button
        onClick={() => onNavigate(homePath)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-200 hover:text-white hover:bg-slate-800 transition font-semibold cursor-pointer shrink-0"
      >
        <HardDrive className="w-4 h-4 text-[hsl(156,65%,40%)]" />
        <span>My Drive</span>
      </button>

      {parts.map((segment, index) => {
        const pathUpTo = homePath + '/' + parts.slice(0, index + 1).join('/');
        const isLast = index === parts.length - 1;

        return (
          <React.Fragment key={pathUpTo}>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <button
              onClick={() => onNavigate(pathUpTo)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                isLast
                  ? 'bg-[hsl(156,65%,40%)]/20 text-[hsl(156,65%,40%)] font-semibold border border-[hsl(156,65%,40%)]/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Folder className="w-3.5 h-3.5 text-[hsl(44,90%,50%)]" />
              <span>{segment}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
