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
  Database,
  Coffee,
  Network,
  Presentation,
  Terminal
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
        color: 'text-red-500',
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

    case 'pkt':
      return {
        icon: Network,
        color: 'text-orange-400',
        bgColor: 'bg-orange-500/10',
        badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
        typeLabel: 'Packet Tracer'
      };

    case 'java':
    case 'class':
      return {
        icon: Coffee,
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        typeLabel: 'Java Program'
      };

    case 'py':
      return {
        icon: FileCode,
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/10',
        badgeColor: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
        typeLabel: 'Python Script'
      };

    case 'sh':
    case 'bash':
      return {
        icon: Terminal,
        color: 'text-lime-400',
        bgColor: 'bg-lime-500/10',
        badgeColor: 'bg-lime-500/20 text-lime-300 border-lime-500/30',
        typeLabel: 'Shell Script'
      };

    case 'ppt':
    case 'pptx':
      return {
        icon: Presentation,
        color: 'text-orange-500',
        bgColor: 'bg-orange-500/10',
        badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
        typeLabel: 'Presentation'
      };

    case 'doc':
    case 'docx':
      return {
        icon: FileText,
        color: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        typeLabel: 'Word Document'
      };

    case 'xls':
    case 'xlsx':
      return {
        icon: FileSpreadsheet,
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        typeLabel: 'Excel Sheet'
      };

    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
    case 'cpp':
    case 'c':
    case 'h':
    case 'html':
    case 'css':
    case 'json':
    case 'php':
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

    case 'txt':
    case 'md':
      return {
        icon: FileText,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500/10',
        badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        typeLabel: 'Text Document'
      };

    case 'csv':
      return {
        icon: FileSpreadsheet,
        color: 'text-teal-400',
        bgColor: 'bg-teal-500/10',
        badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
        typeLabel: 'CSV Dataset'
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

export function formatAuthError(error) {
  if (!error) return 'Unable to sign in. Please try again.';
  const msg = (typeof error === 'string' ? error : error.message || error.error || '').toLowerCase();

  if (
    msg.includes('handshake') ||
    msg.includes('timed out') ||
    msg.includes('readytimeout')
  ) {
    return 'Connection timed out while connecting to data.dcism.org:22074. Please verify your campus Wi-Fi or network connection and try again.';
  }

  if (
    msg.includes('authentication failed') ||
    msg.includes('all configured authentication methods failed') ||
    msg.includes('access denied') ||
    msg.includes('invalid credentials') ||
    msg.includes('bad password') ||
    msg.includes('400')
  ) {
    return 'Invalid student ID or password. Please check your credentials and try again.';
  }

  if (
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('host unreachable') ||
    msg.includes('disconnected')
  ) {
    return 'Unable to connect to the DCISM school server (data.dcism.org). Please verify your campus network connection.';
  }

  return 'Sign in failed. Please verify your student ID and password.';
}
