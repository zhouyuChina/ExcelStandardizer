# 生产环境部署指南

## 环境要求
- Node.js 16.x 或更高版本
- npm 8.x 或更高版本

## 快速构建（推荐）

### 使用自动化构建脚本
```bash
# 构建当前平台版本
npm run build:prod

# 清理后构建
npm run build:prod:clean

# 构建所有平台版本
npm run build:prod:all

# 或直接使用构建脚本
node build.js --help  # 查看帮助
node build.js --clean --platform=win  # 清理并构建Windows版本
```

### 测试生产版本
```bash
# 测试生产环境模式（不打包）
npm run start:prod

# 或使用环境变量直接运行
NODE_ENV=production electron .
```

## 手动构建步骤

### 1. 安装依赖
```bash
npm install
cd client && npm install
cd ..
```

### 2. 构建React应用
```bash
npm run build:react
```

### 3. 构建Electron应用

#### 构建所有平台
```bash
npm run build
```

#### 构建特定平台
```bash
# Windows版本
npm run build:win

# macOS版本  
npm run build:mac

# Linux版本
npm run build:linux
```

#### 只构建不发布
```bash
npm run dist
```

### 4. 测试生产版本
```bash
npm run start:prod
```

## 环境配置

### 自动检测
应用会自动检测运行环境：
- 开发环境：`NODE_ENV === 'development'` 或应用未被打包
- 生产环境：应用被打包后自动切换到生产模式

### 生产环境特性
- 禁用DevTools
- 启用更严格的CSP策略
- 优化的安全配置
- 移除开发调试日志

## 文件输出
构建完成后，文件将输出到 `dist_electron/` 目录：
- Windows: `.exe` 安装文件和便携版
- macOS: `.dmg` 安装包和 `.zip` 压缩包
- Linux: `.AppImage`、`.deb` 和 `.rpm` 包

## 部署注意事项

### 1. 图标文件
确保在 `build/` 目录下有正确的图标文件：
- Windows: `icon.ico`
- macOS: `icon.icns`
- Linux: `icon.png`

### 2. 代码签名（可选）
对于生产环境，建议配置代码签名：

#### Windows签名
在 `package.json` 中添加：
```json
"win": {
  "certificateFile": "path/to/certificate.p12",
  "certificatePassword": "password"
}
```

#### macOS签名
```json
"mac": {
  "identity": "Developer ID Application: Your Name"
}
```

### 3. 自动更新（可选）
如需自动更新功能，可配置：
```json
"publish": [
  {
    "provider": "github",
    "owner": "your-github-username",
    "repo": "your-repo-name"
  }
]
```

## 性能优化

1. **生产构建优化**：React应用会自动进行代码分割和压缩
2. **安全策略**：生产环境使用更严格的CSP和安全头
3. **内存优化**：大文件处理使用分批处理机制

## 故障排除

### 常见问题
1. **构建失败**：检查Node.js版本和依赖是否完整安装
2. **权限问题**：Linux/macOS可能需要sudo权限
3. **图标问题**：确保图标文件格式和尺寸正确

### 日志调试
生产环境下，可以通过以下方式查看日志：
- Windows: `%APPDATA%/excel-standardizer/logs/`  
- macOS: `~/Library/Logs/excel-standardizer/`
- Linux: `~/.config/excel-standardizer/logs/`