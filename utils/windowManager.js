// 窗口管理工具类
// 负责Electron窗口的创建、配置和事件处理

const { BrowserWindow } = require('electron');
const path = require('path');
const { 
  getEnvironmentConfig, 
  getBrowserWindowConfig, 
  getSecurityHeaders, 
  isSafeUrl 
} = require('./configManager');

/**
 * 创建主窗口
 * @returns {BrowserWindow} 创建的窗口实例
 */
async function createWindow() {
  const config = getBrowserWindowConfig();
  const win = new BrowserWindow(config);
  
  // 设置安全事件监听
  setupSecurityListeners(win);
  
  // 设置CSP头
  setupCSPHeaders(win);
  
  // 设置窗口准备显示事件
  setupWindowReadyHandler(win);
  
  // 加载应用内容
  await loadWindowContent(win);
  
  return win;
}

/**
 * 设置安全事件监听
 * @param {BrowserWindow} win 窗口实例
 */
function setupSecurityListeners(win) {
  // 安全事件监听 - 导航控制
  win.webContents.on('will-navigate', (event, navigationUrl) => {
    if (!isSafeUrl(navigationUrl)) {
      event.preventDefault();
      console.warn('Blocked navigation to:', navigationUrl);
    }
  });

  // 安全事件监听 - 重定向控制
  win.webContents.on('will-redirect', (event, navigationUrl) => {
    if (!isSafeUrl(navigationUrl)) {
      event.preventDefault();
      console.warn('Blocked redirect to:', navigationUrl);
    }
  });

  // 阻止新窗口创建
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.warn('Blocked attempt to open new window:', url);
    return { action: 'deny' };
  });
}

/**
 * 设置CSP头
 * @param {BrowserWindow} win 窗口实例
 */
function setupCSPHeaders(win) {
  const { isDevelopment } = getEnvironmentConfig();
  
  win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const securityHeaders = getSecurityHeaders(isDevelopment);
    
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        ...securityHeaders
      }
    });
  });
}

/**
 * 设置窗口准备显示处理
 * @param {BrowserWindow} win 窗口实例
 */
function setupWindowReadyHandler(win) {
  const { isDevelopment } = getEnvironmentConfig();
  
  // 窗口准备显示时再显示
  win.once('ready-to-show', () => {
    win.show();
    
    // 在开发环境中优化 DevTools
    if (isDevelopment) {
      // 设置 DevTools 过滤器
      win.webContents.executeJavaScript(`
        // 过滤 DevTools 控制台警告
        const originalWarn = console.warn;
        console.warn = function(...args) {
          const message = args.join(' ');
          if (message.includes('devtools://') || 
              message.includes('Request Autofill.enable failed') ||
              message.includes('Loading external resource in development')) {
            return; // 静默处理这些警告
          }
          originalWarn.apply(console, args);
        };
      `).catch(() => {
        // 如果执行失败，静默处理
      });
    }
  });
}

/**
 * 加载窗口内容
 * @param {BrowserWindow} win 窗口实例
 */
async function loadWindowContent(win) {
  const { isDevelopment, devServerUrl } = getEnvironmentConfig();
  
  if (isDevelopment) {
    // 使用环境变量或默认端口
    console.log(`尝试连接开发服务器: ${devServerUrl}`);
    
    win.loadURL(devServerUrl);
    
    // 优化开发者工具配置，减少警告
    win.webContents.once('did-finish-load', () => {
      win.webContents.openDevTools({
        mode: 'detach', // 分离模式，减少内嵌警告
        activate: false // 不自动激活，减少初始化警告
      });
    });
  } else {
    // 生产环境加载构建文件
    win.loadFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
  }
}

/**
 * 设置应用级安全策略
 * @param {Electron.App} app Electron应用实例
 */
function setupAppSecurityPolicies(app) {
  const { isDevelopment, devServerUrl } = getEnvironmentConfig();
  
  app.on('web-contents-created', (event, contents) => {
    // 禁用导航到外部网站
    contents.on('will-navigate', (navigationEvent, navigationUrl) => {
      if (!isSafeUrl(navigationUrl)) {
        navigationEvent.preventDefault();
        console.warn('Blocked navigation to external URL:', navigationUrl);
      }
    });

    // 禁用新窗口创建
    contents.setWindowOpenHandler(({ url }) => {
      console.warn('Blocked attempt to open new window:', url);
      return { action: 'deny' };
    });

    // 优化后的资源加载策略：减少 DevTools 警告
    contents.session.webRequest.onBeforeRequest((details, callback) => {
      const url = new URL(details.url);
      
      // 允许的协议和域名
      const allowedProtocols = ['file:', 'data:', 'blob:', 'devtools:', 'chrome-extension:'];
      const allowedHosts = ['localhost', '127.0.0.1'];
      
      // 检查是否为允许的资源
      const isAllowedProtocol = allowedProtocols.includes(url.protocol);
      const isAllowedHost = allowedHosts.includes(url.hostname);
      const isDevToolsResource = url.protocol === 'devtools:' || url.href.includes('devtools://');
      
      if (isAllowedProtocol || (isDevelopment && isAllowedHost) || isDevToolsResource) {
        callback({});
      } else {
        // 在生产环境中阻止加载外部资源
        if (!isDevelopment) {
          console.warn('Blocked external resource in production:', details.url);
          callback({ cancel: true });
        } else {
          // 开发环境中对非 DevTools 资源显示警告
          if (!isDevToolsResource && !isAllowedHost) {
            console.warn('Warning: Loading external resource in development:', details.url);
          }
          callback({});
        }
      }
    });
  });
}

/**
 * 设置警告处理
 */
function setupWarningHandlers() {
  // 减少 DevTools 相关警告的处理
  process.on('warning', (warning) => {
    // 过滤掉 DevTools 相关的警告
    if (warning.message && warning.message.includes('devtools://')) {
      // 静默处理 DevTools 警告
      return;
    }
    // 其他警告正常输出
    console.warn('应用警告:', warning.message);
  });
}

/**
 * 获取窗口状态
 * @param {BrowserWindow} win 窗口实例
 * @returns {Object} 窗口状态信息
 */
function getWindowState(win) {
  if (!win) return null;
  
  return {
    isDestroyed: win.isDestroyed(),
    isVisible: win.isVisible(),
    isMinimized: win.isMinimized(),
    isMaximized: win.isMaximized(),
    isFullScreen: win.isFullScreen(),
    bounds: win.getBounds(),
    title: win.getTitle()
  };
}

/**
 * 安全关闭窗口
 * @param {BrowserWindow} win 窗口实例
 */
function safeCloseWindow(win) {
  if (win && !win.isDestroyed()) {
    try {
      win.close();
    } catch (error) {
      console.warn('Error closing window:', error);
      // 强制销毁窗口
      try {
        win.destroy();
      } catch (destroyError) {
        console.warn('Error destroying window:', destroyError);
      }
    }
  }
}

module.exports = {
  createWindow,
  setupSecurityListeners,
  setupCSPHeaders,
  setupWindowReadyHandler,
  loadWindowContent,
  setupAppSecurityPolicies,
  setupWarningHandlers,
  getWindowState,
  safeCloseWindow
};