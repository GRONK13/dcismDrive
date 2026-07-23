import SftpClient from 'ssh2-sftp-client';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const archiver = require('archiver');

class SFTPManager {
  constructor() {
    this.client = null;
    this.sessionConfig = null;
    this.isConnected = false;
    this.userHomePath = '';
  }

  async connect(config) {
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
      this.isConnected = true;
      this.sessionConfig = sftpOptions;

      // Normalize user home path to /data/users/<username> for clean UI
      this.userHomePath = `/data/users/${sftpOptions.username}`;

      return {
        success: true,
        message: `Successfully connected to ${sftpOptions.host}`,
        initialPath: this.userHomePath,
        userHomePath: this.userHomePath
      };
    } catch (err) {
      this.isConnected = false;
      throw new Error(`SFTP Authentication Failed: ${err.message}`);
    }
  }

  async ensureConnection() {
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
    if (this.client) {
      try { await this.client.end(); } catch (e) {}
      this.client = null;
    }
    this.isConnected = false;
    this.sessionConfig = null;
    return { success: true };
  }

  async list(remotePath = null) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    try {
      const list = await this.client.list(cleanPath);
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
        const list = await this.client.list(cleanPath);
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
    return { success: true, path: cleanPath };
  }

  async download(remotePath, res) {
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
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(cleanPath)}"`);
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
    return { success: true, path: cleanPath };
  }

  async delete(remotePath, isDir = false) {
    await this.ensureConnection();
    const cleanPath = this.enforceStudentSandbox(remotePath);

    if (isDir) {
      await this.client.rmdir(cleanPath, true);
    } else {
      await this.client.delete(cleanPath);
    }
    return { success: true };
  }

  async bulkDelete(items) {
    await this.ensureConnection();
    const results = [];
    for (const item of items) {
      const cleanPath = this.enforceStudentSandbox(item.path);
      try {
        if (item.type === 'd') {
          await this.client.rmdir(cleanPath, true);
        } else {
          await this.client.delete(cleanPath);
        }
        results.push({ path: cleanPath, success: true });
      } catch (err) {
        results.push({ path: cleanPath, success: false, error: err.message });
      }
    }
    return { success: true, results };
  }

  async rename(oldPath, newPath) {
    await this.ensureConnection();
    const cleanOld = this.enforceStudentSandbox(oldPath);
    const cleanNew = this.enforceStudentSandbox(newPath);

    await this.client.rename(cleanOld, cleanNew);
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

export const sftpManager = new SFTPManager();
