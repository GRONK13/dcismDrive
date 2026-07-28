import SftpClient from 'ssh2-sftp-client';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const archiver = require('archiver');

class SFTPManager {
  constructor(sessionId = 'default') {
    this.sessionId = sessionId;
    this.client = null;
    this.sessionConfig = null;
    this.isConnected = false;
    this.mockMode = false;
    this.mockRootDir = '';
    this.userHomePath = '';
    this.storageCache = {
      usedBytes: null,
      timestamp: 0
    };
    this.connectPromise = null;
    this.lastRequestTime = 0;
    this.idleCheckInterval = null;
  }

  updateActivity() {
    this.lastRequestTime = Date.now();
  }

  startIdleChecker() {
    this.stopIdleChecker();
    
    // Check every 30 seconds for idle connections
    this.idleCheckInterval = setInterval(async () => {
      if (!this.isConnected) {
        this.stopIdleChecker();
        return;
      }
      
      const idleTime = Date.now() - this.lastRequestTime;
      const maxIdle = 5 * 60 * 1000; // 5 minutes
      
      if (idleTime > maxIdle) {
        console.log(`[SFTP Manager Session: ${this.sessionId}] Idle connection closed automatically after ${Math.round(idleTime / 1000)}s of inactivity.`);
        await this.disconnect();
        removeSFTPManager(this.sessionId);
      }
    }, 30000);
  }

  stopIdleChecker() {
    if (this.idleCheckInterval) {
      clearInterval(this.idleCheckInterval);
      this.idleCheckInterval = null;
    }
  }

  initMockMode(config) {
    this.mockMode = true;
    this.isConnected = true;
    const username = config.username || '[REMOVED_USERNAME]';
    this.sessionConfig = { host: 'data.dcism.org (Local Dev Sandbox)', port: 22074, username };
    this.userHomePath = `/data/users/${username}`;
    
    const mockRootDir = path.join(process.cwd(), 'tmp_sftp_storage', username);
    const trashDir = path.join(mockRootDir, '.trash');
    
    if (!fs.existsSync(mockRootDir)) {
      fs.mkdirSync(mockRootDir, { recursive: true });
    }
    if (!fs.existsSync(trashDir)) {
      fs.mkdirSync(trashDir, { recursive: true });
    }

    // Seed sample IT files if directory is empty
    const items = fs.readdirSync(mockRootDir);
    if (items.length <= 1) { // only .trash or empty
      try {
        fs.writeFileSync(path.join(mockRootDir, 'Cisco_Packet_Tracer_Lab3.pkt'), 'Cisco Packet Tracer Binary Content Example');
        fs.writeFileSync(path.join(mockRootDir, 'CS2101_DataStructures_Assignment.java'), 'public class CS2101_Assignment {\n  public static void main(String[] args) {\n    System.out.println("Hello DCISM!");\n  }\n}');
        fs.writeFileSync(path.join(mockRootDir, 'Database_Design_USC.sql'), 'CREATE TABLE Students (id INT PRIMARY KEY, name VARCHAR(100));');
        fs.writeFileSync(path.join(mockRootDir, 'Syllabus_IT2026.pdf'), '%PDF-1.4 %DCISM Drive Sample PDF Document');
        const assignDir = path.join(mockRootDir, 'Assignments');
        fs.mkdirSync(assignDir, { recursive: true });
        fs.writeFileSync(path.join(assignDir, 'Web_Dev_Project.zip'), 'Zip Archive Data');
      } catch (e) {}
    }

    this.mockRootDir = mockRootDir;
    this.updateActivity();
    this.startIdleChecker();

    return {
      success: true,
      message: `Connected to DCISM Local Dev Sandbox (${username})`,
      initialPath: this.userHomePath,
      userHomePath: this.userHomePath,
      mockMode: true
    };
  }

  resolveLocalMockPath(remotePath) {
    const cleanPath = this.enforceStudentSandbox(remotePath);
    const relative = cleanPath.replace(this.userHomePath, '').replace(/^\/+/, '');
    return path.join(this.mockRootDir, relative);
  }

  async connect(config) {
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = (async () => {
      try {
        if (this.client) {
          try { await this.client.end(); } catch (e) {}
        }
        this.client = new SftpClient();
        
        let reqHost = config.host || process.env.DEFAULT_SFTP_HOST || 'data.dcism.org';
        if (process.env.NODE_ENV === 'development' && reqHost === 'data.dcism.org') {
          reqHost = '127.0.0.1';
        }

        const sftpOptions = {
          host: reqHost,
          port: parseInt(config.port || process.env.DEFAULT_SFTP_PORT || 22074),
          username: config.username || process.env.DEFAULT_SFTP_USER || '',
          password: config.password || process.env.DEFAULT_SFTP_PASS || '',
          readyTimeout: 15000,
          retries: 1,
          algorithms: {
            serverHostKey: ['ssh-rsa', 'rsa-sha2-256', 'rsa-sha2-512', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ssh-ed25519'],
            cipher: ['aes128-ctr', 'aes192-ctr', 'aes256-ctr', 'aes128-gcm', 'aes256-gcm', 'aes128-cbc', 'aes256-cbc', '3des-cbc']
          }
        };

        await this.client.connect(sftpOptions);
        
        // Increase max listeners to prevent memory leak warning during concurrent operations
        if (this.client.setMaxListeners) {
          this.client.setMaxListeners(100);
        }
        if (this.client.client && this.client.client.setMaxListeners) {
          this.client.client.setMaxListeners(100);
        }

        this.isConnected = true;
        this.mockMode = false;
        this.sessionConfig = sftpOptions;
        this.updateActivity();
        this.startIdleChecker();

        // Normalize user home path to /data/users/<username> for clean UI
        this.userHomePath = `/data/users/${sftpOptions.username}`;

        // Reset cache on connect
        this.clearStorageCache();

        // Auto-create .trash folder on connect
        try {
          const trashPath = path.posix.join(this.userHomePath, '.trash');
          const hasTrash = await this.client.exists(trashPath);
          if (!hasTrash) {
            await this.client.mkdir(trashPath, true);
          }
        } catch (trashErr) {
          console.error('[SFTP Trash Auto-Create Warning]:', trashErr.message);
        }

        return {
          success: true,
          message: `Successfully connected to ${sftpOptions.host}`,
          initialPath: this.userHomePath,
          userHomePath: this.userHomePath,
          mockMode: false
        };
      } catch (err) {
        // If direct connection failed, attempt connecting via active SSH Tunnel (127.0.0.1:22074)
        const targetHost = config.host || process.env.DEFAULT_SFTP_HOST || '127.0.0.1';
        if (targetHost !== '127.0.0.1') {
          try {
            console.log('[SFTP Service] Direct connection to data.dcism.org timed out. Attempting active SSH Tunnel on 127.0.0.1:22074...');
            const tunnelOptions = {
              host: '127.0.0.1',
              port: parseInt(process.env.DEFAULT_SFTP_PORT || 22074),
              username: config.username || process.env.DEFAULT_SFTP_USER || '',
              password: config.password || process.env.DEFAULT_SFTP_PASS || '',
              readyTimeout: 15000,
              retries: 1,
              algorithms: {
                serverHostKey: ['ssh-rsa', 'rsa-sha2-256', 'rsa-sha2-512', 'ecdsa-sha2-nistp256', 'ecdsa-sha2-nistp384', 'ssh-ed25519'],
                cipher: ['aes128-ctr', 'aes192-ctr', 'aes256-ctr', 'aes128-gcm', 'aes256-gcm', 'aes128-cbc', 'aes256-cbc', '3des-cbc']
              }
            };
            if (this.client) {
              try { await this.client.end(); } catch (e) {}
            }
            this.client = new SftpClient();
            await this.client.connect(tunnelOptions);
            this.isConnected = true;
            this.mockMode = false;
            this.sessionConfig = tunnelOptions;
            this.updateActivity();
            this.startIdleChecker();
            this.userHomePath = `/data/users/${tunnelOptions.username}`;
            this.clearStorageCache();
            console.log(`[SFTP Service] Connected successfully to real school files via SSH Tunnel (127.0.0.1:22074)!`);
            return {
              success: true,
              message: `Connected via SSH Tunnel (127.0.0.1:22074)`,
              initialPath: this.userHomePath,
              userHomePath: this.userHomePath,
              mockMode: false
            };
          } catch (tunnelErr) {
            console.log(`[SFTP Service] SSH Tunnel check failed (${tunnelErr.message}).`);
          }
        }

        // If both direct connection and SSH tunnel are unreachable, activate Local Dev Sandbox
        if (
          err.message.includes('ETIMEDOUT') ||
          err.message.includes('ECONNREFUSED') ||
          err.message.includes('ENOTFOUND') ||
          err.message.includes('EHOSTUNREACH') ||
          err.message.includes('readyTimeout') ||
          err.message.includes('handshake')
        ) {
          console.log(`[SFTP Service] Campus server unreachable off-campus (${err.message}). Activating Local Dev Sandbox for user ${config.username || '[REMOVED_USERNAME]'}.`);
          return this.initMockMode(config);
        }

        this.isConnected = false;
        throw new Error(`SFTP Authentication Failed: ${err.message}`);
      } finally {
        this.connectPromise = null;
      }
    })();

    return this.connectPromise;
  }

  async ensureConnection() {
    this.updateActivity();

    if (this.mockMode) {
      return;
    }

    if (this.connectPromise) {
      await this.connectPromise;
      return;
    }

    if (!this.isConnected || !this.client) {
      if (this.sessionConfig) {
        console.log('[SFTP Manager] Re-establishing idle connection...');
        await this.connect(this.sessionConfig);
      } else {
        await this.connect({});
      }
    }
  }

  async disconnect() {
    this.stopIdleChecker();
    if (this.client) {
      try { await this.client.end(); } catch (e) {}
      this.client = null;
    }
    this.isConnected = false;
    this.mockMode = false;
    this.sessionConfig = null;
    this.clearStorageCache();
    return { success: true };
  }

  async list(remotePath = null) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (this.mockMode) {
      const localPath = this.resolveLocalMockPath(cleanPath);
      if (!fs.existsSync(localPath)) return [];
      const entries = fs.readdirSync(localPath, { withFileTypes: true });
      const isInsideTrash = cleanPath.includes('/.trash');
      const filtered = entries.filter(e => isInsideTrash ? true : !e.name.startsWith('.'));
      return filtered.map(e => {
        const fullLocal = path.join(localPath, e.name);
        let stat = { size: 0, mtimeMs: Date.now() };
        try { stat = fs.statSync(fullLocal); } catch (err) {}
        return {
          name: e.name,
          type: e.isDirectory() ? 'd' : '-',
          size: stat.size,
          modifyTime: stat.mtimeMs,
          rights: { user: 'rwx', group: 'r-x', other: 'r-x' },
          path: path.posix.join(cleanPath, e.name)
        };
      });
    }

    try {
      let list = await this.client.list(cleanPath);

      const isInsideTrash = cleanPath.includes('/.trash');
      list = list.filter(item => {
        if (isInsideTrash) return true;
        return !item.name.startsWith('.');
      });

      return list.map(item => ({
        name: item.name,
        type: item.type === 'd' ? 'd' : (item.type === 'l' ? 'l' : '-'),
        size: item.size || 0,
        modifyTime: item.modifyTime || Date.now(),
        rights: item.rights || { user: 'rwx', group: 'r-x', other: 'r-x' },
        path: path.posix.join(cleanPath, item.name)
      }));
    } catch (err) {
      if (err.message.includes('No SFTP') || err.message.includes('closed') || err.message.includes('Not connected')) {
        this.isConnected = false;
        await this.ensureConnection();
        let list = await this.client.list(cleanPath);
        
        const isInsideTrash = cleanPath.includes('/.trash');
        list = list.filter(item => {
          if (isInsideTrash) return true;
          return !item.name.startsWith('.');
        });

        return list.map(item => ({
          name: item.name,
          type: item.type === 'd' ? 'd' : (item.type === 'l' ? 'l' : '-'),
          size: item.size || 0,
          modifyTime: item.modifyTime || Date.now(),
          rights: item.rights || { user: 'rwx', group: 'r-x', other: 'r-x' },
          path: path.posix.join(cleanPath, item.name)
        }));
      }
      throw err;
    }
  }

  async upload(localFilePath, remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (this.mockMode) {
      const targetLocal = this.resolveLocalMockPath(cleanPath);
      const parentDir = path.dirname(targetLocal);
      if (!fs.existsSync(parentDir)) fs.mkdirSync(parentDir, { recursive: true });
      fs.copyFileSync(localFilePath, targetLocal);
      this.clearStorageCache();
      return { success: true, path: cleanPath, mockMode: true };
    }

    await this.client.fastPut(localFilePath, cleanPath);
    this.clearStorageCache();
    return { success: true, path: cleanPath };
  }

  async download(remotePath, res, inline = false) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (this.mockMode) {
      const localPath = this.resolveLocalMockPath(cleanPath);
      if (fs.existsSync(localPath) && fs.statSync(localPath).isDirectory()) {
        return this.downloadDirectoryAsZip(cleanPath, res);
      }
      const filename = path.basename(localPath);
      const disposition = inline ? 'inline' : 'attachment';
      res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
      return res.sendFile(localPath);
    }

    // Check if item is a directory
    try {
      const stat = await this.client.stat(cleanPath);
      if (stat.isDirectory) {
        return this.downloadDirectoryAsZip(cleanPath, res);
      }
    } catch (e) {}

    const stream = this.client.createReadStream(cleanPath);
    const disposition = inline ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${path.basename(cleanPath)}"`);
    
    if (inline) {
      const ext = path.extname(cleanPath).toLowerCase();
      if (ext === '.pdf') {
        res.setHeader('Content-Type', 'application/pdf');
      } else if (ext === '.txt' || ext === '.md') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      }
    }
    
    stream.pipe(res);
  }

  async downloadDirectoryAsZip(remotePath, res) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);
    const dirName = path.basename(cleanPath) || 'folder';

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${dirName}.zip"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.pipe(res);

    const addFolderToArchive = async (currentDir, relativePath = '') => {
      const items = await this.list(currentDir);
      for (const item of items) {
        const itemRelative = path.posix.join(relativePath, item.name);
        if (item.type === 'd') {
          await addFolderToArchive(item.path, itemRelative);
        } else {
          try {
            if (this.mockMode) {
              const localFile = this.resolveLocalMockPath(item.path);
              archive.file(localFile, { name: itemRelative });
            } else {
              const buffer = await this.client.get(item.path);
              archive.append(buffer, { name: itemRelative });
            }
          } catch (fileErr) {
            console.error(`[ZIP Warning] Could not read ${item.path}:`, fileErr.message);
          }
        }
      }
    };

    try {
      await addFolderToArchive(cleanPath, '');
      await archive.finalize();
    } catch (err) {
      console.error('[ZIP Error]:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: err.message });
      }
    }
  }

  async downloadBulkAsZip(items, res) {
    await this.ensureConnection();
    const zipName = `dcism-drive-selection-${Date.now()}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);

    const archive = archiver('zip', { zlib: { level: 5 } });
    archive.pipe(res);

    const addFolderToArchive = async (currentDir, relativePath = '') => {
      const listItems = await this.list(currentDir);
      for (const item of listItems) {
        const itemRelative = path.posix.join(relativePath, item.name);
        if (item.type === 'd') {
          await addFolderToArchive(item.path, itemRelative);
        } else {
          try {
            if (this.mockMode) {
              const localFile = this.resolveLocalMockPath(item.path);
              archive.file(localFile, { name: itemRelative });
            } else {
              const buffer = await this.client.get(item.path);
              archive.append(buffer, { name: itemRelative });
            }
          } catch (fileErr) {
            console.error(`[Bulk ZIP Warning] Could not read ${item.path}:`, fileErr.message);
          }
        }
      }
    };

    try {
      for (const item of items) {
        const cleanPath = this.enforceStudentSandbox(item.path);
        const itemName = item.name || path.basename(cleanPath);
        const isDir = item.type === 'd';

        if (isDir) {
          await addFolderToArchive(cleanPath, itemName);
        } else {
          try {
            if (this.mockMode) {
              const localFile = this.resolveLocalMockPath(cleanPath);
              archive.file(localFile, { name: itemName });
            } else {
              const buffer = await this.client.get(cleanPath);
              archive.append(buffer, { name: itemName });
            }
          } catch (fileErr) {
            console.error(`[Bulk ZIP File Error] Could not read ${cleanPath}:`, fileErr.message);
          }
        }
      }
      await archive.finalize();
    } catch (err) {
      console.error('[Bulk ZIP Error]:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: err.message });
      }
    }
  }

  async preview(remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (this.mockMode) {
      const localPath = this.resolveLocalMockPath(cleanPath);
      const filename = path.basename(localPath);
      const ext = path.extname(localPath).toLowerCase();
      
      if (!fs.existsSync(localPath)) {
        return { content: '', filename, isText: true };
      }
      
      const buffer = fs.readFileSync(localPath);
      if (ext === '.pdf') {
        return { content: `data:application/pdf;base64,${buffer.toString('base64')}`, filename, isText: false, isPdf: true };
      }
      return { content: buffer.toString('utf8'), filename, isText: true };
    }

    const buffer = await this.client.get(cleanPath);
    const content = buffer.toString('utf8');
    return { content, filename: path.basename(cleanPath), isText: true };
  }

  async mkdir(remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (this.mockMode) {
      const localPath = this.resolveLocalMockPath(cleanPath);
      if (!fs.existsSync(localPath)) {
        fs.mkdirSync(localPath, { recursive: true });
      }
      this.clearStorageCache();
      return { success: true, path: cleanPath, mockMode: true };
    }

    await this.client.mkdir(cleanPath, true);
    this.clearStorageCache();
    return { success: true, path: cleanPath };
  }

  async delete(remotePath, isDir = false, permanent = false) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);
    const trashPath = path.posix.join(this.userHomePath, '.trash');
    const isAlreadyInTrash = cleanPath.includes('/.trash');

    if (this.mockMode) {
      const localPath = this.resolveLocalMockPath(cleanPath);
      if (permanent || isAlreadyInTrash) {
        if (fs.existsSync(localPath)) {
          fs.rmSync(localPath, { recursive: true, force: true });
        }
      } else {
        const trashLocalDir = this.resolveLocalMockPath(trashPath);
        if (!fs.existsSync(trashLocalDir)) fs.mkdirSync(trashLocalDir, { recursive: true });
        const targetLocal = path.join(trashLocalDir, path.basename(localPath));
        if (fs.existsSync(localPath)) {
          fs.renameSync(localPath, targetLocal);
        }
      }
      this.clearStorageCache();
      return { success: true, permanent: permanent || isAlreadyInTrash, mockMode: true };
    }

    if (permanent || isAlreadyInTrash) {
      if (isDir) {
        await this.client.rmdir(cleanPath, true);
      } else {
        await this.client.delete(cleanPath);
      }
      this.clearStorageCache();
      return { success: true, permanent: true };
    } else {
      try {
        const hasTrash = await this.client.exists(trashPath);
        if (!hasTrash) {
          await this.client.mkdir(trashPath, true);
        }
      } catch (err) {
        try { await this.client.mkdir(trashPath, true); } catch (e) {}
      }

      const itemName = path.posix.basename(cleanPath);
      let targetPath = path.posix.join(trashPath, itemName);

      try {
        const targetExists = await this.client.exists(targetPath);
        if (targetExists) {
          targetPath = path.posix.join(trashPath, `${Date.now()}-${itemName}`);
        }
      } catch (err) {}

      await this.client.rename(cleanPath, targetPath);
      this.clearStorageCache();
      return { success: true, permanent: false, trashPath: targetPath };
    }
  }

  async restore(remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);
    const itemName = path.posix.basename(cleanPath);
    const destinationPath = path.posix.join(this.userHomePath, itemName);

    if (this.mockMode) {
      const trashLocal = this.resolveLocalMockPath(cleanPath);
      const destLocal = this.resolveLocalMockPath(destinationPath);
      if (fs.existsSync(trashLocal)) {
        fs.renameSync(trashLocal, destLocal);
      }
      this.clearStorageCache();
      return { success: true, restoredPath: destinationPath, mockMode: true };
    }

    await this.client.rename(cleanPath, destinationPath);
    this.clearStorageCache();
    return { success: true, restoredPath: destinationPath };
  }

  async emptyTrash() {
    await this.ensureConnection();
    const trashPath = path.posix.join(this.userHomePath, '.trash');

    if (this.mockMode) {
      const trashLocal = this.resolveLocalMockPath(trashPath);
      if (fs.existsSync(trashLocal)) {
        fs.rmSync(trashLocal, { recursive: true, force: true });
        fs.mkdirSync(trashLocal, { recursive: true });
      }
      this.clearStorageCache();
      return { success: true, message: 'Trash emptied successfully', mockMode: true };
    }

    try {
      const items = await this.client.list(trashPath);
      for (const item of items) {
        const itemPath = path.posix.join(trashPath, item.name);
        if (item.type === 'd') {
          await this.client.rmdir(itemPath, true);
        } else {
          await this.client.delete(itemPath);
        }
      }
      this.clearStorageCache();
      return { success: true, message: 'Trash emptied successfully' };
    } catch (err) {
      return { success: true, message: 'Trash was already empty' };
    }
  }

  async rename(oldPath, newPath) {
    await this.ensureConnection();
    const cleanOld = this.enforceStudentSandbox(oldPath);
    const cleanNew = this.enforceStudentSandbox(newPath);

    if (this.mockMode) {
      const oldLocal = this.resolveLocalMockPath(cleanOld);
      const newLocal = this.resolveLocalMockPath(cleanNew);
      if (fs.existsSync(oldLocal)) {
        fs.renameSync(oldLocal, newLocal);
      }
      this.clearStorageCache();
      return { success: true, oldPath: cleanOld, newPath: cleanNew, mockMode: true };
    }

    await this.client.rename(cleanOld, cleanNew);
    this.clearStorageCache();
    return { success: true, oldPath: cleanOld, newPath: cleanNew };
  }

  async bulkDelete(items, permanent = false) {
    await this.ensureConnection();
    const results = [];
    for (const item of items) {
      try {
        const res = await this.delete(item.path, item.type === 'd', permanent);
        results.push({ path: item.path, success: true, ...res });
      } catch (err) {
        results.push({ path: item.path, success: false, error: err.message });
      }
    }
    this.clearStorageCache();
    return { success: true, results };
  }

  clearStorageCache() {
    this.storageCache = {
      usedBytes: null,
      timestamp: 0
    };
  }

  async getSandboxUsage() {
    await this.ensureConnection();

    if (this.mockMode) {
      let totalBytes = 0;
      const calculateDirSize = (dirPath) => {
        if (!fs.existsSync(dirPath)) return;
        const files = fs.readdirSync(dirPath, { withFileTypes: true });
        for (const file of files) {
          const fullPath = path.join(dirPath, file.name);
          if (file.isDirectory()) {
            calculateDirSize(fullPath);
          } else {
            try { totalBytes += fs.statSync(fullPath).size; } catch (e) {}
          }
        }
      };
      calculateDirSize(this.mockRootDir);
      return totalBytes;
    }

    const now = Date.now();
    const cacheTTL = 60 * 1000;
    if (this.storageCache.usedBytes !== null && (now - this.storageCache.timestamp) < cacheTTL) {
      return this.storageCache.usedBytes;
    }

    let totalBytes = 0;

    const calculateDirSize = async (dirPath) => {
      try {
        const items = await this.client.list(dirPath);
        for (const item of items) {
          const itemPath = path.posix.join(dirPath, item.name);
          if (item.type === 'd') {
            await calculateDirSize(itemPath);
          } else {
            totalBytes += item.size || 0;
          }
        }
      } catch (dirErr) {
        // Ignore restricted directory scan errors
      }
    };

    try {
      await calculateDirSize(this.userHomePath);
      this.storageCache = {
        usedBytes: totalBytes,
        timestamp: Date.now()
      };
      return totalBytes;
    } catch (err) {
      return this.storageCache.usedBytes || 0;
    }
  }

  normalizePath(p) {
    if (!p) return this.userHomePath;
    let normalized = path.posix.normalize(p);
    if (!normalized.startsWith('/')) {
      normalized = '/' + normalized;
    }
    return normalized;
  }

  enforceStudentSandbox(targetPath) {
    if (!targetPath) return this.userHomePath;
    let normalized = path.posix.normalize(targetPath);
    if (!normalized.startsWith('/')) {
      normalized = '/' + normalized;
    }

    const altPath1 = this.userHomePath.replace('/disk1/', '/data/');
    const altPath2 = this.userHomePath.replace('/data/', '/disk1/');

    if (
      !normalized.startsWith(this.userHomePath) &&
      !normalized.startsWith(altPath1) &&
      !normalized.startsWith(altPath2)
    ) {
      return this.userHomePath;
    }

    return normalized;
  }
}

const sftpSessions = new Map();

export function getSFTPManager(sessionId) {
  if (!sessionId) {
    return new SFTPManager('anonymous');
  }
  if (!sftpSessions.has(sessionId)) {
    sftpSessions.set(sessionId, new SFTPManager(sessionId));
  }
  return sftpSessions.get(sessionId);
}

export function removeSFTPManager(sessionId) {
  if (sessionId && sftpSessions.has(sessionId)) {
    const manager = sftpSessions.get(sessionId);
    try {
      manager.disconnect();
    } catch (e) {}
    sftpSessions.delete(sessionId);
  }
}

export const sftpManager = getSFTPManager('default');
