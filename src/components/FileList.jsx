import React, { useState, useEffect } from 'react';
import {
  Folder,
  Download,
  Eye,
  Edit2,
  Trash2,
  Star,
  MoreVertical,
  Info,
  Check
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
  selectedPaths = new Set(),
  onToggleSelect,
  onSelectAll
}) {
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

  if (items.length === 0) {
    return (
      <div className="py-16 text-center glass-card rounded-2xl border border-dashed border-[hsl(156,25%,14%)]">
        <p className="text-slate-400 font-medium">This directory is empty</p>
        <p className="text-xs text-slate-500 mt-1">Drag and drop files here or click "+ New Action" to upload</p>
      </div>
    );
  }

  const allSelected = items.length > 0 && items.every((i) => selectedPaths.has(i.path));

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-[hsl(156,25%,14%)] animate-fade-in relative">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[hsl(156,25%,14%)] bg-[hsl(156,35%,7%)]/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4 w-10">
                <div
                  onClick={() => onSelectAll(!allSelected)}
                  className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                    allSelected
                      ? 'bg-[hsl(156,65%,40%)] border-[hsl(156,65%,40%)] text-[hsl(156,45%,4%)]'
                      : 'border-slate-600 bg-slate-900/60 hover:border-[hsl(156,65%,40%)]'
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
          <tbody className="divide-y divide-slate-800/50 text-sm">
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
                  className={`group hover:bg-[hsl(156,65%,40%)]/10 transition cursor-pointer select-none ${
                    isSelected ? 'bg-[hsl(156,65%,40%)]/15' : ''
                  }`}
                >
                  <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                    <div
                      onClick={() => onToggleSelect(item.path)}
                      className={`w-4 h-4 rounded border flex items-center justify-center transition cursor-pointer ${
                        isSelected
                          ? 'bg-[hsl(156,65%,40%)] border-[hsl(156,65%,40%)] text-[hsl(156,45%,4%)]'
                          : 'border-slate-600 bg-slate-900/60 hover:border-[hsl(156,65%,40%)]'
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
                          ? 'text-[hsl(44,90%,50%)]'
                          : 'text-slate-500 opacity-0 group-hover:opacity-100 hover:text-[hsl(44,90%,50%)]'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isStarred ? 'fill-[hsl(44,90%,50%)]' : ''}`} />
                    </button>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 font-semibold text-slate-100 group-hover:text-[hsl(156,65%,40%)] transition min-w-0">
                      <div className={`p-2 rounded-lg shrink-0 ${fileInfo.bgColor}`}>
                        <Icon className={`w-4 h-4 ${fileInfo.color}`} />
                      </div>
                      <span className="truncate max-w-xs md:max-w-md" title={item.name}>
                        {item.name}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-xs text-slate-400">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${fileInfo.badgeColor}`}>
                      {fileInfo.typeLabel}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-xs text-slate-400 font-mono">
                    {isDir ? '—' : formatBytes(item.size)}
                  </td>

                  <td className="py-3 px-4 text-xs text-slate-400">
                    {formatDate(item.modifyTime)}
                  </td>

                  <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => handleOpenContextMenu(e, item)}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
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

      {/* Floating Context Menu */}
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
