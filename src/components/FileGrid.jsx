import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Folder,
  MoreVertical,
  Download,
  Eye,
  Edit2,
  Trash2,
  Star,
  Info,
  Check,
  FolderOpen,
  Plus,
  Upload,
  FolderPlus,
  RotateCcw
} from 'lucide-react';
import { getFileDetails, formatBytes, formatDate } from '../utils/fileHelpers';

export default function FileGrid({
  items,
  onOpenFolder,
  onPreviewFile,
  onDownloadFile,
  onRenameItem,
  onDeleteItem,
  starredItems,
  onToggleStar,
  onShowDetails,
  onRestoreItem,
  selectedPaths = new Set(),
  onToggleSelect,
  onUpload,
  onNewFolder
}) {
  // Floating context menu state: { item, x, y }
  const [contextMenu, setContextMenu] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setContextMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleOpenContextMenu = (e, item) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const isUpward = rect.bottom + 220 > window.innerHeight;
    setContextMenu({
      item,
      x: Math.max(10, Math.min(window.innerWidth - 190, rect.right - 180)),
      y: isUpward ? Math.max(10, rect.top - 200) : rect.bottom + 6
    });
  };

  const folders = items.filter((item) => item.type === 'd');
  const files = items.filter((item) => item.type !== 'd');

  if (items.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-5 animate-fade-in">
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <FolderOpen className="w-12 h-12 text-primary/60" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center">
            <Plus className="w-4 h-4 text-secondary/60" />
          </div>
        </div>
        <div className="text-center space-y-1.5">
          <h3 className="text-base font-bold text-foreground">No files here yet</h3>
          <p className="text-sm text-muted-foreground max-w-xs">This directory is empty. Upload files or create a new folder to get started.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => onUpload && onUpload()} className="flex items-center gap-1.5 px-4 py-2 btn-drive-primary rounded-xl text-xs font-bold transition cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Files</span>
          </button>
          <button onClick={() => onNewFolder && onNewFolder()} className="flex items-center gap-1.5 px-4 py-2 bg-card hover:bg-muted border border-border rounded-xl text-xs font-semibold text-foreground transition cursor-pointer">
            <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
            <span>New Folder</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Folders Section */}
      {folders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-2">
            <Folder className="w-4 h-4 text-secondary" />
            <span>Folders ({folders.length})</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {folders.map((folder) => {
              const isStarred = starredItems.includes(folder.path);
              const isSelected = selectedPaths.has(folder.path);

              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ y: -3 }}
                  key={folder.path}
                  onClick={() => onOpenFolder(folder.path)}
                  className={`group relative glass-card p-4 rounded-2xl flex items-center justify-between cursor-pointer select-none border transition-all ${
                    isSelected ? 'glass-card-selected' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Checkbox */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(folder.path);
                      }}
                      className={`w-5 h-5 rounded-lg border flex items-center justify-center transition cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-primary border-primary text-primary-foreground'
                          : 'border-border bg-card opacity-0 group-hover:opacity-100 hover:border-primary'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <div className="p-2.5 bg-secondary/10 text-secondary rounded-xl border border-secondary/20 group-hover:scale-105 transition shrink-0">
                      <Folder className="w-5 h-5 fill-secondary/20" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition">
                        {folder.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(folder.modifyTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStar(folder.path);
                      }}
                      className={`p-1.5 rounded-lg transition ${
                        isStarred
                          ? 'text-secondary'
                          : 'text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-secondary'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isStarred ? 'fill-secondary' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => handleOpenContextMenu(e, folder)}
                      className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Files Section */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
          <span>Files ({files.length})</span>
        </h2>

        {files.length === 0 && folders.length === 0 ? null : files.length === 0 ? (
          <div className="py-8 text-center glass-card rounded-2xl border border-dashed border-border">
            <p className="text-sm text-muted-foreground">No files found in this directory</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {files.map((file) => {
              const fileInfo = getFileDetails(file.name, false);
              const Icon = fileInfo.icon;
              const isStarred = starredItems.includes(file.path);
              const isSelected = selectedPaths.has(file.path);

              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ y: -3 }}
                  key={file.path}
                  onClick={() => onPreviewFile(file)}
                  className={`group relative glass-card p-4 rounded-2xl flex flex-col justify-between h-44 cursor-pointer select-none border transition-all ${
                    isSelected ? 'glass-card-selected' : ''
                  }`}
                >
                  {/* Top Bar: Checkbox, Badge & Actions */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSelect(file.path);
                        }}
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center transition cursor-pointer shrink-0 ${
                          isSelected
                            ? 'bg-primary border-primary text-primary-foreground'
                          : 'border-border bg-card opacity-0 group-hover:opacity-100 hover:border-primary'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>

                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg border uppercase tracking-wider ${fileInfo.badgeColor}`}>
                        {fileInfo.typeLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(file.path);
                        }}
                        className={`p-1 rounded-lg transition ${
                          isStarred
                            ? 'text-secondary'
                            : 'text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-secondary'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isStarred ? 'fill-secondary' : ''}`} />
                      </button>

                      <button
                        onClick={(e) => handleOpenContextMenu(e, file)}
                        className="p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Center Preview Icon */}
                  <div className="my-2 flex items-center justify-center">
                    <div className={`p-3.5 rounded-2xl ${fileInfo.bgColor} group-hover:scale-110 transition duration-300`}>
                      <Icon className={`w-9 h-9 ${fileInfo.color}`} />
                    </div>
                  </div>

                  {/* Bottom File Metadata */}
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition" title={file.name}>
                      {file.name}
                    </h3>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-0.5">
                      <span>{formatBytes(file.size)}</span>
                      <span>{formatDate(file.modifyTime)}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Context Menu (Screen Fixed Position — Fixes Clipping Bug) */}
      {contextMenu && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: `${contextMenu.y}px`,
            left: `${contextMenu.x}px`,
            zIndex: 9999
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-48 glass-modal border border-border rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 bg-card/95 backdrop-blur-2xl"
        >
          {contextMenu.item.path.includes('/.trash') ? (
            // Trash item actions
            <>
              <button
                onClick={() => {
                  setContextMenu(null);
                  onRestoreItem && onRestoreItem(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-primary/20 hover:text-foreground rounded-lg transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-primary" />
                <span>Restore</span>
              </button>

              <div className="my-1 border-t border-border" />

              <button
                onClick={() => {
                  setContextMenu(null);
                  onDeleteItem(contextMenu.item); // Permanent delete
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Permanently</span>
              </button>
            </>
          ) : (
            // Normal item actions
            <>
              {contextMenu.item.type === 'd' ? (
                <>
                  <button
                    onClick={() => {
                      setContextMenu(null);
                      onOpenFolder(contextMenu.item.path);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-primary/20 hover:text-foreground rounded-lg transition cursor-pointer"
                  >
                    <Folder className="w-3.5 h-3.5 text-secondary" />
                    <span>Open Folder</span>
                  </button>

                  <button
                    onClick={() => {
                      setContextMenu(null);
                      onDownloadFile(contextMenu.item);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-primary/20 hover:text-foreground rounded-lg transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>Download ZIP</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setContextMenu(null);
                      onPreviewFile(contextMenu.item);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-primary/20 hover:text-foreground rounded-lg transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-primary" />
                    <span>Preview File</span>
                  </button>

                  <button
                    onClick={() => {
                      setContextMenu(null);
                      onDownloadFile(contextMenu.item);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted rounded-lg transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>Download File</span>
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  setContextMenu(null);
                  onRenameItem(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted rounded-lg transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-secondary" />
                <span>Rename</span>
              </button>

              <button
                onClick={() => {
                  setContextMenu(null);
                  onShowDetails(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-foreground hover:bg-muted rounded-lg transition cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-purple-400" />
                <span>Properties</span>
              </button>

              <div className="my-1 border-t border-border" />

              <button
                onClick={() => {
                  setContextMenu(null);
                  onDeleteItem(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
