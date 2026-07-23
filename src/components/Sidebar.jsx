import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  FolderPlus,
  Upload,
  HardDrive,
  Clock,
  Star,
  Database,
  ChevronRight,
  ChevronDown,
  Folder,
  X,
  Server
} from 'lucide-react';

export default function Sidebar({
  activeNav,
  setActiveNav,
  onNavigateRoot,
  onNavigatePath,
  onOpenNewFolder,
  onTriggerFileUpload,
  connectionStatus,
  rootFolders = [],
  currentPath = '',
  mobileOpen = false,
  onCloseMobile = () => {}
}) {
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [expandDrive, setExpandDrive] = useState(true);
  const newMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (newMenuRef.current && !newMenuRef.current.contains(event.target)) {
        setShowNewMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const username = connectionStatus?.sessionConfig?.username || 'Student Account';
  const host = connectionStatus?.sessionConfig?.host || 'data.dcism.org';

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-4 space-y-6">
      <div className="space-y-6">
        {/* Mobile Header Close Button */}
        <div className="md:hidden flex items-center justify-between pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-foreground">DCISM Drive Menu</span>
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* "+ New Action" Button */}
        <div className="relative" ref={newMenuRef}>
          <button
            onClick={() => setShowNewMenu(!showNewMenu)}
            className="w-full py-3 px-4 btn-drive-primary rounded-2xl font-bold flex items-center justify-center gap-2 transition duration-200 cursor-pointer shadow-lg shadow-primary/25"
          >
            <Plus className="w-5 h-5 stroke-[3]" />
            <span>New Action</span>
          </button>

          {showNewMenu && (
            <div className="absolute top-14 left-0 w-full glass-modal rounded-2xl border border-border shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 bg-card">
              <button
                onClick={() => {
                  setShowNewMenu(false);
                  onTriggerFileUpload();
                  onCloseMobile();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted text-foreground rounded-xl text-sm font-medium transition cursor-pointer"
              >
                <Upload className="w-4 h-4 text-primary" />
                <span>Upload File</span>
              </button>
              <button
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenNewFolder();
                  onCloseMobile();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted text-foreground rounded-xl text-sm font-medium transition cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-amber-500" />
                <span>New Folder</span>
              </button>
            </div>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="space-y-1">
          <div>
            <div
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                activeNav === 'drive'
                  ? 'bg-primary/15 text-primary border border-primary/30 font-bold'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <button
                onClick={() => {
                  setActiveNav('drive');
                  onNavigateRoot();
                  onCloseMobile();
                }}
                className="flex items-center gap-3 flex-1 text-left cursor-pointer"
              >
                <HardDrive className="w-4 h-4 text-primary" />
                <span>My Drive</span>
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandDrive(!expandDrive);
                }}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg transition"
              >
                {expandDrive ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Folder Tree Sub-list */}
            {expandDrive && rootFolders.length > 0 && (
              <div className="ml-7 mt-1.5 pl-3 border-l border-border/60 space-y-1 text-xs">
                {rootFolders.map((folder) => {
                  const isActive = currentPath === folder.path;
                  return (
                    <div
                      key={folder.path}
                      onClick={() => {
                        setActiveNav('drive');
                        onNavigatePath(folder.path);
                        onCloseMobile();
                      }}
                      className={`flex items-center gap-2 py-2 px-2.5 rounded-xl cursor-pointer transition ${
                        isActive
                          ? 'bg-primary/20 text-primary font-bold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate" title={folder.name}>
                        {folder.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setActiveNav('recent');
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeNav === 'recent'
                ? 'bg-primary/15 text-primary border border-primary/30 font-bold'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Clock className="w-4 h-4 text-purple-500" />
            <span>Recent Files</span>
          </button>

          <button
            onClick={() => {
              setActiveNav('starred');
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
              activeNav === 'starred'
                ? 'bg-primary/15 text-primary border border-primary/30 font-bold'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Star className="w-4 h-4 text-amber-500" />
            <span>Starred</span>
          </button>
        </nav>
      </div>

      {/* Storage Gauge Widget */}
      <div className="p-4 glass-card rounded-2xl border border-border space-y-3">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-foreground font-semibold">
            <Database className="w-4 h-4 text-primary" />
            <span>SFTP Storage</span>
          </div>
          <span className="text-[11px] text-primary font-bold">2.4 GB / 10 GB</span>
        </div>

        <div className="w-full h-2 bg-muted rounded-full overflow-hidden border border-border/40">
          <div className="w-[24%] h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full" />
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="font-mono font-medium text-foreground">{username}</span>
          <span className="text-[10px] text-muted-foreground/80">{host}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-64 h-full glass-panel border-r border-border shrink-0 hidden md:flex flex-col overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md md:hidden animate-fade-in"
          onClick={onCloseMobile}
        >
          <div
            className="w-72 h-full glass-modal border-r border-border bg-card"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
