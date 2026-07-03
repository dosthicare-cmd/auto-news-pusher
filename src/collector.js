import Parser from 'rss-parser';
import { RSS_SOURCES, getTwitterRSS } from './config.js';

const parser = new Parser({
  timeout: 15000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*',
  },
  customFields: {
    item: [
      ['dc:creator', 'creator'],
      ['media:content', 'media'],
    ],
  },
});

/**
 * 从单个 RSS 源抓取文章
 */
async function fetchFeed(source) {
  try {
    const feed = await parser.parseURL(source.url);
    if (!feed?.items?.length) return [];

    return feed.items.map(item => ({
      id: item.link || item.guid || `${source.name}-${item.title}`,
      title: (item.title || '').trim(),
      summary: (item.contentSnippet || item.content || item.description || '').trim().slice(0, 500),
      link: item.link || '',
      source: source.name,
      sourceRegion: source.region,
      sourceLang: source.lang,
      published: item.pubDate ? new Date(item.pubDate) : new Date(),
      creator: item.creator || '',
    }));
  } catch (err) {
    console.warn(`  ⚠️  抓取失败 [${source.name}]: ${err.message || err}`);
    return [];
  }
}

/**
 * 抓取所有 RSS 源（含 Twitter/X Nitter）
 */
export async function fetchAllFeeds() {
  const allSources = [
    ...RSS_SOURCES,
    ...getTwitterRSS(), // 动态生成的 Nitter RSS
  ];

  console.log(`\n📡 开始抓取 ${allSources.length} 个信息源...`);

  // 并发抓取，单个失败不影响其他
  const results = await Promise.allSettled(
    allSources.map(src => fetchFeed(src))
  );

  const allArticles = [];
  const stats = { success: 0, failed: 0, total: 0 };

  results.forEach((result, i) => {
    if (result.status === 'fulfilled' && result.value.length > 0) {
      allArticles.push(...result.value);
      stats.success++;
      stats.total += result.value.length;
    } else if (result.status === 'fulfilled') {
      stats.success++; // 成功但没内容
    } else {
      stats.failed++;
      console.warn(`  ⚠️  源异常 [${allSources[i]?.name}]: ${result.reason?.message || '未知错误'}`);
    }
  });

  console.log(`  ✅ 成功 ${stats.success}/${allSources.length} 个源，共 ${stats.total} 条新文章`);
  return allArticles;
}

/**
 * 去重：过滤掉已见过的文章
 */
export function dedupArticles(articles, seenSet) {
  const newArticles = [];
  let dupCount = 0;

  for (const article of articles) {
    // 用 URL + 标题 hash 做去重 key
    const key = article.id || article.title;
    if (!key || seenSet.has(key)) {
      dupCount++;
      continue;
    }
    seenSet.add(key);
    newArticles.push(article);
  }

  if (dupCount > 0) {
    console.log(`  🔄 去重过滤掉 ${dupCount} 条已读文章`);
  }

  return newArticles;
}
