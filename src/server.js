import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, '..', 'public');

// 内存中的最新数据（由 index.js 更新）
let latestData = {
  articles: [],
  timeStr: '',
  totalPushed: 0,
  cycleCount: 0,
  history: [], // 最近几轮的历史
};

export function updateDashboard(articles, stats) {
  const now = new Date();
  latestData.articles = articles.map(a => ({
    title: a.title,
    summary: (a.summary || '').slice(0, 200),
    link: a.link,
    source: a.source,
    category: a.category || '📌 其他',
    score: a.score,
    reason: a.reason,
  }));
  latestData.timeStr = now.toLocaleString('zh-CN', {
    month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  latestData.totalPushed = stats.totalPushed;
  latestData.cycleCount = stats.cycleCount;

  // 添加历史记录
  latestData.history.unshift({
    time: latestData.timeStr,
    count: articles.length,
    categories: [...new Set(articles.map(a => a.category || '📌 其他'))],
  });
  // 保留最近 50 条
  if (latestData.history.length > 50) {
    latestData.history = latestData.history.slice(0, 50);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

export function startServer(port) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);

    // API: 获取最新数据
    if (url.pathname === '/api/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(latestData));
      return;
    }

    // 其他：静态文件
    let filePath = url.pathname === '/' ? '/index.html' : url.pathname;
    filePath = join(PUBLIC_DIR, filePath);

    // 安全检查：确保路径在 public 目录内
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
      const content = readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    } catch (err) {
      res.writeHead(500);
      res.end('Internal Server Error');
    }
  });

  server.listen(port, () => {
    console.log(`  🌐 资讯仪表盘已启动 → http://localhost:${port}`);
  });

  return server;
}
