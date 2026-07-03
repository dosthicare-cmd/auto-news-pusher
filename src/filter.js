import { DEEPSEEK_CONFIG, USER_INTERESTS, SCHEDULE_CONFIG } from './config.js';

const INTERESTS_DESC = USER_INTERESTS.map(i =>
  `- ${i.label}（关键词：${i.keywords.slice(0, 8).join('、')}……）`
).join('\n');

const SYSTEM_PROMPT = `你是一个智能新闻筛选助手。你的任务是从新闻列表中筛选出与用户兴趣相关的内容。

用户关注以下领域：
${INTERESTS_DESC}

对于每条新闻，请分析标题和摘要，判断是否与用户关注的领域相关。
请严格按照 JSON 格式返回结果。

返回格式：{
  "results": [
    {
      "index": 0,
      "relevant": true,
      "score": 8,
      "category": "AI / 大模型",
      "reason": "简短判断理由（10字以内）"
    }
  ]
}

要求：
- score: 0-10 的整数，0=完全不相关，10=极度相关
- relevant: score >= 7 时为 true
- category: 匹配的领域标签，若不相关则为 null
- 严格输出 JSON，不要多余文字`;

/**
 * 调用 DeepSeek API 批量评估文章相关度
 * @param {Array} articles - 文章列表
 * @returns {Array} 带评分结果的文章
 */
async function assessBatch(articles) {
  if (!articles.length) return [];

  const userPrompt = articles.map((a, i) =>
    `[${i}] 标题：${a.title}\n摘要：${(a.summary || '无').slice(0, 300)}\n来源：${a.source}\n---`
  ).join('\n');

  try {
    const response = await fetch(`${DEEPSEEK_CONFIG.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: DEEPSEEK_CONFIG.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `请评估以下新闻的相关度：\n\n${userPrompt}` },
        ],
        max_tokens: DEEPSEEK_CONFIG.maxTokens,
        temperature: DEEPSEEK_CONFIG.temperature,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`DeepSeek API ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('DeepSeek 返回为空');

    const parsed = JSON.parse(content);
    return parsed.results || [];

  } catch (err) {
    console.error(`  ❌ DeepSeek 评估失败: ${err.message}`);
    // 降级方案：使用关键词匹配
    return fallbackKeywordMatch(articles);
  }
}

/**
 * 关键词匹配降级方案（DeepSeek 不可用时）
 */
function fallbackKeywordMatch(articles) {
  return articles.map((article, index) => {
    const text = `${article.title} ${article.summary}`.toLowerCase();
    let bestScore = 0;
    let bestCategory = null;

    for (const interest of USER_INTERESTS) {
      const matchCount = interest.keywords.filter(kw =>
        text.includes(kw.toLowerCase())
      ).length;
      if (matchCount > bestScore) {
        bestScore = Math.min(matchCount * 2, 10);
        bestCategory = interest.label;
      }
    }

    return {
      index,
      relevant: bestScore >= SCHEDULE_CONFIG.relevanceThreshold,
      score: bestScore,
      category: bestCategory,
      reason: bestCategory ? '关键词匹配' : '不相关',
    };
  });
}

/**
 * 主入口：评估文章列表，返回值得推送的文章
 */
export async function assessArticles(articles) {
  if (!articles.length) {
    console.log('  📭 没有新文章需要评估');
    return [];
  }

  console.log(`  🤖 DeepSeek 正在评估 ${articles.length} 篇文章...`);

  // DeepSeek 有上下文长度限制，分批评估，每批15篇
  const BATCH_SIZE = 15;
  const results = [];

  for (let i = 0; i < articles.length; i += BATCH_SIZE) {
    const batch = articles.slice(i, i + BATCH_SIZE);
    const assessments = await assessBatch(batch);

    for (const assessment of assessments) {
      const article = batch[assessment.index];
      if (!article) continue;

      results.push({
        ...article,
        relevant: assessment.relevant,
        score: assessment.score,
        category: assessment.category,
        reason: assessment.reason,
      });
    }

    // 批间间隔，避免限流
    if (i + BATCH_SIZE < articles.length) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  // 筛选出相关文章
  const relevant = results
    .filter(r => r.relevant)
    .sort((a, b) => b.score - a.score);

  console.log(`  ✅ 评估完成：${relevant.length}/${articles.length} 篇值得推送`);
  return relevant;
}
