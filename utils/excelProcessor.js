// Excel处理工具类
// 负责处理Excel文件的读取、分析、标准化和导出功能

const XLSX = require('xlsx');
const { processSpecialFields, findMatchingColumn, getCountryName, validatePhoneFormat } = require('./fieldProcessor');

/**
 * 标准化Excel数据（优化版：支持大数据处理）
 * @param {Object} workbook Excel工作簿对象
 * @param {string} country 国家代码
 * @param {string} userName 用户名
 * @param {string} fileName 文件名（不包含路径）
 * @param {Function} progressCallback 进度回调函数
 * @returns {Object} 标准化后的工作簿
 */
async function standardizeExcelData(workbook, country, userName, fileName = '', progressCallback = null) {
  const sheetNames = workbook.SheetNames;
  const standardizedWorkbook = XLSX.utils.book_new();
  
  // 统计信息
  let totalDeletedRowsGlobal = 0;
  const globalDeletionReasons = [];
  
  // 标准列定义
  const standardColumns = [
    '國家',
    '技術員', 
    '數據檔案名',
    '英文全名',
    '中文全名',
    '名字字數',
    '是否为本地人',
    '電話',
    '電話(含國碼)',
    '前六碼',
    '電子信箱',
    '地址',
    '城市',
    '地區(州)',
    '手動地區(州)',
    '郵遞區號',
    '出生日期',
    '年紀',
    '性別',
    '身分證',
    '護照號',
    '護照生效日期',
    '護照有效日期',
    '國籍',
    '緊急聯絡人',
    '職業',
    '就業狀態',
    '學歷',
    '種族',
    '信用評分'
  ];
  
  let totalSheets = sheetNames.length;
  let completedSheets = 0;
  
  for (let sheetIndex = 0; sheetIndex < sheetNames.length; sheetIndex++) {
    const sheetName = sheetNames[sheetIndex];
    const worksheet = workbook.Sheets[sheetName];
    
    // 更新进度
    if (progressCallback) {
      progressCallback({
        type: 'sheet-start',
        currentSheet: sheetIndex + 1,
        totalSheets: totalSheets,
        sheetName: sheetName,
        progress: Math.round((completedSheets / totalSheets) * 100)
      });
    }
    
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (jsonData.length === 0) {
      // 如果工作表为空，创建只有标题行的工作表
      const newWorksheet = XLSX.utils.aoa_to_sheet([standardColumns]);
      XLSX.utils.book_append_sheet(standardizedWorkbook, newWorksheet, sheetName);
      completedSheets++;
      continue;
    }
    
    const originalHeaders = jsonData[0] || [];
    const dataRows = jsonData.slice(1);
    const totalRows = dataRows.length;
    
    // 检查数据量大小并决定处理策略
    const BATCH_SIZE = 1000; // 每批处理1000行
    const useBatchProcessing = totalRows > BATCH_SIZE;
    
    if (progressCallback) {
      progressCallback({
        type: 'sheet-info',
        sheetName: sheetName,
        totalRows: totalRows,
        useBatchProcessing: useBatchProcessing
      });
    }
    
    // 创建列映射：原始列名 -> 原始列索引
    const columnMapping = {};
    originalHeaders.forEach((header, index) => {
      if (header && typeof header === 'string') {
        columnMapping[header.trim()] = index;
      }
    });

    const finalData = [];
    let totalDeletedRows = 0;
    const allDeletionReasons = [];
    
    if (useBatchProcessing) {
      // 分批处理大数据
      for (let i = 0; i < totalRows; i += BATCH_SIZE) {
        const batchEnd = Math.min(i + BATCH_SIZE, totalRows);
        const batchRows = dataRows.slice(i, batchEnd);
        
        // 处理当前批次
        const batchResult = await processBatch(
          batchRows, 
          standardColumns, 
          originalHeaders, 
          columnMapping,
          country,
          userName,
          fileName // 传入文件名
        );
        
        finalData.push(...batchResult.processedData);
        totalDeletedRows += batchResult.deletedRowsCount;
        allDeletionReasons.push(...batchResult.deletionReasons);
        
        // 更新进度
        if (progressCallback) {
          const rowsCompleted = Math.min(batchEnd, totalRows);
          const rowProgress = Math.round((rowsCompleted / totalRows) * 100);
          progressCallback({
            type: 'row-progress',
            sheetName: sheetName,
            rowsCompleted: rowsCompleted,
            totalRows: totalRows,
            progress: rowProgress,
            deletedRows: totalDeletedRows // 添加删除行数统计
          });
        }
        
        // 让出控制权，避免阻塞主线程
        await new Promise(resolve => setTimeout(resolve, 1));
      }
    } else {
      // 小数据量直接处理（也需要电话验证）
      const phoneColumnIndex = findMatchingColumn('電話', originalHeaders);
      const phoneWithCodeColumnIndex = findMatchingColumn('電話(含國碼)', originalHeaders);
      
      const processedData = [];
      let smallDataDeletedRows = 0;
      const smallDataDeletionReasons = [];
      
      for (let rowIndex = 0; rowIndex < dataRows.length; rowIndex++) {
        const row = dataRows[rowIndex];
        let shouldDeleteRow = false;
        let deletionReason = '';
        
        // 检查电话号码格式
        if (phoneColumnIndex !== -1 && row[phoneColumnIndex]) {
          const phoneValidation = validatePhoneFormat(row[phoneColumnIndex], country);
          if (!phoneValidation.valid) {
            shouldDeleteRow = true;
            deletionReason = `电话号码格式不正确: ${phoneValidation.reason}`;
          }
        }
        
        if (!shouldDeleteRow && phoneWithCodeColumnIndex !== -1 && row[phoneWithCodeColumnIndex]) {
          const phoneWithCodeValidation = validatePhoneFormat(row[phoneWithCodeColumnIndex], country);
          if (!phoneWithCodeValidation.valid) {
            shouldDeleteRow = true;
            deletionReason = `国际电话号码格式不正确: ${phoneWithCodeValidation.reason}`;
          }
        }
        
        if (shouldDeleteRow) {
          smallDataDeletedRows++;
          smallDataDeletionReasons.push({
            rowIndex: rowIndex + 1,
            reason: deletionReason,
            phoneData: {
              phone: phoneColumnIndex !== -1 ? row[phoneColumnIndex] : null,
              phoneWithCode: phoneWithCodeColumnIndex !== -1 ? row[phoneWithCodeColumnIndex] : null
            }
          });
          continue;
        }
        
        const processedRow = new Array(standardColumns.length).fill('');
        
        // 处理标准列
        standardColumns.forEach((standardCol, standardIndex) => {
          let value = '';
          
          // 特殊处理固定值列
          if (standardCol === '國家') {
            value = getCountryName(country);
          } else if (standardCol === '技術員') {
            value = userName;
          } else if (standardCol === '數據檔案名') {
            value = fileName; // 使用文件名而不是工作表名
          } else {
            // 查找匹配的原始列
            const matchingColumn = findMatchingColumn(standardCol, originalHeaders);
            if (matchingColumn !== -1 && row[matchingColumn] !== undefined) {
              value = row[matchingColumn];
              
              // 特殊字段处理
              value = processSpecialFields(standardCol, value, row, originalHeaders, columnMapping, country);
            } else {
              // 对于计算型特殊字段，即使没有匹配的原始列，也要尝试处理
              if (standardCol === '英文全名' || standardCol === '中文全名' || standardCol === '名字字數' || standardCol === '是否为本地人' ||
                  standardCol === '電話' || standardCol === '電話(含國碼)' || standardCol === '前六碼') {
                value = processSpecialFields(standardCol, '', row, originalHeaders, columnMapping, country);
              }
            }
          }
          
          processedRow[standardIndex] = value;
        });
        
        processedData.push(processedRow);
      }
      
      totalDeletedRows = smallDataDeletedRows;
      allDeletionReasons.push(...smallDataDeletionReasons);
      
      // 直接使用处理后的数据，不添加额外列
      finalData.push(...processedData);
    }
    
    // 创建最终的数据数组（标题行 + 数据行）
    const finalSheetData = [standardColumns, ...finalData];
    
    const newWorksheet = XLSX.utils.aoa_to_sheet(finalSheetData);
    XLSX.utils.book_append_sheet(standardizedWorkbook, newWorksheet, sheetName);
    
    completedSheets++;
    
    // 清理内存
    finalData.length = 0;
    
    if (progressCallback) {
      progressCallback({
        type: 'sheet-complete',
        sheetName: sheetName,
        completedSheets: completedSheets,
        totalSheets: totalSheets,
        progress: Math.round((completedSheets / totalSheets) * 100),
        deletedRows: totalDeletedRows,
        deletionReasons: allDeletionReasons
      });
    }
    
    console.log(`工作表 ${sheetName} 处理完成，删除了 ${totalDeletedRows} 行不符合电话格式的数据`);
    
    // 收集全局删除统计
    totalDeletedRowsGlobal += totalDeletedRows;
    globalDeletionReasons.push(...allDeletionReasons.map(reason => ({
      ...reason,
      sheetName: sheetName
    })));
  }
  
  console.log(`所有工作表处理完成，总计删除了 ${totalDeletedRowsGlobal} 行不符合电话格式的数据`);
  
  return {
    workbook: standardizedWorkbook,
    deletionStats: {
      totalDeletedRows: totalDeletedRowsGlobal,
      deletionReasons: globalDeletionReasons,
      summary: `共删除 ${totalDeletedRowsGlobal} 行不符合${getCountryName(country)}电话格式的数据`
    }
  };
}

/**
 * 分批处理函数
 * @param {Array} batchRows 批次行数据
 * @param {Array} standardColumns 标准列数组
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @param {string} country 国家代码
 * @param {string} userName 用户名
 * @param {string} fileName 文件名
 * @returns {Object} 处理后的批次数据和统计信息
 */
async function processBatch(batchRows, standardColumns, originalHeaders, columnMapping, country, userName, fileName) {
  const processedData = [];
  let deletedRowsCount = 0;
  const deletionReasons = [];
  
  // 找到电话相关列的索引
  const phoneColumnIndex = findMatchingColumn('電話', originalHeaders);
  const phoneWithCodeColumnIndex = findMatchingColumn('電話(含國碼)', originalHeaders);
  
  for (let rowIndex = 0; rowIndex < batchRows.length; rowIndex++) {
    const row = batchRows[rowIndex];
    let shouldDeleteRow = false;
    let deletionReason = '';
    
    // 检查电话号码格式
    if (phoneColumnIndex !== -1 && row[phoneColumnIndex]) {
      const phoneValidation = validatePhoneFormat(row[phoneColumnIndex], country);
      if (!phoneValidation.valid) {
        shouldDeleteRow = true;
        deletionReason = `电话号码格式不正确: ${phoneValidation.reason}`;
      }
    }
    
    if (!shouldDeleteRow && phoneWithCodeColumnIndex !== -1 && row[phoneWithCodeColumnIndex]) {
      const phoneWithCodeValidation = validatePhoneFormat(row[phoneWithCodeColumnIndex], country);
      if (!phoneWithCodeValidation.valid) {
        shouldDeleteRow = true;
        deletionReason = `国际电话号码格式不正确: ${phoneWithCodeValidation.reason}`;
      }
    }
    
    if (shouldDeleteRow) {
      deletedRowsCount++;
      deletionReasons.push({
        rowIndex: rowIndex + 1, // +1因为从1开始计数
        reason: deletionReason,
        phoneData: {
          phone: phoneColumnIndex !== -1 ? row[phoneColumnIndex] : null,
          phoneWithCode: phoneWithCodeColumnIndex !== -1 ? row[phoneWithCodeColumnIndex] : null
        }
      });
      continue; // 跳过这一行，不处理
    }
    
    // 如果不需要删除，就正常处理这一行
    const processedRow = new Array(standardColumns.length).fill('');
    
    // 处理标准列
    standardColumns.forEach((standardCol, standardIndex) => {
      let value = '';
      
      // 特殊处理固定值列
      if (standardCol === '國家') {
        value = getCountryName(country);
      } else if (standardCol === '技術員') {
        value = userName;
      } else if (standardCol === '數據檔案名') {
        value = fileName; // 使用文件名而不是工作表名
      } else {
        // 查找匹配的原始列
        const matchingColumn = findMatchingColumn(standardCol, originalHeaders);
        if (matchingColumn !== -1 && row[matchingColumn] !== undefined) {
          value = row[matchingColumn];
          
          // 特殊字段处理
          value = processSpecialFields(standardCol, value, row, originalHeaders, columnMapping, country);
        } else {
          // 对于计算型特殊字段，即使没有匹配的原始列，也要尝试处理
          if (standardCol === '英文全名' || standardCol === '中文全名' || standardCol === '名字字數' || standardCol === '是否为本地人' ||
              standardCol === '電話' || standardCol === '電話(含國碼)' || standardCol === '前六碼') {
            value = processSpecialFields(standardCol, '', row, originalHeaders, columnMapping, country);
          }
        }
      }
      
      processedRow[standardIndex] = value;
    });
    
    processedData.push(processedRow);
  }
  
  // 返回处理结果和统计信息
  return {
    processedData: processedData,
    deletedRowsCount: deletedRowsCount,
    deletionReasons: deletionReasons
  };
}

/**
 * 分析文件复杂度
 * @param {Object} workbook Excel工作簿对象
 * @returns {Object} 文件分析结果
 */
function analyzeFileComplexity(workbook) {
  const analysis = {
    totalSheets: 0,
    totalRows: 0,
    totalCells: 0,
    largestSheet: { name: '', rows: 0 },
    estimatedMemoryUsage: 0,
    processingTime: 0
  };
  
  workbook.SheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    const rows = jsonData.length;
    const cols = jsonData[0] ? jsonData[0].length : 0;
    const cells = rows * cols;
    
    analysis.totalSheets++;
    analysis.totalRows += rows;
    analysis.totalCells += cells;
    
    if (rows > analysis.largestSheet.rows) {
      analysis.largestSheet = { name: sheetName, rows: rows };
    }
  });
  
  // 估算内存使用量（每个单元格平均20字节）
  analysis.estimatedMemoryUsage = Math.round(analysis.totalCells * 20 / 1024 / 1024); // MB
  
  // 估算处理时间（每1000行约1秒）
  analysis.processingTime = Math.round(analysis.totalRows / 1000);
  
  return analysis;
}

/**
 * 诊断Excel文件
 * @param {string} filePath 文件路径
 * @returns {Object} 诊断结果
 */
async function diagnoseExcelFile(filePath) {
  try {
    const fs = require('fs');
    
    // 检查文件存在
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        error: '文件不存在',
        details: { path: filePath }
      };
    }
    
    // 获取文件信息
    const stats = fs.statSync(filePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    
    const fileInfo = {
      path: filePath,
      exists: true,
      size: stats.size,
      sizeInMB: fileSizeInMB.toFixed(2),
      lastModified: stats.mtime,
      isFile: stats.isFile(),
      permissions: {
        readable: fs.constants.R_OK,
        writable: fs.constants.W_OK
      }
    };
    
    // 尝试读取文件
    let workbook;
    try {
      workbook = XLSX.readFile(filePath);
    } catch (readError) {
      return {
        success: false,
        error: `无法读取Excel文件: ${readError.message}`,
        fileInfo: fileInfo,
        readError: readError.message
      };
    }
    
    // 分析工作簿结构
    const diagnosis = {
      fileInfo: fileInfo,
      workbook: {
        sheetCount: workbook.SheetNames ? workbook.SheetNames.length : 0,
        sheetNames: workbook.SheetNames || [],
        props: workbook.Props || {}
      },
      sheets: []
    };
    
    let totalDataRows = 0;
    let hasData = false;
    
    // 分析每个工作表
    if (workbook.SheetNames && workbook.SheetNames.length > 0) {
      workbook.SheetNames.forEach((sheetName, index) => {
        try {
          const worksheet = workbook.Sheets[sheetName];
          
          if (!worksheet) {
            diagnosis.sheets.push({
              index: index,
              name: sheetName,
              accessible: false,
              error: '工作表不可访问'
            });
            return;
          }
          
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          const rowCount = jsonData.length;
          const dataRowCount = Math.max(0, rowCount - 1); // 减去标题行
          
          totalDataRows += dataRowCount;
          if (dataRowCount > 0) hasData = true;
          
          diagnosis.sheets.push({
            index: index,
            name: sheetName,
            accessible: true,
            rows: rowCount,
            dataRows: dataRowCount,
            hasData: dataRowCount > 0,
            firstRow: jsonData[0] || [],
            sampleData: jsonData.slice(0, 3) // 前3行数据用于调试
          });
          
        } catch (sheetError) {
          diagnosis.sheets.push({
            index: index,
            name: sheetName,
            accessible: false,
            error: `工作表读取错误: ${sheetError.message}`
          });
        }
      });
    }
    
    // 添加总体信息
    diagnosis.totalDataRows = totalDataRows;
    diagnosis.hasData = hasData;
    diagnosis.analysis = analyzeFileComplexity(workbook);
    
    return {
      success: true,
      hasData: hasData,
      totalDataRows: totalDataRows,
      ...diagnosis
    };
    
  } catch (error) {
    return {
      success: false,
      error: `文件诊断失败: ${error.message}`,
      stack: error.stack
    };
  }
}

/**
 * 读取Excel文件
 * @param {string} filePath 文件路径
 * @returns {Object} Excel工作簿对象
 */
function readExcelFile(filePath) {
  try {
    return XLSX.readFile(filePath);
  } catch (error) {
    throw new Error(`读取Excel文件失败: ${error.message}`);
  }
}

/**
 * 读取CSV文件并转换为Excel工作簿格式
 * @param {string} filePath CSV文件路径
 * @returns {Object} Excel工作簿对象
 */
function readCSVFile(filePath) {
  try {
    // 使用XLSX库直接读取CSV文件
    const workbook = XLSX.readFile(filePath, { type: 'string' });
    
    // 如果读取成功但没有工作表，创建一个默认工作表
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('CSV文件为空或无法解析');
    }
    
    // 重命名工作表为更友好的名称
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // 创建新的工作簿，将CSV数据作为名为"CSV Data"的工作表
    const newWorkbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(newWorkbook, worksheet, 'CSV Data');
    
    return newWorkbook;
  } catch (error) {
    throw new Error(`读取CSV文件失败: ${error.message}`);
  }
}

/**
 * 读取文件（支持Excel和CSV格式）
 * @param {string} filePath 文件路径
 * @returns {Object} Excel工作簿对象
 */
function readFile(filePath) {
  const path = require('path');
  const ext = path.extname(filePath).toLowerCase();
  
  if (ext === '.csv') {
    return readCSVFile(filePath);
  } else if (ext === '.xlsx' || ext === '.xls') {
    return readExcelFile(filePath);
  } else {
    throw new Error(`不支持的文件格式: ${ext}`);
  }
}

/**
 * 写入Excel文件
 * @param {Object} workbook Excel工作簿对象
 * @param {string} filePath 输出文件路径
 */
function writeExcelFile(workbook, filePath) {
  try {
    XLSX.writeFile(workbook, filePath);
  } catch (error) {
    throw new Error(`写入Excel文件失败: ${error.message}`);
  }
}

module.exports = {
  standardizeExcelData,
  processBatch,
  analyzeFileComplexity,
  diagnoseExcelFile,
  readExcelFile,
  readCSVFile,
  readFile,
  writeExcelFile
};