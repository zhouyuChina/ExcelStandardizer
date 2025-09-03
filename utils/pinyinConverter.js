// 拼音识别和繁体字转换工具类
// 负责处理拼音到繁体字的转换功能

// 常用姓氏拼音到繁体字的映射
const PINYIN_TO_TRADITIONAL_SURNAMES = {
  // 常用姓氏
  'li': '李', 'wang': '王', 'zhang': '張', 'liu': '劉', 'chen': '陳',
  'yang': '楊', 'zhao': '趙', 'huang': '黃', 'zhou': '周', 'wu': '吳',
  'xu': '徐', 'sun': '孫', 'hu': '胡', 'zhu': '朱', 'gao': '高',
  'lin': '林', 'he': '何', 'guo': '郭', 'ma': '馬', 'luo': '羅',
  'liang': '梁', 'song': '宋', 'zheng': '鄭', 'xie': '謝', 'han': '韓',
  'tang': '唐', 'feng': '馮', 'yu': '於', 'dong': '董', 'xiao': '蕭',
  'cheng': '程', 'cao': '曹', 'yuan': '袁', 'deng': '鄧', 'xu2': '許',
  'fu': '傅', 'shen': '沈', 'zeng': '曾', 'peng': '彭', 'lu': '呂',
  'su': '蘇', 'ding': '丁', 'ren': '任', 'jiang': '姜', 'fan': '樊',
  'cui': '崔', 'bai': '白', 'pan': '潘', 'jin': '金', 'shi': '石',
  'tian': '田', 'jiang2': '江', 'fang': '方', 'kong': '孔', 'lu2': '盧',
  'wang2': '汪', 'dai': '戴', 'cui2': '崔', 'ren2': '任', 'lu3': '魯',
  'yao': '姚', 'qin': '秦', 'du': '杜', 'xue': '薦', 'lei': '雷',
  'he2': '賀', 'ni': '倪', 'tang2': '湯', 'luo2': '羅', 'bi': '畢',
  'hao': '郝', 'long': '龍', 'shi2': '史', 'tao': '陶', 'jia': '賈'
};

// 常用名字拼音到繁体字的映射
const PINYIN_TO_TRADITIONAL_GIVEN_NAMES = {
  // 男性常用名
  'ming': '明', 'wei': '偉', 'qiang': '強', 'jun': '峻', 'jie': '傑',
  'bin': '彬', 'gang': '剛', 'yong': '勇', 'lei': '雷', 'dong': '東',
  'feng': '風', 'jian': '建', 'long': '龍', 'fei': '飛', 'peng': '鵬',
  'bo': '波', 'tao': '洛', 'kai': '凱', 'hao': '昊', 'yu': '宇',
  'chen': '晨', 'yang': '陽', 'xin': '鑫', 'zheng': '正', 'da': '大',
  'zhong': '中', 'guo': '國', 'hua': '華', 'ping': '平', 'an': '安',
  'wen': '文', 'wu': '武', 'xiang': '翔', 'gui': '貴', 'fu': '富',
  'kang': '康', 'ning': '寧', 'cheng': '成', 'de': '德', 'li': '力',
  'zi': '子', 'heng': '恆', 'yun': '雲', 'ze': '澤', 'rui': '瑞',
  'xuan': '軒', 'han': '漢', 'lin': '琳', 'jing': '京', 'shi': '时',
  
  // 女性常用名  
  'mei': '美', 'li2': '麗', 'xiu': '秀', 'lan': '蘭', 'ying': '樱',
  'fang': '芳', 'hui': '慧', 'juan': '娟', 'ling': '靈', 'min': '敏',
  'na': '娜', 'jia': '嘉', 'yue': '月', 'xia': '夏', 'qiu': '秋',
  'dong2': '冬', 'chun': '春', 'xue': '雪', 'yun2': '韻', 'qing': '清',
  'hong': '紅', 'cui': '翠', 'zhu': '珠', 'hua2': '華', 'ya': '雅',
  'jing2': '靑', 'rong': '榮', 'ping2': '坪', 'shan': '善', 'ke': '可',
  'ai': '愛', 'yi': '怡', 'xin2': '馨', 'ning2': '宁', 'ru': '如',
  'si': '思', 'yu2': '雨', 'wen2': '湫', 'jin2': '晋', 'yan': '燕',
  'xi': '夕', 'dan': '丹', 'feng2': '鳳', 'he3': '荷', 'lian': '蓮',
  'jin3': '瑾', 'yu3': '玉', 'zhen': '珍', 'man': '琥', 'qian': '繍'
};

// 双字名的特殊处理
const PINYIN_TO_TRADITIONAL_DOUBLE_NAMES = {
  'xiaoming': '小明', 'xiaohong': '小紅', 'xiaoli': '小麗',
  'xiaogang': '小剛', 'xiaofang': '小芳', 'xiaojun': '小峻',
  'xiaowei': '小偉', 'xiaolan': '小蘭', 'xiaomei': '小美',
  'xiaoping': '小平', 'xiaoyu': '小雨', 'xiaoyun': '小雲',
  'guowei': '國偉', 'guohua': '國華', 'guoping': '國平',
  'jianguo': '建國', 'jiandong': '建東', 'jianhua': '建華',
  'weimin': '為民', 'weiguo': '衛國', 'weihua': '為華',
  'zhigang': '志剛', 'zhihua': '志華', 'zhimin': '志民',
  'xiulan': '秀蘭', 'xiuying': '秀樱', 'xiufang': '秀芳',
  'meiling': '美靈', 'meihua': '美華', 'meifang': '美芳'
};

/**
 * 检查字符串是否为拼音格式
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
 * 将拼音转换为繁体中文
 * @param {string} englishName 英文名字（拼音格式）
 * @returns {string|null} 转换后的繁体中文名字，如果无法转换则返回null
 */
function convertPinyinToTraditionalChinese(englishName) {
  if (!englishName || !isPinyin(englishName)) return null;
  
  // 解析姓名
  const parts = englishName.toLowerCase().trim().split(/\s+/);
  if (parts.length < 2) return null;
  
  const surname = parts[0]; // 姓
  const givenNameParts = parts.slice(1); // 名的各部分
  
  // 转换姓氏
  let traditionalSurname = PINYIN_TO_TRADITIONAL_SURNAMES[surname];
  if (!traditionalSurname) {
    // 如果没有找到对应的姓氏，可能不是中文拼音
    console.log(`未找到姓氏拼音: ${surname}`);
    return null;
  }
  
  // 转换名字
  let traditionalGivenName = '';
  
  // 首先尝试作为整体查找双字名
  const fullGivenName = givenNameParts.join('');
  if (PINYIN_TO_TRADITIONAL_DOUBLE_NAMES[fullGivenName]) {
    traditionalGivenName = PINYIN_TO_TRADITIONAL_DOUBLE_NAMES[fullGivenName];
  } else {
    // 分别转换每个名字部分
    for (const namePart of givenNameParts) {
      const traditional = PINYIN_TO_TRADITIONAL_GIVEN_NAMES[namePart] || 
                         PINYIN_TO_TRADITIONAL_GIVEN_NAMES[namePart + '2'] ||
                         PINYIN_TO_TRADITIONAL_GIVEN_NAMES[namePart + '3'];
      if (traditional) {
        traditionalGivenName += traditional;
      } else {
        // 如果某个部分找不到，尝试一些常见的替代方案
        console.log(`未找到名字拼音: ${namePart}`);
        // 返回 null 表示识别失败
        return null;
      }
    }
  }
  
  if (traditionalGivenName) {
    const result = traditionalSurname + traditionalGivenName;
    console.log(`拼音转换成功: ${englishName} -> ${result}`);
    return result;
  }
  
  return null;
}

/**
 * 扩展拼音映射表
 * @param {string} type 映射类型：'surname', 'givenName', 'doubleName'
 * @param {Object} newMappings 新的映射对象
 */
function extendPinyinMappings(type, newMappings) {
  switch (type) {
    case 'surname':
      Object.assign(PINYIN_TO_TRADITIONAL_SURNAMES, newMappings);
      break;
    case 'givenName':
      Object.assign(PINYIN_TO_TRADITIONAL_GIVEN_NAMES, newMappings);
      break;
    case 'doubleName':
      Object.assign(PINYIN_TO_TRADITIONAL_DOUBLE_NAMES, newMappings);
      break;
    default:
      console.warn(`未知的映射类型: ${type}`);
  }
}

/**
 * 获取拼音映射统计信息
 * @returns {Object} 映射统计信息
 */
function getPinyinMappingStats() {
  return {
    surnameCount: Object.keys(PINYIN_TO_TRADITIONAL_SURNAMES).length,
    givenNameCount: Object.keys(PINYIN_TO_TRADITIONAL_GIVEN_NAMES).length,
    doubleNameCount: Object.keys(PINYIN_TO_TRADITIONAL_DOUBLE_NAMES).length,
    totalMappings: Object.keys(PINYIN_TO_TRADITIONAL_SURNAMES).length + 
                   Object.keys(PINYIN_TO_TRADITIONAL_GIVEN_NAMES).length + 
                   Object.keys(PINYIN_TO_TRADITIONAL_DOUBLE_NAMES).length
  };
}

module.exports = {
  isPinyin,
  convertPinyinToTraditionalChinese,
  extendPinyinMappings,
  getPinyinMappingStats
};