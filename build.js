#!/usr/bin/env node

/**
 * 生产构建脚本
 * 自动化构建流程，包括环境检查、依赖安装、构建等步骤
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 开始生产环境构建...\n');

// 检查Node.js版本
function checkNodeVersion() {
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
  
  console.log(`📦 Node.js版本: ${nodeVersion}`);
  
  if (majorVersion < 16) {
    console.error('❌ 错误: 需要Node.js 16.x或更高版本');
    process.exit(1);
  }
  
  console.log('✅ Node.js版本检查通过\n');
}

// 检查必要文件
function checkRequiredFiles() {
  const requiredFiles = [
    'package.json',
    'main.js',
    'preload.js',
    'client/package.json',
    '.env.production.js'
  ];
  
  console.log('📋 检查必要文件...');
  
  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(process.cwd(), file))) {
      console.error(`❌ 缺少必要文件: ${file}`);
      process.exit(1);
    }
  }
  
  console.log('✅ 必要文件检查通过\n');
}

// 执行命令并显示输出
function execCommand(command, description) {
  console.log(`🔧 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✅ ${description}完成\n`);
  } catch (error) {
    console.error(`❌ ${description}失败:`, error.message);
    process.exit(1);
  }
}

// 清理构建目录
function cleanBuildDirectories() {
  console.log('🧹 清理构建目录...');
  
  const dirsToClean = [
    'client/dist',
    'dist_electron'
  ];
  
  for (const dir of dirsToClean) {
    const fullPath = path.join(process.cwd(), dir);
    if (fs.existsSync(fullPath)) {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`  已清理: ${dir}`);
    }
  }
  
  console.log('✅ 构建目录清理完成\n');
}

// 获取构建目标
function getBuildTarget() {
  const args = process.argv.slice(2);
  const platformArg = args.find(arg => arg.startsWith('--platform='));
  
  if (platformArg) {
    const platform = platformArg.split('=')[1];
    switch (platform.toLowerCase()) {
      case 'win':
      case 'windows':
        return 'build:win';
      case 'mac':
      case 'macos':
        return 'build:mac';
      case 'linux':
        return 'build:linux';
      case 'all':
        return 'build';
      default:
        console.error(`❌ 不支持的平台: ${platform}`);
        process.exit(1);
    }
  }
  
  // 根据当前系统自动选择
  switch (process.platform) {
    case 'win32':
      return 'build:win';
    case 'darwin':
      return 'build:mac';
    case 'linux':
      return 'build:linux';
    default:
      return 'build';
  }
}

// 显示构建结果
function showBuildResult() {
  console.log('\n🎉 构建完成！');
  
  const distDir = path.join(process.cwd(), 'dist_electron');
  if (fs.existsSync(distDir)) {
    console.log('\n📦 构建输出:');
    const files = fs.readdirSync(distDir);
    files.forEach(file => {
      const filePath = path.join(distDir, file);
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        const sizeMB = (stat.size / 1024 / 1024).toFixed(2);
        console.log(`  📄 ${file} (${sizeMB} MB)`);
      }
    });
    
    console.log(`\n📁 输出目录: ${distDir}`);
  }
  
  console.log('\n🚀 应用已准备好发布！');
}

// 主函数
async function main() {
  try {
    // 环境检查
    checkNodeVersion();
    checkRequiredFiles();
    
    // 清理旧构建
    if (process.argv.includes('--clean')) {
      cleanBuildDirectories();
    }
    
    // 安装依赖
    console.log('📥 安装根目录依赖...');
    execCommand('npm install', '安装根目录依赖');
    
    console.log('📥 安装客户端依赖...');
    execCommand('cd client && npm install', '安装客户端依赖');
    
    // 设置生产环境变量
    process.env.NODE_ENV = 'production';
    
    // 构建React应用
    execCommand('npm run build:react', '构建React应用');
    
    // 构建Electron应用
    const buildTarget = getBuildTarget();
    execCommand(`npm run ${buildTarget}`, `构建Electron应用 (${buildTarget})`);
    
    // 显示结果
    showBuildResult();
    
  } catch (error) {
    console.error('\n❌ 构建失败:', error.message);
    process.exit(1);
  }
}

// 显示帮助信息
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Excel标准化工具 - 生产构建脚本

用法:
  node build.js [选项]

选项:
  --platform=<平台>    指定构建平台 (win/mac/linux/all)
  --clean             构建前清理旧文件
  --help, -h          显示此帮助信息

示例:
  node build.js                    # 构建当前平台
  node build.js --platform=win     # 构建Windows版本
  node build.js --platform=all     # 构建所有平台
  node build.js --clean            # 清理后构建
`);
  process.exit(0);
}

// 运行构建
main();