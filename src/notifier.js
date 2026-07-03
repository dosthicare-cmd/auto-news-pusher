import { exec } from 'child_process';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { NOTIFY_CHANNELS, PUSH_CONFIG, SERVER_PORT } from './config.js';

// ═══════════════════════════════════════════════════════════════════════
// 消息构建
// ═══════════════════════════════════════════════════════════════════════

function buildMarkdown(articles) {
  const now = new Date();
  const timeStr = now.toLocaleString('zh-CN', {
    hour: '2-digit', minute: '2-digit', month: 'long', day: 'numeric',
  });

  const groups = {};
  for (const article of articles) {
    const cat = article.category || '📌 其他';
    if (!groups[cat]) groups[cat] = [];
    if (groups[cat].length < 5) groups[cat].push(article);
  }

  let md = `# 🔔 资讯速递\n> ${timeStr} · 共 ${articles.length} 条相关资讯\n\n`;

  for (const [category, items] of Object.entries(groups)) {
    md += `## ${category}\n`;
    for (const item of items) {
      const title = item.title.replace(/[\[\]]/g, '').trim();
      const summary = (item.summary || '').slice(0, 120).replace(/\n/g, ' ');
      const source = item.source || '';
      const score = item.score ? `\`${item.score}/10\`` : '';

      md += `- **[${title}](${item.link})** ${score}\n`;
      if (summary) md += `  > ${summary}\n`;
      if (source) md += `  ~ ${source}\n`;
    }
    md += '\n';
  }

  return md;
}

// ═══════════════════════════════════════════════════════════════════════
// 渠道 1：Windows 桌面通知（电脑）
// ═══════════════════════════════════════════════════════════════════════

async function pushWindowsToast(articles) {
  const dashboardUrl = `http://localhost:${SERVER_PORT}`;
  const count = articles.length;

  // 清理标题中的特殊字符，只保留中文和 ASCII
  const clean = (s) => {
    let r = '';
    for (const ch of s) {
      const code = ch.codePointAt(0);
      // 保留：ASCII 可打印 (32-126)、中文 (0x4E00-0x9FFF, 0x3400-0x4DBF, 0x20000-0x2A6DF)、中文标点
      if ((code >= 32 && code <= 126) ||
          (code >= 0x4E00 && code <= 0x9FFF) ||
          (code >= 0x3400 && code <= 0x4DBF) ||
          (code >= 0x3000 && code <= 0x303F) ||  // CJK 标点
          (code >= 0xFF00 && code <= 0xFFEF) ||   // 全角字符
          code === 0x0A || code === 0x0D) {        // 换行
        r += ch;
      }
    }
    return r;
  };

  const previewLines = articles.slice(0, 3).map((a, i) =>
    `${i + 1}. ${clean(a.title).slice(0, 40)}`
  ).join('\n');

  // 构建 XML，写入临时文件（避免 PowerShell 字符串转义）
  const toastXml = `<?xml version="1.0" encoding="utf-8"?>
<toast activationType="protocol" launch="${dashboardUrl}" duration="long">
<visual>
<binding template="ToastGeneric">
<text>AI 资讯速递</text>
<text>发现 ${count} 条相关资讯</text>
<text>${previewLines}</text>
</binding>
</visual>
<actions>
<action content="打开仪表盘" arguments="${dashboardUrl}" activationType="protocol"/>
</actions>
<audio src="ms-winsoundevent:Notification.Mail"/>
</toast>`;

  const tmpFile = join(tmpdir(), `news-toast-${Date.now()}.xml`);
  writeFileSync(tmpFile, toastXml, 'utf-8');

  // 确保开始菜单有快捷方式（Windows 要求 AppId 必须注册才能弹通知）
  const appId = 'AI-News-Push';
  const startMenuDir = join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  const shortcutPath = join(startMenuDir, `${appId}.lnk`);

  if (!existsSync(shortcutPath)) {
    const psSetup = [
      `$ws=New-Object -ComObject WScript.Shell`,
      `$sc=$ws.CreateShortcut('${shortcutPath.replace(/\\/g, '\\\\')}')`,
      `$sc.TargetPath='powershell.exe'`,
      `$sc.Arguments='-NoProfile -Command ""'`,
      `$sc.WorkingDirectory='${process.cwd().replace(/\\/g, '\\\\')}'`,
      `$sc.Save()`,
    ].join(';');

    exec(`powershell -NoProfile -NonInteractive -Command "${psSetup}"`, () => {});
  }

  // PowerShell: 读 XML 文件 → 弹通知 → 删临时文件
  const psScript = [
    `[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]|Out-Null`,
    `[Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom,ContentType=WindowsRuntime]|Out-Null`,
    `$xml=New-Object Windows.Data.Xml.Dom.XmlDocument`,
    `$xml.Load('${tmpFile.replace(/\\/g, '\\\\')}')`,
    `$toast=[Windows.UI.Notifications.ToastNotification]::new($xml)`,
    `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${appId}').Show($toast)`,
    `Remove-Item '${tmpFile.replace(/\\/g, '\\\\')}'`,
  ].join(';');

  const base64 = Buffer.from(psScript, 'utf16le').toString('base64');

  return new Promise((resolve) => {
    exec(`powershell -NoProfile -NonInteractive -EncodedCommand ${base64}`, (err) => {
      if (err) {
        console.error(`  ❌ [Windows通知] 失败: ${err.message.slice(0, 150)}`);
        try { existsSync(tmpFile) && unlinkSync(tmpFile); } catch {}
        resolve(false);
      } else {
        console.log('  ✅ [Windows通知] 桌面弹窗已触发');
        resolve(true);
      }
    });
  });
}

// ═══════════════════════════════════════════════════════════════════════
// 渠道 2：Bark → iPhone（手机）
// ═══════════════════════════════════════════════════════════════════════

async function pushToBark(articles) {
  let deviceKey = process.env.BARK_DEVICE_KEY;
  if (!deviceKey) {
    console.warn('  ⚠️  未配置 BARK_DEVICE_KEY，跳过手机推送');
    return false;
  }

  // 兼容：如果用户粘贴的是完整 URL，自动提取 Key
  const match = deviceKey.match(/api\.day\.app\/([^/]+)/);
  if (match) deviceKey = match[1];

  // 构建推送内容（每条含来源）
  let body = '';
  const groups = {};
  for (const a of articles) {
    const cat = a.category || '📌 其他';
    if (!groups[cat]) groups[cat] = [];
    if (groups[cat].length < 8) groups[cat].push(a);
  }
  for (const [cat, items] of Object.entries(groups)) {
    body += `\n${cat}\n`;
    for (const item of items) {
      const src = item.source ? ` — ${item.source}` : '';
      const score = item.score ? ` [${item.score}]` : '';
      body += `• [${item.title.slice(0, 60)}](${item.link})${score}${src}\n`;
    }
  }

  // 按长度拆分
  const messages = [];
  let current = `资讯速递 · ${articles.length}条`;
  for (const line of body.split('\n')) {
    if ((current + '\n' + line).length > 4000) {
      messages.push(current);
      current = line;
    } else {
      current += '\n' + line;
    }
  }
  if (current) messages.push(current);

  try {
    for (let i = 0; i < messages.length; i++) {
      const res = await fetch('https://api.day.app/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_key: deviceKey,
          title: i === 0 ? `资讯速递 · ${articles.length}条` : '(续)',
          body: messages[i],
          group: 'AI资讯',
          // 不传 url，点击通知进入 Bark 消息看板而非跳转外部链接
        }),
      });
      const result = await res.json();
      if (result.code !== 200) {
        console.error(`  ❌ [Bark] 推送失败: ${result.message || JSON.stringify(result)}`);
        return false;
      }
      if (i < messages.length - 1) {
        await new Promise(r => setTimeout(r, 500));
      }
    }
    console.log('  ✅ [Bark→iPhone] 手机已收到推送');
    return true;
  } catch (err) {
    console.error(`  ❌ [Bark] 异常: ${err.message}`);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// 渠道 3：企业微信（保留）
// ═══════════════════════════════════════════════════════════════════════

function splitMessage(markdown) {
  const maxBytes = PUSH_CONFIG.maxMessageLength;
  const messages = [];
  let current = '';
  let currentBytes = 0;

  const lines = markdown.split('\n');
  for (const line of lines) {
    const lineBytes = new TextEncoder().encode(line + '\n').length;
    if (currentBytes + lineBytes > maxBytes && current.length > 0) {
      messages.push(current);
      current = '';
      currentBytes = 0;
    }
    if (current === '') {
      current = '# 🔔 资讯速递（续）\n';
      currentBytes = new TextEncoder().encode(current).length;
    }
    current += line + '\n';
    currentBytes += lineBytes;
  }
  if (current) messages.push(current);
  return messages;
}

async function pushToWeChat(markdown) {
  if (!PUSH_CONFIG.webhookUrl || PUSH_CONFIG.webhookUrl.includes('your_key_here')) {
    console.warn('  ⚠️  未配置企业微信 Webhook，跳过');
    return false;
  }

  const messages = splitMessage(markdown);
  for (let i = 0; i < messages.length; i++) {
    const payload = { msgtype: 'markdown', markdown: { content: messages[i] } };
    try {
      const res = await fetch(PUSH_CONFIG.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (result.errcode !== 0) {
        console.error(`  ❌ [企业微信] 失败: ${result.errmsg}`);
        return false;
      }
      console.log(`  ✅ [企业微信] 成功${messages.length > 1 ? ` (${i + 1}/${messages.length})` : ''}`);
    } catch (err) {
      console.error(`  ❌ [企业微信] 异常: ${err.message}`);
      return false;
    }
    if (i < messages.length - 1) await new Promise(r => setTimeout(r, 1000));
  }
  return true;
}

// ═══════════════════════════════════════════════════════════════════════
// 渠道路由
// ═══════════════════════════════════════════════════════════════════════

const CHANNEL_MAP = {
  toast:  { name: 'Windows桌面通知(电脑)', fn: (_, articles) => pushWindowsToast(articles) },
  bark:   { name: 'Bark→iPhone(手机)',    fn: (_, articles) => pushToBark(articles) },
  wechat: { name: '企业微信',              fn: (markdown) => pushToWeChat(markdown) },
};

export async function pushArticles(articles) {
  if (!articles || !articles.length) {
    console.log('  📭 没有需要推送的文章');
    return;
  }

  console.log(`  📤 正在推送 ${articles.length} 篇文章...`);
  console.log(`  📡 启用渠道: ${NOTIFY_CHANNELS.join(', ')}`);

  const markdown = buildMarkdown(articles);
  const results = {};

  for (const channel of NOTIFY_CHANNELS) {
    const handler = CHANNEL_MAP[channel];
    if (!handler) {
      console.warn(`  ⚠️  未知渠道 "${channel}"，支持: ${Object.keys(CHANNEL_MAP).join(', ')}`);
      continue;
    }
    try {
      const ok = await handler.fn(markdown, articles);
      results[channel] = ok;
    } catch (err) {
      console.error(`  ❌ [${handler.name}] 异常: ${err.message}`);
      results[channel] = false;
    }
  }

  const successCount = Object.values(results).filter(Boolean).length;
  if (successCount > 0) {
    console.log(`  🎉 成功推送到 ${successCount} 个渠道`);
  } else {
    console.log('  ⚠️  所有渠道推送均失败，请检查配置');
  }
  return results;
}
