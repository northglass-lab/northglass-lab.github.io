// 编号一经发布不可复用或改写；新增文案使用新编号，历史编号只用于还原旧卡。
export const GOLD_BLESSINGS = Object.freeze([
  { id: 'g01', text: '愿那些尚未说出口的期待，都在今天得到温柔的回应。' },
  { id: 'g02', text: '愿你认真种下的心愿，在某个清晨悄悄开花。' },
  { id: 'g03', text: '愿你有所奔赴，也有闲暇，看一朵云慢慢经过。' },
  { id: 'g04', text: '愿重逢不必等太久，想说的话，都来得及说。' },
  { id: 'g05', text: '愿你所珍惜的，恰好也在温柔地珍惜着你。' },
  { id: 'g06', text: '愿你推开窗时，风里已有远方捎来的消息。' },
  { id: 'g07', text: '愿故事翻过这一页，下一行，恰好写着你的欢喜。' },
  { id: 'g08', text: '愿你偶然想起今天，嘴角仍有一点藏不住的笑意。' }
].map(Object.freeze));

const LEGACY = [
  { id: 'l01', text: '满分好运！愿你今天事事顺心。' },
  { id: 'l02', text: '愿你今天的愿望，都收到满分回应。' },
  { id: 'l03', text: '愿好运为你开路，快乐与你同行。' },
  { id: 'l04', text: '愿所有美好，都与你撞个满怀。' }
];
const all = [...GOLD_BLESSINGS, ...LEGACY];
export function goldBlessingText(id) { return all.find(item => item.id === id)?.text; }
export function goldBlessingId(text) { return all.find(item => item.text === text)?.id; }
