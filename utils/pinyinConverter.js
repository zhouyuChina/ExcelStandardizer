// 拼音识别和繁体字转换工具类
// 负责处理拼音到繁体字的转换功能
// 完全基于 pinyin-pro 库进行拼音识别和转换

const { pinyin } = require('pinyin-pro');

// 常用姓氏字库（基于百家姓扩展，按使用频率排序，全部使用繁體字）
const COMMON_SURNAMES = [
  // 最常用姓氏（前20）
  '李', '王', '張', '劉', '陳', '楊', '趙', '黃', '周', '吳',
  '徐', '孫', '胡', '朱', '高', '林', '何', '郭', '馬', '羅',
  
  // 百家姓前100姓（繁体字版本）
  '梁', '宋', '鄭', '謝', '韓', '唐', '馮', '於', '董', '蕭',
  '程', '曹', '袁', '鄧', '許', '傅', '沈', '曾', '彭', '呂',
  '蘇', '丁', '任', '姜', '樊', '崔', '白', '潘', '金', '石',
  '田', '江', '方', '孔', '盧', '汪', '戴', '魯', '姚', '秦',
  '杜', '雷', '賀', '倪', '湯', '畢', '郝', '龍', '史', '陶',
  '賈', '溫', '酈', '易', '常', '武', '喬', '賴', '龔',
  '文', '龐', '樊', '蘭', '殷', '施', '洪', '翟', '安',
  '顏', '嚴', '牛', '蘆', '季', '俞', '章', '魯',
  '葛', '伍', '韋', '申', '尤', '聶', '叢', '焦', '向',
  '柳', '邢', '路', '嶽', '齊', '衡', '管', '祝', '左', '塗',
  '谷', '祁', '時', '舒', '耿', '牟', '蔡', '卜', '仇', '上官',
  
  // 複姓和少數民族姓氏
  '歐陽', '太史', '端木', '上官', '司馬', '東方', '獨孤', '南宮',
  '萬俟', '聞人', '夏侯', '諸葛', '尉遲', '公羊', '赫連', '澹臺',
  '公孫', '軒轅', '令狐', '鐘離', '宇文', '長孫', '慕容', '鮮于',
  '閭丘', '司徒', '司空', '丌官', '司寇', '仉', '督', '子車',
  '顓孫', '端木', '巫馬', '公西', '漆雕', '樂正', '壤駟', '公良',
  '拓跋', '夾谷', '宰父', '穀梁', '晉', '楚', '閆', '法',
  '汝', '鄢', '欽', '段干', '百里', '東郭', '南門',
  
  // 其他常見姓氏
  '牧', '米', '貝', '明', '臧', '計', '伏', '成', '談',
  '茅', '熊', '紀', '屈', '項', '董',
  '阮', '藍', '閔', '席', '麻', '賈',
  '婁', '危', '童', '梅', '盛',
  '刁', '鍾', '邱', '駱', '夏', '樊',
  '凌', '霍', '虞', '萬', '支', '柯', '咎', '管',
  '莫', '經', '房', '裘', '繆', '干', '解', '應', '宗',
  '宣', '賁', '鬱', '單', '杭', '洪', '包', '諸', '左',
  '吉', '鈕', '嵇', '邢', '滑', '裴',
  '陸', '榮', '翁', '荀', '羊', '惠', '甄', '麴', '家',
  '封', '芮', '羿', '儲', '靳', '汲', '邴', '糜', '松', '井',
  '段', '富', '巫', '烏', '巴', '弓', '隗', '山',
  '車', '侯', '宓', '蓬', '全', '郗', '班', '仰', '秋',
  '仲', '伊', '宮', '寧', '欒', '暴', '甘', '斜', '厲',
  '戎', '祖', '符', '景', '詹', '束', '葉',
  '幸', '司', '韶', '郜', '黎', '薊', '溥', '印', '宿',
  '懷', '蒲', '邰', '從', '鄂', '索', '咸', '籍', '卓',
  '藺', '屠', '蒙', '池', '陰', '胥', '能', '蒼',
  '雙', '聞', '莘', '党', '翟', '譚', '貢', '勞', '逄', '姬',
  '扶', '堵', '冉', '宰', '雍', '郤', '璩', '桑',
  '桂', '濮', '壽', '通', '邊', '扈', '燕', '冀', '浦',
  '尚', '農', '別', '莊', '晏', '柴', '瞿', '閻', '充',
  '慕', '連', '茹', '習', '宦', '艾', '魚', '容', '古',
  '易', '慎', '戈', '廖', '庾', '終', '暨', '居', '衡', '步',
  '都', '滿', '弘', '匡', '國', '寇', '廣', '祿',
  '闕', '東', '歐', '殳', '沃', '利', '蔚', '越', '夔', '隆',
  '師', '鞏', '厙', '晁', '勾', '敖', '融', '冷', '訾',
  '辛', '闞', '那', '簡', '饒', '空', '毋', '沙', '乜',
  '養', '鞠', '須', '豐', '巢', '關', '蒯', '相', '查', '後',
  '荊', '紅', '游', '竺', '權', '逑', '蓋', '益', '桓', '公'
];

// 常用名字字库（擴展版，包含更多常用字，全部使用繁體字）
const COMMON_GIVEN_NAME_CHARS = [
  // 男性常用名字
  '明', '偉', '強', '峻', '傑', '彬', '剛', '勇', '東', '風',
  '建', '龍', '飛', '鵬', '波', '凱', '昊', '宇', '晨', '陽',
  '鑫', '正', '大', '中', '國', '華', '平', '安', '文', '武',
  '翔', '貴', '富', '康', '寧', '成', '德', '力', '子', '恆',
  '雲', '澤', '瑞', '軒', '漢', '琳', '京', '志', '軍', '濤',
  '博', '磊', '鵬', '雄', '奇', '浩', '宏', '俊', '超', '鑫',
  '亮', '健', '斌', '輝', '勇', '毅', '俊', '峰',
  '振', '浩', '濤', '磊', '敏', '洋',
  
  // 女性常用名字  
  '美', '麗', '秀', '蘭', '芳', '慧', '娟', '靈', '敏', '娜',
  '嘉', '月', '夏', '秋', '冬', '春', '雪', '韻', '清', '紅',
  '翠', '珠', '雅', '榮', '善', '可', '愛', '怡', '馨', '如',
  '思', '雨', '燕', '夕', '丹', '鳳', '荷', '蓮', '瑾', '玉',
  '珍', '小', '修', '芹', '霞', '梅', '靜',
  '婷', '穎', '潔', '萍', '菊', '桂',
  '莉', '蘭', '霞', '娟', '芳', '敏', '靜',
  
  // 通用字符
  '天', '地', '人', '和', '心', '意', '情', '愛', '福', '祥',
  '吉', '慶', '喜', '樂', '歡', '順', '達', '通', '興', '旺',
  '發', '財', '寶', '金', '銀', '珠', '玉', '龍', '鳳', '麒',
  '麟', '虎', '豹', '鶴', '鷹', '雁', '燕', '鴿', '蝶', '花',
  '草', '木', '林', '森', '山', '水', '河', '湖', '海', '洋',
  '星', '月', '日', '光', '輝', '亮', '照', '暖', '溫', '熱',
  '涼', '清', '淨', '純', '真', '善', '美', '好', '佳', '優',
  '秀', '雅', '文', '武', '才', '智', '慧', '聰', '明', '亮',
  
  // 數字和特殊字符
  '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '百', '千', '萬', '億', '元', '首', '初', '始', '終', '末',
  '新', '舊', '老', '少', '長', '短', '高', '低', '大', '小',
  
  // 更多常見名字用字
  '遠', '近', '深', '淺', '厚', '薄', '粗', '細', '胖', '瘦',
  '圓', '方', '尖', '平', '直', '彎', '曲', '折', '轉', '回',
  '來', '去', '上', '下', '左', '右', '前', '後', '中', '間',
  '外', '內', '里', '表', '面', '底', '頂', '邊', '角', '側',
  
  // 其他常用字
  '鑑', '鑒', '鏡', '鐘', '鈴', '鼓', '琴', '笛', '簫', '歌',
  '舞', '畫', '書', '詩', '詞', '曲', '章', '篇', '文', '字',
  '號', '名', '姓', '氏', '族', '家', '門', '戶', '房', '屋',
  '院', '堂', '廳', '室', '樓', '台', '閣', '亭', '橋', '路',
  
  // 季節和時間
  '春', '夏', '秋', '冬', '晨', '午', '晚', '夜', '早', '遲',
  '今', '昔', '古', '現', '未', '將', '過', '往', '來', '去',
  
  // 顏色
  '紅', '橙', '黃', '綠', '青', '藍', '紫', '黑', '白', '灰',
  '粉', '棕', '銀', '金', '彩', '素', '淡', '濃', '深', '淺',
  
  // 補充常用名字字符
  '備', '全', '權', '勝', '凱', '華', '花', '樺',
  '暉', '輝', '慧', '會', '匯', '卉', '惠', '繪', '蕙',
  '軒', '選', '宣', '喧', '萱', '玄', '漩', '懸', '旋', '炫',
  '琴', '琪', '淇', '祺', '麒', '棋', '起', '期', '氣', '器',
  '謙', '簽', '千', '遷', '虔', '乾', '前', '淺', '潛', '錢',
  '量', '亮', '良', '梁', '涼', '糧', '諒', '兩', '踉', '靚',
  '彬', '斌', '賓', '濱', '冰', '兵', '丙', '炳', '秉', '柄'
];

const PINYIN_INITIALS = [
  'zh', 'ch', 'sh',
  'b', 'p', 'm', 'f',
  'd', 't', 'n', 'l',
  'g', 'k', 'h',
  'j', 'q', 'x',
  'r', 'z', 'c', 's',
  'y', 'w'
];

const PINYIN_FINALS = new Set([
  'a', 'o', 'e', 'i', 'u', 'v',
  'ai', 'ei', 'ao', 'ou',
  'an', 'en', 'ang', 'eng', 'ong',
  'er',
  'ia', 'iao', 'ie', 'iu', 'ian', 'in', 'iang', 'ing', 'iong',
  'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang',
  've', 'van', 'vn', 'ue', 'uen'
]);

/**
 * 智能拆分连写的拼音（如 "meili" -> ["mei", "li"]）
 * @param {string} text 连写的拼音
 * @returns {Array<string>} 拆分后的音节数组
 */
function splitContinuousPinyin(text) {
  if (!text || typeof text !== 'string') return [];

  const cleanText = text.toLowerCase().trim();
  if (cleanText.length === 0) return [];

  const syllables = [];
  let i = 0;

  while (i < cleanText.length) {
    let matched = false;

    // 尝试匹配最长的声母+韵母组合
    // 从最长可能的音节开始尝试（最长不超过6个字母，如 "zhuang"）
    for (let len = Math.min(6, cleanText.length - i); len >= 1; len--) {
      const segment = cleanText.substring(i, i + len);

      // 检查是否是有效的拼音音节
      if (isPinyinSyllable(segment)) {
        syllables.push(segment);
        i += len;
        matched = true;
        break;
      }
    }

    // 如果没有匹配到有效音节，跳过这个字符
    if (!matched) {
      i++;
    }
  }

  return syllables;
}

/**
 * 检查一个字符串是否是有效的拼音音节
 * @param {string} syllable 音节
 * @returns {boolean} 是否有效
 */
function isPinyinSyllable(syllable) {
  if (!syllable || syllable.length === 0) return false;

  // er 是特殊音节
  if (syllable === 'er') return true;

  // 找出声母
  let matchedInitial = '';
  for (const initial of PINYIN_INITIALS) {
    if (syllable.startsWith(initial) && initial.length > matchedInitial.length) {
      matchedInitial = initial;
    }
  }

  // 提取韵母
  let final = syllable.slice(matchedInitial.length);

  // 处理儿化音
  if (final.endsWith('r') && PINYIN_FINALS.has(final.slice(0, -1))) {
    final = final.slice(0, -1);
  }

  return PINYIN_FINALS.has(final);
}

/**
 * 使用 pinyin-pro 库检查字符串是否为拼音格式
 * @param {string} text 待检查的文本
 * @returns {boolean} 是否为拼音格式
 */
function isPinyin(text) {
  if (!text || typeof text !== 'string') return false;

  const containsInvalidChars = /[^a-zA-Z\s·\-]/.test(text);
  if (containsInvalidChars) return false;

  const parts = text
    .trim()
    .toLowerCase()
    .split(/[\s·\-]+/)
    .filter(Boolean);

  if (parts.length === 0) return false;

  for (const part of parts) {
    if (!/^[a-z]+$/.test(part)) {
      return false;
    }

    if (part === 'er') {
      continue;
    }

    let matchedInitial = '';
    for (const initial of PINYIN_INITIALS) {
      if (part.startsWith(initial) && initial.length > matchedInitial.length) {
        matchedInitial = initial;
      }
    }

    let final = part.slice(matchedInitial.length);

    if (final.endsWith('r') && PINYIN_FINALS.has(final.slice(0, -1))) {
      final = final.slice(0, -1);
    }

    if (!PINYIN_FINALS.has(final)) {
      return false;
    }
  }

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
        // 对于复姓（多字符），需要获取完整拼音
        let charPinyin;
        if (char.length > 1) {
          // 复姓：获取每个字的拼音并连接
          const pinyinArray = pinyin(char, { toneType: 'none', type: 'array' });
          charPinyin = pinyinArray.join('');
        } else {
          // 单字姓氏
          charPinyin = pinyin(char, { toneType: 'none' });
        }
        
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
 * 将有效的拼音姓名转换为繁体中文
 * @param {string} pinyinName 拼音姓名
 * @returns {string|null} 转换结果
 */
function convertPurePinyinToTraditionalChinese(pinyinName) {
  const parts = pinyinName.toLowerCase().trim().split(/\s+/);
  if (parts.length < 2) {
    return null;
  }

  const surname = parts[0];
  const givenNameParts = parts.slice(1);

  const surnameOptions = convertPinyinToChinese(surname, true);
  if (surnameOptions.length === 0) {
    return null;
  }

  const traditionalSurname = surnameOptions[0];

  let traditionalGivenName = '';

  for (const namePart of givenNameParts) {
    const nameOptions = convertPinyinToChinese(namePart, false);
    if (nameOptions.length === 0) {
      return null;
    }

    traditionalGivenName += nameOptions[0];
  }

  if (traditionalGivenName) {
    return traditionalSurname + traditionalGivenName;
  }

  return null;
}

/**
 * 将输入的拼音姓名转换为繁体中文
 * @param {string} pinyinName 拼音姓名
 * @returns {string|null} 转换结果
 */
function convertPinyinToTraditionalChinese(pinyinName) {
  if (!pinyinName || !isPinyin(pinyinName)) {
    return null;
  }

  return convertPurePinyinToTraditionalChinese(pinyinName);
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
  getPinyinMappingStats,
  splitContinuousPinyin
};
