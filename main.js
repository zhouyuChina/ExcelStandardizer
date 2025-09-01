// main.js (Electron 主进程)
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('fs');
const XLSX = require('xlsx');

// 示例：基础数据处理函数（可根据具体业务需求实现）
function processData(data) {
  // 在这里添加您的数据处理逻辑
  console.log('处理数据:', data);
  return data;
}

// Excel标准化处理函数
function standardizeExcelData(workbook, country, userName) {
  // 这里可以根据不同国家的标准进行数据处理
  const sheetNames = workbook.SheetNames;
  const standardizedWorkbook = XLSX.utils.book_new();
  
  sheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    // 添加标准化信息
    const standardizedData = [
      [`标准化信息 - 国家: ${getCountryName(country)}, 处理人: ${userName}, 时间: ${new Date().toLocaleString('zh-CN')}`],
      [], // 空行
      ...data
    ];
    
    const newWorksheet = XLSX.utils.aoa_to_sheet(standardizedData);
    XLSX.utils.book_append_sheet(standardizedWorkbook, newWorksheet, sheetName);
  });
  
  return standardizedWorkbook;
}

// 获取国家名称
function getCountryName(code) {
  const countries = {
    'US': '美国',
    'CA': '加拿大',
    'UK': '英国',
    'MY': '马来西亚',
    'HK': '香港',
    'AU': '澳大利亚'
  };
  return countries[code] || code;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    },
    frame: true,
  });

  // 开发环境加载本地服务器，生产环境加载构建文件
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, 'client', 'dist', 'index.html'));
  }
}

// 基础配置初始化函数
function initializeApp() {
  console.log('应用初始化完成');
}

app.whenReady().then(() => {
  console.log('Electron 应用启动');
  initializeApp();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// 示例：基础 IPC 处理函数
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('example-api', async (event, data) => {
  // 示例 API，可根据需要修改
  console.log('收到前端请求:', data);
  return { success: true, message: '这是一个示例 API 响应' };
});

// Excel文件选择对话框
ipcMain.handle('select-excel-file', async (event) => {
  try {
    const result = await dialog.showOpenDialog({
      title: '选择Excel文件',
      filters: [
        { name: 'Excel文件', extensions: ['xlsx', 'xls'] },
        { name: '所有文件', extensions: ['*'] }
      ],
      properties: ['openFile']
    });
    
    if (result.canceled) {
      return { canceled: true };
    }
    
    const filePath = result.filePaths[0];
    const fileName = path.basename(filePath);
    
    return {
      canceled: false,
      filePath: filePath,
      fileName: fileName
    };
  } catch (error) {
    console.error('文件选择错误:', error);
    throw new Error('文件选择失败: ' + error.message);
  }
});

// Excel文件标准化并导出
ipcMain.handle('export-standardized-excel', async (event, { country, userName, filePath }) => {
  try {
    // 验证文件是否存在
    if (!fs.existsSync(filePath)) {
      throw new Error('文件不存在');
    }
    
    // 读取Excel文件
    const workbook = XLSX.readFile(filePath);
    
    // 标准化处理
    const standardizedWorkbook = standardizeExcelData(workbook, country, userName);
    
    // 选择保存位置
    const saveResult = await dialog.showSaveDialog({
      title: '保存标准化文件',
      defaultPath: `标准化_${getCountryName(country)}_${userName}_${new Date().toISOString().slice(0, 10)}.xlsx`,
      filters: [
        { name: 'Excel文件', extensions: ['xlsx'] }
      ]
    });
    
    if (saveResult.canceled) {
      return { success: false, error: '用户取消保存' };
    }
    
    // 写入文件
    XLSX.writeFile(standardizedWorkbook, saveResult.filePath);
    
    return {
      success: true,
      exportPath: saveResult.filePath
    };
  } catch (error) {
    console.error('Excel处理错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
});