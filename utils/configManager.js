// 配置管理工具类
// 负责应用配置的加载、管理和DevTools优化

/**
 * 加载DevTools配置
 * @returns {Object} DevTools配置对象
 */
function loadDevToolsConfig() {
  let devToolsConfig = {};
  try {
    devToolsConfig = require('../.electron-devtools.config.js');
  } catch (err) {
    console.log('DevTools 配置文件未找到，使用默认配置');
  }
  return devToolsConfig;
}

/**
 * 初始化控制台过滤器，减少DevTools警告
 * @param {Object} devToolsConfig DevTools配置对象
 */
function initializeConsoleFilter(devToolsConfig) {
  if (devToolsConfig.consoleFilter && devToolsConfig.consoleFilter.filterPatterns) {
    const originalWarn = console.warn;
    console.warn = function(...args) {
      const message = args.join(' ');
      const shouldFilter = devToolsConfig.consoleFilter.filterPatterns.some(pattern => 
        pattern.test ? pattern.test(message) : message.includes(pattern)
      );
      
      if (!shouldFilter) {
        originalWarn.apply(console, args);
      }
    };
  }
}

/**
 * 获取环境配置
 * @returns {Object} 环境配置对象
 */
function getEnvironmentConfig() {
  // 优先使用 NODE_ENV 环境变量，如果没有设置则根据打包状态判断
  const isDevelopment = process.env.NODE_ENV === 'development' || 
    (process.env.NODE_ENV !== 'production' && !require('electron').app.isPackaged);
  const devPort = process.env.VITE_DEV_PORT || '5173';
  
  // 加载环境特定配置
  let envConfig = {};
  try {
    if (isDevelopment) {
      // 开发环境配置（如果存在）
      try {
        envConfig = require('../.env.development.js');
      } catch (err) {
        // 开发环境配置不存在时使用默认值
      }
    } else {
      // 生产环境配置
      envConfig = require('../.env.production.js');
    }
  } catch (err) {
    console.log('环境配置文件加载失败，使用默认配置');
  }
  
  return {
    isDevelopment,
    devPort,
    devServerUrl: `http://localhost:${devPort}`,
    isProduction: !isDevelopment,
    envConfig
  };
}

/**
 * 获取CSP策略
 * @param {boolean} isDevelopment 是否为开发环境
 * @returns {string} CSP策略字符串
 */
function getCSPPolicy(isDevelopment) {
  if (isDevelopment) {
    return "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:* ws://localhost:* devtools:; style-src 'self' 'unsafe-inline' devtools:; img-src 'self' data: blob: http://localhost:* devtools:; font-src 'self' data: devtools:; connect-src 'self' ws://localhost:* wss://localhost:* http://localhost:* devtools:; worker-src 'self' blob:; child-src 'self' devtools:; frame-src 'self' devtools:; media-src 'self' devtools:; object-src 'none'; base-uri 'self'; form-action 'self';";
  } else {
    return "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; child-src 'self'; frame-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';";
  }
}

/**
 * 获取安全HTTP头
 * @param {boolean} isDevelopment 是否为开发环境
 * @returns {Object} HTTP头对象
 */
function getSecurityHeaders(isDevelopment) {
  const cspPolicy = getCSPPolicy(isDevelopment);
  
  return {
    'Content-Security-Policy': [cspPolicy],
    'X-Content-Type-Options': ['nosniff'],
    'X-Frame-Options': ['DENY'],
    'X-XSS-Protection': ['1; mode=block'],
    'Referrer-Policy': ['strict-origin-when-cross-origin']
  };
}

/**
 * 获取BrowserWindow配置
 * @returns {Object} BrowserWindow配置对象
 */
function getBrowserWindowConfig() {
  const path = require('path');
  const { isDevelopment, envConfig } = getEnvironmentConfig();
  
  return {
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      webSecurity: true,
      // 禁用 node.js 在渲染进程中的集成
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      // 启用沙盒模式以增强安全性
      sandbox: false, // 设为 false 因为我们需要 preload 脚本
      // 禁用某些可能不安全的功能
      plugins: false,
      defaultEncoding: 'UTF-8',
      // DevTools配置根据环境决定
      devTools: isDevelopment,
      // 禁用一些可能引起警告的实验性功能
      backgroundThrottling: false
    },
    frame: true,
    // 添加窗口安全选项
    show: false, // 先不显示，等加载完成后再显示
    webSecurity: true,
    // 生产环境下的额外配置
    ...(envConfig.ui && {
      titleBarStyle: envConfig.ui.titleBarStyle || 'default',
      transparent: envConfig.ui.transparent || false
    })
  };
}

/**
 * 检查URL是否安全
 * @param {string} url 待检查的URL
 * @returns {boolean} 是否为安全URL
 */
function isSafeUrl(url) {
  try {
    const parsedUrl = new URL(url);
    const { isDevelopment, devServerUrl } = getEnvironmentConfig();
    
    // 允许的协议
    const allowedProtocols = ['file:', 'devtools:'];
    if (isDevelopment) {
      allowedProtocols.push('http:', 'https:');
    }
    
    if (!allowedProtocols.includes(parsedUrl.protocol)) {
      return false;
    }
    
    // 在开发环境中允许本地服务器
    if (isDevelopment) {
      const devUrl = new URL(devServerUrl);
      if (parsedUrl.origin === devUrl.origin) {
        return true;
      }
    }
    
    // 允许文件协议和DevTools
    if (parsedUrl.protocol === 'file:' || parsedUrl.protocol === 'devtools:') {
      return true;
    }
    
    return false;
  } catch (error) {
    return false;
  }
}

/**
 * 应用配置常量（动态配置）
 */
function getAppConfig() {
  const { envConfig } = getEnvironmentConfig();
  
  const baseConfig = {
    // 文件大小限制（MB）
    MAX_FILE_SIZE_MB: 500,
    
    // 批处理配置
    BATCH_SIZE: 1000,
    
    // 支持的文件扩展名
    SUPPORTED_EXTENSIONS: ['xlsx', 'xls', 'csv'],
    
    // 支持的国家
    SUPPORTED_COUNTRIES: {
      'US': '美国',
      'CA': '加拿大',
      'UK': '英国',
      'MY': '马来西亚',
      'HK': '香港',
      'AU': '澳大利亚',
      'JP': '日本'
    },
    
    // 进度回调类型
    PROGRESS_TYPES: {
      SHEET_START: 'sheet-start',
      SHEET_INFO: 'sheet-info',
      ROW_PROGRESS: 'row-progress',
      SHEET_COMPLETE: 'sheet-complete',
      ANALYSIS: 'analysis',
      PROCESSING: 'processing',
      SAVING: 'saving',
      COMPLETE: 'complete',
      ERROR: 'error',
      CANCELLED: 'cancelled',
      SPLIT_START: 'split-start',
      SPLIT_PROGRESS: 'split-progress',
      SPLIT_COMPLETE: 'split-complete',
      SPLIT_ERROR: 'split-error'
    }
  };

  // 如果有环境特定的性能配置，覆盖默认值
  if (envConfig.performance) {
    return {
      ...baseConfig,
      MAX_FILE_SIZE_MB: envConfig.performance.maxFileSizeMB || baseConfig.MAX_FILE_SIZE_MB,
      BATCH_SIZE: envConfig.performance.batchSize || baseConfig.BATCH_SIZE
    };
  }
  
  return baseConfig;
}

/**
 * 应用配置常量（向后兼容）
 */
const APP_CONFIG = {
  // 文件大小限制（MB）
  MAX_FILE_SIZE_MB: 500,
  
  // 批处理配置
  BATCH_SIZE: 1000,
  
  // 支持的文件扩展名
  SUPPORTED_EXTENSIONS: ['xlsx', 'xls', 'csv'],
  
  // 支持的国家
  SUPPORTED_COUNTRIES: {
    'US': '美国',
    'CA': '加拿大',
    'UK': '英国',
    'MY': '马来西亚',
    'HK': '香港',
    'AU': '澳大利亚',
    'JP': '日本'
  },
  
  // 进度回调类型
  PROGRESS_TYPES: {
    SHEET_START: 'sheet-start',
    SHEET_INFO: 'sheet-info',
    ROW_PROGRESS: 'row-progress',
    SHEET_COMPLETE: 'sheet-complete',
    ANALYSIS: 'analysis',
    PROCESSING: 'processing',
    SAVING: 'saving',
    COMPLETE: 'complete',
    ERROR: 'error',
    CANCELLED: 'cancelled',
    SPLIT_START: 'split-start',
    SPLIT_PROGRESS: 'split-progress',
    SPLIT_COMPLETE: 'split-complete',
    SPLIT_ERROR: 'split-error'
  }
};

module.exports = {
  loadDevToolsConfig,
  initializeConsoleFilter,
  getEnvironmentConfig,
  getCSPPolicy,
  getSecurityHeaders,
  getBrowserWindowConfig,
  isSafeUrl,
  getAppConfig,
  APP_CONFIG
};
