import React, { useState, useEffect } from 'react';
import { X, Download, FileText, Copy, Check } from 'lucide-react';
import { getFileDetails, formatBytes, formatDate } from '../utils/fileHelpers';
import axios from 'axios';

export default function FilePreviewModal({ file, onClose, onDownload }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const filePath = file?.path;

  useEffect(() => {
    if (!filePath) return;

    let isMounted = true;
    async function fetchPreview() {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get('/api/files/preview', {
          params: { path: filePath }
        });
        if (isMounted) {
          setContent(res.data.content || '');
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.error || err.message);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchPreview();
    return () => {
      isMounted = false;
    };
  }, [filePath]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!file) return null;

  const fileInfo = getFileDetails(file.name, false);
  const Icon = fileInfo.icon;
  const isImage = ['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'].includes(
    file.name.split('.').pop().toLowerCase()
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-lg animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-4xl h-[85vh] glass-modal rounded-2xl border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-700/60 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2 rounded-xl ${fileInfo.bgColor}`}>
              <Icon className={`w-5 h-5 ${fileInfo.color}`} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-100 truncate" title={file.name}>
                {file.name}
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span>{formatBytes(file.size)}</span>
                <span>•</span>
                <span>{formatDate(file.modifyTime)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {content && !isImage && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            )}

            <button
              onClick={() => onDownload(file)}
              className="flex items-center gap-1.5 px-3 py-1.5 btn-drive-primary rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 overflow-auto p-6 bg-slate-950/60">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-400">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium">Fetching file stream from SFTP server...</p>
            </div>
          ) : error ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-red-400">
              <FileText className="w-12 h-12 stroke-[1.5]" />
              <p className="text-base font-semibold">Unable to preview file content</p>
              <p className="text-xs text-slate-500 max-w-md text-center">{error}</p>
            </div>
          ) : isImage ? (
            <div className="h-full flex items-center justify-center">
              <div className="relative p-2 glass-card rounded-2xl border border-slate-700 max-h-full max-w-full">
                <img
                  src={`/api/files/download?path=${encodeURIComponent(file.path)}`}
                  alt={file.name}
                  className="max-h-[60vh] max-w-full object-contain rounded-xl"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="relative font-mono text-xs text-slate-200 bg-slate-900/90 p-4 rounded-2xl border border-slate-800 overflow-x-auto leading-relaxed shadow-inner">
              <pre className="whitespace-pre-wrap">{content}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
