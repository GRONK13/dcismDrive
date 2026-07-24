import React, { useState, useEffect, useRef } from 'react';
import {
  Folder,
  Download,
  Eye,
  Edit2,
  Trash2,
  Star,
  MoreVertical,
  Info,
  Check,
  FolderOpen,
  RotateCcw
} from 'lucide-react';
import { getFileDetails, formatBytes, formatDate } from '../utils/fileHelpers';

export default function FileList({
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
  onSelectAll
}) {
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

  if (items.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-5 animate-fade-in">
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <FolderOpen className="w-12 h-12 text-primary/60" />
          </div>
        </div>
        <div className="text-center space-y-1.5">
          <h3 className="text-base font-bold text-foreground">No files here yet</h3>
          <p className="text-sm text-muted-foreground max-w-xs">This directory is empty. Upload files or create a new folder to get started.</p>
        </div>
      </div>
    );
  }

  const allSelected = items.length > 0 && items.every((i) => selectedPaths.has(i.path));

  return (
    <div className="relative animate-fade-in">
      <div className="glass-panel rounded-2xl overflow-hidden border border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-card/80 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4 w-10">
                  <div
                    onClick={() => onSelectAll(!allSelected)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                      allSelected
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-border bg-card hover:border-primary'
                    }`}
                  >
                    {allSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </th>
                <th className="py-3 px-4 w-10"></th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Last Modified</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {items.map((item) => {
                const isDir = item.type === 'd';
                const fileInfo = getFileDetails(item.name, isDir);
                const Icon = fileInfo.icon;
                const isStarred = starredItems.includes(item.path);
                const isSelected = selectedPaths.has(item.path);

                return (
                  <tr
                    key={item.path}
                    onClick={() => (isDir ? onOpenFolder(item.path) : onPreviewFile(item))}
                    className={`group hover:bg-primary/10 transition cursor-pointer select-none ${
                      isSelected ? 'bg-primary/15' : ''
                    }`}
                  >
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <div
                        onClick={() => onToggleSelect(item.path)}
                        className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                          isSelected
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-border bg-card hover:border-primary'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </td>

                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onToggleStar(item.path)}
                        className={`p-1 rounded-lg transition ${
                          isStarred
                            ? 'text-secondary'
                            : 'text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-secondary'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isStarred ? 'fill-secondary' : ''}`} />
                      </button>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 font-semibold text-foreground group-hover:text-primary transition min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${fileInfo.bgColor}`}>
                          <Icon className={`w-4 h-4 ${fileInfo.color}`} />
                        </div>
                        <span className="truncate max-w-xs md:max-w-md" title={item.name}>
                          {item.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${fileInfo.badgeColor}`}>
                        {fileInfo.typeLabel}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs text-muted-foreground font-mono">
                      {isDir ? '—' : formatBytes(item.size)}
                    </td>

                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {formatDate(item.modifyTime)}
                    </td>

                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenContextMenu(e, item)}
                        className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating Context Menu */}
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
