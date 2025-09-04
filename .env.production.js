// 生产环境配置
// 此文件定义生产环境的特定配置

module.exports = {
  // 应用基本信息
  app: {
    name: 'Excel标准化工具',
    version: '1.0.0',
    author: 'Zhou Yu'
  },

  // 性能配置
  performance: {
    // 大文件处理批次大小
    batchSize: 1000,
    // 最大文件大小限制 (MB)
    maxFileSizeMB: 500,
    // 内存使用阈值 (MB)
    memoryThresholdMB: 100
  },

  // 安全配置
  security: {
    // 是否启用严格的安全策略
    strictMode: true,
    // 是否记录安全事件
    logSecurityEvents: true
  },

  // 日志配置
  logging: {
    // 日志级别: 'error', 'warn', 'info', 'debug'
    level: 'warn',
    // 是否保存日志到文件
    saveToFile: true,
    // 日志文件最大大小 (MB)
    maxFileSizeMB: 10,
    // 保留的日志文件数量
    maxFiles: 5
  },

  // UI配置
  ui: {
    // 是否显示开发调试信息
    showDebugInfo: false,
    // 是否启用性能监控显示
    showPerformanceMonitor: false,
    // 默认主题
    defaultTheme: 'light'
  },

  // 功能配置
  features: {
    // 是否启用自动更新检查
    autoUpdate: false,
    // 是否启用错误报告
    errorReporting: false,
    // 是否启用使用统计
    usageStats: false
  }
};