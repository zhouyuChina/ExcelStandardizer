// Excel 拆分工具
// 将大体量的 Excel 文件拆分成多份小文件，避免在单次处理时阻塞

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

/**
 * 默认配置
 */
const DEFAULT_OPTIONS = {
  maxRowsPerFile: 50000,
  includeHeader: true
};

/**
 * 拆分 Excel 文件
 * @param {string} filePath 原始 Excel 文件路径
 * @param {Object} options 拆分参数
 * @param {number} options.maxRowsPerFile 每个拆分文件的数据行上限（不含表头）
 * @param {boolean} options.includeHeader 是否在每个拆分文件中包含表头
 * @param {string} [options.outputDir] 输出目录，默认与原始文件相同
 * @param {Function} [progressCallback] 进度回调
 * @returns {Promise<Object>} 拆分结果摘要
 */
async function splitExcelFile(filePath, options = {}, progressCallback = null) {
  const finalOptions = { ...DEFAULT_OPTIONS, ...options };
  const { maxRowsPerFile, includeHeader } = finalOptions;
  const outputDir = finalOptions.outputDir || path.dirname(filePath);

  if (!fs.existsSync(filePath)) {
    throw new Error(`文件不存在: ${filePath}`);
  }

  if (!Number.isInteger(maxRowsPerFile) || maxRowsPerFile <= 0) {
    throw new Error('maxRowsPerFile 必须是大于 0 的整数');
  }

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const summary = {
    sourceFile: filePath,
    outputDir,
    sheets: []
  };

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const sheetSummary = await splitSingleSheet({
      worksheet,
      sheetName,
      workbookName: path.basename(filePath, path.extname(filePath)),
      outputDir,
      maxRowsPerFile,
      includeHeader,
      progressCallback
    });

    summary.sheets.push(sheetSummary);
  }

  return summary;
}

/**
 * 拆分单个工作表
 * @param {Object} params
 * @param {Object} params.worksheet 工作表对象
 * @param {string} params.sheetName 工作表名称
 * @param {string} params.workbookName 原始工作簿名称
 * @param {string} params.outputDir 输出目录
 * @param {number} params.maxRowsPerFile 每个拆分文件的数据行上限
 * @param {boolean} params.includeHeader 是否包含表头
 * @param {Function} params.progressCallback 进度回调函数
 * @returns {Promise<Object>} 工作表拆分摘要
 */
async function splitSingleSheet({
  worksheet,
  sheetName,
  workbookName,
  outputDir,
  maxRowsPerFile,
  includeHeader,
  progressCallback
}) {
  const sheetResult = {
    sheetName,
    totalRows: 0,
    totalChunks: 0,
    chunks: []
  };

  if (!worksheet || !worksheet['!ref']) {
    return sheetResult;
  }

  const range = XLSX.utils.decode_range(worksheet['!ref']);
  const headerRowIndex = range.s.r;
  const headerRow = includeHeader ? extractRowValues(worksheet, headerRowIndex, range) : [];

  let currentChunkRows = [];
  let chunkIndex = 0;
  let dataRowCount = 0;
  const totalRowsEstimate = range.e.r - headerRowIndex; // 估算行数，用于进度条

  const totalChunksEstimate = Math.max(
    1,
    Math.ceil(totalRowsEstimate / maxRowsPerFile)
  );
  const paddingWidth = Math.max(2, String(totalChunksEstimate).length);

  for (let rowIndex = headerRowIndex + (includeHeader ? 1 : 0); rowIndex <= range.e.r; rowIndex++) {
    const rowValues = extractRowValues(worksheet, rowIndex, range);
    if (isRowEmpty(rowValues)) {
      continue;
    }

    currentChunkRows.push(rowValues);
    dataRowCount++;

    if (
      currentChunkRows.length >= maxRowsPerFile ||
      rowIndex === range.e.r
    ) {
      chunkIndex++;
      const chunkInfo = await writeChunkToFile({
        rows: currentChunkRows,
        headerRow,
        includeHeader,
        sheetName,
        workbookName,
        chunkIndex,
        paddingWidth,
        outputDir
      });

      sheetResult.chunks.push(chunkInfo);
      sheetResult.totalChunks = chunkIndex;

      if (progressCallback) {
        progressCallback({
          type: 'split-progress',
          sheetName,
          chunkIndex,
          totalChunks: totalChunksEstimate,
          rowsProcessed: dataRowCount,
          totalRows: totalRowsEstimate
        });
      }

      currentChunkRows = [];

      // 让出事件循环，避免长时间阻塞
      await new Promise(resolve => setImmediate(resolve));
    }
  }

  sheetResult.totalRows = dataRowCount;
  return sheetResult;
}

/**
 * 写出分块文件
 * @param {Object} params
 * @returns {Promise<Object>}
 */
async function writeChunkToFile({
  rows,
  headerRow,
  includeHeader,
  sheetName,
  workbookName,
  chunkIndex,
  paddingWidth,
  outputDir
}) {
  const chunkWorkbook = XLSX.utils.book_new();
  const safeSheetName = sanitizeSheetName(sheetName);

  const sheetData = includeHeader ? [headerRow, ...rows] : rows;
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

  XLSX.utils.book_append_sheet(
    chunkWorkbook,
    worksheet,
    // Sheet 名称长度最大 31
    safeSheetName.slice(0, 31)
  );

  const fileName = `${sanitizeFileName(workbookName)}_${sanitizeFileName(sheetName)}_part${String(chunkIndex).padStart(paddingWidth, '0')}.xlsx`;
  const outputPath = path.join(outputDir, fileName);

  XLSX.writeFile(chunkWorkbook, outputPath, { bookType: 'xlsx' });

  return {
    chunkIndex,
    rowCount: rows.length,
    path: outputPath
  };
}

/**
 * 提取指定行的所有单元格值
 * @param {Object} worksheet 工作表
 * @param {number} rowIndex 行索引（0-based）
 * @param {Object} range 工作表范围
 * @returns {Array<any>} 单行值数组
 */
function extractRowValues(worksheet, rowIndex, range) {
  const rowValues = [];
  for (let colIndex = range.s.c; colIndex <= range.e.c; colIndex++) {
    const cellAddress = XLSX.utils.encode_cell({ r: rowIndex, c: colIndex });
    const cell = worksheet[cellAddress];

    if (!cell) {
      rowValues.push('');
      continue;
    }

    // 优先使用原始值，保持数据类型
    if (cell.t === 'n' || cell.t === 'd') {
      rowValues.push(cell.v);
    } else if (cell.t === 'b') {
      rowValues.push(Boolean(cell.v));
    } else if (cell.t === 'e') {
      rowValues.push(cell.w || '');
    } else {
      rowValues.push(cell.v !== undefined ? cell.v : (cell.w || ''));
    }
  }
  return rowValues;
}

/**
 * 判断整行是否为空
 * @param {Array<any>} rowValues 行数据
 * @returns {boolean}
 */
function isRowEmpty(rowValues = []) {
  return rowValues.every(value => {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string' && value.trim() === '') return true;
    return false;
  });
}

/**
 * 替换非法字符，生成合法的文件名片段
 * @param {string} name 原始名称
 * @returns {string}
 */
function sanitizeFileName(name = '') {
  return name
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100) || 'sheet';
}

/**
 * Sheet 名称清理
 * @param {string} name 原始 Sheet 名称
 * @returns {string}
 */
function sanitizeSheetName(name = '') {
  return name.replace(/[:\\/?*\[\]]/g, '_');
}

module.exports = {
  splitExcelFile
};

