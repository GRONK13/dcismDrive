import React, { useState, useEffect } from 'react';
import { X, Download, FileText, Copy, Check, Info } from 'lucide-react';
import { getFileDetails, formatBytes, formatDate } from '../utils/fileHelpers';
import axios from 'axios';

export default function FilePreviewModal({ file, onClose, onDownload }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const filePath = file?.path;

  // Extensions
  const ext = file?.name?.split('.').pop().toLowerCase() || '';
  const isImage = ['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'].includes(ext);
  const isPdf = ext === 'pdf';
  const isCsv = ext === 'csv';
  
  const isTextOrCode = [
    'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'class', 'cpp', 'c', 'h', 'html', 
    'css', 'json', 'php', 'txt', 'md', 'sh', 'bash', 'sql', 'xml', 'yaml', 'yml'
  ].includes(ext);

  useEffect(() => {
    if (!filePath) return;
    if (isImage || isPdf) {
      setLoading(false);
      return;
    }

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
  }, [filePath, isImage, isPdf]);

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

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderCsvContent = (csvText) => {
    if (!csvText) return <p className="text-muted-foreground text-xs p-4">Empty CSV file</p>;
    const lines = csvText.split('\n').filter(line => line.trim() !== '');
    const rows = lines.map(line => {
      // Basic CSV field parser
      const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
      return matches.map(val => val.replace(/^"|"$/g, '').trim());
    });

    if (rows.length === 0) return <p className="text-muted-foreground text-xs p-4">Empty CSV file</p>;

    const headers = rows[0];
    const dataRows = rows.slice(1);

    return (
      <div className="overflow-x-auto max-h-[62vh] border border-border rounded-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-muted/80 border-b border-border sticky top-0 backdrop-blur">
              {headers.map((h, i) => (
                <th key={i} className="px-4 py-2.5 font-bold text-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {dataRows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-primary/5">
                {row.map((val, cIdx) => (
                  <td key={cIdx} className="px-4 py-2 text-muted-foreground whitespace-nowrap">{val}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-lg animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-4xl h-[85vh] glass-modal rounded-2xl border border-border shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2 rounded-xl ${fileInfo.bgColor}`}>
              <Icon className={`w-5 h-5 ${fileInfo.color}`} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground truncate" title={file.name}>
                {file.name}
              </h2>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{formatBytes(file.size)}</span>
                <span>•</span>
                <span>{formatDate(file.modifyTime)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {content && isTextOrCode && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted text-foreground rounded-xl text-xs font-semibold transition active-scale"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            )}

            <button
              onClick={() => onDownload(file)}
              className="flex items-center gap-1.5 px-3 py-1.5 btn-drive-primary rounded-xl text-xs font-semibold cursor-pointer active-scale"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 overflow-auto p-6 bg-background/60">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium">Fetching file stream from SFTP server...</p>
            </div>
          ) : error ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-red-400">
              <FileText className="w-12 h-12 stroke-[1.5]" />
              <p className="text-base font-semibold">Unable to preview file content</p>
              <p className="text-xs text-muted-foreground max-w-md text-center">{error}</p>
            </div>
          ) : isImage ? (
            <div className="h-full flex items-center justify-center">
              <div className="relative p-2 glass-card rounded-2xl border border-border max-h-full max-w-full">
                <img
                  src={`/api/files/download?path=${encodeURIComponent(file.path)}`}
                  alt={file.name}
                  className="max-h-[60vh] max-w-full object-contain rounded-xl"
                />
              </div>
            </div>
          ) : isPdf ? (
            <div className="h-full w-full rounded-xl overflow-hidden border border-border">
              <iframe
                src={`/api/files/download?path=${encodeURIComponent(file.path)}&inline=true`}
                title={file.name}
                className="w-full h-full border-none"
              />
            </div>
          ) : isCsv ? (
            renderCsvContent(content)
          ) : isTextOrCode ? (
            <div className="relative font-mono text-xs text-foreground bg-card rounded-2xl border border-border overflow-x-auto shadow-inner">
              <table className="w-full">
                <tbody>
                  {content.split('\n').map((line, i) => (
                    <tr key={i} className="hover:bg-primary/5">
                      <td className="px-4 py-0.5 text-right text-muted-foreground/50 select-none border-r border-border/30 w-12 text-[10px]">
                        {i + 1}
                      </td>
                      <td className="px-4 py-0.5 whitespace-pre-wrap">{line}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            // Rich Download Placeholder for unsupported binaries (.pkt, .docx, .xlsx, .zip)
            <div className="h-full flex flex-col items-center justify-center p-8 space-y-6">
              <div className="relative group">
                <div className={`p-8 rounded-3xl ${fileInfo.bgColor} border border-border flex items-center justify-center scale-100 group-hover:scale-105 transition-transform duration-300 shadow-lg`}>
                  <Icon className={`w-16 h-16 ${fileInfo.color}`} />
                </div>
                <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center border border-primary/30">
                  <Info className="w-4.5 h-4.5" />
                </div>
              </div>
              <div className="text-center space-y-2 max-w-sm">
                <h3 className="text-lg font-bold text-foreground">Preview Not Supported</h3>
                <p className="text-xs text-muted-foreground font-medium">
                  Previews are not available for <strong>{fileInfo.typeLabel}</strong> files (`.{ext}`). Please download the file to open it on your local device.
                </p>
              </div>
              <button
                onClick={() => onDownload(file)}
                className="flex items-center gap-2 px-6 py-3 btn-drive-primary rounded-2xl text-xs font-bold transition shadow-lg shadow-primary/25 active-scale cursor-pointer"
              >
                <Download className="w-4.5 h-4.5" />
                <span>Download {file.name}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
