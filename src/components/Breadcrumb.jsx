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
    <div className="flex items-center gap-1.5 py-2 px-3 bg-card border border-border rounded-xl overflow-x-auto text-sm">
      {/* Root "My Drive" button -> always navigates to student's user home directory */}
      <button
        onClick={() => onNavigate(homePath)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-foreground hover:text-foreground hover:bg-muted transition font-semibold cursor-pointer shrink-0"
      >
        <HardDrive className="w-4 h-4 text-primary" />
        <span>My Drive</span>
      </button>

      {parts.map((segment, index) => {
        const pathUpTo = homePath + '/' + parts.slice(0, index + 1).join('/');
        const isLast = index === parts.length - 1;

        return (
          <React.Fragment key={pathUpTo}>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <button
              onClick={() => onNavigate(pathUpTo)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                isLast
                  ? 'bg-primary/20 text-primary font-semibold border border-primary/30'
                  : 'text-foreground/80 hover:text-foreground hover:bg-muted'
              }`}
            >
              <Folder className="w-3.5 h-3.5 text-secondary" />
              <span>{segment}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
