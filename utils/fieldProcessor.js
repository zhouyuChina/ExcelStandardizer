// 数据字段处理工具类
// 负责处理Excel中各种字段的标准化和转换

const {
  convertPinyinToTraditionalChinese,
  convertPinyinToChinese,
  extractSurnameFromMixedName,
  splitContinuousPinyin
} = require('./pinyinConverter');
const { convertEnglishNameToChinese } = require('./englishNameConverter');
const { parsePhoneNumber, isValidPhoneNumber, getCountries, getCountryCallingCode } = require('libphonenumber-js');

/**
 * 将我们的国家代码映射到 libphonenumber-js 的 ISO 国家代码
 * @param {string} ourCountryCode 我们使用的国家代码
 * @returns {string} libphonenumber-js 的 ISO 国家代码
 */
function mapToISOCountryCode(ourCountryCode) {
  const countryMapping = {
    'US': 'US',
    'CA': 'CA', 
    'UK': 'GB', // 英国在 ISO 中是 GB
    'MY': 'MY',
    'HK': 'HK',
    'AU': 'AU',
    'JP': 'JP'
  };
  return countryMapping[ourCountryCode] || ourCountryCode;
}

/**
 * 使用 libphonenumber-js 验证电话号码格式
 * @param {string} phoneNumber 电话号码
 * @param {string} countryCode 国家代码
 * @returns {Object} 验证结果
 */
function validatePhoneFormat(phoneNumber, countryCode) {
  // 检查空值和无效类型
  if (phoneNumber === null || phoneNumber === undefined || phoneNumber === '') {
    return { valid: false, reason: '电话号码为空' };
  }
  
  // 支持数字和字符串类型
  let phoneStr;
  if (typeof phoneNumber === 'number') {
    phoneStr = phoneNumber.toString();
  } else if (typeof phoneNumber === 'string') {
    phoneStr = phoneNumber;
  } else {
    return { valid: false, reason: '电话号码类型无效' };
  }
  
  try {
    // 清理电话号码
    const cleanPhone = phoneStr.trim();
    
    // 直接使用 libphonenumber-js 验证电话号码
    // 如果电话号码包含国家码，不需要指定默认国家
    // 如果不包含国家码，使用 ISO 国家码作为默认值
    const isoCountryCode = mapToISOCountryCode(countryCode);
    const isValid = isValidPhoneNumber(cleanPhone, cleanPhone.startsWith('+') ? undefined : isoCountryCode);
    
    if (!isValid) {
      return {
        valid: false,
        reason: '电话号码格式无效',
        hasCountryCode: cleanPhone.startsWith('+'),
        cleanedPhone: cleanPhone,
        originalValue: phoneNumber,
        originalType: typeof phoneNumber
      };
    }
    
    // 解析电话号码获取详细信息
    const parsedPhone = parsePhoneNumber(cleanPhone, cleanPhone.startsWith('+') ? undefined : isoCountryCode);
    
    return {
      valid: true,
      reason: `格式正确${cleanPhone.startsWith('+') ? '（国际格式）' : '（本地格式）'}`,
      hasCountryCode: cleanPhone.startsWith('+'),
      cleanedPhone: cleanPhone,
      phoneType: parsedPhone ? parsedPhone.getType() : null,
      nationalNumber: parsedPhone ? parsedPhone.nationalNumber : null,
      countryCallingCode: parsedPhone ? parsedPhone.countryCallingCode : null,
      country: parsedPhone ? parsedPhone.country : null,
      originalValue: phoneNumber,
      originalType: typeof phoneNumber
    };
    
  } catch (error) {
    return {
      valid: false,
      reason: `电话号码解析错误: ${error.message}`,
      hasCountryCode: phoneStr.trim().startsWith('+'),
      cleanedPhone: phoneStr.trim(),
      originalValue: phoneNumber,
      originalType: typeof phoneNumber
    };
  }
}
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
    '英文全名': ['英文全名', '英文姓名', 'English Name', 'Full Name', 'Name', 'english name', 'full name', 'name', 'First Name', 'Last Name', 'FirstName', 'LastName', '姓名'],
    '中文全名': ['中文全名', '中文姓名', '姓名', '中文名', 'Chinese Name', 'chinese name', '姓+名'],
    '名字字數': ['名字字數', '名字字数', '字数', '字數', 'Name Length', 'name length', 'Character Count', 'character count'],
    '是否为本地人': ['是否为本地人', '是否為本地人', '本地人', '是否本地', 'Local', 'local', 'Is Local', 'is local'],
    '電話': ['電話', '电话', '手機', '手机', 'Phone', 'Mobile', 'phone', 'mobile', 'Tel', 'tel', 'Telephone', 'telephone', 'Phone Number', 'phone number', 'Mobile Number', 'mobile number', '手机号', '手機號', '电话号码', '電話號碼'],
    '電話(含國碼)': ['電話(含國碼)', '电话(含国码)', '國際電話', '国际电话', 'International Phone', 'Phone with Country Code', 'international phone', 'phone with country code', 'Full Phone', 'full phone', 'Complete Phone', 'complete phone'],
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
  
  for (let i = 0; i < headers.length; i++) {
    if (headers[i] && typeof headers[i] === 'string') {
      const header = headers[i].trim();
      for (const mapping of mappings) {
        // 只进行精确匹配（不区分大小写）
        if (header.toLowerCase() === mapping.toLowerCase()) {
          return i;
        }
      }
    }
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
 * @param {string} countryCode 国家代码（用于电话号码处理）
 * @returns {any} 处理后的值
 */
function processSpecialFields(columnName, value, row, originalHeaders, columnMapping, countryCode = 'US') {
  try {

    switch (columnName) {
      case '英文全名':
        return processEnglishName(value, row, originalHeaders, columnMapping);
      case '中文全名': {
        const result = processChineseName(value, row, originalHeaders, columnMapping);
        return result;
      }
      case '名字字數':
        return calculateChineseCharCount(value, row, originalHeaders, columnMapping);
      case '是否为本地人':
        return determineLocalStatus(value, row, originalHeaders, columnMapping);
      case '電話':
      case '電話(含國碼)':
      case '前六碼':
        return processPhoneFields(columnName, value, row, originalHeaders, countryCode);
      default:
        // 对于非特殊字段，如果值为空就直接返回
        if (!value || value === '') {
          return value;
        }
        return value;
    }
  } catch (error) {
    console.warn(`处理字段 ${columnName} 时出错:`, error);
    return value;
  }
}

/**
 * 智能处理电话号码相关字段（新增）
 * @param {string} targetColumn 目标列名
 * @param {any} currentValue 当前列的原始值
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {string} countryCode 国家代码
 * @returns {string} 处理后的电话号码数据
 */
function processPhoneFields(targetColumn, currentValue, row, originalHeaders, countryCode) {
  // 查找原始表中的电话号码相关列
  const phoneColumnIndex = findMatchingColumn('電話', originalHeaders);
  const phoneWithCodeColumnIndex = findMatchingColumn('電話(含國碼)', originalHeaders);
  
  // 获取原始电话号码数据
  let originalPhone = null;
  let originalPhoneWithCode = null;
  
  if (phoneColumnIndex !== -1 && row[phoneColumnIndex]) {
    originalPhone = row[phoneColumnIndex];
  }
  if (phoneWithCodeColumnIndex !== -1 && row[phoneWithCodeColumnIndex]) {
    originalPhoneWithCode = row[phoneWithCodeColumnIndex];
  }
  
  // 优先使用当前列的值，如果为空则从其他列获取
  let sourcePhone = currentValue || originalPhone || originalPhoneWithCode;
  
  if (!sourcePhone) {
    return '';
  }
  
  try {
    // 使用 libphonenumber-js 解析电话号码
    const isoCountryCode = mapToISOCountryCode(countryCode);
    
    // 将数字类型转换为字符串
    let phoneStr;
    if (typeof sourcePhone === 'number') {
      phoneStr = sourcePhone.toString();
    } else {
      phoneStr = sourcePhone.toString().trim();
    }
    
    // 解析电话号码
    const parsedPhone = parsePhoneNumber(phoneStr, phoneStr.startsWith('+') ? undefined : isoCountryCode);
    
    if (!parsedPhone || !parsedPhone.isValid()) {
      return '';
    }
    
    // 获取本地号码（不包含国码）
    const nationalNumber = parsedPhone.nationalNumber;
    // 获取国际格式（包含国码）
    const internationalFormat = parsedPhone.formatInternational();
    
    // 根据目标列返回相应数据
    switch (targetColumn) {
      case '電話':
        // 不带国码的本地电话号码
        return nationalNumber;
        
      case '電話(含國碼)':
        // 国际格式（带国码）
        return internationalFormat;
        
      case '前六碼':
        // 本地号码前6位 + 4个0
        const nationalStr = nationalNumber.toString();
        const prefix = nationalStr.substring(0, 6);
        return prefix.padEnd(10, '0'); // 前6位 + 4个0，总长10位
        
      default:
        return '';
    }
    
  } catch (error) {
    console.warn(`处理电话号码字段 ${targetColumn} 时出错:`, error);
    return '';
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
  // 如果已经有完整的英文名，先检查是否为拼音
  if (value && typeof value === 'string' && value.trim() && value.trim().includes(' ')) {
    const fullName = value.trim();
    // 检查是否为拼音并转换为繁体字
    const traditionalChinese = convertPinyinToTraditionalChinese(fullName);
    if (traditionalChinese) {
      if (row._pinyinDetected) {
        row._pinyinDetected[fullName] = traditionalChinese;
      } else {
        row._pinyinDetected = { [fullName]: traditionalChinese };
      }
    }

    const englishTransliterated = convertEnglishNameToChinese(fullName);
    if (englishTransliterated) {
      if (row._englishDetected) {
        row._englishDetected[fullName] = englishTransliterated;
      } else {
        row._englishDetected = { [fullName]: englishTransliterated };
      }
    }
    return fullName;
  }
  
  // 尝试查找并组合First Name和Last Name
  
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
  
  let firstName = '';
  let lastName = '';
  
  if (firstNameIndex !== -1 && row[firstNameIndex] !== undefined && row[firstNameIndex] !== null) {
    firstName = String(row[firstNameIndex]).trim();
  }
  if (lastNameIndex !== -1 && row[lastNameIndex] !== undefined && row[lastNameIndex] !== null) {
    lastName = String(row[lastNameIndex]).trim();
  }
  
  if (firstName && lastName) {
    const fullName = `${firstName} ${lastName}`;
    
    // 检查组合后的姓名是否为拼音
    const traditionalChinese = convertPinyinToTraditionalChinese(fullName);
    if (traditionalChinese) {
      if (row._pinyinDetected) {
        row._pinyinDetected[fullName] = traditionalChinese;
      } else {
        row._pinyinDetected = { [fullName]: traditionalChinese };
      }
    }

    const englishTransliterated = convertEnglishNameToChinese(fullName);
    if (englishTransliterated) {
      if (row._englishDetected) {
        row._englishDetected[fullName] = englishTransliterated;
      } else {
        row._englishDetected = { [fullName]: englishTransliterated };
      }
    }
    return fullName;
  } else if (firstName) {
    return firstName;
  } else if (lastName) {
    return lastName;
  }
  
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

  // 方案1：优先从FirstName和LastName获取数据
  let firstName = '';
  let lastName = '';

  // 在原始表头中查找FirstName
  const firstNameIndex = originalHeaders.findIndex(h => {
    if (!h || typeof h !== 'string') return false;
    const header = h.toLowerCase().trim();
    return header === 'firstname' ||
           header === 'first name' ||
           header === 'first' ||
           header === '名字' ||
           header === '名' ||
           header === 'name';
  });

  // 在原始表头中查找LastName
  const lastNameIndex = originalHeaders.findIndex(h => {
    if (!h || typeof h !== 'string') return false;
    const header = h.toLowerCase().trim();
    return header === 'lastname' ||
           header === 'last name' ||
           header === 'last' ||
           header === '姓氏' ||
           header === '姓' ||
           header === 'surname';
  });


  // 从原始行数据中获取FirstName和LastName
  if (firstNameIndex !== -1 && row[firstNameIndex]) {
    firstName = String(row[firstNameIndex]).trim();
  }
  if (lastNameIndex !== -1 && row[lastNameIndex]) {
    lastName = String(row[lastNameIndex]).trim();
  }


  // 如果找到了firstName或lastName，使用原来的逻辑
  if (firstName || lastName) {
    const result = processNameFromFirstLastName(firstName, lastName);
    return result;
  }

  // 方案2：当FirstName和LastName不存在时，查找其他可能包含拼音的列
  const result = searchForPinyinInOtherColumns(row, originalHeaders);
  if (result) {
    return result;
  }

  return '';
}

/**
 * 从FirstName和LastName处理中文名
 * @param {string} firstName First Name列的值
 * @param {string} lastName Last Name列的值
 * @returns {string} 中文全名
 */
function processNameFromFirstLastName(firstName, lastName) {

  if (!firstName && !lastName) {
    return '';
  }

  // 简化逻辑：直接转换两个字段，不管谁是姓谁是名
  let convertedFirstName = '';
  let convertedLastName = '';

  // 转换 firstName
  if (firstName) {
    convertedFirstName = convertNamePart(firstName, 'firstName');
  }

  // 转换 lastName
  if (lastName) {
    convertedLastName = convertNamePart(lastName, 'lastName');
  }

  // 组合结果：优先使用智能检测的顺序
  const firstNameIsSurname = firstName && convertPinyinToChinese(firstName.toLowerCase().trim(), true).length > 0;
  const lastNameIsSurname = lastName && convertPinyinToChinese(lastName.toLowerCase().trim(), true).length > 0;

  let finalName = '';

  if (firstNameIsSurname && !lastNameIsSurname) {
    // firstName 是姓，lastName 是名 (中式)
    finalName = convertedFirstName + convertedLastName;
  } else if (!firstNameIsSurname && lastNameIsSurname) {
    // lastName 是姓，firstName 是名 (英式)
    finalName = convertedLastName + convertedFirstName;
  } else {
    // 无法判断或两个都是姓，默认按 firstName + lastName 顺序
    finalName = convertedFirstName + convertedLastName;
  }

  if (finalName) {
    return finalName;
  }

  return '';
}

/**
 * 转换单个名字部分（firstName 或 lastName）
 * @param {string} namePart 名字部分
 * @param {string} fieldName 字段名（用于日志）
 * @returns {string} 转换后的中文
 */
function convertNamePart(namePart, fieldName = 'name') {
  if (!namePart || !namePart.trim()) {
    return '';
  }

  const cleanName = namePart.trim();

  // 1. 先尝试智能拆分连写拼音
  let parts = cleanName.split(/\s+/);

  if (parts.length === 1 && parts[0].length > 2) {
    const autoSplit = splitContinuousPinyin(parts[0]);
    if (autoSplit.length > 1) {
      parts = autoSplit;
    }
  }

  // 2. 逐个转换每个音节
  let converted = [];
  for (const part of parts) {
    // 先尝试作为姓氏转换
    let options = convertPinyinToChinese(part, true);
    if (!options || options.length === 0) {
      // 再尝试作为名字转换
      options = convertPinyinToChinese(part, false);
    }

    if (options && options.length > 0) {
      converted.push(options[0]);
    } else {
      // 转换失败，尝试英文音译
      const english = convertEnglishNameToChinese(part);
      if (english) {
        converted.push(english.replace(/·/g, ''));
      }
    }
  }

  const result = converted.join('');
  return result;
}


/**
 * 在其他列中搜索可能包含拼音的数据
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @returns {string} 转换后的中文全名
 */
function searchForPinyinInOtherColumns(row, originalHeaders) {
  // 使用现有的列映射规则来查找可能包含姓名拼音的列
  const nameRelatedMappings = [
    '英文全名',  // 包含: 'English Name', 'Full Name', 'Name', 'english name' 等
    '中文全名',  // 包含: '中文姓名', '姓名', '中文名', 'Chinese Name' 等
  ];
  
  // 按优先级查找包含拼音的列
  for (const mappingKey of nameRelatedMappings) {
    const columnIndex = findMatchingColumn(mappingKey, originalHeaders);
    
    if (columnIndex !== -1 && row[columnIndex]) {
      const cellValue = String(row[columnIndex]).trim();
      
      if (cellValue) {
        // 尝试将该列的内容作为拼音转换
        const chineseResult = attemptPinyinConversion(cellValue);
        if (chineseResult) {
          return chineseResult;
        }
      }
    }
  }
  
  // 如果按映射规则没找到，尝试检查所有列的内容
  return searchAllColumnsForPinyin(row, originalHeaders);
}

/**
 * 尝试将文本作为拼音进行转换
 * @param {string} text 待转换的文本
 * @returns {string|null} 转换结果或null
 */
function attemptPinyinConversion(text) {
  if (!text || typeof text !== 'string') return null;
  
  const cleanText = text.trim();
  
  // 方案1：尝试作为完整拼音转换
  const fullResult = convertPinyinToTraditionalChinese(cleanText);
  if (fullResult) {
    return fullResult;
  }

  const englishResult = convertEnglishNameToChinese(cleanText);
  if (englishResult) {
    return englishResult;
  }
  
  // 方案2：尝试分词处理（用空格、逗号、分号等分隔）
  const separators = [' ', ',', ';', '，', '；', '-', '_'];
  for (const separator of separators) {
    if (cleanText.includes(separator)) {
      const parts = cleanText.split(separator).filter(part => part.trim());
      
      if (parts.length >= 2) {
        // 假设第一个是姓，其余是名
        const surname = parts[0].trim();
        const givenNames = parts.slice(1).join(' ').trim();
        
        const fullName = `${surname} ${givenNames}`;
        const result = convertPinyinToTraditionalChinese(fullName);
        if (result) {
          return result;
        }

        const englishCombined = convertEnglishNameToChinese(fullName);
        if (englishCombined) {
          return englishCombined;
        }
      }
    }
  }
  
  // 方案3：尝试提取姓氏（对于单个词的情况）
  const mixedResult = extractSurnameFromMixedName(cleanText, '');
  if (mixedResult) {
    return mixedResult;
  }
  
  return null;
}

/**
 * 搜索所有列寻找可能的拼音内容
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @returns {string|null} 转换结果或null
 */
function searchAllColumnsForPinyin(row, originalHeaders) {
  // 跳过明显不是姓名的列
  const skipColumns = [
    'phone', 'mobile', 'tel', 'email', 'address', 'city', 'state', 'zip', 'postal',
    'age', 'birth', 'date', 'id', 'passport', 'number', 'code', 'amount', 'price',
    '电话', '手机', '邮箱', '地址', '城市', '年龄', '生日', '日期', '号码', '金额',
    'country', 'nationality', 'gender', 'sex', 'occupation', 'job', 'work',
    '国家', '国籍', '性别', '职业', '工作'
  ];
  
  for (let i = 0; i < originalHeaders.length; i++) {
    const header = originalHeaders[i];
    const cellValue = row[i];
    
    // 跳过空值
    if (!cellValue) continue;
    
    // 跳过明显不是姓名的列
    if (header && typeof header === 'string') {
      const headerLower = header.toLowerCase().trim();
      const shouldSkip = skipColumns.some(skipWord => 
        headerLower.includes(skipWord.toLowerCase())
      );
      if (shouldSkip) continue;
    }
    
    // 跳过数字类型的数据
    if (typeof cellValue === 'number') continue;
    
    const textValue = String(cellValue).trim();
    
    // 跳过纯数字、邮箱、包含@符号等明显不是姓名的内容
    if (!textValue || 
        /^\d+$/.test(textValue) ||  // 纯数字
        /@/.test(textValue) ||       // 邮箱
        /^[\d\-\+\(\)\s]+$/.test(textValue) || // 电话号码格式
        textValue.length < 2 ||      // 太短
        textValue.length > 50) {     // 太长
      continue;
    }
    
    // 尝试转换这个值
    const result = attemptPinyinConversion(textValue);
    if (result) {
      return result;
    }
  }
  
  return null;
}

/**
 * 计算中文名字字数
 * @param {string} _value 原始值（未使用）
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {number|string} 中文字符数，没有中文则返回空字符串
 */
function calculateChineseCharCount(_value, row, originalHeaders, columnMapping) {
  // 直接调用processChineseName获取中文全名
  const chineseNameResult = processChineseName('', row, originalHeaders, columnMapping);
  
  if (chineseNameResult && typeof chineseNameResult === 'string') {
    // 使用正则表达式匹配中文字符
    const chineseRegex = /[\u4e00-\u9fff]/g;
    const matches = chineseNameResult.match(chineseRegex);
    const count = matches ? matches.length : 0;
    
    // 如果有中文字符，返回数量；没有中文字符返回空字符串
    return count > 0 ? count : '';
  }
  
  return '';
}

/**
 * 判断是否为本地人（有中文则显示"否"，无中文显示"是"）
 * @param {string} _value 原始值（未使用）
 * @param {Array} row 行数据
 * @param {Array} originalHeaders 原始表头
 * @param {Object} columnMapping 列映射
 * @returns {string} '是' 或 '否'
 */
function determineLocalStatus(_value, row, originalHeaders, columnMapping) {
  // 直接调用processChineseName获取中文全名
  const chineseNameResult = processChineseName('', row, originalHeaders, columnMapping);
  
  if (chineseNameResult && typeof chineseNameResult === 'string') {
    // 检查是否包含中文字符
    const chineseRegex = /[\u4e00-\u9fff]/;
    const hasChinese = chineseRegex.test(chineseNameResult);
    
    if (hasChinese) {
      return '否'; // 有中文字符显示"否"（非本地人）
    }
  }
  
  return '是'; // 没有中文字符显示"是"（本地人）
}

/**
 * 处理电话号码
 * @param {string} value 原始电话号码
 * @param {boolean} includeCountryCode 是否包含国家代码
 * @returns {string} 处理后的电话号码
 */
function processPhoneNumber(value, includeCountryCode) {
  if (!value || value === '' || value === null || value === undefined) {
    return '';
  }
  
  // 处理数字类型
  if (typeof value === 'number') {
    value = value.toString();
  }
  
  if (typeof value !== 'string') {
    return '';
  }
  
  let phone = value.trim().replace(/[^0-9+\-\s()]/g, '');
  
  if (includeCountryCode) {
    // 如果需要包含国码，保持原样或添加默认国码
    if (!phone.startsWith('+')) {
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
  mapToISOCountryCode,
  findMatchingColumn,
  processSpecialFields,
  processPhoneFields,
  processEnglishName,
  processChineseName,
  calculateChineseCharCount,
  determineLocalStatus,
  processPhoneNumber,
  getPhonePrefix,
  validatePhoneFormat
};
