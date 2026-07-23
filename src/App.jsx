import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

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
import { Upload, FolderPlus, RefreshCw, FolderOpen } from 'lucide-react';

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
      return JSON.parse(localStorage.getItem('dcism_starred') || '[]');
    } catch (e) {
      return [];
    }
  });

  const [uploadQueue, setUploadQueue] = useState([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounter = useRef(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const statusRes = await axios.get('/api/status');
      setConnectionStatus(statusRes.data);
      if (statusRes.data.userHomePath) {
        setUserHomePath(statusRes.data.userHomePath);
      }
      if (statusRes.data.isConnected) {
        loadDirectory(statusRes.data.userHomePath);
        fetchRootFolders(statusRes.data.userHomePath);
      }
    } catch (err) {
      // Server starting up
    }
  };

  const fetchRootFolders = async (homeDir) => {
    if (!homeDir) return;
    try {
      const res = await axios.get('/api/files/list', { params: { path: homeDir } });
      const dirs = (res.data.files || []).filter((f) => f.type === 'd');
      setRootFolders(dirs);
    } catch (err) {
      // Ignore background tree errors
    }
  };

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

  const handleLogin = async (credentials) => {
    const res = await axios.post('/api/connect', credentials);
    const initialPath = res.data.initialPath || `/data/users/${credentials.username}`;
    setUserHomePath(initialPath);
    setConnectionStatus({
      isConnected: true,
      sessionConfig: { username: credentials.username, host: 'data.dcism.org' }
    });
    await loadDirectory(initialPath);
    await fetchRootFolders(initialPath);
    return res.data;
  };

  const handleDisconnect = async () => {
    try {
      await axios.post('/api/disconnect');
    } catch (err) {}
    setConnectionStatus({ isConnected: false, sessionConfig: null });
    setItems([]);
    setCurrentPath('');
    setSearchQuery('');
    setActiveNav('drive');
    setSelectedPaths(new Set());
  };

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

  const handleBulkDelete = async () => {
    if (selectedPaths.size === 0) return;
    const count = selectedPaths.size;
    if (window.confirm(`Are you sure you want to delete ${count} selected item${count > 1 ? 's' : ''}? This cannot be undone.`)) {
      const selectedItemsList = items
        .filter((i) => selectedPaths.has(i.path))
        .map((i) => ({ path: i.path, type: i.type }));
      try {
        await axios.post('/api/files/bulk-delete', { items: selectedItemsList });
        loadDirectory(currentPath);
        if (currentPath === userHomePath) {
          fetchRootFolders(userHomePath);
        }
      } catch (err) {
        alert(`Failed to delete selected items: ${err.response?.data?.error || err.message}`);
      }
    }
  };

  const handleBulkDownload = async () => {
    if (selectedPaths.size === 0) return;
    const selectedItemsList = items
      .filter((i) => selectedPaths.has(i.path))
      .map((i) => ({ path: i.path, name: i.name, type: i.type }));

    try {
      const response = await axios.post('/api/files/bulk-download', { items: selectedItemsList }, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dcism-drive-download-${Date.now()}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert(`Bulk download failed: ${err.message}`);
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

    loadDirectory(currentPath);

    setTimeout(() => {
      setUploadQueue((prev) => prev.filter((q) => q.status !== 'success'));
    }, 5000);
  };

  const handleCreateFolder = async (folderName) => {
    const targetPath = `${currentPath}/${folderName}`;
    try {
      await axios.post('/api/files/mkdir', { path: targetPath });
      loadDirectory(currentPath);
      if (currentPath === userHomePath) {
        fetchRootFolders(userHomePath);
      }
    } catch (err) {
      alert(`Failed to create folder: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleRename = async (item, newName) => {
    const parentDir = currentPath;
    const newPath = `${parentDir}/${newName}`;
    try {
      await axios.post('/api/files/rename', { oldPath: item.path, newPath });
      loadDirectory(currentPath);
      if (currentPath === userHomePath) {
        fetchRootFolders(userHomePath);
      }
    } catch (err) {
      alert(`Failed to rename: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleDelete = async (item) => {
    if (window.confirm(`Are you sure you want to delete "${item.name}"? This cannot be undone.`)) {
      try {
        await axios.delete('/api/files/delete', {
          data: { path: item.path, isDir: item.type === 'd' }
        });
        loadDirectory(currentPath);
        if (currentPath === userHomePath) {
          fetchRootFolders(userHomePath);
        }
      } catch (err) {
        alert(`Failed to delete: ${err.response?.data?.error || err.message}`);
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
    if (searchQuery.trim()) {
      return item.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    if (activeNav === 'starred') {
      return starredItems.includes(item.path);
    }
    if (activeNav === 'recent') {
      const twoDaysAgo = Date.now() - 86400000 * 2;
      return item.modifyTime >= twoDaysAgo;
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
    return <LandingPage onLogin={handleLogin} />;
  }

  const sharedViewProps = {
    items: sortedItems,
    onOpenFolder: handleNavigatePath,
    onPreviewFile: (file) => setPreviewFile(file),
    onDownloadFile: handleDownload,
    onRenameItem: (item) => setRenameItem(item),
    onDeleteItem: handleDelete,
    starredItems,
    onToggleStar: handleToggleStar,
    onShowDetails: (item) => setDetailsItem(item),
    selectedPaths,
    onToggleSelect: handleToggleSelect,
    onSelectAll: handleSelectAll
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-background text-foreground flex flex-col font-sans selection:bg-primary selection:text-primary-foreground">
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

      <div className="flex flex-1 h-[calc(100vh-4rem)] overflow-hidden">
        <Sidebar
          activeNav={activeNav}
          setActiveNav={setActiveNav}
          onNavigateRoot={() => handleNavigatePath(userHomePath)}
          onNavigatePath={handleNavigatePath}
          onOpenNewFolder={() => setIsNewFolderOpen(true)}
          onTriggerFileUpload={() => fileInputRef.current?.click()}
          connectionStatus={connectionStatus}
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
          className={`flex-1 h-full overflow-y-auto p-4 md:p-6 space-y-5 relative transition-colors duration-200 ${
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
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <Breadcrumb
              currentPath={currentPath}
              userHomePath={userHomePath}
              onNavigate={handleNavigatePath}
            />

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsNewFolderOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-card hover:bg-muted border border-border rounded-xl text-xs font-semibold text-foreground transition cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
                <span>New Folder</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-1.5 btn-drive-primary rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
            </div>
          </div>

          {/* File Count Summary & Selection Controls */}
          {!loading && !error && sortedItems.length > 0 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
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
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground animate-fade-in">
              <RefreshCw className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm font-medium">Fetching directory contents from school SFTP...</p>
            </div>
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
        </main>
      </div>

      {/* Floating Selection Bar for Bulk Actions */}
      <SelectionBar
        selectedCount={selectedPaths.size}
        onClearSelection={handleClearSelection}
        onBulkDownload={handleBulkDownload}
        onBulkDelete={handleBulkDelete}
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
