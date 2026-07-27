import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { safeGetStorage, safeSetStorage } from './utils/storageHelpers';

axios.defaults.withCredentials = true;

import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Breadcrumb from './components/Breadcrumb';
import FileGrid from './components/FileGrid';
import FileList from './components/FileList';
import LoginModal from './components/LoginModal';
import FilePreviewModal from './components/FilePreviewModal';
import UploadQueue from './components/UploadQueue';
import NewFolderModal from './components/NewFolderModal';
import RenameModal from './components/RenameModal';
import FileDetailsModal from './components/FileDetailsModal';
import LandingPage from './components/LandingPage';
import SelectionBar from './components/SelectionBar';
import LoadingSkeleton from './components/LoadingSkeleton';
import BackgroundBeams from './components/BackgroundBeams';
import { useToast } from './components/Toast';
import { useConfirm } from './components/ConfirmModal';
import { Upload, FolderPlus, RefreshCw, FolderOpen, Trash2 } from 'lucide-react';

export default function App() {
  const [currentPath, setCurrentPath] = useState('');
  const [userHomePath, setUserHomePath] = useState('');
  const [items, setItems] = useState([]);
  const [rootFolders, setRootFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [activeNav, setActiveNav] = useState('drive');

  // Storage usage state
  const [storageData, setStorageData] = useState(null);

  // Multi-select state
  const [selectedPaths, setSelectedPaths] = useState(new Set());

  // Mobile sidebar drawer
  const [mobileOpen, setMobileOpen] = useState(false);

  const [connectionStatus, setConnectionStatus] = useState({
    isConnected: false,
    sessionConfig: null
  });

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [renameItem, setRenameItem] = useState(null);
  const [detailsItem, setDetailsItem] = useState(null);

  const [starredItems, setStarredItems] = useState(() => {
    try {
      return JSON.parse(safeGetStorage('dcism_starred', '[]'));
    } catch (e) {
      return [];
    }
  });

  const [uploadQueue, setUploadQueue] = useState([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounter = useRef(0);
  const fileInputRef = useRef(null);
  const headerRef = useRef(null);

  // Custom toast & confirm hooks
  const toast = useToast();
  const [isStorageLoading, setIsStorageLoading] = useState(false);

  const confirm = useConfirm();

  // Fetch Storage space details
  const fetchStorageUsage = useCallback(async () => {
    if (!connectionStatus.isConnected) return;
    setIsStorageLoading(true);
    try {
      const res = await axios.get('/api/storage/usage');
      setStorageData(res.data);
    } catch (err) {
      // Ignore background errors when unauthenticated or disconnecting
    } finally {
      setIsStorageLoading(false);
    }
  }, [connectionStatus.isConnected]);

  const fetchRootFolders = useCallback(async (homeDir) => {
    if (!homeDir) return;
    try {
      const res = await axios.get('/api/files/list', { params: { path: homeDir } });
      const dirs = (res.data.files || []).filter((f) => f.type === 'd' && f.name !== '.trash' && !f.name.startsWith('.'));
      setRootFolders(dirs);
    } catch (err) {
      // Ignore background tree errors
    }
  }, []);

  const loadDirectory = useCallback(async (targetPath = null) => {
    setLoading(true);
    setError(null);
    setSelectedPaths(new Set());
    try {
      const filesRes = await axios.get('/api/files/list', {
        params: targetPath ? { path: targetPath } : {}
      });
      setItems(filesRes.data.files || []);
      const newPath = filesRes.data.currentPath || targetPath || userHomePath;
      setCurrentPath(newPath);
      if (filesRes.data.userHomePath) {
        setUserHomePath(filesRes.data.userHomePath);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [userHomePath]);

  const handleDisconnect = useCallback(async (isAutomatic = false) => {
    try {
      await axios.post('/api/disconnect');
    } catch (err) {}
    setConnectionStatus({ isConnected: false, sessionConfig: null });
    setItems([]);
    setCurrentPath('');
    setSearchQuery('');
    setActiveNav('drive');
    setStorageData(null);
    setSelectedPaths(new Set());
    
    if (isAutomatic) {
      toast.warn('Logged out automatically due to inactivity.');
    } else {
      toast.info('Signed out successfully');
    }
  }, [toast]);

  const handleLogin = useCallback(async (credentials) => {
    const res = await axios.post('/api/connect', credentials);
    const initialPath = res.data.initialPath || `/data/users/${credentials.username}`;
    setUserHomePath(initialPath);
    setConnectionStatus({
      isConnected: true,
      userHomePath: initialPath,
      sessionConfig: { username: credentials.username, host: res.data.mockMode ? 'data.dcism.org (Local Dev)' : 'data.dcism.org' },
      mockMode: !!res.data.mockMode
    });

    try {
      await loadDirectory(initialPath);
      fetchRootFolders(initialPath);
      axios.get('/api/storage/usage').then(r => setStorageData(r.data)).catch(() => {});
    } catch (e) {}

    return res.data;
  }, [loadDirectory, fetchRootFolders]);

  const checkStatus = useCallback(async () => {
    try {
      const statusRes = await axios.get('/api/status');
      setConnectionStatus(statusRes.data);
      if (statusRes.data.userHomePath) {
        setUserHomePath(statusRes.data.userHomePath);
      }
      if (statusRes.data.isConnected) {
        loadDirectory(statusRes.data.userHomePath);
        fetchRootFolders(statusRes.data.userHomePath);
        fetchStorageUsage();
      }
    } catch (err) {
      // Server starting up
    }
  }, [loadDirectory, fetchRootFolders, fetchStorageUsage]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  // Sync directory folder lists when switching tabs (prevents flashing & infinite re-render loops)
  useEffect(() => {
    if (!connectionStatus.isConnected || !userHomePath) return;

    if (activeNav === 'trash') {
      loadDirectory(`${userHomePath}/.trash`);
    } else if (activeNav === 'drive') {
      // If current path is in trash, navigate back to userHomePath
      if (!currentPath || currentPath.endsWith('/.trash')) {
        loadDirectory(userHomePath);
      }
    }
  }, [activeNav, userHomePath, connectionStatus.isConnected]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+K / Cmd+K → Focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        headerRef.current?.focusSearch();
      }

      // Escape → Clear selection or close modals
      if (e.key === 'Escape') {
        if (selectedPaths.size > 0) {
          setSelectedPaths(new Set());
        }
      }

      // Ctrl+A / Cmd+A → Select all (only when not in an input)
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          if (connectionStatus.isConnected && items.length > 0) {
            const allPaths = items.map((i) => i.path);
            setSelectedPaths(new Set(allPaths));
          }
        }
      }

      // Delete key → Bulk delete (only when items selected and not in input)
      if (e.key === 'Delete' && selectedPaths.size > 0) {
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          handleBulkDelete();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedPaths, items, connectionStatus.isConnected]);

  // Inactivity auto-logout timer (15 minutes)
  useEffect(() => {
    if (!connectionStatus.isConnected) return;

    let timeoutId;
    const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minutes

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleDisconnect(true);
      }, INACTIVITY_TIMEOUT);
    };

    // User interaction events to monitor
    const events = ['mousemove', 'mousedown', 'keypress', 'scroll', 'touchstart'];
    
    // Register events
    events.forEach((event) => {
      document.addEventListener(event, resetTimer);
    });

    // Start timer
    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach((event) => {
        document.removeEventListener(event, resetTimer);
      });
    };
  }, [connectionStatus.isConnected, handleDisconnect]);

  const handleNavigatePath = useCallback((newPath) => {
    setActiveNav('drive');
    loadDirectory(newPath);
  }, [loadDirectory]);

  const handleToggleStar = (filePath) => {
    setStarredItems((prev) => {
      const next = prev.includes(filePath) ? prev.filter((p) => p !== filePath) : [...prev, filePath];
      localStorage.setItem('dcism_starred', JSON.stringify(next));
      return next;
    });
  };

  // Multi-select handlers
  const handleToggleSelect = (path) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const handleSelectAll = (selectAll) => {
    if (selectAll) {
      const allPaths = items.map((i) => i.path);
      setSelectedPaths(new Set(allPaths));
    } else {
      setSelectedPaths(new Set());
    }
  };

  const handleClearSelection = () => {
    setSelectedPaths(new Set());
  };

  const handleRestore = async (item) => {
    try {
      await axios.post('/api/files/restore', { path: item.path });
      toast.success(`"${item.name}" restored successfully`);
      loadDirectory(currentPath);
      fetchStorageUsage();
    } catch (err) {
      toast.error(`Failed to restore item: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleBulkRestore = async () => {
    if (selectedPaths.size === 0) return;
    const count = selectedPaths.size;
    const itemsList = items.filter((i) => selectedPaths.has(i.path));
    
    toast.info(`Restoring ${count} item${count > 1 ? 's' : ''}...`);
    try {
      for (const item of itemsList) {
        await axios.post('/api/files/restore', { path: item.path });
      }
      toast.success(`${count} item${count > 1 ? 's' : ''} restored successfully`);
      setSelectedPaths(new Set());
      loadDirectory(currentPath);
      fetchStorageUsage();
    } catch (err) {
      toast.error(`Failed to restore items: ${err.message}`);
    }
  };

  const handleEmptyTrash = async () => {
    const confirmed = await confirm({
      title: 'Empty Trash Bin',
      message: 'Are you sure you want to permanently delete all items inside the Trash? This action is permanent and cannot be undone.',
      confirmText: 'Empty Trash',
      destructive: true
    });
    if (confirmed) {
      try {
        toast.info('Purging trash bin...');
        await axios.post('/api/files/empty-trash');
        toast.success('Trash emptied');
        loadDirectory(currentPath);
        fetchStorageUsage();
      } catch (err) {
        toast.error(`Failed to empty trash: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPaths.size === 0) return;
    const count = selectedPaths.size;
    const isTrash = items.some((i) => selectedPaths.has(i.path) && i.path.includes('/.trash'));

    const confirmed = await confirm({
      title: isTrash ? 'Delete Selected Permanently' : 'Move Selected to Trash',
      message: isTrash
        ? `Are you sure you want to permanently delete ${count} selected item${count > 1 ? 's' : ''}? This action cannot be undone.`
        : `Are you sure you want to move ${count} selected item${count > 1 ? 's' : ''} to the Trash?`,
      confirmText: isTrash ? 'Delete Permanently' : 'Move to Trash',
      destructive: true
    });

    if (confirmed) {
      const selectedItemsList = items
        .filter((i) => selectedPaths.has(i.path))
        .map((i) => ({ path: i.path, type: i.type }));
      try {
        await axios.post('/api/files/bulk-delete', { items: selectedItemsList, permanent: isTrash });
        toast.success(isTrash ? `${count} items permanently deleted` : `${count} items moved to Trash`);
        setSelectedPaths(new Set());
        loadDirectory(currentPath);
        fetchStorageUsage();
      } catch (err) {
        toast.error(`Failed to delete selected items: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  const handleBulkDownload = async () => {
    if (selectedPaths.size === 0) return;
    const selectedItemsList = items
      .filter((i) => selectedPaths.has(i.path))
      .map((i) => ({ path: i.path, name: i.name, type: i.type }));

    try {
      toast.info('Preparing download...');
      const response = await axios.post('/api/files/bulk-download', { items: selectedItemsList }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dcism-drive-download-${Date.now()}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download started');
    } catch (err) {
      toast.error(`Bulk download failed: ${err.message}`);
    }
  };

  const handleDownload = (item) => {
    if (item.type === 'd') {
      window.open(`/api/files/download-dir?path=${encodeURIComponent(item.path)}`, '_blank');
    } else {
      window.open(`/api/files/download?path=${encodeURIComponent(item.path)}`, '_blank');
    }
  };

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    const newQueueItems = fileList.map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: file.name,
      size: file.size,
      status: 'uploading'
    }));

    setUploadQueue((prev) => [...prev, ...newQueueItems]);

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const itemId = newQueueItems[i].id;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('targetDir', currentPath);

      try {
        await axios.post('/api/files/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        setUploadQueue((prev) =>
          prev.map((q) => (q.id === itemId ? { ...q, status: 'success' } : q))
        );
      } catch (err) {
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === itemId
              ? { ...q, status: 'error', error: err.response?.data?.error || err.message }
              : q
          )
        );
      }
    }

    const successCount = fileList.length;
    toast.success(`${successCount} file${successCount > 1 ? 's' : ''} uploaded successfully`);
    loadDirectory(currentPath);
    fetchStorageUsage();

    setTimeout(() => {
      setUploadQueue((prev) => prev.filter((q) => q.status !== 'success'));
    }, 5000);
  };

  const handleCreateFolder = async (folderName) => {
    const targetPath = `${currentPath}/${folderName}`;
    try {
      await axios.post('/api/files/mkdir', { path: targetPath });
      toast.success(`Folder "${folderName}" created`);
      loadDirectory(currentPath);
      fetchStorageUsage();
      if (currentPath === userHomePath) {
        fetchRootFolders(userHomePath);
      }
    } catch (err) {
      toast.error(`Failed to create folder: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleRename = async (item, newName) => {
    const parentDir = currentPath;
    const newPath = `${parentDir}/${newName}`;
    try {
      await axios.post('/api/files/rename', { oldPath: item.path, newPath });
      toast.success(`Renamed to "${newName}"`);
      loadDirectory(currentPath);
      fetchStorageUsage();
      if (currentPath === userHomePath) {
        fetchRootFolders(userHomePath);
      }
    } catch (err) {
      toast.error(`Failed to rename: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDelete = async (item) => {
    const isTrash = item.path.includes('/.trash');
    const confirmed = await confirm({
      title: isTrash ? `Permanently delete "${item.name}"?` : `Move "${item.name}" to Trash?`,
      message: isTrash
        ? `This will permanently delete "${item.name}" from the school server. This cannot be undone.`
        : `"${item.name}" will be moved to the Trash folder. You can restore it later.`,
      confirmText: isTrash ? 'Delete Permanently' : 'Move to Trash',
      destructive: true
    });

    if (confirmed) {
      try {
        await axios.delete('/api/files/delete', {
          data: { path: item.path, isDir: item.type === 'd', permanent: isTrash }
        });
        toast.success(isTrash ? `"${item.name}" permanently deleted` : `"${item.name}" moved to Trash`);
        loadDirectory(currentPath);
        fetchStorageUsage();
      } catch (err) {
        toast.error(`Failed to delete: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  // Drag & Drop handlers
  const handleDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current++;
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  // Filter items based on activeNav & searchQuery
  const filteredItems = items.filter((item) => {
    // If we are NOT in the trash view, do not display the .trash folder or any hidden dotfiles
    if (activeNav !== 'trash') {
      if (item.name === '.trash' || item.name.startsWith('.')) {
        return false;
      }
    }
    
    if (searchQuery.trim()) {
      return item.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    if (activeNav === 'starred') {
      return starredItems.includes(item.path);
    }
    return true;
  });

  // Sort: folders first, then files, alphabetical
  const sortedItems = [...filteredItems].sort((a, b) => {
    if (a.type === 'd' && b.type !== 'd') return -1;
    if (a.type !== 'd' && b.type === 'd') return 1;
    return a.name.localeCompare(b.name);
  });

  // If user is not logged in, display Landing Page
  if (!connectionStatus.isConnected) {
    return (
      <div className="relative min-h-screen w-full overflow-y-auto">
        <BackgroundBeams />
        <LandingPage onLogin={handleLogin} />
      </div>
    );
  }

  const isTrashView = activeNav === 'trash';

  const sharedViewProps = {
    items: sortedItems,
    onOpenFolder: handleNavigatePath,
    onPreviewFile: (file) => setPreviewFile(file),
    onDownloadFile: handleDownload,
    onRenameItem: (item) => setRenameItem(item),
    onDeleteItem: handleDelete,
    onRestoreItem: handleRestore,
    starredItems,
    onToggleStar: handleToggleStar,
    onShowDetails: (item) => setDetailsItem(item),
    selectedPaths,
    onToggleSelect: handleToggleSelect,
    onSelectAll: handleSelectAll,
    onUpload: () => fileInputRef.current?.click(),
    onNewFolder: () => setIsNewFolderOpen(true)
  };

  return (
    <div className="h-screen h-[100dvh] w-full overflow-hidden bg-background text-foreground flex flex-col font-sans selection:bg-primary selection:text-primary-foreground relative">
      <BackgroundBeams />
      
      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={(e) => {
          handleFileUpload(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      <Header
        ref={headerRef}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        viewMode={viewMode}
        setViewMode={setViewMode}
        connectionStatus={connectionStatus}
        onOpenLogin={() => setIsLoginOpen(true)}
        onDisconnect={handleDisconnect}
        onRefresh={() => loadDirectory(currentPath)}
        onToggleMobileMenu={() => setMobileOpen(!mobileOpen)}
      />

      <div className="flex flex-1 h-[calc(100vh-4rem)] overflow-hidden relative z-10">
        <Sidebar
          activeNav={activeNav}
          setActiveNav={setActiveNav}
          onNavigateRoot={() => handleNavigatePath(userHomePath)}
          onNavigatePath={handleNavigatePath}
          onOpenNewFolder={() => setIsNewFolderOpen(true)}
          onTriggerFileUpload={() => fileInputRef.current?.click()}
          connectionStatus={connectionStatus}
          storageData={storageData}
          isStorageLoading={isStorageLoading}
          rootFolders={rootFolders}
          currentPath={currentPath}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <main
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex-1 h-full overflow-y-auto touch-pan-y p-4 md:p-6 space-y-5 relative transition-colors duration-200 ${
            isDraggingOver ? 'dropzone-active ring-2 ring-primary/50' : ''
          }`}
        >
          {/* Drag Overlay */}
          {isDraggingOver && (
            <div className="absolute inset-4 z-40 glass-modal rounded-3xl border-2 border-dashed border-primary flex flex-col items-center justify-center gap-3 animate-fade-in pointer-events-none">
              <Upload className="w-12 h-12 text-primary animate-bounce" />
              <h3 className="text-xl font-bold text-foreground">Drop files to upload</h3>
              <p className="text-xs text-muted-foreground">Files will be uploaded to your current directory</p>
            </div>
          )}

          {/* Top Bar: Breadcrumb & Quick Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
            <Breadcrumb
              currentPath={currentPath}
              userHomePath={userHomePath}
              onNavigate={handleNavigatePath}
            />

            <div className="flex items-center gap-2 shrink-0">
              {isTrashView ? (
                <button
                  onClick={handleEmptyTrash}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition cursor-pointer active-scale shadow-lg shadow-red-500/25"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Empty Trash</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setIsNewFolderOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-card hover:bg-muted border border-border rounded-xl text-xs font-semibold text-foreground transition cursor-pointer active-scale"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
                    <span>New Folder</span>
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 btn-drive-primary rounded-xl text-xs font-bold transition cursor-pointer active-scale"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* File Count Summary & Selection Controls */}
          {!loading && !error && sortedItems.length > 0 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground relative z-10">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-3.5 h-3.5 text-primary" />
                <span>
                  {sortedItems.filter((i) => i.type === 'd').length} folder{sortedItems.filter((i) => i.type === 'd').length !== 1 ? 's' : ''}, {sortedItems.filter((i) => i.type !== 'd').length} file{sortedItems.filter((i) => i.type !== 'd').length !== 1 ? 's' : ''}
                </span>
                {searchQuery && <span className="text-primary">— filtered by "{searchQuery}"</span>}
              </div>

              <button
                onClick={() => handleSelectAll(selectedPaths.size < sortedItems.length)}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                {selectedPaths.size === sortedItems.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
          )}

          {/* Main Content */}
          <div className="relative z-10">
            {loading ? (
              <LoadingSkeleton />
            ) : error ? (
              <div className="py-16 text-center glass-card rounded-2xl border border-red-500/30 p-6 max-w-lg mx-auto space-y-3 animate-fade-in">
                <h3 className="text-base font-bold text-red-400">SFTP Connection Error</h3>
                <p className="text-xs text-muted-foreground">{error}</p>
                <button
                  onClick={() => setIsLoginOpen(true)}
                  className="px-4 py-2 btn-drive-primary rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Re-authenticate Session
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <FileGrid {...sharedViewProps} />
            ) : (
              <FileList {...sharedViewProps} />
            )}
          </div>
        </main>
      </div>

      {/* Floating Selection Bar for Bulk Actions */}
      <SelectionBar
        selectedCount={selectedPaths.size}
        onClearSelection={handleClearSelection}
        onBulkDownload={handleBulkDownload}
        onBulkDelete={handleBulkDelete}
        onBulkRestore={handleBulkRestore}
        isTrashView={isTrashView}
      />

      {/* Modals */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onConnect={handleLogin}
        currentConfig={connectionStatus.sessionConfig}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />

      <NewFolderModal
        isOpen={isNewFolderOpen}
        onClose={() => setIsNewFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      <RenameModal
        item={renameItem}
        onClose={() => setRenameItem(null)}
        onRename={handleRename}
      />

      <FileDetailsModal
        item={detailsItem}
        onClose={() => setDetailsItem(null)}
      />

      <UploadQueue
        queue={uploadQueue}
        onClose={() => setUploadQueue([])}
      />
    </div>
  );
}
