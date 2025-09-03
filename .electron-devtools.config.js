// Electron DevTools 配置文件
// 用于减少开发环境中的 DevTools 警告

module.exports = {
  // 开发者工具配置
  devtools: {
    // 禁用一些会产生警告的功能
    disableWarnings: [
      'devtools-resources',
      'external-resources',
      'autofill-enable'
    ],
    
    // 自定义资源过滤
    resourceFilter: {
      // 允许的 DevTools 资源协议
      allowedProtocols: ['devtools:', 'chrome-extension:'],
      
      // 静默处理的警告类型
      silentWarnings: [
        'Loading external resource in development',
        'Request Autofill.enable failed'
      ]
    }
  },
  
  // 控制台过滤配置
  consoleFilter: {
    // 过滤掉 DevTools 相关的警告信息
    filterPatterns: [
      /devtools:\/\//,
      /Request Autofill\.enable failed/,
      /Loading external resource in development: devtools:/
    ]
  }
};