import {
  FileText,
  FileCode,
  FileSpreadsheet,
  FileArchive,
  Image as ImageIcon,
  FileAudio,
  FileVideo,
  File,
  Folder,
  Database
} from 'lucide-react';

export function getFileDetails(fileName, isDir) {
  if (isDir) {
    return {
      icon: Folder,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      typeLabel: 'Folder'
    };
  }

  const ext = fileName.split('.').pop().toLowerCase();

  switch (ext) {
    case 'pdf':
      return {
        icon: FileText,
        color: 'text-red-400',
        bgColor: 'bg-red-500/10',
        badgeColor: 'bg-red-500/20 text-red-300 border-red-500/30',
        typeLabel: 'PDF Document'
      };

    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
    case 'gif':
    case 'webp':
      return {
        icon: ImageIcon,
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        typeLabel: 'Image'
      };

    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
    case 'py':
    case 'java':
    case 'cpp':
    case 'c':
    case 'html':
    case 'css':
    case 'json':
      return {
        icon: FileCode,
        color: 'text-cyan-400',
        bgColor: 'bg-cyan-500/10',
        badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        typeLabel: 'Source Code'
      };

    case 'zip':
    case 'rar':
    case '7z':
    case 'tar':
    case 'gz':
      return {
        icon: FileArchive,
        color: 'text-purple-400',
        bgColor: 'bg-purple-500/10',
        badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
        typeLabel: 'Archive'
      };

    case 'doc':
    case 'docx':
    case 'txt':
    case 'md':
      return {
        icon: FileText,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/10',
        badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        typeLabel: 'Text Document'
      };

    case 'xls':
    case 'xlsx':
    case 'csv':
      return {
        icon: FileSpreadsheet,
        color: 'text-green-400',
        bgColor: 'bg-green-500/10',
        badgeColor: 'bg-green-500/20 text-green-300 border-green-500/30',
        typeLabel: 'Spreadsheet'
      };

    case 'sql':
    case 'db':
    case 'sqlite':
      return {
        icon: Database,
        color: 'text-orange-400',
        bgColor: 'bg-orange-500/10',
        badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
        typeLabel: 'Database'
      };

    case 'mp3':
    case 'wav':
    case 'ogg':
      return {
        icon: FileAudio,
        color: 'text-pink-400',
        bgColor: 'bg-pink-500/10',
        badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
        typeLabel: 'Audio File'
      };

    case 'mp4':
    case 'mkv':
    case 'avi':
    case 'mov':
      return {
        icon: FileVideo,
        color: 'text-rose-400',
        bgColor: 'bg-rose-500/10',
        badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
        typeLabel: 'Video File'
      };

    default:
      return {
        icon: File,
        color: 'text-slate-400',
        bgColor: 'bg-slate-500/10',
        badgeColor: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
        typeLabel: 'File'
      };
  }
}

export function formatBytes(bytes, decimals = 1) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatDate(timestamp) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
