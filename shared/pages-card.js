import { GOLD_BLESSINGS, goldBlessingId, goldBlessingText } from './gold-blessings.js';
export { GOLD_BLESSINGS } from './gold-blessings.js';

export function pagesBase(value) {
  try {
    const url = new URL(String(value ?? '').trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) return '';
    return url.href;
  } catch { return ''; }
}

function clip(value, size) {
  return Array.from(String(value ?? '').trim()).slice(0, size).join('');
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readPagesCard(fragment, today) {
  const fields = new URLSearchParams(fragment.replace(/^#/, ''));
  const date = fields.get('date');
  const award = fields.get('award') === '1' && validDate(date);
  return {
    date: validDate(date) ? date : today,
    name: clip(fields.get('name'), 32) || '样卡体验者',
    blessing: goldBlessingText(fields.get('b')) || clip(fields.get('blessing'), 64) || GOLD_BLESSINGS[0].text,
    serial: award ? '每日人品 · 满分纪念' : '联调样卡 · 非真实抽取结果',
    expiresAt: award ? Date.parse(`${date}T16:00:00Z`) : undefined
  };
}

export function buildPagesCardLink(base, { name, date, blessing, award = false }) {
  const address = pagesBase(base);
  if (!address || !validDate(date) || !clip(name, 32)) throw new Error('金卡链接缺少有效地址、昵称或日期');
  const url = new URL(address);
  const text = clip(blessing, 64) || GOLD_BLESSINGS[0].text;
  const id = goldBlessingId(text);
  const fields = new URLSearchParams({ name: clip(name, 32), date });
  if (id) fields.set('b', id);
  else fields.set('blessing', text); // 未知的历史/自定义文案保留原文，避免静图和网页不一致。
  if (award) fields.set('award', '1');
  url.hash = fields.toString();
  return url.href;
}

