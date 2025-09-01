# Electron React 桌面应用框架

一个基于 **Electron + React 19 + Vite + Tailwind CSS** 的现代化桌面应用开发框架。

## 🚀 技术栈

- **桌面框架**: Electron 29
- **前端框架**: React 19
- **构建工具**: Vite 6.3
- **样式框架**: Tailwind CSS 4.1
- **开发语言**: JavaScript (ES6+)

## 📦 项目结构

```
electron-react-framework/
├── client/                 # React 前端应用
│   ├── src/
│   │   ├── components/     # 可复用组件（待添加）
│   │   ├── pages/         # 页面组件
│   │   │   ├── HomePage.jsx       # 首页
│   │   │   ├── AboutPage.jsx      # 关于页面
│   │   │   └── SettingsPage.jsx   # 设置页面
│   │   ├── context/       # React Context 状态管理
│   │   │   └── AppContext.jsx     # 全局应用状态
│   │   ├── App.jsx        # 根组件
│   │   ├── main.jsx       # React 入口
│   │   └── index.css      # 全局样式
│   ├── package.json       # 前端依赖配置
│   └── vite.config.js     # Vite 配置
├── main.js                # Electron 主进程
├── preload.js             # 安全的 IPC 通信桥接
├── package.json           # 项目配置和依赖
└── README.md              # 项目说明
```

## 🛠️ 开发环境

### 环境要求
- **Node.js** 18+ 
- **npm** 或 **yarn**

### 安装依赖

```bash
# 安装根目录依赖
npm install

# 安装客户端依赖
cd client
npm install
cd ..
```

### 开发模式运行

```bash
# 启动开发服务器（同时启动 React 开发服务器和 Electron）
npm run dev
```

### 构建应用

```bash
# 构建生产版本
npm run build
```

## 🏗️ 架构特性

### 安全的 IPC 通信
- 使用 `contextIsolation: true` 和 `nodeIntegration: false`
- 通过 `preload.js` 提供安全的 API 桥接
- 主进程与渲染进程完全隔离

### 现代化前端开发
- **Vite** 提供极速的开发体验和优化的生产构建
- **React 19** 最新的前端框架特性
- **Tailwind CSS** 原子化CSS，快速构建响应式界面

### 全局状态管理
- 基于 React Context 的轻量级状态管理
- 支持本地存储持久化
- 易于扩展和维护

## 📝 开发指南

### 1. 添加新页面

在 `client/src/pages/` 目录下创建新的页面组件：

```jsx
// client/src/pages/NewPage.jsx
export default function NewPage() {
  return (
    <div>
      <h1>新页面</h1>
    </div>
  );
}
```

然后在 `App.jsx` 中添加路由：

```jsx
import NewPage from "./pages/NewPage.jsx";

// 在 NAV_ITEMS 中添加
{ name: "新页面", key: "new" }

// 在 renderPage 函数中添加
case "new":
  return <NewPage />;
```

### 2. 添加新的 API

**步骤1: 在主进程中添加处理函数**

```javascript
// main.js
ipcMain.handle('your-api-name', async (event, data) => {
  // 您的业务逻辑
  console.log('处理数据:', data);
  return { success: true, data: processData(data) };
});
```

**步骤2: 在 preload.js 中添加桥接**

```javascript
// preload.js
contextBridge.exposeInMainWorld('electronAPI', {
  // ... 现有 API
  yourApiName: (data) => ipcRenderer.invoke('your-api-name', data),
});
```

**步骤3: 在前端调用**

```javascript
// 在任何 React 组件中
const handleApi = async () => {
  try {
    const result = await window.electronAPI.yourApiName({ test: 'data' });
    console.log(result);
  } catch (err) {
    console.error('API 调用失败:', err);
  }
};
```

### 3. 全局状态管理

```jsx
// 在组件中使用
import { useAppContext } from '../context/AppContext.jsx';

function MyComponent() {
  const { state, updateState } = useAppContext();
  
  const handleUpdate = () => {
    updateState({ newProperty: 'value' });
  };
  
  return (
    <div>
      <p>当前状态: {JSON.stringify(state)}</p>
      <button onClick={handleUpdate}>更新状态</button>
    </div>
  );
}
```

### 4. 添加新组件

在 `client/src/components/` 目录下创建可复用组件：

```jsx
// client/src/components/Button.jsx
export default function Button({ children, onClick, variant = "primary" }) {
  const baseClasses = "px-4 py-2 rounded font-medium";
  const variants = {
    primary: "bg-blue-500 text-white hover:bg-blue-600",
    secondary: "bg-gray-500 text-white hover:bg-gray-600",
  };
  
  return (
    <button 
      className={`${baseClasses} ${variants[variant]}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
```

## 🔧 配置说明

### Electron 配置
- **窗口大小**: 1200x800 (可在 `main.js` 中修改)
- **安全配置**: 已启用 contextIsolation 和禁用 nodeIntegration
- **开发工具**: 开发环境自动打开 DevTools

### 构建配置
- **输出目录**: `dist_electron/`
- **支持平台**: Windows (NSIS 和 Portable)
- **应用图标**: `build/icon.ico` (需要您提供)

## 📚 示例功能

框架已包含以下示例功能：

1. **基础 API 调用** - 演示主进程与渲染进程通信
2. **版本信息获取** - 获取应用版本号
3. **全局状态管理** - 计数器和设置保存
4. **页面导航** - 多页面切换
5. **本地存储** - 设置持久化保存

## 🚀 快速开始

1. **克隆或下载项目**
2. **安装依赖**: `npm install && cd client && npm install`
3. **启动开发**: `npm run dev`
4. **开始开发您的应用**

## 📖 更多资源

- [Electron 官方文档](https://www.electronjs.org/docs)
- [React 官方文档](https://react.dev/)
- [Vite 官方文档](https://vitejs.dev/)
- [Tailwind CSS 官方文档](https://tailwindcss.com/)

## 📄 许可证

MIT License - 您可以自由使用此框架开发商业或开源项目。

---

🎉 **现在您可以在这个干净的基础框架上开发您的桌面应用了！**