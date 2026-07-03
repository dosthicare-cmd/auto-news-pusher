import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { SCHEDULE_CONFIG, SEEN_FILE, DATA_DIR, SERVER_PORT, PUSH_HOUR, PUSH_MINUTE } from './config.js';
import { fetchAllFeeds, dedupArticles } from './collector.js';
import { assessArticles } from './filter.js';
import { pushArticles } from './notifier.js';
import { startServer, updateDashboard } from './server.js';

// 保存 PID 以便停止脚本能精确定位
const PID_FILE = join(DATA_DIR, 'pid.txt');

// ─── 状态持久化 ───

function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadSeen() {
  try {
    if (existsSync(SEEN_FILE)) {
      const data = JSON.parse(readFileSync(SEEN_FILE, 'utf-8'));
      const seenSet = new Set(data.seen || []);
      console.log(`📂 已加载 ${seenSet.size} 条历史记录`);
      return { seenSet, stats: data.stats || { totalPushed: 0, cycleCount: 0 } };
    }
  } catch (err) {
    console.warn(`⚠️ 读取历史记录失败: ${err.message}`);
  }
  return { seenSet: new Set(), stats: { totalPushed: 0, cycleCount: 0 } };
}

function saveSeen(seenSet, stats) {
  try {
    ensureDir();
    const arr = Array.from(seenSet);
    const trimmed = arr.length > 50000 ? arr.slice(-50000) : arr;
    writeFileSync(SEEN_FILE, JSON.stringify({
      seen: trimmed,
      stats,
      updatedAt: new Date().toISOString(),
    }));
  } catch (err) {
    console.error(`❌ 保存历史记录失败: ${err.message}`);
  }
}

// ─── 核心流程 ───

async function runCycle({ seenSet, stats }) {
  console.log('\n' + '='.repeat(50));
  console.log(`🔄 轮询周期开始 — ${new Date().toLocaleString('zh-CN')}`);

  try {
    // 1. 抓取
    const allArticles = await fetchAllFeeds();

    // 2. 去重
    const newArticles = dedupArticles(allArticles, seenSet);

    if (newArticles.length === 0) {
      console.log('  ✅ 没有新文章，跳过本轮');
      return false;
    }

    // 3. AI 评估
    const relevant = await assessArticles(newArticles);

    if (relevant.length === 0) {
      console.log('  💤 本轮没有与兴趣匹配的文章');
      return false;
    }

    // 4. 更新仪表盘数据（在推送之前，面板能立刻看到）
    stats.cycleCount++;
    stats.totalPushed += relevant.length;
    updateDashboard(relevant, stats);

    // 5. 推送
    await pushArticles(relevant);

    return true;

  } catch (err) {
    console.error(`❌ 轮询出错: ${err.message}`);
    console.error(err.stack);
    return false;
  }
}

// ─── 启动 ───

function printBanner() {
  console.log(`
╔══════════════════════════════════════════╗
║    📡 AI 资讯推送系统（后台运行）       ║
║    抓取 → DeepSeek 筛选 → 推送           ║
╚══════════════════════════════════════════╝
  `);
  console.log(`⏰  推送时间: 每天 ${String(PUSH_HOUR).padStart(2,'0')}:${String(PUSH_MINUTE).padStart(2,'0')}`);
  console.log(`🎯 相关度阈值: ${SCHEDULE_CONFIG.relevanceThreshold}/10`);
  console.log(`📡 推送渠道: ${(process.env.NOTIFY_CHANNELS || 'toast,serverchan')}`);
  console.log(`🌐 本地页面: http://localhost:${SERVER_PORT}`);
  console.log(`📊 数据文件: ${SEEN_FILE}`);
}

// ─── 定时调度 ───

/**
 * 计算距离下一次推送时间的毫秒数
 */
function getMsUntilNext(hour, minute) {
  const now = new Date();
  const target = new Date(now);
  target.setHours(hour, minute, 0, 0);

  if (target <= now) {
    // 今天的时间已过，推到明天
    target.setDate(target.getDate() + 1);
  }

  return target.getTime() - now.getTime();
}

// ─── 主循环 ───

async function main() {
  printBanner();

  // 启动本地仪表盘（后台运行，不自动打开浏览器）
  startServer(SERVER_PORT);

  // 记录 PID 供停止脚本使用
  ensureDir();
  writeFileSync(PID_FILE, String(process.pid), 'utf-8');

  const state = loadSeen();

  // 立即运行首轮（如果今天 10 点还没到，相当于提前跑一次；如果过了 10 点也跑一次）
  console.log('\n🚀 立即执行首轮抓取…');
  await runCycle(state);
  saveSeen(state.seenSet, state.stats);

  // 计算下一次定时
  function scheduleNext() {
    const delay = getMsUntilNext(PUSH_HOUR, PUSH_MINUTE);
    const nextTime = new Date(Date.now() + delay);
    console.log(`\n⏰ 下次推送: ${nextTime.toLocaleString('zh-CN', { month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' })}`);
    console.log(`   距离下次: ${Math.round(delay / 1000 / 60)} 分钟后\n`);

    setTimeout(async () => {
      await runCycle(state);
      saveSeen(state.seenSet, state.stats);
      console.log(`📊 统计: 累计推送 ${state.stats.totalPushed} 条`);
      scheduleNext(); // 安排下一次
    }, delay);
  }

  scheduleNext();

  // 优雅退出
  process.on('SIGINT', () => {
    console.log('\n\n👋 正在保存状态并退出...');
    saveSeen(state.seenSet, state.stats);
    try { existsSync(PID_FILE) && writeFileSync(PID_FILE, '', 'utf-8'); } catch {}
    console.log('✅ 状态已保存，再见！');
    process.exit(0);
  });

  process.on('uncaughtException', (err) => {
    console.error(`💥 未捕获异常: ${err.message}`);
    saveSeen(state.seenSet, state.stats);
  });
}

main();
