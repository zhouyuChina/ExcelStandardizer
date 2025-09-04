// 拼音识别和繁体字转换工具类
// 负责处理拼音到繁体字的转换功能
// 完全基于 pinyin-pro 库进行拼音识别和转换

const { pinyin } = require('pinyin-pro');

// 常用姓氏字库（用于候选字筛选）
const COMMON_SURNAMES = [
  '李', '王', '張', '劉', '陳', '楊', '趙', '黃', '周', '吳',
  '徐', '孫', '胡', '朱', '高', '林', '何', '郭', '馬', '羅',
  '梁', '宋', '鄭', '謝', '韓', '唐', '馮', '於', '董', '蕭',
  '程', '曹', '袁', '鄧', '許', '傅', '沈', '曾', '彭', '呂',
  '蘇', '丁', '任', '姜', '樊', '崔', '白', '潘', '金', '石',
  '田', '江', '方', '孔', '盧', '汪', '戴', '魯', '姚', '秦',
  '杜', '雷', '賀', '倪', '湯', '畢', '郝', '龍', '史', '陶', '賈'
];

// 常用名字字库（用于候选字筛选）
const COMMON_GIVEN_NAME_CHARS = [
  '明', '偉', '強', '峻', '傑', '彬', '剛', '勇', '東', '風',
  '建', '龍', '飛', '鵬', '波', '凱', '昊', '宇', '晨', '陽',
  '鑫', '正', '大', '中', '國', '華', '平', '安', '文', '武',
  '翔', '貴', '富', '康', '寧', '成', '德', '力', '子', '恆',
  '雲', '澤', '瑞', '軒', '漢', '琳', '京', '美', '麗', '秀',
  '蘭', '芳', '慧', '娟', '靈', '敏', '娜', '嘉', '月', '夏',
  '秋', '冬', '春', '雪', '韻', '清', '紅', '翠', '珠', '雅',
  '榮', '善', '可', '愛', '怡', '馨', '如', '思', '雨', '燕',
  '夕', '丹', '鳳', '荷', '蓮', '瑾', '玉', '珍', '小', '志',
  '秀', '蘭', '修', '秀', '修', '蘭', '娟', '芹', '霞', '梅'
];

/**
 * 使用 pinyin-pro 库检查字符串是否为拼音格式
 * @param {string} text 待检查的文本
 * @returns {boolean} 是否为拼音格式
 */
function isPinyin(text) {
  if (!text || typeof text !== 'string') return false;
  
  // 去掉空格和标点符号，转为小写
  const cleaned = text.toLowerCase().replace(/[\s\-\.]/g, '');
  
  // 拼音只包含英文字母
  const pinyinRegex = /^[a-z]+$/;
  if (!pinyinRegex.test(cleaned)) return false;
  
  // 检查是否包含中文字符（如果包含则不是拼音）
  const chineseRegex = /[\u4e00-\u9fff]/;
  if (chineseRegex.test(text)) return false;
  
  // 检查是否包含数字（拼音不应该包含数字）
  const numberRegex = /\d/;
  if (numberRegex.test(text)) return false;
  
  // 检查长度（太短或太长都不太可能是拼音名字）
  if (cleaned.length < 2 || cleaned.length > 20) return false;
  
  return true;
}

/**
 * 使用 pinyin-pro 库将单个拼音转换为中文候选字
 * @param {string} pinyinSyllable 单个拼音音节
 * @param {boolean} isSurname 是否是姓氏
 * @returns {Array} 中文候选字数组
 */
function convertPinyinToChinese(pinyinSyllable, isSurname = false) {
  try {
    const candidates = [];
    const targetChars = isSurname ? COMMON_SURNAMES : COMMON_GIVEN_NAME_CHARS;
    
    // 遍历常用字库，找到拼音匹配的汉字
    for (const char of targetChars) {
      try {
        const charPinyin = pinyin(char, { toneType: 'none' });
        if (charPinyin.toLowerCase() === pinyinSyllable.toLowerCase()) {
          candidates.push(char);
        }
      } catch (error) {
        // 忽略单个字符的错误
        continue;
      }
    }
    
    return candidates;
  } catch (error) {
    return [];
  }
}

/**
 * 使用 pinyin-pro 增强的拼音转繁体中文功能
 * @param {string} englishName 英文名字（拼音格式）
 * @returns {string|null} 转换后的繁体中文名字，如果无法转换则返回null
 */
function convertPinyinToTraditionalChinese(englishName) {
  if (!englishName || !isPinyin(englishName)) return null;
  
  // 解析姓名
  const parts = englishName.toLowerCase().trim().split(/\s+/);
  if (parts.length < 2) {
    return null;
  }
  
  const surname = parts[0]; // 姓
  const givenNameParts = parts.slice(1); // 名的各部分
  
  // 转换姓氏
  const surnameOptions = convertPinyinToChinese(surname, true);
  if (surnameOptions.length === 0) {
    return null;
  }
  
  const traditionalSurname = surnameOptions[0]; // 取第一个候选
  
  // 转换名字
  let traditionalGivenName = '';
  
  for (const namePart of givenNameParts) {
    const nameOptions = convertPinyinToChinese(namePart, false);
    if (nameOptions.length === 0) {
      return null;
    }
    
    const selectedName = nameOptions[0]; // 取第一个候选
    traditionalGivenName += selectedName;
  }
  
  if (traditionalGivenName) {
    const result = traditionalSurname + traditionalGivenName;
    return result;
  }
  
  return null;
}

/**
 * 使用 pinyin-pro 验证中文名字的拼音是否匹配
 * @param {string} chineseName 中文名字
 * @param {string} originalPinyin 原始拼音
 * @returns {boolean} 是否匹配
 */
function validatePinyinMatch(chineseName, originalPinyin) {
  try {
    const generatedPinyin = pinyin(chineseName, { toneType: 'none', type: 'array' });
    const originalParts = originalPinyin.toLowerCase().trim().split(/\s+/);
    
    if (generatedPinyin.length !== originalParts.length) {
      return false;
    }
    
    for (let i = 0; i < generatedPinyin.length; i++) {
      if (generatedPinyin[i] !== originalParts[i]) {
        return false;
      }
    }
    
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 识别混合名字中的姓氏并生成中文全名
 * @param {string} firstName 名字
 * @param {string} lastName 姓氏
 * @returns {string} 识别到姓氏后生成的中文全名，如果没有识别到姓氏则返回空字符串
 */
function extractSurnameFromMixedName(firstName, lastName) {
  if (!firstName && !lastName) return '';
  
  let detectedSurname = '';
  let otherParts = [];
  
  // 检查lastName是否是姓氏拼音
  if (lastName && typeof lastName === 'string') {
    const lastNameCleaned = lastName.toLowerCase().trim();
    const surnameOptions = convertPinyinToChinese(lastNameCleaned, true);
    if (surnameOptions && surnameOptions.length > 0) {
      detectedSurname = surnameOptions[0];
      // 如果firstName存在，加到其他部分
      if (firstName && typeof firstName === 'string' && firstName.trim()) {
        otherParts.push(firstName.trim());
      }
    }
  }
  
  // 如果lastName不是姓氏，检查firstName是否是姓氏拼音
  if (!detectedSurname && firstName && typeof firstName === 'string') {
    const firstNameCleaned = firstName.toLowerCase().trim();
    const surnameOptions = convertPinyinToChinese(firstNameCleaned, true);
    if (surnameOptions && surnameOptions.length > 0) {
      detectedSurname = surnameOptions[0];
      // 如果lastName存在，加到其他部分
      if (lastName && typeof lastName === 'string' && lastName.trim()) {
        otherParts.push(lastName.trim());
      }
    }
  }
  
  // 如果还没找到姓氏，尝试分词检查
  if (!detectedSurname) {
    // 检查firstName中是否包含常见姓氏拼音
    if (firstName && typeof firstName === 'string') {
      const parts = firstName.toLowerCase().trim().split(/[\s\-]+/);
      for (const part of parts) {
        const surnameOptions = convertPinyinToChinese(part, true);
        if (surnameOptions && surnameOptions.length > 0) {
          detectedSurname = surnameOptions[0];
          // 添加其他部分
          const remainingParts = parts.filter(p => p !== part);
          otherParts.push(...remainingParts);
          if (lastName && typeof lastName === 'string' && lastName.trim()) {
            otherParts.push(lastName.trim());
          }
          break;
        }
      }
    }
    
    // 检查lastName中是否包含常见姓氏拼音
    if (!detectedSurname && lastName && typeof lastName === 'string') {
      const parts = lastName.toLowerCase().trim().split(/[\s\-]+/);
      for (const part of parts) {
        const surnameOptions = convertPinyinToChinese(part, true);
        if (surnameOptions && surnameOptions.length > 0) {
          detectedSurname = surnameOptions[0];
          // 添加其他部分
          const remainingParts = parts.filter(p => p !== part);
          otherParts.push(...remainingParts);
          if (firstName && typeof firstName === 'string' && firstName.trim()) {
            otherParts.push(firstName.trim());
          }
          break;
        }
      }
    }
  }
  
  // 如果识别到姓氏，组合成中文全名
  if (detectedSurname) {
    const otherPartsStr = otherParts.filter(p => p && p.trim()).join(' ');
    if (otherPartsStr) {
      return detectedSurname + otherPartsStr;
    } else {
      return detectedSurname;
    }
  }
  
  return '';
}

/**
 * 获取拼音转换能力统计信息
 * @returns {Object} 统计信息
 */
function getPinyinMappingStats() {
  return {
    surnameLibrarySize: COMMON_SURNAMES.length,
    givenNameLibrarySize: COMMON_GIVEN_NAME_CHARS.length,
    totalLibrarySize: COMMON_SURNAMES.length + COMMON_GIVEN_NAME_CHARS.length,
    conversionMethod: 'pinyin-pro library based'
  };
}

module.exports = {
  isPinyin,
  convertPinyinToTraditionalChinese,
  convertPinyinToChinese,
  extractSurnameFromMixedName,
  validatePinyinMatch,
  getPinyinMappingStats
};