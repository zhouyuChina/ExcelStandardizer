// 数据字段处理工具类
// 负责处理Excel中各种字段的标准化和转换

const { convertPinyinToTraditionalChinese } = require('./pinyinConverter');

/**
 * 获取国家名称
 * @param {string} code 国家代码
 * @returns {string} 国家名称
 */
function getCountryName(code) {
  const countries = {
    'US': '美国',
    'CA': '加拿大',
    'UK': '英国',
    'MY': '马来西亚',
    'HK': '香港',
    'AU': '澳大利亚',
    'JP': '日本'
  };
  return countries[code] || code;
}

/**
 * 查找匹配的列（支持模糊匹配）
 * @param {string} targetColumn 目标列名
 * @param {Array} headers 表头数组
 * @returns {number} 匹配的列索引，未找到返回-1
 */
function findMatchingColumn(targetColumn, headers) {
  // 首先尝试精确匹配
  for (let i = 0; i < headers.length; i++) {
    if (headers[i] && typeof headers[i] === 'string' && headers[i].trim() === targetColumn) {
      return i;
    }
  }
  
  // 定义列名映射规则
  const columnMappings = {
    '英文全名': ['英文全名', '英文姓名', 'English Name', 'Full Name', 'Name', 'english name', 'full name', 'name', 'First Name', 'Last Name', 'FirstName', 'LastName'],
    '中文全名': ['中文全名', '中文姓名', '姓名', '中文名', 'Chinese Name', 'chinese name'],
    '電話': ['電話', '电话', '手機', '手机', 'Phone', 'Mobile', 'phone', 'mobile', 'Tel', 'tel'],
    '電話(含國碼)': ['電話(含國碼)', '电话(含国码)', '國際電話', '国际电话', 'International Phone', 'Phone with Country Code'],
    '電子信箱': ['電子信箱', '电子信箱', '郵箱', '邮箱', 'Email', 'E-mail', 'email', 'e-mail'],
    '地址': ['地址', 'Address', 'address'],
    '城市': ['城市', 'City', 'city'],
    '地區(州)': ['地區(州)', '地区(州)', '州', '省', 'State', 'Province', 'state', 'province'],
    '手動地區(州)': ['手動地區(州)', '手动地区(州)', '手動地區', '手动地区'],
    '郵遞區號': ['郵遞區號', '邮递区号', '郵編', '邮编', 'Postal Code', 'ZIP Code', 'postal code', 'zip code'],
    '出生日期': ['出生日期', '生日', 'Birth Date', 'Date of Birth', 'birthday', 'birth date', 'date of birth'],
    '年紀': ['年紀', '年龄', '歲數', '岁数', 'Age', 'age'],
    '性別': ['性別', '性别', 'Gender', 'Sex', 'gender', 'sex'],
    '身分證': ['身分證', '身份证', 'ID', 'id', 'ID Card', 'Identity Card', 'id card', 'identity card'],
    '護照號': ['護照號', '护照号', 'Passport', 'passport', 'Passport Number', 'passport number'],
    '護照生效日期': ['護照生效日期', '护照生效日期'],
    '護照有效日期': ['護照有效日期', '护照有效日期'],
    '國籍': ['國籍', '国籍', 'Nationality', 'nationality', 'Country', 'country'],
    '緊急聯絡人': ['緊急聯絡人', '紧急联络人'],
    '職業': ['職業', '职业', 'Occupation', 'Job', 'occupation', 'job', 'Work', 'work'],
    '就業狀態': ['就業狀態', '就业状态', 'Employment Status', 'employment status', 'Job Status', 'job status'],
    '學歷': ['學歷', '学历', 'Education', 'education', 'Degree', 'degree'],
    '種族': ['種族', '种族', 'Race', 'race', 'Ethnicity', 'ethnicity'],
    '信用評分': ['信用評分', '信用评分']
  };
  
  // 精确匹配：只进行完全匹配，不使用模糊匹配
  const mappings = columnMappings[targetColumn] || [targetColumn];
  
  // 添加调试信息
  if (targetColumn === '英文全名') {
    console.log(`正在匹配英文全名列，原始表头:`, headers);
    console.log(`映射规则:`, mappings);
  }
  
  for (let i = 0; i < headers.length; i++) {
    if (headers[i] && typeof headers[i] === 'string') {
      const header = headers[i].trim();
      for (const mapping of mappings) {
        // 只进行精确匹配（不区分大小写）
        if (header.toLowerCase() === mapping.toLowerCase()) {
          if (targetColumn === '英文全名') {
            console.log(`英文全名匹配成功: "${header}" -> 列索引 ${i}`);
          }
          return i;
        }
      }
    }
  }
  
  if (targetColumn === '英文全名') {
    console.log(`英文全名匹配失败，未找到匹配的列`);
  }
  
  return -1;
}

/**
 * 处理特殊字段
 * @param {string} columnName 列名
 * @param {any} value 原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {any} 处理后的值
 */
function processSpecialFields(columnName, value, row, originalHeaders, columnMapping) {
  if (!value || value === '') return value;
  
  try {
    switch (columnName) {
      case '英文全名':
        return processEnglishName(value, row, originalHeaders, columnMapping);
      case '中文全名':
        return processChineseName(value, row, originalHeaders, columnMapping);
      case '名字字數':
        return calculateChineseCharCount(value, row, originalHeaders, columnMapping);
      case '是否为本地人':
        return determineLocalStatus(value, row, originalHeaders, columnMapping);
      case '電話':
        return processPhoneNumber(value, false);
      case '電話(含國碼)':
        return processPhoneNumber(value, true);
      case '前六碼':
        return getPhonePrefix(value);
      default:
        return value;
    }
  } catch (error) {
    console.warn(`处理字段 ${columnName} 时出错:`, error);
    return value;
  }
}

/**
 * 处理英文全名（组合First Name和Last Name，支持拼音识别和繁体字转换）
 * @param {string} value 原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {string} 处理后的英文全名
 */
function processEnglishName(value, row, originalHeaders, columnMapping) {
  console.log('处理英文全名，原始值:', value);
  console.log('原始表头:', originalHeaders);
  
  // 如果已经有完整的英文名，先检查是否为拼音
  if (value && typeof value === 'string' && value.trim() && value.trim().includes(' ')) {
    const fullName = value.trim();
    console.log('使用现有英文全名:', fullName);
    // 检查是否为拼音并转换为繁体字
    const traditionalChinese = convertPinyinToTraditionalChinese(fullName);
    if (traditionalChinese) {
      // 存储识别结果
      if (row._pinyinDetected) {
        row._pinyinDetected[fullName] = traditionalChinese;
      } else {
        row._pinyinDetected = { [fullName]: traditionalChinese };
      }
    }
    return fullName;
  }
  
  // 尝试查找并组合First Name和Last Name
  console.log('尝试查找First Name和Last Name列');
  
  // 更精确的First Name匹配
  const firstNameIndex = originalHeaders.findIndex(h => {
    if (!h || typeof h !== 'string') return false;
    const header = h.toLowerCase().trim();
    return header === 'first name' || 
           header === 'firstname' || 
           header === 'first' ||
           header.includes('first name') ||
           header === '名' ||
           header.includes('名');
  });
  
  // 更精确的Last Name匹配
  const lastNameIndex = originalHeaders.findIndex(h => {
    if (!h || typeof h !== 'string') return false;
    const header = h.toLowerCase().trim();
    return header === 'last name' || 
           header === 'lastname' || 
           header === 'last' ||
           header.includes('last name') ||
           header === '姓' ||
           header.includes('姓');
  });
  
  console.log('First Name列索引:', firstNameIndex, firstNameIndex >= 0 ? originalHeaders[firstNameIndex] : 'not found');
  console.log('Last Name列索引:', lastNameIndex, lastNameIndex >= 0 ? originalHeaders[lastNameIndex] : 'not found');
  
  let firstName = '';
  let lastName = '';
  
  if (firstNameIndex !== -1 && row[firstNameIndex] !== undefined && row[firstNameIndex] !== null) {
    firstName = String(row[firstNameIndex]).trim();
    console.log('找到First Name:', firstName);
  }
  if (lastNameIndex !== -1 && row[lastNameIndex] !== undefined && row[lastNameIndex] !== null) {
    lastName = String(row[lastNameIndex]).trim();
    console.log('找到Last Name:', lastName);
  }
  
  if (firstName && lastName) {
    const fullName = `${firstName} ${lastName}`;
    console.log('组合英文全名:', fullName);
    
    // 检查组合后的姓名是否为拼音
    const traditionalChinese = convertPinyinToTraditionalChinese(fullName);
    if (traditionalChinese) {
      console.log('识别为拼音，转换为:', traditionalChinese);
      // 存储识别结果
      if (row._pinyinDetected) {
        row._pinyinDetected[fullName] = traditionalChinese;
      } else {
        row._pinyinDetected = { [fullName]: traditionalChinese };
      }
    }
    return fullName;
  } else if (firstName) {
    console.log('只有First Name:', firstName);
    return firstName;
  } else if (lastName) {
    console.log('只有Last Name:', lastName);
    return lastName;
  }
  
  console.log('未找到姓名信息，返回原始值:', value || '');
  return value || '';
}

/**
 * 处理中文全名（确保是繁体字，支持从拼音识别结果获取）
 * @param {string} value 原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {string} 处理后的中文全名
 */
function processChineseName(value, row, originalHeaders, columnMapping) {
  // 首先检查是否有拼音识别结果
  if (row && row._pinyinDetected) {
    // 查找英文全名列的值
    const englishNameIndex = originalHeaders.findIndex(h => 
      h && typeof h === 'string' && 
      (h.includes('英文全名') || h.toLowerCase().includes('english name') || h.toLowerCase().includes('full name'))
    );
    
    if (englishNameIndex !== -1 && row[englishNameIndex]) {
      const englishName = String(row[englishNameIndex]).trim();
      const traditionalChinese = row._pinyinDetected[englishName];
      if (traditionalChinese) {
        console.log(`拼音识别: ${englishName} -> ${traditionalChinese}`);
        return traditionalChinese;
      }
    }
    
    // 如果没有找到英文全名列，尝试从存储的结果中获取
    const pinyinResults = Object.values(row._pinyinDetected);
    if (pinyinResults.length > 0) {
      return pinyinResults[0]; // 返回第一个识别结果
    }
  }
  
  // 如果没有拼音识别结果，处理现有的中文名值
  if (!value || typeof value !== 'string') return '';
  
  const trimmedValue = value.trim();
  // 简单的中文字符检测
  const chineseRegex = /[\u4e00-\u9fff]/;
  if (chineseRegex.test(trimmedValue)) {
    return trimmedValue;
  }
  
  return '';
}

/**
 * 计算中文名字字数
 * @param {string} value 原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {number} 中文字符数
 */
function calculateChineseCharCount(value, row, originalHeaders, columnMapping) {
  // 首先尝试从中文全名列获取
  const chineseNameIndex = originalHeaders.findIndex(h => 
    h && typeof h === 'string' && 
    (h.includes('中文') || h.includes('Chinese'))
  );
  
  let chineseName = '';
  if (chineseNameIndex !== -1 && row[chineseNameIndex]) {
    chineseName = String(row[chineseNameIndex]).trim();
  } else if (value && typeof value === 'string') {
    chineseName = value.trim();
  }
  
  if (chineseName) {
    const chineseRegex = /[\u4e00-\u9fff]/g;
    const matches = chineseName.match(chineseRegex);
    return matches ? matches.length : 0;
  }
  
  return 0;
}

/**
 * 判断是否为本地人（有中文繁体字且字数三字以下的不是本地人）
 * @param {string} value 原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {string} '是'、'否' 或空字符串
 */
function determineLocalStatus(value, row, originalHeaders, columnMapping) {
  const chineseNameIndex = originalHeaders.findIndex(h => 
    h && typeof h === 'string' && 
    (h.includes('中文') || h.includes('Chinese'))
  );
  
  let chineseName = '';
  if (chineseNameIndex !== -1 && row[chineseNameIndex]) {
    chineseName = String(row[chineseNameIndex]).trim();
  }
  
  if (chineseName) {
    const chineseRegex = /[\u4e00-\u9fff]/g;
    const matches = chineseName.match(chineseRegex);
    const charCount = matches ? matches.length : 0;
    
    if (charCount > 0 && charCount <= 3) {
      return '否';
    } else if (charCount > 3) {
      return '是';
    }
  }
  
  return '';
}

/**
 * 处理电话号码
 * @param {string} value 原始电话号码
 * @param {boolean} includeCountryCode 是否包含国家代码
 * @returns {string} 处理后的电话号码
 */
function processPhoneNumber(value, includeCountryCode) {
  if (!value || typeof value !== 'string') return '';
  
  let phone = value.trim().replace(/[^0-9+\-\s()]/g, '');
  
  if (includeCountryCode) {
    // 如果需要包含国码，保持原样或添加默认国码
    if (!phone.startsWith('+')) {
      // 这里可以根据具体需求添加默认国码
      return phone;
    }
    return phone;
  } else {
    // 去掉国码
    phone = phone.replace(/^\+\d{1,4}[-\s]?/, '');
    phone = phone.replace(/[^0-9]/g, '');
    return phone;
  }
}

/**
 * 获取电话前六码（不包含国码）
 * @param {string} value 原始电话号码
 * @returns {string} 电话号码前六位
 */
function getPhonePrefix(value) {
  if (!value || typeof value !== 'string') return '';
  
  let phone = value.trim().replace(/[^0-9]/g, '');
  // 移除可能的国码
  if (phone.length > 10) {
    phone = phone.substring(phone.length - 10); // 假设本地号码最多10位
  }
  
  return phone.substring(0, 6);
}

module.exports = {
  getCountryName,
  findMatchingColumn,
  processSpecialFields,
  processEnglishName,
  processChineseName,
  calculateChineseCharCount,
  determineLocalStatus,
  processPhoneNumber,
  getPhonePrefix
};