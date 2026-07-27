import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import session from 'express-session';
import { getSFTPManager, removeSFTPManager } from './sftpService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Configure CORS for session credentials
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());

// Session Middleware — browser-session cookie (destroyed when browser/tab closes)
app.use(session({
  secret: process.env.SESSION_SECRET || 'dcism_drive_secure_multiuser_session_secret_2026',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: false, // Set to true if running on HTTPS with reverse proxy
    httpOnly: true,
    sameSite: 'lax',
    maxAge: null // Session cookie: deleted automatically by browser when tab/window is closed
  }
}));

const upload = multer({ dest: path.join(process.cwd(), 'tmp_uploads') });
const tmpDir = path.join(process.cwd(), 'tmp_uploads');
if (!fs.existsSync(tmpDir)) {
  fs.mkdirSync(tmpDir, { recursive: true });
}

import net from 'net';

// Diagnostics endpoint to debug environment and active SSH tunnel status
app.get('/api/diagnose', async (req, res) => {
  const diagnostics = {
    timestamp: new Date().toISOString(),
    env: {
      NODE_ENV: process.env.NODE_ENV,
      DEFAULT_SFTP_HOST: process.env.DEFAULT_SFTP_HOST,
      DEFAULT_SFTP_PORT: process.env.DEFAULT_SFTP_PORT,
      PORT: process.env.PORT
    },
    localTunnelCheck: null,
    configuredHostCheck: null
  };

  const checkPort = (port, host) => {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(2000);

      socket.on('connect', () => {
        socket.destroy();
        resolve({ open: true, status: 'CONNECTED', message: `TCP connection to ${host}:${port} succeeded` });
      });

      socket.on('timeout', () => {
        socket.destroy();
        resolve({ open: false, status: 'TIMEOUT', message: `TCP connection to ${host}:${port} timed out after 2000ms` });
      });

      socket.on('error', (err) => {
        socket.destroy();
        resolve({ open: false, status: 'ERROR', message: `TCP connection to ${host}:${port} failed: ${err.message}` });
      });

      socket.connect(port, host);
    });
  };

  diagnostics.localTunnelCheck = await checkPort(22074, '127.0.0.1');
  diagnostics.configuredHostCheck = await checkPort(
    parseInt(process.env.DEFAULT_SFTP_PORT || 22074),
    process.env.DEFAULT_SFTP_HOST || 'data.dcism.org'
  );

  res.json(diagnostics);
});

// Status endpoint — Returns status strictly for current user's session
app.get('/api/status', (req, res) => {
  const manager = getSFTPManager(req.sessionID);
  res.json({
    isConnected: manager.isConnected,
    sessionConfig: manager.isConnected ? {
      host: manager.sessionConfig?.host || 'data.dcism.org',
      port: manager.sessionConfig?.port || 22074,
      username: manager.sessionConfig?.username || ''
    } : null,
    userHomePath: manager.userHomePath || '',
    mockMode: manager.mockMode || false
  });
});

// Connect endpoint — Authenticater per session
app.post('/api/connect', async (req, res) => {
  try {
    const host = req.body.host || process.env.DEFAULT_SFTP_HOST || 'data.dcism.org';
    const port = req.body.port || process.env.DEFAULT_SFTP_PORT || 22074;
    const username = req.body.username || '';
    const password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const manager = getSFTPManager(req.sessionID);
    const result = await manager.connect({
      host,
      port,
      username,
      password
    });

    req.session.username = username;
    req.session.userHomePath = manager.userHomePath;

    req.session.save((err) => {
      if (err) console.error('[Session Save Error]:', err);
      res.json(result);
    });
  } catch (err) {
    console.error('[API Error /connect]:', err.stack || err.message);
    res.status(400).json({ error: err.message });
  }
});

// Disconnect endpoint
app.post('/api/disconnect', async (req, res) => {
  try {
    removeSFTPManager(req.sessionID);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List Files in Directory
app.get('/api/files/list', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated. Please sign in.' });
    }

    let remotePath = req.query.path || manager.userHomePath;
    const files = await manager.list(remotePath);
    res.json({
      currentPath: manager.normalizePath(remotePath),
      userHomePath: manager.userHomePath,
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
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      return res.status(401).json({ error: 'Not authenticated. Please sign in.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided for upload' });
    }

    const targetDir = req.body.targetDir || manager.userHomePath;
    const remoteFilePath = path.posix.join(manager.normalizePath(targetDir), req.file.originalname);

    const result = await manager.upload(req.file.path, remoteFilePath);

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

// Download File or Directory
app.get('/api/files/download', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const remotePath = req.query.path;
    const inline = req.query.inline === 'true';
    if (!remotePath) return res.status(400).json({ error: 'File path is required' });
    await manager.download(remotePath, res, inline);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Download Directory specifically as ZIP
app.get('/api/files/download-dir', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const remotePath = req.query.path;
    if (!remotePath) return res.status(400).json({ error: 'Directory path is required' });
    await manager.downloadDirectoryAsZip(remotePath, res);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Bulk Download as ZIP
app.post('/api/files/bulk-download', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { items } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required' });
    }
    await manager.downloadBulkAsZip(items, res);
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

// Bulk Delete
app.post('/api/files/bulk-delete', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { items, permanent } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items array is required' });
    }
    const result = await manager.bulkDelete(items, permanent || false);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/bulk-delete]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Preview File
app.get('/api/files/preview', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const remotePath = req.query.path;
    if (!remotePath) return res.status(400).json({ error: 'File path is required' });
    const result = await manager.preview(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/preview]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Create Directory
app.post('/api/files/mkdir', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { path: remotePath } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Directory path required' });
    const result = await manager.mkdir(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/mkdir]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Delete File or Directory
app.delete('/api/files/delete', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { path: remotePath, isDir, permanent } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Target path required' });
    const result = await manager.delete(remotePath, isDir, permanent || false);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/delete]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Restore File or Directory from Trash
app.post('/api/files/restore', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { path: remotePath } = req.body;
    if (!remotePath) return res.status(400).json({ error: 'Target path required' });
    const result = await manager.restore(remotePath);
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/restore]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Empty Trash folder
app.post('/api/files/empty-trash', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const result = await manager.emptyTrash();
    res.json(result);
  } catch (err) {
    console.error('[API Error /files/empty-trash]:', err.stack || err.message);
    res.status(500).json({ error: err.message });
  }
});

// Get Storage Usage
app.get('/api/storage/usage', async (req, res) => {
  try {
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.json({ used: 0, limit: 10737418240, percentage: 0 }); // 10 GB default
    }
    const usedBytes = await manager.getSandboxUsage();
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
    const manager = getSFTPManager(req.sessionID);
    if (!manager.isConnected) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { oldPath, newPath } = req.body;
    if (!oldPath || !newPath) return res.status(400).json({ error: 'Both oldPath and newPath are required' });
    const result = await manager.rename(oldPath, newPath);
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
  console.log('[DCISM Drive Server] Session isolation active. Ready for student connections.');
});
