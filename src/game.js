import { BattleScene } from './scene3d.js';

// 《無盡星港》本機版：掛機艦隊養成 + 平台商業模式模擬（無真實付款）
const SAVE_KEY = 'endless-starport-save-v1';
const $ = s => document.querySelector(s);
const fmt = n => {
  n = Math.floor(n);
  if (n >= 1e8) return (n / 1e8).toFixed(2) + '億';
  if (n >= 1e4) return (n / 1e4).toFixed(1) + '萬';
  return n.toLocaleString('zh-Hant');
};
const today = () => new Date().toISOString().slice(0, 10);

const ENEMIES = {
  drone:   { name: '無人機群', hp: 60,   dps: 2,  credits: 16, alloy: 5 },
  raider:  { name: '掠奪艦',   hp: 150,  dps: 5,  credits: 34, alloy: 11 },
  cruiser: { name: '敵巡洋艦', hp: 380,  dps: 11, credits: 72, alloy: 24 },
  carrier: { name: '敵航空母艦', hp: 850, dps: 18, credits: 150, alloy: 52 },
  boss:    { name: 'BOSS · 無畏艦', hp: 2600, dps: 30, credits: 620, alloy: 220 }
};
const enemyForStage = (stage, kills) => {
  if (kills >= 10) return 'boss';
  const pool = stage < 2 ? ['drone', 'drone', 'raider']
    : stage < 4 ? ['drone', 'raider', 'raider', 'cruiser']
    : stage < 7 ? ['raider', 'cruiser', 'cruiser', 'carrier']
    : ['cruiser', 'carrier', 'carrier', 'raider'];
  return pool[(Math.random() * pool.length) | 0];
};

const UPGRADES = [
  { id: 'firepower', name: '艦隊火力', desc: '主炮與飛彈傷害提升', base: 40, growth: 1.55 },
  { id: 'hull', name: '艦體裝甲', desc: '艦隊耐久與自動維修提升', base: 36, growth: 1.52 },
  { id: 'harvest', name: '採集無人機', desc: '掛機採集金幣與合金提升', base: 30, growth: 1.5 },
  { id: 'port', name: '星港設施', desc: '全資源產出與市集折扣提升', base: 90, growth: 1.68 }
];

const COMPANIONS = [
  { id: 'c1', name: '咕咕', rarity: 'N', role: '採集員', power: 6, hue: 95 },
  { id: 'c2', name: '鐵匠阿諾', rarity: 'N', role: '維修師', power: 8, hue: 30 },
  { id: 'c3', name: '小螢', rarity: 'R', role: '導航員', power: 16, hue: 160 },
  { id: 'c4', name: '雷克斯', rarity: 'R', role: '炮手', power: 19, hue: 8 },
  { id: 'c5', name: '白澤', rarity: 'SR', role: '戰術官', power: 38, hue: 210 },
  { id: 'c6', name: '緋月', rarity: 'SR', role: '飛彈專家', power: 44, hue: 340 },
  { id: 'c7', name: '奧蘿拉', rarity: 'SSR', role: '艦隊司令', power: 92, hue: 45 },
  { id: 'c8', name: '夜梟', rarity: 'SSR', role: '磁軌炮射手', power: 104, hue: 265 }
];
const RATES = [['SSR', .03], ['SR', .17], ['R', .30], ['N', .50]];

const SLOTS = [
  { id: 'weapon', name: '主武器', icon: '<path d="M4 20 L16 8 M14 4 l6 6 M11 7 l6 6"/>' },
  { id: 'armor', name: '裝甲', icon: '<path d="M12 3 l7 3 v6 c0 5 -3 8 -7 9 c-4 -1 -7 -4 -7 -9 V6 Z"/>' },
  { id: 'engine', name: '引擎', icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2 v4 M12 18 v4 M2 12 h4 M18 12 h4"/>' },
  { id: 'core', name: '反應爐', icon: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(60 12 12)"/>' }
];
const GEAR_NAMES = {
  weapon: ['雙聯裝磁軌炮', '相位光束炮', '量子牽引光束', '重型粒子炮', '裂星者主炮'],
  armor: ['複合裝甲板', '相位屏障', '奈米修復甲', '黑曜石艦殼', '星塵護盾陣列'],
  engine: ['離子推進器', '脈衝引擎', '曲率輔助爐', '反物質噴口', '躍遷核心'],
  core: ['冷融合反應爐', '反物質電池', '零點能模組', '恆星熔爐', '奇點反應爐']
};
const RARITY_MULT = { N: 1, R: 1.7, SR: 2.9, SSR: 5 };

const MISSIONS = [
  { id: 'kills', name: '擊破 30 艘敵艦', target: 30, reward: { gems: 40 } },
  { id: 'upgrades', name: '升級任意設施 3 次', target: 3, reward: { credits: 300 } },
  { id: 'pulls', name: '招募夥伴 1 次', target: 1, reward: { gems: 30 } },
  { id: 'market', name: '市集交易 1 次', target: 1, reward: { alloy: 120 } },
  { id: 'skills', name: '施放主動技能 3 次', target: 3, reward: { honor: 25 } }
];

const SKILLS = [
  { id: 'orbital', name: '軌道轟炸', cd: 20, icon: '<path d="M12 3 v10 M6 9 l6 6 6-6 M4 21 h16"/>' },
  { id: 'shield', name: '緊急護盾', cd: 30, icon: '<path d="M12 3 l7 3 v6 c0 5 -3 8 -7 9 c-4 -1 -7 -4 -7 -9 V6 Z"/>' },
  { id: 'overdrive', name: '反應爐過載', cd: 45, icon: '<path d="M13 2 L5 13 h6 l-2 9 9-12 h-6 Z"/>' }
];

const EVENTS = [
  { title: '空間亂流帶', text: '前方航道出現亂流，艦隊必須調整航線。',
    choices: [
      { label: '穿越亂流', desc: '獲得合金，艦隊受損', apply: s => { gain(s, 'alloy', 90 * s.stage); s.fleetHp *= .82; return `採得合金 ${fmt(90 * s.stage)}，艦體受損`; } },
      { label: '繞行採礦區', desc: '獲得金幣', apply: s => { gain(s, 'credits', 160 * s.stage); return `獲得金幣 ${fmt(160 * s.stage)}`; } }
    ] },
  { title: '漂流貨櫃', text: '感測器發現一組無主貨櫃，封條完好。',
    choices: [
      { label: '開啟貨櫃', desc: '隨機裝備或星鑽', apply: s => Math.random() < .5 ? (addGear(s, rollRarity()), '開出裝備，已放入貨艙') : (gain(s, 'gems', 45), '獲得星鑽 45') },
      { label: '出售座標', desc: '獲得榮譽', apply: s => { gain(s, 'honor', 18); return '獲得榮譽 18'; } }
    ] },
  { title: '求救訊號', text: '一艘民用運輸船遭到掠奪艦追擊。',
    choices: [
      { label: '前往救援', desc: '獲得榮譽與金幣', apply: s => { gain(s, 'honor', 22); gain(s, 'credits', 120 * s.stage); return '救援成功，聲望提升'; } },
      { label: '繼續任務', desc: '採集效率短暫提升', apply: s => { s.buffHarvestUntil = Date.now() + 120000; return '採集效率提升 2 分鐘'; } }
    ] },
  { title: '黑市商人', text: '匿名商人提供一批來路不明的零件。',
    choices: [
      { label: '買下零件', desc: '花費金幣換合金', apply: s => { const c = 100 * s.stage; if (s.credits < c) return '金幣不足'; s.credits -= c; gain(s, 'alloy', 150 * s.stage); return `換得合金 ${fmt(150 * s.stage)}`; } },
      { label: '拒絕交易', desc: '什麼都不發生', apply: () => '商人消失在星塵中' }
    ] }
];

// 每波三選一強化：可疊加，存於 S.perks
const PERKS = [
  { id: 'firepower', icon: '✦', name: '主炮增幅', desc: '全艦隊火力 +12%' },
  { id: 'shield', icon: '⬢', name: '護盾擴容', desc: '艦隊耐久上限 +15%，並立即修復 20%' },
  { id: 'missiles', icon: '➤', name: '飛彈齊射模組', desc: '主炮齊射冷卻 -15%、齊射傷害 +30%' },
  { id: 'crit', icon: '◎', name: '弱點瞄準', desc: '暴擊率提升，暴擊傷害 +25%' },
  { id: 'repair', icon: '✚', name: '奈米維修群', desc: '立即修復 35% 艦體，自動維修速度 +60%' },
  { id: 'resources', icon: '◆', name: '採集擴編', desc: '擊破獎勵與掛機採集 +20%' },
  { id: 'evasion', icon: '≋', name: '機動閃避', desc: '敵方傷害 -9%（與移動閃避疊加）' },
  { id: 'cache', icon: '▣', name: '戰利品回收', desc: '立即獲得星鑽與合金補給' }
];
const perkCount = id => (S.perks && S.perks[id]) || 0;

// 劇情章節：隨星域解鎖，二選一影響資源／永久增益／後續文本
const STORY = [
  { id: 'ch1', stage: 1, title: '第一章 · 港外警報',
    lines: () => [
      ['港務AI「燈塔」', '指揮官，無盡星港外圍出現掠奪艦訊號。港口防禦圈只剩三成出力。'],
      ['副官 緋月', '旗艦主炮已充能。我們可以主動迎擊，或先疏散港區貨船——但敵人不會等我們。']
    ],
    choices: [
      { label: '主動迎擊', desc: '艦隊火力永久 +5%', apply: s => { s.story.buffs.dmg += .05; s.story.flags.aggressive = true; return '緋月：「這才是星港的作風。」全艦火力提升。'; } },
      { label: '掩護疏散', desc: '獲得金幣與榮譽', apply: s => { gain(s, 'credits', 350); gain(s, 'honor', 20); s.story.flags.guardian = true; return '貨船全數脫離，港區居民記住了你的旗艦。金幣 +350、榮譽 +20。'; } }
    ] },
  { id: 'ch2', stage: 2, title: '第二章 · 殘骸帶的訊號',
    lines: s => [
      ['感測員 小螢', s.story.flags.aggressive ? '上次迎擊的殘骸帶裡，有一段加密求救訊號……來源是失蹤的採礦船「灰雀號」。' : '你掩護過的貨船傳來座標：採礦船「灰雀號」在殘骸帶發出求救訊號。'],
      ['副官 緋月', '殘骸帶裡可能有埋伏，也可能有整船的合金礦。救，還是不救？']
    ],
    choices: [
      { label: '深入救援', desc: '獲得合金，艦體受損 15%', apply: s => { gain(s, 'alloy', 420); s.fleetHp *= .85; s.story.flags.rescued = true; return '灰雀號船員獲救，礦艙合金全數轉交星港。合金 +420。'; } },
      { label: '派出無人機偵查', desc: '獲得星鑽', apply: s => { gain(s, 'gems', 60); return '無人機帶回殘骸帶航線圖，賣給商會換得星鑽 +60。灰雀號的訊號……慢慢消失了。'; } }
    ] },
  { id: 'ch3', stage: 3, title: '第三章 · 黑市的邀請',
    lines: s => [
      ['匿名頻道', s.story.flags.rescued ? '「聽說你救了灰雀號。我們手上有軍規飛彈模組，只賣給……有信用的人。」' : '「星港指揮官，我們有軍規飛彈模組，價格好談——只要你別問來源。」'],
      ['副官 緋月', '黑市的貨通常有追蹤器。但我們的齊射系統確實需要升級。']
    ],
    choices: [
      { label: '買下模組', desc: '花費 600 金幣，齊射相關強化 +1 層', apply: s => { if (s.credits < 600) return '金幣不足，交易取消。緋月鬆了一口氣。'; s.credits -= 600; s.perks.missiles = (s.perks.missiles || 0) + 1; s.story.flags.blackmarket = true; return '模組裝上旗艦，齊射系統全面升級。'; } },
      { label: '通報港務局', desc: '獲得榮譽，護盾永久 +6%', apply: s => { gain(s, 'honor', 35); s.story.buffs.hull += .06; return '港務局突襲黑市據點，並為星港加裝了護盾增幅器。榮譽 +35。'; } }
    ] },
  { id: 'ch4', stage: 4, title: '第四章 · 靜默航道',
    lines: () => [
      ['感測員 小螢', '前方航道所有信標同時熄滅……這不是故障，是有人在「清場」。'],
      ['副官 緋月', '敵航空母艦的艦載機群正在展開。我們可以搶先突襲，或展開護盾硬撐第一波。']
    ],
    choices: [
      { label: '搶先突襲', desc: '艦隊火力永久 +6%，艦體受損 10%', apply: s => { s.story.buffs.dmg += .06; s.fleetHp *= .9; s.story.flags.ambush = true; return '齊射撕開了艦載機群，緋月在通訊裡大笑。火力永久提升。'; } },
      { label: '護盾硬撐', desc: '艦隊耐久永久 +8%，立即修復 30%', apply: s => { s.story.buffs.hull += .08; s.fleetHp = Math.min(maxFleetHp(), s.fleetHp + maxFleetHp() * .3); return '第一波攻擊被護盾全數擋下，維修班趁機搶修艦體。'; } }
    ] },
  { id: 'ch5', stage: 5, title: '第五章 · 星港的抉擇',
    lines: s => [
      ['港務AI「燈塔」', '星港反應爐輸出不足：維持防禦圈，或供應採集與市集，無法兼得。'],
      ['副官 緋月', s.story.flags.guardian ? '港區居民說，他們信任你的判斷。' : '商會和艦隊都在等你的命令，指揮官。']
    ],
    choices: [
      { label: '優先防禦圈', desc: '艦隊耐久永久 +10%', apply: s => { s.story.buffs.hull += .10; s.story.flags.defense = true; return '防禦圈光芒大盛，星港成為這片星域最難啃的骨頭。'; } },
      { label: '優先產能', desc: '採集永久 +12%，獲得星鑽', apply: s => { s.story.buffs.harvest += .12; gain(s, 'gems', 80); return '市集燈火通明，採集艦隊全速運轉。星鑽 +80。'; } }
    ] },
  { id: 'ch6', stage: 6, title: '第六章 · 無畏艦的陰影',
    lines: s => [
      ['感測員 小螢', '偵測到超大型艦體反應……是無畏艦。它的主炮口徑，比我們的旗艦還長。'],
      ['副官 緋月', s.story.flags.ambush ? '上次突襲的經驗還在。指揮官，下令吧——這次我們主動出擊。' : '退無可退了。星港的存亡，就看這一戰。']
    ],
    choices: [
      { label: '全艦隊決戰', desc: '艦隊火力永久 +10%', apply: s => { s.story.buffs.dmg += .10; s.story.flags.finale = '決戰'; return '全艦隊主炮同時轉向無畏艦。星港的旗幟，在炮火中升起。'; } },
      { label: '誘敵深入', desc: '獲得大量合金與金幣', apply: s => { gain(s, 'alloy', 900); gain(s, 'credits', 1200); s.story.flags.finale = '誘敵'; return '無畏艦被引入小行星帶，星港趁機回收了整片戰場的資源。'; } }
    ] }
];

function defaultState() {
  return {
    credits: 220, alloy: 60, gems: 320, honor: 0,
    stage: 1, kills: 0, totalKills: 0, fleetHp: 99999,
    upgrades: { firepower: 1, hull: 1, harvest: 1, port: 1 },
    companions: { c1: { level: 1, stars: 1 } }, pity: 0, pulls: 0,
    inventory: [], equipped: {}, nextUid: 1,
    dailyDate: today(), daily: {}, claimed: {},
    market: [], guildDonated: 0, expeditionClaimed: [],
    passXp: 0, passClaimed: [], passPremium: false, monthCardDate: '',
    speed: 1, auto: false, buffHarvestUntil: 0, buffDpsUntil: 0,
    perks: {}, killsSincePerk: 0,
    story: { done: [], choices: {}, flags: {}, buffs: { dmg: 0, hull: 0, harvest: 0 } },
    lastSeen: Date.now()
  };
}

let S = load();
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const merged = { ...defaultState(), ...JSON.parse(raw) };
      merged.perks = merged.perks || {};
      merged.killsSincePerk = merged.killsSincePerk || 0;
      const story = merged.story || {};
      merged.story = {
        done: story.done || [], choices: story.choices || {}, flags: story.flags || {},
        buffs: { dmg: 0, hull: 0, harvest: 0, ...(story.buffs || {}) }
      };
      return merged;
    }
  } catch (e) { /* 存檔損壞時以新存檔開始 */ }
  return defaultState();
}
function save() {
  S.lastSeen = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 忽略配額錯誤 */ }
}
function gain(s, key, amt) { s[key] = Math.max(0, (s[key] || 0) + amt); }

// 衍生數值
const up = id => S.upgrades[id] || 1;
const companionPower = () => Object.entries(S.companions).reduce((sum, [id, c]) => {
  const def = COMPANIONS.find(x => x.id === id);
  return sum + (def ? def.power * (1 + (c.level - 1) * .18) * (1 + (c.stars - 1) * .35) : 0);
}, 0);
const gearPower = () => Object.values(S.equipped).reduce((sum, uid) => {
  const g = S.inventory.find(x => x.uid === uid);
  return sum + (g ? g.power : 0);
}, 0);
const dps = () => {
  let v = (9 + up('firepower') * 7.5) * (1 + companionPower() / 220) + gearPower() * .55;
  v *= (1 + perkCount('firepower') * .12) * (1 + S.story.buffs.dmg);
  if (Date.now() < S.buffDpsUntil) v *= 2;
  return v;
};
const maxFleetHp = () => (100 + up('hull') * 46 + gearPower() * 1.4)
  * (1 + perkCount('shield') * .15) * (1 + S.story.buffs.hull);
const harvestRate = () => { // 每秒金幣
  let v = (1.1 + up('harvest') * .85) * (1 + (up('port') - 1) * .14);
  v *= (1 + perkCount('resources') * .2) * (1 + S.story.buffs.harvest);
  if (Date.now() < S.buffHarvestUntil) v *= 1.8;
  return v;
};
const powerRating = () => Math.round(dps() * 12 + maxFleetHp() * .8 + companionPower() * 3 + gearPower() * 4 + S.stage * 120);
const upgradeCost = def => Math.round(def.base * Math.pow(def.growth, up(def.id) - 1));

function rollRarity() {
  let r = Math.random();
  for (const [rarity, rate] of RATES) { if (r < rate) return rarity; r -= rate; }
  return 'N';
}
function addGear(s, rarity, slotId) {
  const slot = slotId || SLOTS[(Math.random() * SLOTS.length) | 0].id;
  const names = GEAR_NAMES[slot];
  const power = Math.round((6 + s.stage * 3.2) * RARITY_MULT[rarity] * (.85 + Math.random() * .4));
  const item = { uid: s.nextUid++, slot, rarity, power, name: names[(Math.random() * names.length) | 0] };
  s.inventory.push(item);
  return item;
}
function gearSellValue(g) { return Math.round(g.power * 4.2); }

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2400);
}
const logLines = [];
function log(msg) {
  logLines.unshift(msg); logLines.length = Math.min(logLines.length, 4);
  $('#battle-log').innerHTML = logLines.map(l => `<div>${l}</div>`).join('');
}
function modal(html, wide = false) {
  $('#modal-root').innerHTML = `<div class="modal-back"><div class="modal${wide ? ' wide' : ''}">${html}</div></div>`;
  if (typeof scene !== 'undefined') scene.setPaused(true);
  return $('#modal-root .modal');
}
function closeModal() {
  $('#modal-root').innerHTML = '';
  if (typeof scene !== 'undefined') scene.setPaused(false);
  setTimeout(processQueue, 60);
}

function portraitSVG(c) {
  const h = c.hue;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <rect width="100" height="100" fill="hsl(${h},28%,13%)"/>
    <circle cx="50" cy="42" r="30" fill="none" stroke="hsl(${h},70%,62%)" stroke-width="1.4" opacity=".65"/>
    <path d="M22 100 L30 72 Q50 60 70 72 L78 100 Z" fill="hsl(${h},32%,30%)"/>
    <path d="M34 44 Q34 20 50 18 Q66 20 66 44 L62 62 Q50 70 38 62 Z" fill="hsl(${h},38%,46%)"/>
    <path d="M38 44 h24 l-3 8 H41 Z" fill="#0b1116"/>
    <rect x="41" y="46.5" width="18" height="2.6" fill="hsl(${h},90%,72%)"/>
    <path d="M50 18 V8 M42 12 h16" stroke="hsl(${h},70%,62%)" stroke-width="2.4"/>
    <circle cx="50" cy="8" r="3" fill="hsl(${h},90%,70%)"/>
    <path d="M30 78 h40" stroke="hsl(${h},80%,60%)" stroke-width="3"/>
  </svg>`;
}
const slotIcon = slotId => `<svg viewBox="0 0 24 24">${SLOTS.find(s => s.id === slotId).icon}</svg>`;

// ---------- 戰鬥 ----------
const scene = new BattleScene($('#gl'), {
  onIntercept: () => log('近防炮攔截來襲飛彈'),
  onFrame: (dt) => tick(dt)
});
scene.speed = S.speed;
scene.setManualControl(!S.auto);
document.body.classList.toggle('auto-mode', S.auto);

let enemy = null;
function spawnEnemy() {
  const type = enemyForStage(S.stage, S.kills);
  const def = ENEMIES[type];
  const scale = Math.pow(1.42, S.stage - 1);
  enemy = { type, name: def.name, hp: def.hp * scale, maxHp: def.hp * scale, dps: def.dps * Math.pow(1.3, S.stage - 1), def };
  scene.setEnemy(type);
  if (type === 'boss') log(`星域 ${S.stage} BOSS 無畏艦接近中`);
}
function damageNumber(text, cls = '') {
  const c = scene.enemyCenter();
  c.x += (Math.random() - .5) * 3; c.y += 1.6 + Math.random();
  const p = scene.project(c);
  if (p.behind) return;
  const el = document.createElement('div');
  el.className = 'dmg ' + cls; el.textContent = text;
  el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  $('#dmg-layer').appendChild(el);
  setTimeout(() => el.remove(), 920);
}

const skillCd = { orbital: 0, shield: 0, overdrive: 0 };
let salvoCd = 0, focusUntil = 0, pendingPerk = false, storyNotified = new Set();
const salvoCooldown = () => 4 * Math.pow(.85, perkCount('missiles'));
const focusActive = () => Date.now() < focusUntil;
function fireSalvo() {
  if (S.auto || salvoCd > 0 || !enemy || $('#modal-root').innerHTML) return false;
  salvoCd = salvoCooldown();
  scene.salvo();
  const cs = scene.getCombatState();
  const amount = dps() * 3.4 * (1 + perkCount('missiles') * .3) * (1 + cs.rangeBonus) * (focusActive() ? 1.3 : 1);
  hurtEnemy(amount, true);
  log(`主炮齊射命中${focusActive() ? '（集火加成）' : ''}${cs.rangeBonus > .15 ? '（近距離加成）' : ''}`);
  renderCombatButtons();
  return true;
}
function activateFocus() {
  if (S.auto) return;
  focusUntil = Date.now() + 6000;
  scene.setFocus(true);
  $('#focus-marker').hidden = false;
  log('集火鎖定敵艦：6 秒內傷害 +30%');
  toast('集火鎖定！傷害 +30%');
}
let shieldUntil = 0, dmgAcc = 0, dmgTimer = 0, eventTimer = 75, saveTimer = 0, hudTimer = 0;

function castSkill(id) {
  if (skillCd[id] > 0) return false;
  const def = SKILLS.find(s => s.id === id);
  skillCd[id] = def.cd;
  S.daily.skills = (S.daily.skills || 0) + 1;
  if (id === 'orbital') {
    scene.orbitalStrike();
    hurtEnemy(dps() * 9, true);
    log('軌道轟炸命中敵艦');
  } else if (id === 'shield') {
    shieldUntil = Date.now() + 8000;
    scene.setShield(true);
    S.fleetHp = Math.min(maxFleetHp(), S.fleetHp + maxFleetHp() * .22);
    log('緊急護盾展開，艦體維修中');
  } else {
    S.buffDpsUntil = Date.now() + 10000;
    log('反應爐過載：火力翻倍 10 秒');
  }
  renderSkills(); refreshHud();
  return true;
}

function hurtEnemy(amount, crit = false) {
  if (!enemy) return;
  enemy.hp -= amount; dmgAcc += amount;
  if (crit) damageNumber(fmt(amount), 'crit');
  if (enemy.hp <= 0) killEnemy();
}
function killEnemy() {
  const isBoss = enemy.type === 'boss';
  const scale = Math.pow(1.35, S.stage - 1);
  const resMult = 1 + perkCount('resources') * .2;
  const credits = Math.round(enemy.def.credits * scale * (1 + (up('port') - 1) * .1) * resMult);
  const alloy = Math.round(enemy.def.alloy * scale * resMult);
  gain(S, 'credits', credits); gain(S, 'alloy', alloy);
  if (isBoss) gain(S, 'gems', 25);
  S.totalKills++; S.daily.kills = (S.daily.kills || 0) + 1;
  S.passXp += isBoss ? 60 : 6;
  scene.explodeEnemy(isBoss);
  damageNumber('擊破', 'kill');
  log(`擊破${enemy.name}，金幣 +${fmt(credits)}、合金 +${fmt(alloy)}`);
  if (Math.random() < (isBoss ? .9 : .16)) {
    const g = addGear(S, isBoss ? (Math.random() < .4 ? 'SR' : 'R') : rollRarity());
    log(`掉落裝備：${g.name}（${g.rarity}）`);
    toast(`獲得裝備 ${g.name}（${g.rarity}）`);
  }
  if (isBoss) { S.stage++; S.kills = 0; toast(`星域 ${S.stage} 已開啟`); }
  else S.kills++;
  S.killsSincePerk++;
  if (isBoss || S.killsSincePerk >= 5) { S.killsSincePerk = 0; pendingPerk = true; }
  spawnEnemy(); refreshHud(); save();
  setTimeout(processQueue, 700);
}

const keysDown = new Set(); let joyVec = { x: 0, y: 0 };
function updateMoveInput() {
  let forward = 0, lateral = 0;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) forward += 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) forward -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) lateral += 1;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) lateral -= 1;
  forward += -joyVec.y; lateral += joyVec.x;
  scene.setMoveVector(forward, lateral);
}
function tick(dt) {
  if (!enemy) spawnEnemy();
  updateMoveInput();
  const cs = scene.getCombatState();
  // 掛機採集
  gain(S, 'credits', harvestRate() * dt);
  gain(S, 'alloy', harvestRate() * .38 * dt);
  // 戰鬥傷害：手動模式自動火力較低，靠移動近戰、集火與齊射補上；AUTO 全自動
  const critRate = .5 + perkCount('crit') * .35;
  const crit = Math.random() < dt * critRate;
  const critMult = 2.2 * (1 + perkCount('crit') * .25);
  const modeMult = S.auto ? 1 : .62;
  const effDps = dps() * modeMult * (1 + cs.rangeBonus) * (focusActive() ? 1.3 : 1);
  hurtEnemy(effDps * dt * (crit ? critMult : 1), crit && dps() > 0);
  dmgTimer += dt;
  if (dmgTimer > .55 && dmgAcc > 0) { damageNumber(fmt(dmgAcc)); dmgAcc = 0; dmgTimer = 0; }
  // 敵方傷害：移動閃避 + 強化閃避，距離越遠傷害越低
  if (Date.now() > shieldUntil) {
    scene.setShield(false);
    const evasion = Math.min(.65, cs.evasion + perkCount('evasion') * .09);
    const rangeFactor = Math.max(.55, Math.min(1.15, cs.distance / 19));
    S.fleetHp -= enemy.dps * dt * (1 - evasion) * rangeFactor;
    if (S.fleetHp <= 0) {
      S.fleetHp = maxFleetHp() * .55;
      S.kills = Math.max(0, S.kills - 2);
      log('艦隊重創，緊急維修完成，進度後退');
      toast('艦隊緊急維修完成');
    }
  }
  // 自動維修
  S.fleetHp = Math.min(maxFleetHp(),
    S.fleetHp + maxFleetHp() * .004 * dt * up('hull') * (1 + perkCount('repair') * .6));
  // 技能冷卻與 AUTO
  let cdChanged = false;
  for (const id in skillCd) if (skillCd[id] > 0) { skillCd[id] = Math.max(0, skillCd[id] - dt); cdChanged = true; }
  if (salvoCd > 0) { salvoCd = Math.max(0, salvoCd - dt); renderCombatButtons(); }
  if (focusUntil && !focusActive()) {
    focusUntil = 0; scene.setFocus(false); $('#focus-marker').hidden = true;
  }
  if (S.auto) {
    for (const s of SKILLS) if (skillCd[s.id] <= 0) castSkill(s.id);
    if (salvoCd <= 0 && enemy) { // AUTO 也會自動齊射維持掛機效率
      salvoCd = salvoCooldown(); scene.salvo();
      hurtEnemy(dps() * 3.4 * (1 + perkCount('missiles') * .3), true);
    }
  }
  if (cdChanged) renderSkills();
  // 隨機事件
  eventTimer -= dt;
  if (eventTimer <= 0) {
    eventTimer = 80 + Math.random() * 60;
    if (!pendingPerk && !nextStoryChapter()) showEvent();
  }
  // 存檔與 HUD
  saveTimer += dt; hudTimer += dt;
  if (saveTimer > 3) { saveTimer = 0; save(); }
  if (hudTimer > .25) { hudTimer = 0; refreshHud(); }
}

function showEvent() {
  if ($('#modal-root').innerHTML) return;
  const ev = EVENTS[(Math.random() * EVENTS.length) | 0];
  const m = modal(`<h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="actions">${ev.choices.map((c, i) =>
      `<button class="btn ${i === 0 ? 'primary' : 'ghost'}" data-choice="${i}">${c.label}<br><small>${c.desc}</small></button>`).join('')}</div>`);
  m.querySelectorAll('[data-choice]').forEach(btn => btn.onclick = () => {
    const result = ev.choices[+btn.dataset.choice].apply(S);
    closeModal(); toast(result); log(`${ev.title}：${result}`); refreshHud(); save();
  });
}

// ---------- 三選一強化 ----------
function applyPerk(id) {
  S.perks[id] = perkCount(id) + 1;
  if (id === 'shield') S.fleetHp = Math.min(maxFleetHp(), S.fleetHp + maxFleetHp() * .2);
  if (id === 'repair') S.fleetHp = Math.min(maxFleetHp(), S.fleetHp + maxFleetHp() * .35);
  if (id === 'cache') { gain(S, 'gems', 35); gain(S, 'alloy', 160 * S.stage); }
  const def = PERKS.find(x => x.id === id);
  toast(`強化取得：${def.name}（${S.perks[id]} 層）`);
  log(`艦隊強化：${def.name} Lv.${S.perks[id]}`);
  renderPerkBar(); refreshHud(); save();
}
function showPerkChoice() {
  const pool = [...PERKS].sort(() => Math.random() - .5).slice(0, 3);
  if (S.auto) { // AUTO 掛機不中斷，自動隨機選一項
    applyPerk(pool[(Math.random() * pool.length) | 0].id);
    return;
  }
  const m = modal(`<h2>艦隊強化 · 三選一</h2>
    <p>這一波敵艦已被擊退。選擇一項強化立即生效，可與既有強化疊加。</p>
    <div class="perk-grid">${pool.map(perk => `
      <button class="perk-card" data-perk="${perk.id}">
        <span class="perk-ico">${perk.icon}</span>
        <h3>${perk.name}</h3><p>${perk.desc}</p>
        <span class="owned">${perkCount(perk.id) ? `目前 ${perkCount(perk.id)} 層 → ${perkCount(perk.id) + 1} 層` : '新強化'}</span>
      </button>`).join('')}</div>`, true);
  m.querySelectorAll('[data-perk]').forEach(btn => btn.onclick = () => {
    applyPerk(btn.dataset.perk); closeModal();
  });
}
function renderPerkBar() {
  const owned = PERKS.filter(perk => perkCount(perk.id) > 0);
  $('#perk-bar').innerHTML = owned.map(perk =>
    `<span class="perk-chip">${perk.icon} ${perk.name} <b>×${perkCount(perk.id)}</b></span>`).join('');
}

// ---------- 劇情任務與抉擇 ----------
const nextStoryChapter = () => STORY.find(ch => S.stage >= ch.stage && !S.story.done.includes(ch.id));
function showStory(chapter) {
  const lines = chapter.lines(S);
  let idx = 0;
  const renderLine = () => {
    const [speaker, text] = lines[idx];
    const last = idx >= lines.length - 1;
    const m = modal(`<div class="story-progress">${chapter.title} · ${idx + 1} / ${lines.length}</div>
      <div class="story-speaker">${speaker}</div>
      <p class="story-text">${text}</p>
      <div class="actions"><button class="btn primary" id="story-next">${last ? '做出抉擇' : '下一句'}</button></div>`);
    m.querySelector('#story-next').onclick = () => { if (last) renderChoices(); else { idx++; renderLine(); } };
  };
  const renderChoices = () => {
    const m = modal(`<div class="story-progress">${chapter.title}</div>
      <h2 style="margin-top:8px">你的抉擇</h2>
      <div class="actions" style="flex-direction:column">${chapter.choices.map((c, i) =>
        `<button class="btn ${i === 0 ? 'primary' : 'ghost'}" data-story-choice="${i}">${c.label}
          <span class="choice-desc">${c.desc}</span></button>`).join('')}</div>`);
    m.querySelectorAll('[data-story-choice]').forEach(btn => btn.onclick = () => {
      const i = +btn.dataset.storyChoice;
      const result = chapter.choices[i].apply(S);
      S.story.done.push(chapter.id);
      S.story.choices[chapter.id] = chapter.choices[i].label;
      save(); refreshHud(); renderPerkBar();
      const m2 = modal(`<div class="story-progress">${chapter.title} · 完成</div>
        <p class="story-text" style="margin-top:14px">${result}</p>
        <div class="actions"><button class="btn primary" id="story-done">回到戰場</button></div>`);
      m2.querySelector('#story-done').onclick = closeModal;
    });
  };
  renderLine();
}
// 佇列：強化優先，其次劇情；AUTO 時劇情只提示不打斷掛機
function processQueue() {
  if ($('#modal-root').innerHTML) return;
  if (pendingPerk) { pendingPerk = false; showPerkChoice(); return; }
  const chapter = nextStoryChapter();
  if (chapter) {
    $('#story-badge').hidden = false;
    if (!S.auto) { $('#story-badge').hidden = true; showStory(chapter); }
    else if (!storyNotified.has(chapter.id)) {
      storyNotified.add(chapter.id);
      toast(`新劇情解鎖：${chapter.title}（點「劇情」查看）`);
    }
  } else $('#story-badge').hidden = true;
}
function renderCombatButtons() {
  const btn = $('#btn-salvo'), cd = $('#salvo-cd');
  if (!btn) return;
  btn.disabled = salvoCd > 0 || S.auto;
  cd.textContent = S.auto ? 'AUTO' : salvoCd > 0 ? salvoCd.toFixed(1) : '';
  btn.querySelector('small').textContent = S.auto ? '自動齊射中' : '空白鍵';
}

// ---------- HUD ----------
function refreshHud() {
  $('#stage-label').textContent = `星域 ${S.stage} · 戰力 ${fmt(powerRating())}`;
  $('#resources').innerHTML = `
    <div class="res credits"><small>金幣</small><span class="dot"></span>${fmt(S.credits)}</div>
    <div class="res alloy"><small>合金</small><span class="dot"></span>${fmt(S.alloy)}</div>
    <div class="res gems"><small>星鑽</small><span class="dot"></span>${fmt(S.gems)}</div>
    <div class="res honor"><small>榮譽</small><span class="dot"></span>${fmt(S.honor)}</div>`;
  if (enemy) {
    $('#enemy-name').textContent = enemy.name;
    $('#enemy-hp').style.width = Math.max(0, enemy.hp / enemy.maxHp * 100) + '%';
    $('#enemy-hp-text').textContent = `${fmt(Math.max(0, enemy.hp))} / ${fmt(enemy.maxHp)}`;
    $('#enemy-sub').textContent = enemy.type === 'boss'
      ? `星域 ${S.stage} 守護者 · 擊破後開啟下一星域`
      : `擊破進度 ${S.kills} / 10 · 之後出現 BOSS`;
  }
  $('#fleet-hp').style.width = Math.max(0, S.fleetHp / maxFleetHp() * 100) + '%';
  $('#fleet-hp-text').textContent = `${fmt(S.fleetHp)} / ${fmt(maxFleetHp())}`;
  const cs = scene.getCombatState();
  $('#fleet-sub').textContent = S.auto
    ? `AUTO 掛機中 · 火力 ${fmt(dps())}/秒 · 採集 ${harvestRate().toFixed(1)} 金幣/秒`
    : `手動操控 · 距敵 ${cs.distance.toFixed(0)} · 近戰加成 +${Math.round(cs.rangeBonus * 100)}% · 閃避 ${Math.round(Math.min(.65, cs.evasion + perkCount('evasion') * .09) * 100)}%`;
  if (focusActive()) {
    const p = scene.project(scene.enemyCenter());
    const marker = $('#focus-marker');
    marker.style.left = p.x + 'px'; marker.style.top = p.y + 'px';
  }
  renderCombatButtons();
  $('#btn-speed').textContent = `速度 ${S.speed}×`;
  const autoBtn = $('#btn-auto');
  autoBtn.textContent = `AUTO ${S.auto ? '開' : '關'}`;
  autoBtn.classList.toggle('on', S.auto);
  updateBadges();
}
function renderSkills() {
  $('#skill-row').innerHTML = SKILLS.map(s => {
    const cd = skillCd[s.id];
    return `<button class="skill ${cd <= 0 ? 'ready' : ''}" data-skill="${s.id}" ${cd > 0 ? 'disabled' : ''}>
      <svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.name}</span>
      ${cd > 0 ? `<span class="cd">${Math.ceil(cd)}</span>` : ''}</button>`;
  }).join('');
  $('#skill-row').querySelectorAll('[data-skill]').forEach(b => b.onclick = () => castSkill(b.dataset.skill));
}
$('#btn-speed').onclick = () => {
  S.speed = S.speed >= 3 ? 1 : S.speed + 1;
  scene.speed = S.speed; refreshHud(); save();
};
$('#btn-auto').onclick = () => {
  S.auto = !S.auto;
  scene.setManualControl(!S.auto);
  document.body.classList.toggle('auto-mode', S.auto);
  refreshHud(); save();
  toast(S.auto ? 'AUTO 掛機開啟：自動移動、齊射與技能' : '手動操控：WASD／搖桿移動，點擊敵艦集火，空白鍵齊射');
  if (!S.auto) setTimeout(processQueue, 300);
};
$('#btn-story').onclick = () => {
  const chapter = nextStoryChapter();
  if (chapter) { $('#story-badge').hidden = true; showStory(chapter); }
  else toast(S.story.done.length >= STORY.length
    ? '劇情已全數完成，星港的傳說還在繼續'
    : `下一章將於星域 ${STORY[S.story.done.length].stage} 解鎖（已完成 ${S.story.done.length} / ${STORY.length} 章）`);
};
$('#btn-salvo').addEventListener('pointerdown', e => { e.preventDefault(); fireSalvo(); });
$('#btn-camera').onclick = () => scene.resetCamera();

// ---------- 分頁面板 ----------
const TABS = [
  { id: 'battle', name: '戰場', icon: '<path d="M4 18 L12 5 L20 18 M7 18 h10"/>' },
  { id: 'fleet', name: '艦隊', icon: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20 c0-3.4 2.7-5.4 6-5.4 s6 2 6 5.4 M16.5 5.6 a3.2 3.2 0 0 1 0 5.8 M18.6 15.2 c1.6.8 2.4 2.4 2.4 4.8"/>' },
  { id: 'cargo', name: '貨艙', icon: '<path d="M4 8 l8-4 8 4 v8 l-8 4 -8-4 Z M4 8 l8 4 8-4 M12 12 v8"/>' },
  { id: 'market', name: '市集', icon: '<path d="M4 7 h16 l-1.6 5 H5.6 Z M6 12 v8 h12 v-8 M9.5 20 v-4.5 h5 V20"/>' },
  { id: 'guild', name: '公會', icon: '<path d="M5 21 V4 h11 l-2.5 4 L16 12 H5"/>' },
  { id: 'shop', name: '商店', icon: '<path d="M5 8 h14 l-1.4 12 H6.4 Z M9 8 a3 3 0 0 1 6 0"/>' },
  { id: 'settings', name: '設定', icon: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8 v3 M12 18.2 v3 M2.8 12 h3 M18.2 12 h3 M5.5 5.5 l2.1 2.1 M16.4 16.4 l2.1 2.1 M18.5 5.5 l-2.1 2.1 M7.6 16.4 l-2.1 2.1"/>' }
];
let currentTab = 'battle';
function renderTabs() {
  $('#tabbar').innerHTML = TABS.map(t =>
    `<button class="tab ${t.id === currentTab ? 'active' : ''}" data-tab="${t.id}">
      <svg viewBox="0 0 24 24">${t.icon}</svg>${t.name}<span class="badge" data-badge="${t.id}" hidden></span></button>`).join('');
  $('#tabbar').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openTab(b.dataset.tab));
  updateBadges();
}
function claimableMissions() {
  return MISSIONS.some(m => (S.daily[m.id] || 0) >= m.target && !S.claimed[m.id]);
}
function updateBadges() {
  document.querySelectorAll('[data-badge]').forEach(el => {
    el.hidden = !(el.dataset.badge === 'guild' && claimableMissions());
  });
}
function openTab(id) {
  currentTab = id; renderTabs();
  if (id === 'battle') { $('#panel').hidden = true; return; }
  $('#panel').hidden = false;
  $('#panel-title').textContent = TABS.find(t => t.id === id).name;
  ({ fleet: renderFleet, cargo: renderCargo, market: renderMarket,
     guild: renderGuild, shop: renderShop, settings: renderSettings })[id]();
}
$('#panel-close').onclick = () => openTab('battle');
const body = () => $('#panel-body');
const rewardText = r => Object.entries(r).map(([k, v]) =>
  `${{ credits: '金幣', alloy: '合金', gems: '星鑽', honor: '榮譽' }[k]} +${fmt(v)}`).join('、');
function giveReward(r) { for (const [k, v] of Object.entries(r)) gain(S, k, v); }

// 艦隊：升級 + 夥伴招募/養成
function renderFleet() {
  body().innerHTML = `
    <div class="sec-title">設施升級</div>
    ${UPGRADES.map(def => {
      const cost = upgradeCost(def);
      return `<div class="card"><div class="row"><div class="grow">
        <h3>${def.name} <span class="lv">Lv.${up(def.id)}</span></h3><p>${def.desc}</p></div>
        <button class="btn" data-up="${def.id}" ${S.credits < cost ? 'disabled' : ''}>升級<br><span class="cost">${fmt(cost)} 金幣</span></button>
      </div></div>`;
    }).join('')}
    <div class="sec-title">夥伴招募</div>
    <div class="card">
      <p>機率公開：SSR 3% · SR 17% · R 30% · N 50%。${80 - S.pity} 抽內必得 SSR（保底計數 ${S.pity} / 80）。重複夥伴自動升星。</p>
      <div class="row" style="margin-top:10px">
        <button class="btn primary grow" id="pull1" ${S.gems < 100 ? 'disabled' : ''}>單抽 · 100 星鑽</button>
        <button class="btn grow" id="pull10" ${S.gems < 900 ? 'disabled' : ''}>十抽 · 900 星鑽</button>
      </div>
    </div>
    <div class="sec-title">夥伴陣容</div>
    ${COMPANIONS.map(c => {
      const owned = S.companions[c.id];
      const lvCost = owned ? Math.round(60 * Math.pow(1.45, owned.level - 1)) : 0;
      return `<div class="card"><div class="row">
        <div class="portrait">${portraitSVG(c)}</div>
        <div class="grow"><h3>${c.name} <span class="rarity r-${c.rarity}">${c.rarity}</span></h3>
        <p>${c.role} · 戰力 ${owned ? fmt(c.power * (1 + (owned.level - 1) * .18) * (1 + (owned.stars - 1) * .35)) : c.power}
        ${owned ? `· Lv.${owned.level} · ${'★'.repeat(owned.stars)}` : '· 未招募'}</p></div>
        ${owned ? `<button class="btn small" data-comp-up="${c.id}" ${S.alloy < lvCost ? 'disabled' : ''}>培養<br><span class="cost">${fmt(lvCost)} 合金</span></button>` : ''}
      </div></div>`;
    }).join('')}`;
  body().querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
    const def = UPGRADES.find(u => u.id === b.dataset.up), cost = upgradeCost(def);
    if (S.credits < cost) return;
    S.credits -= cost; S.upgrades[def.id]++;
    S.daily.upgrades = (S.daily.upgrades || 0) + 1;
    if (def.id === 'hull') S.fleetHp += 46;
    toast(`${def.name} 升至 Lv.${up(def.id)}`);
    refreshHud(); renderFleet(); save();
  });
  const pull = n => {
    const cost = n === 1 ? 100 : 900;
    if (S.gems < cost) return;
    S.gems -= cost;
    const results = [];
    for (let i = 0; i < n; i++) {
      S.pity++; S.pulls++; S.daily.pulls = (S.daily.pulls || 0) + 1;
      let rarity = rollRarity();
      if (S.pity >= 80) rarity = 'SSR';
      if (rarity === 'SSR') S.pity = 0;
      const pool = COMPANIONS.filter(c => c.rarity === rarity);
      const c = pool[(Math.random() * pool.length) | 0];
      if (S.companions[c.id]) S.companions[c.id].stars = Math.min(5, S.companions[c.id].stars + 1);
      else S.companions[c.id] = { level: 1, stars: 1 };
      results.push(c);
    }
    save(); refreshHud(); renderFleet();
    const m = modal(n === 1
      ? `<h2>招募結果</h2><div class="gacha-result"><div class="portrait">${portraitSVG(results[0])}</div>
         <div><span class="rarity r-${results[0].rarity}">${results[0].rarity}</span>
         <h3 style="margin:6px 0 2px">${results[0].name}</h3><p>${results[0].role}</p></div></div>
         <div class="actions"><button class="btn primary" id="gacha-ok">確認</button></div>`
      : `<h2>招募結果</h2><div class="gacha-grid">${results.map(c =>
          `<div class="cell"><div class="portrait">${portraitSVG(c)}</div>
           <span class="rarity r-${c.rarity}">${c.rarity}</span><div>${c.name}</div></div>`).join('')}</div>
         <div class="actions"><button class="btn primary" id="gacha-ok">確認</button></div>`);
    m.querySelector('#gacha-ok').onclick = closeModal;
  };
  $('#pull1').onclick = () => pull(1);
  $('#pull10').onclick = () => pull(10);
  body().querySelectorAll('[data-comp-up]').forEach(b => b.onclick = () => {
    const c = S.companions[b.dataset.compUp];
    const cost = Math.round(60 * Math.pow(1.45, c.level - 1));
    if (S.alloy < cost) return;
    S.alloy -= cost; c.level++;
    toast('夥伴培養完成'); refreshHud(); renderFleet(); save();
  });
}

// 貨艙：艦裝配置 + 背包
function renderCargo() {
  const equippedRows = SLOTS.map(slot => {
    const g = S.inventory.find(x => x.uid === S.equipped[slot.id]);
    return `<div class="card"><div class="row"><div class="slot-ico">${slotIcon(slot.id)}</div>
      <div class="grow"><h3>${slot.name}</h3>
      <p>${g ? `${g.name} <span class="rarity r-${g.rarity}">${g.rarity}</span> · 戰力 ${g.power}` : '尚未裝備'}</p></div>
      ${g ? `<button class="btn small ghost" data-unequip="${slot.id}">卸下</button>` : ''}</div></div>`;
  }).join('');
  const bag = [...S.inventory].sort((a, b) => b.power - a.power);
  body().innerHTML = `
    <div class="sec-title">艦裝配置</div>${equippedRows}
    <div class="sec-title">背包（${bag.length}）</div>
    ${bag.length ? bag.map(g => {
      const isEq = S.equipped[g.slot] === g.uid;
      return `<div class="card"><div class="row"><div class="slot-ico">${slotIcon(g.slot)}</div>
        <div class="grow"><h3>${g.name} <span class="rarity r-${g.rarity}">${g.rarity}</span></h3>
        <p>${SLOTS.find(s => s.id === g.slot).name} · 戰力 ${g.power}${isEq ? ' · <span class="tag">已裝備</span>' : ''}</p></div>
        ${isEq ? '' : `<button class="btn small" data-equip="${g.uid}">裝備</button>`}
        <button class="btn small ghost" data-sell="${g.uid}">出售 ${fmt(Math.round(gearSellValue(g) * .95))}</button>
      </div></div>`;
    }).join('') : '<p class="note">背包是空的。擊破敵艦有機會掉落裝備，也可到市集購買。</p>'}
    <p class="note">出售裝備收取 5% 平台手續費，顯示價格為扣除手續費後的實得金幣。</p>`;
  body().querySelectorAll('[data-equip]').forEach(b => b.onclick = () => {
    const g = S.inventory.find(x => x.uid === +b.dataset.equip);
    S.equipped[g.slot] = g.uid; toast(`已裝備 ${g.name}`);
    refreshHud(); renderCargo(); save();
  });
  body().querySelectorAll('[data-unequip]').forEach(b => b.onclick = () => {
    delete S.equipped[b.dataset.unequip]; refreshHud(); renderCargo(); save();
  });
  body().querySelectorAll('[data-sell]').forEach(b => b.onclick = () => {
    const g = S.inventory.find(x => x.uid === +b.dataset.sell);
    if (!g) return;
    const net = Math.round(gearSellValue(g) * .95);
    if (S.equipped[g.slot] === g.uid) delete S.equipped[g.slot];
    S.inventory = S.inventory.filter(x => x.uid !== g.uid);
    gain(S, 'credits', net);
    toast(`出售 ${g.name}，實得 ${fmt(net)} 金幣（已扣 5% 手續費）`);
    refreshHud(); renderCargo(); save();
  });
}

// 市集
function genMarket() {
  S.market = Array.from({ length: 6 }, () => {
    const rarity = rollRarity();
    const slot = SLOTS[(Math.random() * SLOTS.length) | 0].id;
    const names = GEAR_NAMES[slot];
    const power = Math.round((6 + S.stage * 3.2) * RARITY_MULT[rarity] * (.85 + Math.random() * .4));
    return { slot, rarity, power, name: names[(Math.random() * names.length) | 0],
      price: Math.round(power * 5.4), seller: ['星港商會', '老船長', '邊境行商', '公會倉庫', '匿名賣家'][(Math.random() * 5) | 0] };
  });
}
function renderMarket() {
  if (!S.market.length) genMarket();
  const discount = 1 - Math.min(.2, (up('port') - 1) * .02);
  body().innerHTML = `
    <p class="note">平台市集模擬：買賣皆收取 5% 手續費作為平台收入並回收貨幣。星港設施等級提供市集折扣（目前 ${Math.round((1 - discount) * 100)}%）。</p>
    ${S.market.map((item, i) => {
      const price = Math.round(item.price * discount);
      return `<div class="card"><div class="row"><div class="slot-ico">${slotIcon(item.slot)}</div>
        <div class="grow"><h3>${item.name} <span class="rarity r-${item.rarity}">${item.rarity}</span></h3>
        <p>${SLOTS.find(s => s.id === item.slot).name} · 戰力 ${item.power} · 賣家 ${item.seller}</p></div>
        <button class="btn" data-buy="${i}" ${S.credits < price ? 'disabled' : ''}>購買<br><span class="cost">${fmt(price)} 金幣</span></button>
      </div></div>`;
    }).join('')}
    <button class="btn ghost" id="market-refresh" ${S.credits < 20 ? 'disabled' : ''}>刷新市集 · 20 金幣</button>`;
  body().querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const item = S.market[+b.dataset.buy];
    const price = Math.round(item.price * discount);
    if (S.credits < price) return;
    S.credits -= price;
    S.inventory.push({ uid: S.nextUid++, slot: item.slot, rarity: item.rarity, power: item.power, name: item.name });
    S.market.splice(+b.dataset.buy, 1);
    S.daily.market = (S.daily.market || 0) + 1;
    toast(`購入 ${item.name}，已放入貨艙`);
    refreshHud(); renderMarket(); save();
  });
  $('#market-refresh').onclick = () => {
    if (S.credits < 20) return;
    S.credits -= 20; genMarket(); refreshHud(); renderMarket(); save();
  };
}

// 公會：每日任務、捐獻、遠征、排行榜
function renderGuild() {
  const members = [
    { name: '星塵提督', power: 18400 }, { name: '夜航者', power: 15230 },
    { name: '鐵鏽玫瑰', power: 11980 }, { name: '小行星礦工', power: 8640 },
    { name: '沉默艦隊', power: 6210 }
  ];
  const rank = [...members, { name: '你（星港指揮官）', power: powerRating(), me: true }]
    .sort((a, b) => b.power - a.power);
  const milestones = [
    { at: 200, reward: { gems: 50 } }, { at: 600, reward: { alloy: 400 } },
    { at: 1500, reward: { gems: 120 } }, { at: 4000, reward: { honor: 150 } }
  ];
  body().innerHTML = `
    <div class="sec-title">每日任務</div>
    ${MISSIONS.map(m => {
      const prog = Math.min(S.daily[m.id] || 0, m.target), done = prog >= m.target, claimed = S.claimed[m.id];
      return `<div class="card"><div class="row"><div class="grow">
        <h3>${m.name}</h3><p>進度 ${prog} / ${m.target} · 獎勵 ${rewardText(m.reward)}</p>
        <div class="progress"><div style="width:${prog / m.target * 100}%"></div></div></div>
        <button class="btn small" data-claim="${m.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? '已領取' : '領取'}</button>
      </div></div>`;
    }).join('')}
    <div class="sec-title">公會遠征</div>
    <div class="card">
      <p>捐獻合金推進公會遠征里程碑（公會模擬）。累計捐獻 ${fmt(S.guildDonated)} 合金。</p>
      <div class="row" style="margin-top:10px">
        <button class="btn grow" id="donate" ${S.alloy < 100 ? 'disabled' : ''}>捐獻 100 合金</button>
      </div>
      ${milestones.map((ms, i) => {
        const reached = S.guildDonated >= ms.at, claimed = S.expeditionClaimed.includes(i);
        return `<div class="stat-line"><span>里程碑 ${fmt(ms.at)} · ${rewardText(ms.reward)}</span>
          <button class="btn small" data-mile="${i}" ${!reached || claimed ? 'disabled' : ''}>${claimed ? '已領取' : '領取'}</button></div>`;
      }).join('')}
    </div>
    <div class="sec-title">戰力排行榜（模擬）</div>
    <div class="card"><table class="rank"><tr><th>名次</th><th>指揮官</th><th>戰力</th></tr>
    ${rank.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${fmt(r.power)}</td></tr>`).join('')}
    </table></div>`;
  body().querySelectorAll('[data-claim]').forEach(b => b.onclick = () => {
    const m = MISSIONS.find(x => x.id === b.dataset.claim);
    S.claimed[m.id] = true; giveReward(m.reward); S.passXp += 40;
    toast(`任務獎勵：${rewardText(m.reward)}`);
    refreshHud(); renderGuild(); save();
  });
  $('#donate').onclick = () => {
    if (S.alloy < 100) return;
    S.alloy -= 100; S.guildDonated += 100; gain(S, 'honor', 6);
    toast('捐獻完成，榮譽 +6'); refreshHud(); renderGuild(); save();
  };
  body().querySelectorAll('[data-mile]').forEach(b => b.onclick = () => {
    const i = +b.dataset.mile;
    S.expeditionClaimed.push(i); giveReward(milestones[i].reward);
    toast(`遠征獎勵：${rewardText(milestones[i].reward)}`);
    refreshHud(); renderGuild(); save();
  });
}

// 商店：商業模式模擬（無真實付款）
function renderShop() {
  const passLevel = Math.min(10, Math.floor(S.passXp / 100) + 1);
  const passRewards = Array.from({ length: 10 }, (_, i) => ({
    level: i + 1,
    free: { credits: 200 * (i + 1) },
    premium: { gems: 40 + i * 15 }
  }));
  const monthClaimed = S.monthCardDate === today();
  body().innerHTML = `
    <p class="note"><span class="tag sim">原型模擬</span> 本頁為平台商業模式展示，所有購買皆為模擬，<b>不涉及真實付款</b>，不會扣款。</p>
    <div class="sec-title">星鑽禮包（模擬）</div>
    <div class="grid2">
      ${[[60, 'NT$30'], [330, 'NT$150'], [720, 'NT$320'], [1600, 'NT$670']].map(([gems, price]) =>
        `<div class="card"><h3>${gems} 星鑽</h3><p>模擬售價 ${price}</p>
         <button class="btn small" style="margin-top:8px" data-pack="${gems}">模擬購買</button></div>`).join('')}
    </div>
    <div class="sec-title">月卡（模擬）</div>
    <div class="card"><div class="row"><div class="grow">
      <h3>星港月卡</h3><p>每日領取 60 星鑽（模擬售價 NT$150／30 天）</p></div>
      <button class="btn" id="month-card" ${monthClaimed ? 'disabled' : ''}>${monthClaimed ? '今日已領' : '領取 60 星鑽'}</button>
    </div></div>
    <div class="sec-title">賽季通行證（模擬）</div>
    <div class="card">
      <p>目前等級 Lv.${passLevel}（經驗 ${S.passXp}）。擊破敵艦與完成每日任務可獲得通行證經驗。
      ${S.passPremium ? '進階通行證已啟用（模擬）。' : ''}</p>
      ${S.passPremium ? '' : '<button class="btn primary" id="pass-buy" style="margin-top:9px">模擬啟用進階通行證</button>'}
      ${passRewards.map(r => {
        const unlocked = passLevel >= r.level;
        const claimedFree = S.passClaimed.includes('f' + r.level);
        const claimedPrem = S.passClaimed.includes('p' + r.level);
        return `<div class="stat-line"><span>Lv.${r.level} 免費 ${rewardText(r.free)}
          <button class="btn small" data-pass="f${r.level}" ${!unlocked || claimedFree ? 'disabled' : ''}>${claimedFree ? '已領' : '領取'}</button></span>
          <span>進階 ${rewardText(r.premium)}
          <button class="btn small" data-pass="p${r.level}" ${!unlocked || !S.passPremium || claimedPrem ? 'disabled' : ''}>${claimedPrem ? '已領' : '領取'}</button></span></div>`;
      }).join('')}
    </div>`;
  body().querySelectorAll('[data-pack]').forEach(b => b.onclick = () => {
    gain(S, 'gems', +b.dataset.pack);
    toast(`模擬購買完成：星鑽 +${b.dataset.pack}（未真實付款）`);
    refreshHud(); save();
  });
  $('#month-card').onclick = () => {
    S.monthCardDate = today(); gain(S, 'gems', 60);
    toast('月卡星鑽 +60（模擬）'); refreshHud(); renderShop(); save();
  };
  const buy = $('#pass-buy');
  if (buy) buy.onclick = () => {
    S.passPremium = true; toast('進階通行證已啟用（模擬，未真實付款）');
    renderShop(); save();
  };
  body().querySelectorAll('[data-pass]').forEach(b => b.onclick = () => {
    const key = b.dataset.pass, lv = +key.slice(1);
    S.passClaimed.push(key);
    giveReward(key[0] === 'f' ? passRewards[lv - 1].free : passRewards[lv - 1].premium);
    toast('通行證獎勵已領取'); refreshHud(); renderShop(); save();
  });
}

// 設定
function renderSettings() {
  body().innerHTML = `
    <div class="sec-title">艦隊狀態</div>
    <div class="card">
      <div class="stat-line"><span>目前星域</span><b>${S.stage}</b></div>
      <div class="stat-line"><span>累計擊破</span><b>${fmt(S.totalKills)} 艘</b></div>
      <div class="stat-line"><span>艦隊戰力</span><b>${fmt(powerRating())}</b></div>
      <div class="stat-line"><span>夥伴招募</span><b>${S.pulls} 次</b></div>
      <div class="stat-line"><span>存檔方式</span><b>本機存檔（離線收益上限 12 小時）</b></div>
    </div>
    <div class="sec-title">玩法進度</div>
    <div class="card">
      <div class="stat-line"><span>劇情章節</span><b>${S.story.done.length} / ${STORY.length} 章</b></div>
      <div class="stat-line"><span>已選強化</span><b>${Object.values(S.perks).reduce((a, b) => a + b, 0)} 層</b></div>
      <div class="stat-line"><span>操控模式</span><b>${S.auto ? 'AUTO 掛機' : '手動操控'}</b></div>
    </div>
    <div class="sec-title">操作</div>
    <div class="card"><p>手動模式：WASD／方向鍵或左下搖桿移動旗艦（靠近敵艦火力加成、橫移閃避），點擊敵艦集火，空白鍵或「主炮齊射」按鈕開火，Q／E／R 施放技能。每擊破 5 艘敵艦或 BOSS 可三選一強化；劇情隨星域解鎖。開啟 AUTO 後艦隊自動移動、齊射與施放技能掛機。拖曳畫面旋轉鏡頭，滾輪或雙指縮放。離線收益上限 12 小時。</p>
      <div class="row" style="margin-top:10px">
        <button class="btn ghost grow" id="set-camera">鏡頭重置</button>
        <button class="btn ghost grow" id="set-save">立即存檔</button>
      </div></div>
    <div class="sec-title">危險區</div>
    <div class="card"><p>重置將刪除本機存檔並從星域 1 重新開始，無法復原。</p>
      <button class="btn danger" id="set-reset" style="margin-top:10px">重置存檔</button></div>`;
  $('#set-camera').onclick = () => scene.resetCamera();
  $('#set-save').onclick = () => { save(); toast('已存檔'); };
  $('#set-reset').onclick = () => {
    const m = modal(`<h2>確認重置？</h2><p>所有進度、夥伴與裝備將被刪除，無法復原。</p>
      <div class="actions"><button class="btn ghost" id="reset-cancel">取消</button>
      <button class="btn danger" id="reset-ok">確認重置</button></div>`);
    m.querySelector('#reset-cancel').onclick = closeModal;
    m.querySelector('#reset-ok').onclick = () => {
      localStorage.removeItem(SAVE_KEY);
      S = defaultState(); enemy = null; pendingPerk = false; salvoCd = 0; focusUntil = 0;
      storyNotified = new Set();
      scene.setManualControl(true); scene.resetFlagship(); scene.setFocus(false);
      document.body.classList.remove('auto-mode');
      $('#focus-marker').hidden = true;
      spawnEnemy();
      closeModal(); openTab('battle'); refreshHud(); renderSkills(); renderPerkBar(); save();
      toast('存檔已重置，回到星域 1');
    };
  };
}

// ---------- 手動操控輸入 ----------
window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keysDown.add(e.code);
  if (e.code === 'Space') fireSalvo();
  if (e.code === 'KeyF') activateFocus();
  if (e.code === 'KeyQ') castSkill('orbital');
  if (e.code === 'KeyE') castSkill('shield');
  if (e.code === 'KeyR') castSkill('overdrive');
});
window.addEventListener('keyup', e => keysDown.delete(e.code));
window.addEventListener('blur', () => { keysDown.clear(); joyVec = { x: 0, y: 0 }; });

// 虛擬搖桿（觸控／滑鼠皆可）
(() => {
  const joy = $('#joystick'), knob = $('#joystick-knob');
  let activeId = null;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px,${dy}px)`; };
  const handle = e => {
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const max = rect.width / 2 - 8, len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    joyVec = { x: dx / max, y: dy / max };
    setKnob(dx, dy);
  };
  joy.addEventListener('pointerdown', e => {
    if (S.auto) { toast('AUTO 掛機中，關閉 AUTO 即可手動操控'); return; }
    activeId = e.pointerId; joy.setPointerCapture(activeId); handle(e); e.preventDefault();
  });
  joy.addEventListener('pointermove', e => { if (e.pointerId === activeId) handle(e); });
  const end = e => {
    if (e.pointerId !== activeId) return;
    activeId = null; joyVec = { x: 0, y: 0 }; setKnob(0, 0);
  };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
})();

// 點擊／輕觸敵艦集火（與拖曳旋轉鏡頭區分）；滑鼠準星
(() => {
  const canvas = $('#gl'), crosshair = $('#crosshair');
  let downAt = 0, downX = 0, downY = 0;
  canvas.addEventListener('pointerdown', e => { downAt = Date.now(); downX = e.clientX; downY = e.clientY; });
  canvas.addEventListener('pointerup', e => {
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (!S.auto && moved < 8 && Date.now() - downAt < 350 && currentTab === 'battle'
        && !$('#modal-root').innerHTML) activateFocus();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || S.auto) { crosshair.hidden = true; return; }
    crosshair.hidden = false;
    crosshair.style.left = e.clientX + 'px'; crosshair.style.top = e.clientY + 'px';
  });
  canvas.addEventListener('pointerleave', () => { crosshair.hidden = true; });
})();

// ---------- 啟動：每日重置與離線收益 ----------
function init() {
  if (S.dailyDate !== today()) { S.dailyDate = today(); S.daily = {}; S.claimed = {}; }
  if (!S.market.length) genMarket();
  S.fleetHp = Math.min(S.fleetHp || maxFleetHp(), maxFleetHp());
  spawnEnemy(); renderTabs(); renderSkills(); renderPerkBar(); refreshHud();
  log(S.auto ? 'AUTO 掛機中，艦隊自動戰鬥' : '手動操控：WASD／搖桿移動旗艦，點擊敵艦集火');
  setTimeout(processQueue, 900);
  const elapsed = Math.min((Date.now() - (S.lastSeen || Date.now())) / 1000, 12 * 3600);
  if (elapsed > 90) {
    const credits = Math.round(harvestRate() * elapsed * .6);
    const alloy = Math.round(harvestRate() * .38 * elapsed * .6);
    gain(S, 'credits', credits); gain(S, 'alloy', alloy);
    const hrs = Math.floor(elapsed / 3600), mins = Math.floor(elapsed % 3600 / 60);
    const m = modal(`<h2>離線收益</h2>
      <p>你離開了 ${hrs} 小時 ${mins} 分鐘（上限 12 小時），艦隊持續巡邏採集：</p>
      <div class="stat-line"><span>金幣</span><b>+${fmt(credits)}</b></div>
      <div class="stat-line"><span>合金</span><b>+${fmt(alloy)}</b></div>
      <div class="actions"><button class="btn primary" id="offline-ok">領取</button></div>`);
    m.querySelector('#offline-ok').onclick = closeModal;
    refreshHud();
  }
  save();
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('beforeunload', save);
}
init();
