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
        
        const sftpOptions = {
          host: config.host || process.env.DEFAULT_SFTP_HOST || 'data.dcism.org',
          port: parseInt(config.port || process.env.DEFAULT_SFTP_PORT || 22074),
          username: config.username || process.env.DEFAULT_SFTP_USER || '',
          password: config.password || process.env.DEFAULT_SFTP_PASS || '',
          readyTimeout: 20000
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
          userHomePath: this.userHomePath
        };
      } catch (err) {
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
    this.sessionConfig = null;
    this.clearStorageCache();
    return { success: true };
  }

  async list(remotePath = null) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    try {
      let list = await this.client.list(cleanPath);

      // Filter out hidden files (starting with '.') and '.trash' from My Drive
      // but list contents fully when inside the '.trash' directory itself.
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

    await this.client.fastPut(localFilePath, cleanPath);
    this.clearStorageCache();
    return { success: true, path: cleanPath };
  }

  async download(remotePath, res, inline = false) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    // Check if item is a directory
    try {
      const stat = await this.client.stat(cleanPath);
      if (stat.isDirectory) {
        return this.downloadDirectoryAsZip(cleanPath, res);
      }
    } catch (e) {
      // Proceed with file download
    }

    const stream = this.client.createReadStream(cleanPath);
    const disposition = inline ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${path.basename(cleanPath)}"`);
    
    // Set appropriate content type if displaying inline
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
            const buffer = await this.client.get(item.path);
            archive.append(buffer, { name: itemRelative });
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
            const buffer = await this.client.get(item.path);
            archive.append(buffer, { name: itemRelative });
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
            const buffer = await this.client.get(cleanPath);
            archive.append(buffer, { name: itemName });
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

    const buffer = await this.client.get(cleanPath);
    const content = buffer.toString('utf8');
    return { content, filename: path.basename(cleanPath), isText: true };
  }

  async mkdir(remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    await this.client.mkdir(cleanPath, true);
    this.clearStorageCache();
    return { success: true, path: cleanPath };
  }

  async delete(remotePath, isDir = false, permanent = false) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);
    const trashPath = path.posix.join(this.userHomePath, '.trash');

    const isAlreadyInTrash = cleanPath.includes('/.trash');

    if (permanent || isAlreadyInTrash) {
      // Permanent deletion
      if (isDir) {
        await this.client.rmdir(cleanPath, true);
      } else {
        await this.client.delete(cleanPath);
      }
      this.clearStorageCache();
      return { success: true, permanent: true };
    } else {
      // Move to Trash bin (Soft Delete)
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

      // Naming collision check in Trash
      try {
        const targetExists = await this.client.exists(targetPath);
        if (targetExists) {
          targetPath = path.posix.join(trashPath, `${Date.now()}-${itemName}`);
        }
      } catch (err) {}

      await this.client.rename(cleanPath, targetPath);
      this.clearStorageCache();
      return { success: true, permanent: false };
    }
  }

  async bulkDelete(items, permanent = false) {
    await this.ensureConnection();
    const results = [];
    for (const item of items) {
      const cleanPath = this.enforceStudentSandbox(item.path);
      try {
        const res = await this.delete(cleanPath, item.type === 'd', permanent);
        results.push({ path: cleanPath, success: true, permanent: res.permanent });
      } catch (err) {
        results.push({ path: cleanPath, success: false, error: err.message });
      }
    }
    this.clearStorageCache();
    return { success: true, results };
  }

  async restore(remotePath) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (!cleanPath.includes('/.trash')) {
      throw new Error('Item is not currently inside the Trash folder.');
    }

    let itemName = path.posix.basename(cleanPath);
    // Remove timestamp prefix if it matches [timestamp]-
    const match = itemName.match(/^\d+-(.+)$/);
    if (match) {
      itemName = match[1];
    }

    const restorePath = path.posix.join(this.userHomePath, itemName);
    let targetPath = restorePath;

    try {
      const targetExists = await this.client.exists(targetPath);
      if (targetExists) {
        targetPath = path.posix.join(this.userHomePath, `${Date.now()}-${itemName}`);
      }
    } catch (err) {}

    await this.client.rename(cleanPath, targetPath);
    this.clearStorageCache();
    return { success: true, restoredTo: targetPath };
  }

  async emptyTrash() {
    await this.ensureConnection();
    const trashPath = path.posix.join(this.userHomePath, '.trash');

    try {
      const exists = await this.client.exists(trashPath);
      if (exists) {
        await this.client.rmdir(trashPath, true);
      }
      await this.client.mkdir(trashPath, true);
    } catch (err) {
      console.error('[Empty Trash Error]:', err.message);
      // Fallback: list and delete individual items
      try {
        const list = await this.client.list(trashPath);
        for (const item of list) {
          const itemPath = path.posix.join(trashPath, item.name);
          if (item.type === 'd') {
            await this.client.rmdir(itemPath, true);
          } else {
            await this.client.delete(itemPath);
          }
        }
      } catch (innerErr) {
        throw new Error(`Failed to empty trash: ${innerErr.message}`);
      }
    }

    this.clearStorageCache();
    return { success: true };
  }

  clearStorageCache() {
    this.storageCache = {
      usedBytes: null,
      timestamp: 0
    };
  }

  async getSandboxUsage() {
    await this.ensureConnection();

    // Cache valid for 60 seconds
    const now = Date.now();
    if (this.storageCache.usedBytes !== null && (now - this.storageCache.timestamp < 60000)) {
      return this.storageCache.usedBytes;
    }

    let totalSize = 0;
    const stack = [this.userHomePath];

    try {
      while (stack.length > 0) {
        const currentDir = stack.pop();

        try {
          // Safe connection check before each read operation
          await this.ensureConnection();
          if (!this.client) {
            throw new Error('SFTP client disconnected during storage scan');
          }

          const list = await this.client.list(currentDir);
          for (const item of list) {
            // Skip giant dependency and VCS folders to avoid connection limits and timeouts
            if (
              item.name === 'node_modules' || 
              item.name === '.git' || 
              item.name === '.venv' || 
              item.name === '.next' ||
              item.name === 'bower_components'
            ) {
              continue;
            }

            const fullPath = path.posix.join(currentDir, item.name);
            if (item.type === 'd') {
              stack.push(fullPath);
            } else {
              totalSize += item.size || 0;
            }
          }
        } catch (dirErr) {
          console.error(`[SFTP Storage Scan Warning] failed to scan ${currentDir}:`, dirErr.message);
        }
      }
    } catch (err) {
      console.error('[SFTP Storage Scan Failed]:', err.message);
    }

    this.storageCache = {
      usedBytes: totalSize,
      timestamp: now
    };
    return totalSize;
  }

  async rename(oldPath, newPath) {
    await this.ensureConnection();
    const cleanOld = this.enforceStudentSandbox(oldPath);
    const cleanNew = this.enforceStudentSandbox(newPath);

    await this.client.rename(cleanOld, cleanNew);
    this.clearStorageCache();
    return { success: true };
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
      console.log(`[SFTP Security Sandbox] Restricting access: ${normalized} -> ${this.userHomePath}`);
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
