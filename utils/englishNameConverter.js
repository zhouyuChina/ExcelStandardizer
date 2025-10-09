const { isPinyin } = require('./pinyinConverter');

const ENGLISH_SYLLABLE_OVERRIDES = {
  alex: '亞歷克斯',
  alexander: '亞歷山大',
  ander: '安德',
  anth: '安斯',
  anthony: '安東尼',
  and: '安德',
  ben: '本',
  jam: '傑姆',
  jamin: '傑明',
  jord: '喬德',
  dan: '丹',
  al: '阿爾',
  ex: '艾克斯',
  john: '約翰',
  smith: '史密斯',
  brown: '布朗',
  will: '威爾',
  iam: '亞姆',
  mic: '麥',
  michael: '麥可',
  ch: '查',
  arles: '爾斯',
  peter: '彼得',
  parker: '派克',
  mary: '瑪麗',
  anna: '安娜',
  davis: '戴維斯',
  jordan: '喬丹',
  emily: '艾蜜莉',
  olivia: '奧莉維亞',
  logan: '羅根',
  kevin: '凱文',
  oconnor: '歐康納',
  macdonald: '麥克唐納',
  benjamin: '班傑明',
  franklin: '富蘭克林',
  hamilton: '漢密爾頓',
  hopkins: '霍普金斯',
  jennifer: '珍妮佛',
  lopez: '洛佩茲',
  er: '爾'
};

const ENGLISH_ONSET_MAP = {
  spr: '斯普瑞',
  spl: '斯普拉',
  str: '斯特瑞',
  scr: '斯克瑞',
  shr: '施瑞',
  thr: '瑟瑞',
  sch: '斯科',
  squ: '斯庫',
  br: '布瑞',
  bl: '布拉',
  cr: '克瑞',
  cl: '克拉',
  dr: '德瑞',
  tr: '特瑞',
  fr: '弗瑞',
  fl: '弗拉',
  gr: '格瑞',
  gl: '格拉',
  pr: '普瑞',
  pl: '普拉',
  sm: '斯姆',
  sn: '斯諾',
  sl: '斯勒',
  sp: '斯普',
  st: '斯特',
  sk: '斯克',
  sw: '斯沃',
  sc: '斯科',
  dw: '德沃',
  tw: '特沃',
  gw: '格沃',
  kw: '克沃',
  ch: '奇',
  sh: '希',
  th: '瑟',
  ph: '夫',
  qu: '庫',
  wh: '惠',
  kn: '諾',
  gn: '諾',
  wr: '瑞'
};

const ENGLISH_ONSET_FALLBACK = {
  b: '布',
  c: '克',
  d: '德',
  f: '弗',
  g: '格',
  h: '赫',
  j: '傑',
  k: '克',
  l: '勒',
  m: '姆',
  n: '恩',
  p: '普',
  q: '庫',
  r: '瑞',
  s: '斯',
  t: '特',
  v: '維',
  w: '威',
  x: '克斯',
  y: '伊',
  z: '茲'
};

const ENGLISH_VOWEL_MAP = {
  eau: '歐',
  aa: '亞',
  ae: '艾',
  ai: '艾',
  ay: '艾',
  au: '奧',
  aw: '奧',
  ea: '伊亞',
  ee: '依',
  ei: '伊',
  ie: '伊耶',
  oa: '歐亞',
  oe: '歐',
  oi: '奧伊',
  oo: '烏',
  ou: '歐',
  oy: '奧伊',
  ua: '優阿',
  ue: '優',
  ui: '優伊',
  uo: '優歐',
  ia: '伊亞',
  ie: '伊耶',
  io: '伊歐',
  iu: '伊優',
  ya: '雅',
  ye: '耶',
  yi: '伊',
  yo: '約',
  yu: '玉',
  a: '阿',
  e: '伊',
  i: '伊',
  o: '歐',
  u: '優',
  y: '伊'
};

const ENGLISH_VOWEL_FALLBACK = {
  a: '阿',
  e: '伊',
  i: '伊',
  o: '歐',
  u: '優',
  y: '伊'
};

const ENGLISH_CODA_MAP = {
  tion: '遜',
  sion: '遜',
  cion: '遜',
  ng: '昂',
  nd: '德',
  nt: '特',
  nk: '恩克',
  mp: '姆普',
  mb: '姆布',
  rn: '爾恩',
  rm: '爾姆',
  rd: '爾德',
  rt: '爾特',
  rl: '爾',
  rs: '爾斯',
  ld: '爾德',
  lt: '爾特',
  lk: '爾克',
  lp: '爾普',
  lf: '爾夫',
  lm: '爾姆',
  ls: '爾斯',
  wn: '溫',
  ft: '夫特',
  st: '斯特',
  sp: '斯普',
  sk: '斯克',
  sh: '許',
  ch: '奇',
  th: '斯',
  ck: '克',
  ct: '克特',
  ph: '夫',
  x: '克斯',
  z: '茲',
  s: '斯',
  d: '德',
  t: '特',
  k: '克',
  g: '格',
  b: '布',
  p: '普',
  m: '姆',
  n: '恩',
  l: '爾',
  r: '爾',
  f: '夫',
  v: '夫'
};

const ENGLISH_CODA_FALLBACK = {
  b: '布',
  c: '克',
  d: '德',
  f: '夫',
  g: '格',
  k: '克',
  l: '爾',
  m: '姆',
  n: '恩',
  p: '普',
  r: '爾',
  s: '斯',
  t: '特',
  v: '夫',
  w: '沃',
  x: '克斯',
  y: '伊',
  z: '茲'
};

const ENGLISH_VOWELS = 'aeiouy';

function isLikelyEnglishName(text) {
  if (!text || typeof text !== 'string') return false;
  if (/\d/.test(text)) return false;
  if (/[\u4e00-\u9fff]/.test(text)) return false;
  if (!/[a-zA-Z]/.test(text)) return false;

  const parts = text.trim().split(/[\s·\-]+/).filter(Boolean);
  if (parts.length === 0) return false;

  return parts.every(part => /[aeiouy]/i.test(part));
}

function normalizeEnglishPart(part) {
  if (!part || typeof part !== 'string') return '';
  return part.toLowerCase().replace(/[^a-z]/g, '');
}

function splitEnglishIntoSyllables(word) {
  if (!word) return [];
  const matches = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]{0,2}|$)/g);
  if (!matches) {
    return [word];
  }
  return matches.map(segment => segment.trim()).filter(Boolean);
}

function splitSyllableComponents(syllable) {
  const lower = syllable.toLowerCase();
  let index = 0;
  let onset = '';
  let nucleus = '';

  while (index < lower.length && !ENGLISH_VOWELS.includes(lower[index])) {
    onset += lower[index];
    index += 1;
  }

  while (index < lower.length && ENGLISH_VOWELS.includes(lower[index])) {
    nucleus += lower[index];
    index += 1;
  }

  const coda = lower.slice(index);

  if (!nucleus) {
    return { onset: lower, nucleus: '', coda: '' };
  }

  return { onset, nucleus, coda };
}

function mapEnglishOnset(onset) {
  if (!onset) return '';
  const lower = onset.toLowerCase();
  if (ENGLISH_SYLLABLE_OVERRIDES[lower]) {
    return ENGLISH_SYLLABLE_OVERRIDES[lower];
  }
  if (ENGLISH_ONSET_MAP[lower]) {
    return ENGLISH_ONSET_MAP[lower];
  }
  if (lower.length > 1) {
    let result = '';
    for (const char of lower) {
      if (ENGLISH_ONSET_MAP[char]) {
        result += ENGLISH_ONSET_MAP[char];
      } else if (ENGLISH_ONSET_FALLBACK[char]) {
        result += ENGLISH_ONSET_FALLBACK[char];
      }
    }
    if (result) {
      return result;
    }
  }
  return ENGLISH_ONSET_FALLBACK[lower] || '';
}

function mapEnglishVowel(vowel) {
  if (!vowel) return '';
  const lower = vowel.toLowerCase();
  if (ENGLISH_VOWEL_MAP[lower]) {
    return ENGLISH_VOWEL_MAP[lower];
  }
  if (lower.length > 1) {
    let result = '';
    for (const char of lower) {
      result += ENGLISH_VOWEL_FALLBACK[char] || '';
    }
    if (result) {
      return result;
    }
  }
  return ENGLISH_VOWEL_FALLBACK[lower] || '';
}

function mapEnglishCoda(coda) {
  if (!coda) return '';
  const lower = coda.toLowerCase();
  if (ENGLISH_CODA_MAP[lower]) {
    return ENGLISH_CODA_MAP[lower];
  }
  if (lower.length > 1) {
    let result = '';
    for (const char of lower) {
      result += ENGLISH_CODA_FALLBACK[char] || '';
    }
    if (result) {
      return result;
    }
  }
  return ENGLISH_CODA_FALLBACK[lower] || '';
}

function transliterateEnglishSyllable(syllable) {
  if (!syllable) return '';
  const lower = syllable.toLowerCase();

  if (ENGLISH_SYLLABLE_OVERRIDES[lower]) {
    return ENGLISH_SYLLABLE_OVERRIDES[lower];
  }

  const { onset, nucleus, coda } = splitSyllableComponents(lower);
  const onsetText = mapEnglishOnset(onset);
  const vowelText = mapEnglishVowel(nucleus);
  const codaText = mapEnglishCoda(coda);

  const combined = `${onsetText}${vowelText}${codaText}`;
  return combined || syllable;
}

function transliterateEnglishPart(part) {
  const normalized = normalizeEnglishPart(part);
  if (!normalized) {
    return '';
  }

  if (ENGLISH_SYLLABLE_OVERRIDES[normalized]) {
    return ENGLISH_SYLLABLE_OVERRIDES[normalized];
  }

  const syllables = splitEnglishIntoSyllables(normalized);
  if (syllables.length === 0) {
    return '';
  }

  const converted = syllables
    .map(transliterateEnglishSyllable)
    .filter(Boolean);

  if (converted.length === 0) {
    return '';
  }

  return converted.join('');
}

function convertEnglishNameToChinese(englishName) {
  if (!englishName || typeof englishName !== 'string') {
    return null;
  }

  if (isPinyin(englishName)) {
    return null;
  }

  if (!isLikelyEnglishName(englishName)) {
    return null;
  }

  const parts = englishName
    .split(/[\s·\-]+/)
    .map(part => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return null;
  }

  const convertedParts = parts
    .map(transliterateEnglishPart)
    .filter(Boolean);

  if (convertedParts.length === 0) {
    return null;
  }

  return convertedParts.join('·');
}

module.exports = {
  convertEnglishNameToChinese
};
