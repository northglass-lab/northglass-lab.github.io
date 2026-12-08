import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const pagesDemo = process.argv.includes('--pages');
const out = pagesDemo ? path.join(root, 'dist/github-pages') : path.resolve(root, '../QQ Agent/resources/app/plugins/daily-rp/web');
const pluginContract = path.resolve(root, '../QQ Agent/resources/app/plugins/daily-rp/pages-card.js');
const contract = fs.existsSync(pluginContract) ? pluginContract : path.join(root, 'shared/pages-card.js');
const publicPath = pagesDemo ? './' : '/luck/';
await build({
  configFile: false, root, plugins: [svelte()],
  resolve: { alias: { '@gold/pages-card': contract } },
  define: { __GOLD_PAGES_DEMO__: JSON.stringify(pagesDemo) },
  build: {
    outDir: out, emptyOutDir: false, target: 'es2020', minify: true,
    lib: { entry: path.join(root, 'src/main.js'), name: 'LuckCard', formats: ['iife'], fileName: () => 'card.js', cssFileName: 'card' }
  }
});
const policy = pagesDemo ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; font-src data:">` : '';
const title = pagesDemo ? '天选金卡工坊' : '天选 · 每日人品纪念卡';
function asset(name) {
  const href = publicPath + name;
  if (!pagesDemo) return href;
  const version = createHash('sha256').update(fs.readFileSync(path.join(out, name))).digest('hex').slice(0, 12);
  return `${href}?v=${version}`;
}
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">${policy}<title>${title}</title><link rel="stylesheet" href="${asset('card.css')}"></head><body><div id="app"></div><script defer src="${asset('card.js')}"></script></body></html>`);
fs.copyFileSync(path.join(root, 'node_modules/@fontsource/cinzel/LICENSE'), path.join(out, 'Cinzel-LICENSE.txt'));
fs.copyFileSync(path.join(root, 'src/fonts/Bodoni-Moda-LICENSE.txt'), path.join(out, 'Bodoni-Moda-LICENSE.txt'));
if (pagesDemo) {
  fs.copyFileSync(path.join(root, 'node_modules/svelte/LICENSE.md'), path.join(out, 'Svelte-LICENSE.txt'));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  fs.copyFileSync(path.join(root, 'pages-README.md'), path.join(out, 'README.md'));
  if (out !== root) fs.copyFileSync(path.join(root, 'interface.md'), path.join(out, 'interface.md'));
  if (process.argv.includes('--publish-root')) {
    for (const name of fs.readdirSync(out)) fs.copyFileSync(path.join(out, name), path.join(root, name));
  }
}
console.log(pagesDemo ? '已生成 GitHub Pages 演示文件。' : '已生成插件 web 静态文件；云端不需要 npm 或构建工具。');
