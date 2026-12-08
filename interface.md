# 金卡展示接口 v1

本接口只传递展示资料，不提供抽奖或成绩认证。随机分数、当日排名和正式中奖存档均由QQBot插件管理。网页不访问QQ、机器人管理接口或语言模型。

## 互动链接

格式：`https://northglass-lab.github.io/#name=...&date=YYYY-MM-DD&b=g01&award=1`。

使用URLSearchParams编码片段，禁止直接拼接未编码昵称。片段字段不参与网页HTTP请求，但转发链接会转发其中的展示资料。

| 字段 | 含义 | 限制与行为 |
| --- | --- | --- |
| name | 展示昵称 | 最多32个Unicode字符；缺失时为“样卡体验者” |
| date | 北京时间的抽取日期 | 有效的YYYY-MM-DD；样卡缺失时使用当前北京时间日期 |
| b | 固定祝福编号 | 新金卡使用g01～g08；编号不随库排序改变 |
| blessing | 历史文字祝福 | 兼容旧链接或未知的历史自定义文案，最多64个Unicode字符 |
| award | 正式满分展示标记 | 仅值1生效，且date有效；北京时间次日00:00结束展示 |

无award标记的是样卡，不代表真实抽取结果。历史avatar参数会被忽略。链接不得放入QQ登录凭据、管理令牌或用户ID；正式中奖记录以机器人端为准。

`shared/gold-blessings.js` 定义8句当前满分随机文案和固定编号。l01～l04仅还原旧的满分文案，不参与新抽取；已有档案不重写。已发布编号不可改写或复用，新增文案应追加新编号。有效b优先于blessing，未知b回退到历史文字或默认g01。缺失文案使用g01。机器人与网页使用同一库文件，构建链接时自动将已知原文转换成编号。

`shared/pages-card.js` 导出 `pagesBase(value)`、`buildPagesCardLink(base, fields)` 和 `readPagesCard(fragment, today)`。QQBot插件内的同名协议模块与此文件保持一致。

```js
import { buildPagesCardLink } from './shared/pages-card.js';
const link = buildPagesCardLink('https://northglass-lab.github.io/', {
  name: '样卡体验者', date: '2026-12-08',
  blessing: '愿那些尚未说出口的期待，都在今天得到温柔的回应。', award: true
});
```

QQ文本发送流程可能清理Markdown，插件会额外对片段中的星号、下划线做百分号编码。网页经URLSearchParams还原后按文本显示，不作为HTML执行。

## 同一源码的两个输出

- GitHub Pages：`node build.mjs --pages --publish-root`，使用链接片段读取姓名和祝福。等待点击问号卡背，放大翻面后启用追踪。
- QQBot静图：集成目录内运行 `node build.mjs`，将成品写入插件web目录。渲染器通过 `window.__LUCK_CARD__` 注入同样的展示字段，跳过问号和动画，并等待 `document.documentElement.dataset.cardReady === 'true'` 后截取1000×1280静图。

保留的同源服务模式为 `/luck/card/日期/不透明令牌` 与 `/luck/data/日期/不透明令牌`，由既有QQBot插件提供。启用pagesUrl时优先发送Pages链接，不需要新增服务器接口。

## QQBot发奖顺序

正常100分仍参与群排名，先发送最终金卡PNG，再单独发送互动链接。普通人品卡、0分凭证、排行榜及自发rp行为保持原有流程。金卡不请求头像，不生成头像缩略图。

限时私聊调试只对指定账号的私聊生效：强制测试100分，不写正式抽取、金卡存档或群排名；链接不带award。截止后自动恢复正常抽取。

私聊调试卡面使用g01的正常祝福，测试标记留在外部消息及链接的样卡状态中，不把测试说明当作祝福传入链接。
