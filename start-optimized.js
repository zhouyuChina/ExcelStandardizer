#!/usr/bin/env node

// DevTools 警告优化启动脚本
const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 启动 Excel 标准化工具（优化版）');
console.log('📝 已优化 DevTools 警告显示');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

// 设置环境变量
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';
process.env.NODE_ENV = process.env.NODE_ENV || 'development';

// 检测 Vite 开发服务器端口
const detectVitePort = () => {
  const possiblePorts = [5173, 5174, 5175, 5176, 5177];
  // 这里可以添加端口检测逻辑，但为简化先使用 5175
  return '5175';
};

process.env.VITE_DEV_PORT = detectVitePort();

// 启动应用
const electronPath = require('electron');
const appPath = path.join(__dirname, 'main.js');

const child = spawn(electronPath, [appPath], {
  stdio: 'inherit',
  env: {
    ...process.env,
    // 减少 Electron 的调试输出
    ELECTRON_ENABLE_LOGGING: 'false',
    ELECTRON_DISABLE_SECURITY_WARNINGS: 'true'
  }
});

child.on('close', (code) => {
  console.log(`\n📊 应用退出，代码: ${code}`);
});

child.on('error', (err) => {
  console.error('❌ 启动失败:', err);
});