const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // 基础 API
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  exampleApi: (data) => ipcRenderer.invoke('example-api', data),
  
  // Excel 标准化工具 API
  selectExcelFile: () => ipcRenderer.invoke('select-excel-file'),
  exportStandardizedExcel: (data) => ipcRenderer.invoke('export-standardized-excel', data),
  
  // Excel 文件诊断 API
  diagnoseExcelFile: (data) => ipcRenderer.invoke('diagnose-excel-file', data),
  
  // 进度监听 API
  onExportProgress: (callback) => {
    ipcRenderer.on('export-progress', (event, data) => callback(data));
  },
  removeExportProgressListeners: () => {
    ipcRenderer.removeAllListeners('export-progress');
  }
});