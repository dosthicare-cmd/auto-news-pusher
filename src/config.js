import 'dotenv/config';

// 用户关注领域 — 按此分类做 AI 语义匹配
export const USER_INTERESTS = [
  {
    id: 'ai',
    label: '🤖 AI / 大模型',
    keywords: ['人工智能', '大模型', 'AI', 'LLM', 'GPT', 'deepseek', 'openai', 'anthropic',
      '机器学习', '深度学习', 'diffusion', 'transformer', 'AGI', '多模态',
      'AI产品', 'AI应用', 'AI agent', 'Copilot', 'Sora', 'Claude'],
  },
  {
    id: 'chip',
    label: '💻 半导体 / 芯片',
    keywords: ['芯片', '半导体', 'GPU', 'ASIC', '光刻', 'EDA', '台积电', 'TSMC',
      '英特尔', 'intel', 'AMD', '英伟达', 'nvidia', '高通', 'qualcomm',
      'RISC-V', '先进封装', 'HBM', 'Chiplet', '半导体政策'],
  },
  {
    id: 'macro',
    label: '🌍 宏观经济 / 地缘',
    keywords: ['宏观经济', 'GDP', '通胀', '美联储', '央行', '利率', '关税',
      '地缘政治', '中美', '制裁', '贸易战', '供应链', '一带一路',
      '欧盟', '印太', '全球化', '去风险'],
  },
  {
    id: 'energy',
    label: '🔋 新能源 / 碳中和',
    keywords: ['新能源', '碳中和', '光伏', '储能', '电池', '电动车', 'EV',
      '碳交易', '碳关税', '氢能', '风电', '核能', '可再生能源',
      '宁德时代', '比亚迪', '特斯拉', 'climate', 'emission'],
  },
  {
    id: 'biotech',
    label: '🧬 生物科技',
    keywords: ['生物科技', '基因', 'CRISPR', 'mRNA', '创新药', 'FDA',
      '临床试验', '生物制造', '合成生物学', '脑机接口', 'Neuralink'],
  },
  {
    id: 'psychology',
    label: '🧠 心理学 / 精神分析',
    keywords: ['心理学', '精神分析', '心理健康', '认知科学', '神经科学',
      'psychology', 'psychoanalysis', 'mental health', 'neuroscience',
      '弗洛伊德', '荣格', '正念', '冥想', '抑郁', '焦虑', '幸福感'],
  },
];

// RSS 订阅源 — 覆盖国内外一手信息
export const RSS_SOURCES = [
  // ─── 国内科技/商业 ───
  { url: 'https://36kr.com/feed', name: '36氪', lang: 'zh', region: 'cn' },
  { url: 'https://www.huxiu.com/rss/0.xml', name: '虎嗅', lang: 'zh', region: 'cn' },
  { url: 'https://feed.sina.com.cn/api/roll/get?pageid=153&lid=2516&num=20', name: '新浪科技', lang: 'zh', region: 'cn' },

  // ─── 国内综合 ───
  { url: 'https://www.thepaper.cn/rss', name: '澎湃新闻', lang: 'zh', region: 'cn' },
  { url: 'https://feed.jiemian.com/rss', name: '界面新闻', lang: 'zh', region: 'cn' },

  // ─── 国际科技 ───
  { url: 'https://news.ycombinator.com/rss', name: 'Hacker News', lang: 'en', region: 'intl' },
  { url: 'https://techcrunch.com/feed/', name: 'TechCrunch', lang: 'en', region: 'intl' },
  { url: 'https://www.theverge.com/rss/index.xml', name: 'The Verge', lang: 'en', region: 'intl' },
  { url: 'https://feeds.arstechnica.com/arstechnica/index', name: 'Ars Technica', lang: 'en', region: 'intl' },
  { url: 'https://www.technologyreview.com/feed/', name: 'MIT Tech Review', lang: 'en', region: 'intl' },
  { url: 'http://export.arxiv.org/rss/cs.AI', name: 'arXiv AI', lang: 'en', region: 'intl' },
  { url: 'https://blog.google/technology/ai/rss', name: 'Google AI Blog', lang: 'en', region: 'intl' },

  // ─── 国际综合 ───
  { url: 'https://feeds.bbci.co.uk/news/rss.xml', name: 'BBC News', lang: 'en', region: 'intl' },
  { url: 'https://www.theguardian.com/world/rss', name: 'The Guardian', lang: 'en', region: 'intl' },
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml', name: 'NYT', lang: 'en', region: 'intl' },
  { url: 'https://www.reddit.com/r/technology/.rss', name: 'Reddit r/tech', lang: 'en', region: 'intl' },
  { url: 'https://rss.axios.com/', name: 'Axios', lang: 'en', region: 'intl' },
  { url: 'https://www.wired.com/feed/rss', name: 'WIRED', lang: 'en', region: 'intl' },
];

// Twitter/X 用户监控（通过 Nitter 免费 RSS 变通实现）
// Nitter 是 Twitter 的前端替代，提供 RSS 输出
// 如果 nitter.net 被墙，可尝试其他实例
const TWITTER_ENABLED = process.env.TWITTER_ENABLED !== 'false';
const NITTER_INSTANCE = process.env.NITTER_INSTANCE || 'https://nitter.net';
const NITTER_FALLBACKS = ['https://nitter.poast.org', 'https://nitter.1d4.us', 'https://nitter.kavin.rocks'];

// 根据用户兴趣推荐关注的 Twitter/X 帐号
export const TWITTER_ACCOUNTS = [
  // ─── AI / 大模型 ───
  { username: 'kweiber', name: 'Kweiber (AI产品)', lang: 'zh' },
  { username: 'ylecun', name: 'Yann LeCun', lang: 'en' },
  { username: 'kobestarr', name: 'Kobe (AI产品)', lang: 'zh' },
  { username: 'sama', name: 'Sam Altman', lang: 'en' },
  { username: 'AndrewYNg', name: 'Andrew Ng', lang: 'en' },
  { username: 'Jimmy_Zhu_SZ', name: 'Jimmy Zhu (AI)', lang: 'zh' },
  { username: 'goodside', name: 'Riley Goodside', lang: 'en' },
  { username: 'johnrushx', name: 'John Rush (AI产品)', lang: 'en' },

  // ─── 半导体 / 芯片 ───
  { username: 'asmlcompany', name: 'ASML', lang: 'en' },
  { username: 'dylan522p', name: 'Dylan Patel', lang: 'en' },

  // ─── 宏观经济 / 地缘 ───
  { username: 'chinaobs', name: 'China Observer', lang: 'en' },
  { username: 'WSJecon', name: 'WSJ Economics', lang: 'en' },

  // ─── 心理学 / 精神分析 ───
  { username: 'PsychToday', name: 'Psychology Today', lang: 'en' },
  { username: 'danieldennett', name: 'Daniel Dennett', lang: 'en' },
  { username: 'TheNeuro_Mom', name: 'Neuro Frontier', lang: 'en' },
];

// 生成 Nitter RSS URL（含备用实例列表）
export function getTwitterRSS() {
  if (!TWITTER_ENABLED) return [];

  const instances = [NITTER_INSTANCE, ...NITTER_FALLBACKS];

  return TWITTER_ACCOUNTS.flatMap(acc =>
    instances.map((instance, i) => ({
      url: `${instance}/${acc.username}/rss`,
      name: `X/${acc.name}${i > 0 ? `(备用${i})` : ''}`,
      lang: acc.lang,
      region: 'intl',
      type: 'twitter',
      weight: i === 0 ? 1 : 0, // 主实例优先
    }))
  );
}

// DeepSeek API 配置
export const DEEPSEEK_CONFIG = {
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  maxTokens: 2000,
  temperature: 0.1, // 低温度让判断更稳定
};

// 推送渠道（可多选，逗号分隔）
//   toast  = Windows 桌面通知（电脑）
//   bark   = Bark → iPhone（手机）
//   wechat = 企业微信机器人
// 默认电脑+手机双端推送
export const NOTIFY_CHANNELS = (process.env.NOTIFY_CHANNELS || 'toast,bark').split(',').map(s => s.trim());

// 推送时间（每天定时推送一次，默认 10:00）
export const PUSH_HOUR = parseInt(process.env.PUSH_HOUR) || 10;
export const PUSH_MINUTE = parseInt(process.env.PUSH_MINUTE) || 0;

// 本地仪表盘端口
export const SERVER_PORT = parseInt(process.env.SERVER_PORT) || 3456;

// 推送配置
export const PUSH_CONFIG = {
  webhookUrl: process.env.WECHAT_WEBHOOK_URL,
  // 企业微信 markdown 消息限制 2048 字节，单条消息过长时拆分
  maxMessageLength: 1800,
};

// 调度配置（每天定时推送一次）
export const SCHEDULE_CONFIG = {
  relevanceThreshold: parseInt(process.env.RELEVANCE_THRESHOLD) || 7,
};

// 数据持久化
export const DATA_DIR = './data';
export const SEEN_FILE = './data/seen.json';
