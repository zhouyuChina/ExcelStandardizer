// IPC处理工具类
// 负责处理主进程与渲染进程之间的通信

const { ipcMain, dialog, app } = require('electron');
const path = require('path');
const { 
  standardizeExcelData, 
  analyzeFileComplexity, 
  diagnoseExcelFile, 
  readFile,
  writeExcelFile 
} = require('../utils/excelProcessor');
const { splitExcelFile } = require('../utils/excelSplitter');
const { getCountryName } = require('../utils/fieldProcessor');
const { APP_CONFIG } = require('../utils/configManager');

/**
 * 注册所有IPC处理器
 */
function registerIPCHandlers() {
  registerBasicHandlers();
  registerFileHandlers();
  registerExcelHandlers();
}

/**
 * 注册基础IPC处理器
 */
function registerBasicHandlers() {
  // 获取应用版本
  ipcMain.handle('get-app-version', () => {
    return app.getVersion();
  });

  // 示例API
  ipcMain.handle('example-api', async (event, data) => {
    return { success: true, message: '这是一个示例 API 响应' };
  });
}

/**
 * 注册文件相关处理器
 */
function registerFileHandlers() {
  // Excel文件选择对话框
  ipcMain.handle('select-excel-file', async (event) => {
    try {
      const result = await dialog.showOpenDialog({
        title: '选择Excel或CSV文件',
        filters: [
          { name: 'Excel和CSV文件', extensions: APP_CONFIG.SUPPORTED_EXTENSIONS },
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

  // Excel文件诊断功能
  ipcMain.handle('diagnose-excel-file', async (event, { filePath }) => {
    try {
      console.log('开始诊断Excel文件:', filePath);
      return await diagnoseExcelFile(filePath);
    } catch (error) {
      console.error('文件诊断错误:', error);
      return {
        success: false,
        error: `文件诊断失败: ${error.message}`,
        stack: error.stack
      };
    }
  });

  // Excel 文件拆分功能
  ipcMain.handle('split-excel-file', async (event, payload) => {
    const { filePath, maxRowsPerFile, outputDir, includeHeader = true } = payload || {};
    
    try {
      if (!filePath) {
        throw new Error('未提供有效的文件路径');
      }

      event.sender.send('split-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.SPLIT_START,
        message: '开始拆分文件...',
        progress: 0
      });

      const splitResult = await splitExcelFile(
        filePath,
        {
          maxRowsPerFile,
          includeHeader,
          outputDir
        },
        (progressData) => {
          if (!progressData) return;
          
          const { rowsProcessed = 0, totalRows = 0 } = progressData;
          const progressPercent = totalRows > 0 ? Math.min(100, Math.round((rowsProcessed / totalRows) * 100)) : 0;

          event.sender.send('split-progress', {
            type: APP_CONFIG.PROGRESS_TYPES.SPLIT_PROGRESS,
            sheetName: progressData.sheetName,
            chunkIndex: progressData.chunkIndex,
            totalChunks: progressData.totalChunks,
            rowsProcessed,
            totalRows,
            progress: progressPercent
          });
        }
      );

      event.sender.send('split-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.SPLIT_COMPLETE,
        message: '文件拆分完成',
        progress: 100,
        result: splitResult
      });

      return {
        success: true,
        result: splitResult
      };
    } catch (error) {
      console.error('Excel 拆分错误:', error);

      event.sender.send('split-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.SPLIT_ERROR,
        message: `拆分失败: ${error.message}`,
        progress: 0,
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  });
}

/**
 * 注册Excel处理相关处理器
 */
function registerExcelHandlers() {
  // Excel标准化导出处理
  ipcMain.handle('export-standardized-excel', async (event, { country, userName, filePath }) => {
    try {
      console.log('开始Excel标准化处理:', { country, userName, filePath });
      
      // 发送开始进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.PROCESSING,
        message: '开始处理文件...',
        progress: 0
      });
      
      // 文件信息检查
      const fs = require('fs');
      const fileInfo = getFileInfo(filePath);
      
      // 提取文件名（不包含路径）
      const fileName = path.basename(filePath, path.extname(filePath)); // 去掉扩展名的文件名
      
      // 发送文件读取进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.PROCESSING,
        message: '开始读取Excel文件...',
        progress: 10
      });
      
      // 读取Excel文件
      let workbook;
      try {
        workbook = readFile(filePath);
      } catch (readError) {
        throw new Error(`文件读取失败: ${readError.message}`);
      }
      
      // 发送文件分析进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.ANALYSIS,
        message: '分析文件结构...',
        progress: 20
      });
      
      // 分析文件复杂度
      const analysis = analyzeFileComplexity(workbook);
      
      // 发送分析结果
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.ANALYSIS,
        message: '文件分析完成',
        progress: 25,
        analysis: analysis
      });
      
      // 检查文件是否有数据
      if (analysis.totalRows === 0) {
        throw new Error('文件中没有数据可以处理');
      }
      
      // 发送处理进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.PROCESSING,
        message: '开始标准化处理...',
        progress: 30
      });
      
      // 标准化处理
      const standardizeResult = await standardizeExcelData(
        workbook, 
        country, 
        userName,
        fileName, // 传入文件名
        (progressData) => {
          // 将处理进度转发给前端
          const overallProgress = 30 + (progressData.progress || 0) * 0.5; // 30%-80%的进度范围
          event.sender.send('export-progress', {
            ...progressData,
            progress: Math.round(overallProgress)
          });
        }
      );
      
      const standardizedWorkbook = standardizeResult.workbook;
      const deletionStats = standardizeResult.deletionStats;
      
      // 发送保存进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.SAVING,
        message: '正在保存文件...',
        progress: 85
      });
      
      // 选择保存位置
      const saveResult = await dialog.showSaveDialog({
        title: '保存标准化文件',
        defaultPath: generateDefaultFileName(country, userName),
        filters: [
          { name: 'Excel文件', extensions: ['xlsx'] }
        ]
      });
      
      if (saveResult.canceled) {
        event.sender.send('export-progress', {
          type: APP_CONFIG.PROGRESS_TYPES.CANCELLED,
          message: '用户取消保存',
          progress: 0
        });
        return { success: false, error: '用户取消保存' };
      }
      
      // 写入文件
      writeExcelFile(standardizedWorkbook, saveResult.filePath);
      
      // 发送完成进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.COMPLETE,
        message: '文件保存完成',
        progress: 100
      });
      
      return {
        success: true,
        exportPath: saveResult.filePath,
        analysis: analysis,
        deletionStats: deletionStats // 添加删除统计
      };
      
    } catch (error) {
      console.error('Excel处理错误:', error);
      
      // 发送错误进度
      event.sender.send('export-progress', {
        type: APP_CONFIG.PROGRESS_TYPES.ERROR,
        message: `处理失败: ${error.message}`,
        progress: 0
      });
      
      return {
        success: false,
        error: error.message,
        stack: error.stack
      };
    }
  });
}

/**
 * 获取文件信息
 * @param {string} filePath 文件路径
 * @returns {Object} 文件信息
 */
function getFileInfo(filePath) {
  const fs = require('fs');
  
  try {
    const stats = fs.statSync(filePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    
    return {
      path: filePath,
      size: `${fileSizeInMB.toFixed(2)}MB`,
      exists: true
    };
  } catch (error) {
    return {
      path: filePath,
      exists: false,
      error: error.message
    };
  }
}

/**
 * 生成默认文件名
 * @param {string} country 国家代码
 * @param {string} userName 用户名
 * @returns {string} 默认文件名
 */
function generateDefaultFileName(country, userName) {
  const countryName = getCountryName(country);
  const date = new Date().toISOString().slice(0, 10);
  return `标准化_${countryName}_${userName}_${date}.xlsx`;
}

/**
 * 移除所有IPC监听器
 */
function removeAllIPCListeners() {
  ipcMain.removeAllListeners('get-app-version');
  ipcMain.removeAllListeners('example-api');
  ipcMain.removeAllListeners('select-excel-file');
  ipcMain.removeAllListeners('diagnose-excel-file');
  ipcMain.removeAllListeners('export-standardized-excel');
  ipcMain.removeAllListeners('split-excel-file');
}

/**
 * 获取已注册的IPC处理器列表
 * @returns {Array} 处理器名称列表
 */
function getRegisteredHandlers() {
  return [
    'get-app-version',
    'example-api',
    'select-excel-file',
    'diagnose-excel-file',
    'export-standardized-excel',
    'split-excel-file'
  ];
}

module.exports = {
  registerIPCHandlers,
  registerBasicHandlers,
  registerFileHandlers,
  registerExcelHandlers,
  removeAllIPCListeners,
  getRegisteredHandlers
};
