/**
 * AI管家 - Electron Secure Preload Script
 * Exposes safe IPC bridge to renderer process via contextBridge.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__electron', {
  // Platform info
  platform: process.platform,

  // Menu-triggered actions (called from native menu)
  onExportTriggered: (callback) => ipcRenderer.on('trigger-export', callback),
  onBackupTriggered: (callback) => ipcRenderer.on('trigger-backup', callback),
});
