import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { sftpManager } from './sftpService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: path.join(process.cwd(), 'tmp_uploads') });
const tmpDir = path.join(process.cwd(), 'tmp_uploads');
if (!fs.existsSync(tmpDir)) {
  fs.mkdirSync(tmpDir, { recursive: true });
}

// Status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    isConnected: sftpManager.isConnected,
    sessionConfig: sftpManager.sessionConfig || {
      host: process.env.DEFAULT_SFTP_HOST || 'data.dcism.org',
      port: process.env.DEFAULT_SFTP_PORT || 22074,
      username: process.env.DEFAULT_SFTP_USER || ''
    },
    userHomePath: sftpManager.userHomePath || '',
    mockMode: sftpManager.mockMode
  });
});

// Connect endpoint
app.post('/api/connect', async (req, res) => {
  try {
    const host = req.body.host || process.env.DEFAULT_SFTP_HOST || 'data.dcism.org';
    const port = req.body.port || process.env.DEFAULT_SFTP_PORT || 22074;
    const username = req.body.username || process.env.DEFAULT_SFTP_USER || '';
    const password = req.body.password || process.env.DEFAULT_SFTP_PASS || '';
    const privateKey = req.body.privateKey;
    const useDemoMode = req.body.useDemoMode || false;

    const result = await sftpManager.connect({
      host,
      port,
      username,
      password,
      privateKey,
      useDemoMode
    });
    res.json(result);
  } catch (err) {
    console.error('[API Error /connect]:', err.stack || err.message);
    res.status(400).json({ error: err.message });
  }
});

// Disconnect
app.post('/api/disconnect', async (req, res) => {
  try {
    const result = await sftpManager.disconnect();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List Files in Directory
app.get('/api/files/list', async (req, res) => {
  try {
    let remotePath = req.query.path;
    
    if (!sftpManager.isConnected) {
      try {
        await sftpManager.connect({
          host: process.env.DEFAULT_SFTP_HOST || 'data.dcism.org',
          port: process.env.DEFAULT_SFTP_PORT || 22074,
          username: process.env.DEFAULT_SFTP_USER || '',
          password: process.env.DEFAULT_SFTP_PASS || ''
        });
      } catch (connErr) {
        console.error('[SFTP Auto-Connect Error]:', connErr.message);
      }
    }

    if (!remotePath) {
      remotePath = sftpManager.userHomePath;
    }

    const files = await sftpManager.list(remotePath);
    res.json({
      currentPath: sftpManager.normalizePath(remotePath),
      userHomePath: sftpManager.userHomePath,
      files
    });
  } catch (err) {
    console.error('[API Error /files/list]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Upload File
app.post('/api/files/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided for upload' });
    }
    const targetDir = req.body.targetDir || sftpManager.userHomePath;
    const remoteFilePath = path.posix.join(sftpManager.normalizePath(targetDir), req.file.originalname);

    const result = await sftpManager.upload(req.file.path, remoteFilePath);

    try { fs.unlinkSync(req.file.path); } catch (e) {}
    res.json(result);
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
    }
    console.error('[API Error /files/upload]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Download File or Directory (Directory automatically streams as ZIP)
app.get('/api/files/download', async (req, res) => {
  try {
    const remotePath = req.query.path;
    const inline = req.query.inline === 'true';
    if (!remotePath) return res.status(400).json({ error: 'File path is required' });
    await sftpManager.download(remotePath, res, inline);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Download Directory specifically as ZIP
app.get('/api/files/download-dir', async (req, res) => {
  try {
    const remotePath = req.query.path;
    if (!remotePath) return res.status(400).json({ error: 'Directory path is required' });
    await sftpManager.downloadDirectoryAsZip(remotePath, res);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Bulk Download as ZIP
app.post('/api/files/bulk-download', async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required' });
    }
    await sftpManager.downloadBulkAsZip(items, res);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Bulk Delete
app.post('/api/files/bulk-delete', async (req, res) => {
  try {
    const { items, permanent } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required' });
    }
    const result = await sftpManager.bulkDelete(items, permanent || false);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/bulk-delete]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Preview File
app.get('/api/files/preview', async (req, res) => {
  try {
    const remotePath = req.query.path;
    if (!remotePath) return res.status(400).json({ error: 'File path is required' });
    const result = await sftpManager.preview(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/preview]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Create Directory
app.post('/api/files/mkdir', async (req, res) => {
  try {
    const { path: remotePath } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Directory path required' });
    const result = await sftpManager.mkdir(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/mkdir]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Delete File or Directory
app.delete('/api/files/delete', async (req, res) => {
  try {
    const { path: remotePath, isDir, permanent } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Target path required' });
    const result = await sftpManager.delete(remotePath, isDir, permanent || false);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/delete]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Restore File or Directory from Trash
app.post('/api/files/restore', async (req, res) => {
  try {
    const { path: remotePath } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Target path required' });
    const result = await sftpManager.restore(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/restore]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Empty Trash folder
app.post('/api/files/empty-trash', async (req, res) => {
  try {
    const result = await sftpManager.emptyTrash();
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/empty-trash]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get Storage Usage (Actual disk space used recursively inside Sandbox)
app.get('/api/storage/usage', async (req, res) => {
  try {
    if (!sftpManager.isConnected) {
      return res.json({ used: 0, limit: 10737418240, percentage: 0 }); // 10 GB default
    }
    const usedBytes = await sftpManager.getSandboxUsage();
    const limitBytes = parseInt(process.env.STORAGE_LIMIT_GB || 10) * 1024 * 1024 * 1024;
    const percentage = Math.min(100, Math.max(0, Math.round((usedBytes / limitBytes) * 100)));
    
    res.json({
      used: usedBytes,
      limit: limitBytes,
      percentage
    });
  } catch (err) {
    console.error('[API Error /storage/usage]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Rename / Move
app.post('/api/files/rename', async (req, res) => {
  try {
    const { oldPath, newPath } = req.body;
    if (!oldPath || !newPath) return res.status(400).json({ error: 'Both oldPath and newPath are required' });
    const result = await sftpManager.rename(oldPath, newPath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/rename]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Serve production Vite frontend build if dist exists
const distPath = path.join(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, async () => {
  console.log(`[DCISM Drive Server] Running on http://localhost:${PORT}`);
  if (process.env.DEFAULT_SFTP_USER && process.env.DEFAULT_SFTP_PASS) {
    try {
      console.log(`[SFTP] Attempting auto-connect to ${process.env.DEFAULT_SFTP_HOST}:${process.env.DEFAULT_SFTP_PORT}...`);
      const connResult = await sftpManager.connect({
        host: process.env.DEFAULT_SFTP_HOST || 'data.dcism.org',
        port: process.env.DEFAULT_SFTP_PORT || 22074,
        username: process.env.DEFAULT_SFTP_USER,
        password: process.env.DEFAULT_SFTP_PASS
      });
      console.log(`[SFTP] Auto-Connect Success (${connResult.initialPath}):`, connResult.message);
    } catch (err) {
      console.log(`[SFTP] Auto-Connect Warning: ${err.message}. Ready for student authentication.`);
    }
  } else {
    console.log('[SFTP] Ready for student authentication.');
  }
});
