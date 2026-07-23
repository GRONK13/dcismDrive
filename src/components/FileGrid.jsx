import React, { useState, useEffect } from 'react';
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
  Check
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
  selectedPaths = new Set(),
  onToggleSelect
}) {
  // Floating context menu state: { item, x, y }
  const [contextMenu, setContextMenu] = useState(null);

  useEffect(() => {
    function handleClickOutside() {
      setContextMenu(null);
    }
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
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
      <div className="py-16 text-center glass-card rounded-2xl border border-dashed border-[hsl(156,25%,14%)]">
        <p className="text-slate-400 font-medium">This directory is empty</p>
        <p className="text-xs text-slate-500 mt-1">Drag and drop files here or click "+ New Action" to upload</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in relative">
      {/* Folders Section */}
      {folders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[hsl(44,90%,50%)] flex items-center gap-2">
            <Folder className="w-4 h-4 text-[hsl(44,90%,50%)]" />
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
                          ? 'bg-[hsl(156,65%,40%)] border-[hsl(156,65%,40%)] text-[hsl(156,45%,4%)]'
                          : 'border-slate-600/80 bg-slate-900/60 opacity-0 group-hover:opacity-100 hover:border-[hsl(156,65%,40%)]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <div className="p-2.5 bg-[hsl(44,90%,50%)]/10 text-[hsl(44,90%,50%)] rounded-xl border border-[hsl(44,90%,50%)]/20 group-hover:scale-105 transition shrink-0">
                      <Folder className="w-5 h-5 fill-[hsl(44,90%,50%)]/20" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-100 truncate group-hover:text-[hsl(156,65%,40%)] transition">
                        {folder.name}
                      </h3>
                      <p className="text-xs text-slate-400">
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
                          ? 'text-[hsl(44,90%,50%)]'
                          : 'text-slate-500 opacity-0 group-hover:opacity-100 hover:text-[hsl(44,90%,50%)]'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isStarred ? 'fill-[hsl(44,90%,50%)]' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => handleOpenContextMenu(e, folder)}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition"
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
        <h2 className="text-xs font-bold uppercase tracking-wider text-[hsl(156,65%,40%)] flex items-center gap-2">
          <span>Files ({files.length})</span>
        </h2>

        {files.length === 0 && folders.length === 0 ? null : files.length === 0 ? (
          <div className="py-8 text-center glass-card rounded-2xl border border-dashed border-[hsl(156,25%,14%)]">
            <p className="text-sm text-slate-500">No files found in this directory</p>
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
                            ? 'bg-[hsl(156,65%,40%)] border-[hsl(156,65%,40%)] text-[hsl(156,45%,4%)]'
                            : 'border-slate-600/80 bg-slate-900/60 opacity-0 group-hover:opacity-100 hover:border-[hsl(156,65%,40%)]'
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
                            ? 'text-[hsl(44,90%,50%)]'
                            : 'text-slate-500 opacity-0 group-hover:opacity-100 hover:text-[hsl(44,90%,50%)]'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isStarred ? 'fill-[hsl(44,90%,50%)]' : ''}`} />
                      </button>

                      <button
                        onClick={(e) => handleOpenContextMenu(e, file)}
                        className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition"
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
                    <h3 className="text-sm font-semibold text-slate-100 truncate group-hover:text-[hsl(156,65%,40%)] transition" title={file.name}>
                      {file.name}
                    </h3>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mt-0.5">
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
          style={{
            position: 'fixed',
            top: `${contextMenu.y}px`,
            left: `${contextMenu.x}px`,
            zIndex: 9999
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-48 glass-modal border border-[hsl(156,25%,14%)] rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95 bg-[hsl(156,35%,7%)]/95 backdrop-blur-2xl"
        >
          {contextMenu.item.type === 'd' ? (
            <>
              <button
                onClick={() => {
                  setContextMenu(null);
                  onOpenFolder(contextMenu.item.path);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-[hsl(156,65%,40%)]/20 hover:text-white rounded-lg transition cursor-pointer"
              >
                <Folder className="w-3.5 h-3.5 text-[hsl(44,90%,50%)]" />
                <span>Open Folder</span>
              </button>

              <button
                onClick={() => {
                  setContextMenu(null);
                  onDownloadFile(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-[hsl(156,65%,40%)]/20 hover:text-white rounded-lg transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[hsl(156,65%,40%)]" />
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
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-[hsl(156,65%,40%)]/20 hover:text-white rounded-lg transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[hsl(156,65%,40%)]" />
                <span>Preview File</span>
              </button>

              <button
                onClick={() => {
                  setContextMenu(null);
                  onDownloadFile(contextMenu.item);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[hsl(156,65%,40%)]" />
                <span>Download File</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              setContextMenu(null);
              onRenameItem(contextMenu.item);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-[hsl(44,90%,50%)]" />
            <span>Rename</span>
          </button>

          <button
            onClick={() => {
              setContextMenu(null);
              onShowDetails(contextMenu.item);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-purple-400" />
            <span>Properties</span>
          </button>

          <div className="my-1 border-t border-slate-800/80" />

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
        </div>
      )}
    </div>
  );
}
