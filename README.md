# Excel标准化工具

一个基于 Electron + React 的桌面应用程序，用于标准化Excel文件中的数据格式。

## 📋 功能特性

- ✅ **多语言姓名处理**：支持拼音转繁体中文，混合名字识别
- ✅ **电话号码验证**：基于libphonenumber-js的多国电话格式验证
- ✅ **数据标准化**：统一的列格式和数据处理
- ✅ **批量处理**：支持大文件分批处理，避免内存溢出
- ✅ **跨平台支持**：Windows、macOS、Linux全平台支持
- ✅ **安全策略**：严格的CSP和安全配置

## 🚀 快速开始

### 开发环境
```bash
# 安装依赖
npm install
cd client && npm install && cd ..

# 启动开发模式
npm run dev
```

### 生产构建
```bash
# 构建当前平台版本
npm run build:prod

# 构建特定平台
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux

# 构建所有平台
npm run build:prod:all
```

## 📚 文档

- [部署指南](docs/DEPLOY.md) - 详细的生产环境部署说明
- [拼音识别说明](docs/PINYIN_RECOGNITION.md) - 拼音转中文功能说明
- [测试指南](docs/PINYIN_TEST_GUIDE.md) - 拼音功能测试指南
- [DevTools优化](docs/DEVTOOLS_OPTIMIZATION.md) - 开发工具优化说明
- [UI优化](docs/UI_OPTIMIZATION.md) - 界面优化说明

## 🛠️ 技术栈

- **前端**: React + Vite
- **桌面框架**: Electron
- **Excel处理**: xlsx
- **电话验证**: libphonenumber-js
- **拼音转换**: pinyin-pro

## 📦 项目结构

```
├── client/           # React前端应用
├── docs/            # 项目文档和测试文件
├── handlers/        # IPC处理器
├── utils/           # 工具类
├── build.js         # 自动化构建脚本
├── main.js          # Electron主进程
└── preload.js       # 预加载脚本
```

## 🔧 开发说明

### 环境配置
- 开发环境：自动连接本地开发服务器
- 生产环境：加载构建后的静态文件
- 环境检测：基于 `NODE_ENV` 和打包状态

### 字段处理
应用支持以下标准化字段：
- 英文全名、中文全名
- 名字字数、是否为本地人
- 电话号码（含国码）
- 电子信箱、地址信息
- 个人信息等

## 📄 许可证

MIT License

## 👨‍💻 作者

Zhou Yu