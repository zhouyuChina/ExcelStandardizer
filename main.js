// main.js (Electron 主进程) - 重构版
// 主要负责应用的初始化和协调各个模块

const { app, BrowserWindow } = require('electron');
const { 
  loadDevToolsConfig, 
  initializeConsoleFilter 
} = require('./utils/configManager');
const { 
  createWindow, 
  setupAppSecurityPolicies, 
  setupWarningHandlers 
} = require('./utils/windowManager');
const { registerIPCHandlers } = require('./handlers/ipcHandlers');

// 初始化应用配置
function initializeApp() {
  console.log('应用初始化完成');
  
  // 加载并应用DevTools配置
  const devToolsConfig = loadDevToolsConfig();
  initializeConsoleFilter(devToolsConfig);
  
  // 设置警告处理
  setupWarningHandlers();
  
  // 设置应用级安全策略
  setupAppSecurityPolicies(app);
  
  // 注册所有IPC处理器
  registerIPCHandlers();
}

// 应用事件处理
app.whenReady().then(async () => {
  console.log('Electron 应用启动');
  initializeApp();
  await createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    await createWindow();
  }
});
