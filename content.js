// 殺人標題標記器 — content script
// 偵測標題文字裡的殺人句式，標上記號。不攔截點擊，只讓你看穿。
(() => {
"use strict";

// 每條規則：[正則, 分數, 理由]。分數累加 >= 門檻就標記。
const RULES = [
// —— 驚嘆型 ——
[/竟然|居然|沒想到|想不到|萬萬沒想到|万万没想到|没想到/g, 2, "竟然體"],
[/震驚|震惊|驚呆|惊呆|嚇傻|吓傻|看傻|目瞪口呆/g, 3, "震驚體"],
[/太可怕|太恐怖|細思極恐|细思极恐|毛骨悚然/g, 2, "恐嚇體"],
[/恐(將|成|破產|封城|爆|漲|跌|出大事|釀|引發|遭|被|成真|再|提前|推近|翻盤|失守|崩盤|斷|缺|停|漲價|影響|衝擊|波及|倒閉|關門|裁員|失業|取消|延誤|延期|延後|擴大|惡化|加劇|升溫|見底|生變|破局|腰斬|重挫|崩跌|跳水|蒸發|流失|外流|出走|淪陷|失控|重演|消失|告吹|喊卡|落空|無望|縮水|違約|下市|退場|解散|跳票|延燒|蔓延|告急|拉警報|亮紅燈|觸礁|難產|破裂|決裂|翻臉|開戰|衝突|淘汰|出局|落敗|慘敗|失利|無緣|夢碎|幻滅|影响|冲击|倒闭|裁员|扩大|恶化|见底|生变|腰斩|蒸发|失控)/g, 2, "恐字體"],
[/這些人|這些人|這類|这类|這種人|这种人/g, 2, "這些人體"],
[/重大(變動|变动|宣布|消息|決定|决定|調整|调整)/g, 2, "重大變動"],
[/恐(不能|無法|无法|沒辦法|没办法|不行)/g, 2, "恐不能用"],
[/炸了|爆了|刷屏|瘋傳|疯传|全網|全网/g, 2, "刷屏體"],
[/出大事|大事不妙|要出事|出事了/g, 3, "出大事體"],
[/失控|暴走|狂踹|拆家|大鬧|大闹/g, 2, "失控體"],
[/突然|忽然/g, 1, "突然體"],
// —— 懸念型（話說一半）——
[/結果.{0,6}(卻|竟|讓人|令人)|结果.{0,6}(却|竟|让人|令人)/g, 2, "結果體"],
[/最後.{0,8}(竟然|居然|卻|沒想到)|最后.{0,8}(竟然|居然|却|没想到)/g, 2, "最後體"],
[/原來.{0,10}(是這樣|如此|真相)|原来.{0,10}(是这样|如此|真相)/g, 2, "原來體"],
[/真相(大白|曝光|揭曉|竟然|原來)|真相(大白|曝光|揭晓|竟然|原来)/g, 3, "真相體"],
[/背後(的)?(真相|秘密|原因|故事)|背后(的)?(真相|秘密|原因|故事)/g, 2, "背後體"],
[/[？?]\s*$|…{1,3}\s*$|\.{3}\s*$/g, 1, "話說一半"],
[/這(個|些)?(原因|秘密|方法|技巧|動作)|这(个|些)?(原因|秘密|方法|技巧|动作)/g, 1, "這個體"],
// —— 數字＋秘密型 ——
[/\d+\s*%\s*(的)?(人|用戶|用户).{0,6}(不知道|沒發現|没发现|做錯|做错)/g, 3, "99%的人不知道"],
[/(沒人|没人|很少人|幾乎沒人|几乎没人).{0,4}(知道|告訴你|告诉你)/g, 3, "沒人告訴你"],
[/內行|内行|行家|專家(都|也)?(不說|不说|推薦|推荐)|专家(都|也)?(不说|推荐)/g, 2, "內行體"],
[/秘密|秘訣|秘诀|絕招|绝招|竅門|窍门|妙招/g, 2, "秘密體"],
[/揭秘|揭祕|曝光|爆料|獨家|独家|首度公開|首度公开/g, 2, "揭秘體"],
// —— 速成／引流型 ——
[/(一|1|三|3|五|5)\s*分鐘(教會|學會|搞定|看懂)|一分钟(教会|学会|搞定|看懂)/g, 3, "一分鐘教會你"],
[/手把手|保姆級|保姆级|零基礎|零基础|小白(必看|也能)/g, 2, "保姆級"],
[/留言.{0,8}(發給你|发给你|領取|领取|私訊|私讯|我發|我发)|评论.{0,8}(发给你|领取)/g, 3, "留言領取"],
[/點讚收藏|点赞收藏|建議收藏|建议收藏|先收藏|碼住|码住/g, 2, "建議收藏"],
[/免費領取|免费领取|限時免費|限时免费|免費送|免费送/g, 2, "免費領取"],
// —— 威脅／後悔型 ——
[/不看(就)?(後悔|后悔)|錯過(就)?(沒了|没了)|错过(就)?没了/g, 3, "不看後悔"],
[/千萬(不要|別|别)|千万(不要|别)|切記|切记|警告/g, 2, "千萬不要"],
[/再不.{0,8}就(來不及|来不及|晚了)/g, 3, "再不就來不及"],
[/你(還|还)?在.{0,10}[？?]|你(還|还)?(不知道|沒用過|没用过)/g, 2, "你還在體"],
[/還在(用|吃|喝|做).{0,12}(嗎|吗|？|\?)/g, 2, "還在用嗎"],
// —— 權威借勢型 ——
[/(諾貝爾|诺贝尔|哈佛|麻省|NASA|科學家|科学家|醫生|医生|博士).{0,8}(宣稱|宣称)/g, 3, "權威宣稱"],
[/(科學家|科学家|醫生|医生|專家|专家).{0,6}(證實|证实|警告)/g, 2, "權威警告"],
[/(馬斯克|马斯克|比爾蓋茲|比尔盖茨|黃仁勳|黄仁勋|OpenAI|ChatGPT).{0,8}(竟然|居然|又|已經|已经)/g, 1, "名人竟然"],
// —— 反轉／網友反應型 ——
[/神反轉|大反轉|反轉了|劇情反轉|結局.{0,6}(反轉|沒想到|竟然)/g, 3, "反轉體"],
[/(網友|网友|全場|全场|眾人|众人|觀眾|观众).{0,6}(看傻|驚呼|傻眼|笑噴|笑喷|哭了|跪了|炸鍋|炸锅)/g, 3, "網友反應體"],
[/竟然是(他|她|它)|原來是(他|她|它)/g, 2, "竟然是他"],
[/看完(哭了|沉默|傻眼|跪了)|哭爆|笑噴|笑喷/g, 2, "看完哭了"],
[/慎入|膽小勿入|胆小勿入/g, 2, "慎入體"],
[/全台(注意|小心)|全臺(注意|小心)/g, 2, "全台注意"],
[/快訊|快讯/g, 1, "快訊體"],
// —— AI／副業引流型 ——
[/一鍵(生成|搞定|完成)|一键(生成|搞定|完成)|白嫖/g, 3, "一鍵白嫖"],
[/副業|副业|月入|年入|日賺|日赚|躺賺|躺赚|被動收入|被动收入/g, 2, "副業變現"],
[/變現|变现|接單賺錢|接单赚钱/g, 2, "變現體"],
[/(AI|人工智慧|人工智能).{0,8}(又進化|又进化|殺瘋|杀疯|封神|顛覆|颠覆|取代|淘汰)/g, 2, "AI進化體"],
[/秒懂|一招(搞定|學會|学会)|三秒(學會|学会|搞定)/g, 3, "秒懂體"],
[/殺瘋了|杀疯了|贏麻了|赢麻了|封神|天花板|降維打擊|降维打击|顛覆(認知|认知|想像|想象)|重新定義|重新定义/g, 2, "封神體"],
[/懶人包|懒人包/g, 1, "懶人包"],
// —— 口語型（沒寫「竟然」但一樣殺）——
[/太扯(了|吧)?|太誇張|太夸张|誇張到|夸张到|離譜|离谱|不敢相信|難以置信|难以置信|真的假的/g, 2, "太扯了"],
[/(別|别)(滑走|划走|划过|滑過)|千萬別滑|千万别划|一定要看到最後|一定要看到最后|看到最後你就|看到最后你就/g, 3, "別滑走"],
[/你(絕對|绝对)(沒看過|没看过|不知道|想不到)|懂的人都懂|內行人都在看|内行人都在看/g, 3, "你絕對沒看過"],
[/地表最強|地表最强|史上最(強|强|猛)/g, 2, "地表最強"],
[/前所未有|徹底改變|彻底改变|改變一切|改变一切|顛覆一切|颠覆一切/g, 2, "徹底改變"],
[/快看|趕快看|赶快看|速看|必看|不看可惜/g, 1, "快看體"],
// —— 英文殺人標題 ——
[/you won'?t believe|shocking|mind[-]?blowing|insane|jaw[-]?dropping/gi, 3, "you won't believe"],
[/what happened next|wait for it|the reason (is|will)/gi, 3, "what happened next"],
[/\d+\s*(things|ways|tricks|secrets|reasons).{0,30}(you|nobody|never)/gi, 2, "listicle bait"],
[/doctors hate|scientists (say|found|warn)|experts warn/gi, 2, "doctors hate"],
[/before it'?s too late|don'?t miss|act now|limited time/gi, 2, "act now"],
// —— 形式訊號 ——
[/[!！]{2,}/g, 1, "驚嘆號連發"],
[/【[^】]{2,20}】/g, 1, "框標題"],
];

const THRESHOLD = 3;
let enabled = true;
let dimMode = true;
let customWords = []; // 使用者在 popup 自訂的討厭句式，一行一個，命中直接標

function scoreText(text) {
let score = 0;
const reasons = [];
for (const [re, pts, label] of RULES) {
re.lastIndex = 0;
if (re.test(text)) {
score += pts;
reasons.push(label);
}
}
for (const w of customWords) {
if (w && text.includes(w)) {
score += THRESHOLD;
reasons.push("自訂規則");
}
}
return { score, reasons};
}

// 候選標題元素：連結、標題標籤、以及常見卡片標題
const SELECTOR = [
"a", "h1", "h2", "h3", "h4", "p",
"[role='heading']",
"#video-title", // YouTube
"yt-formatted-string#video-title",
"div[dir='auto']", "span[dir='auto']",
"[data-testid='tweetText']",
].join(",");

// 把一整塊文字切成可評分的片段：先分行，再用句末標點切。
// FB 貼文常是「標題＋一大段說明」擠在同一行、整行超過 160 字，
// 舊版直接跳過整行＝等於沒掃。切段後標題那一段抓得到，
// 說明文字各自成段，不會把整篇的分數疊在一起誤標。
function segments(raw) {
const out = [];
for (const line of raw.split("\n")) {
const t = line.trim().replace(/\s+/g, " ");
if (!t) continue;
if (t.length <= 160) { out.push(t); continue; }
for (const part of t.split(/(?<=[。！？!?；;…])/)) {
const p = part.trim();
if (p.length >= 6 && p.length <= 160) out.push(p);
else if (p.length > 160) out.push(p.slice(0, 160));
}
}
return out;
}

function bestLine(raw) {
let best = null;
for (const t of segments(raw)) {
if (t.length < 6) continue;
const r = scoreText(t);
if (!best || r.score > best.score) best = { text: t, score: r.score, reasons: r.reasons };
}
return best;
}

// Keep ownership by identity. Never replace the page's own tooltip.
const marks = new Map();
const badges = new WeakSet();
const roots = new Set();
let cache = new WeakMap();
let timer, walker, dirty = false;
const excluded = "input,textarea,select,form,[contenteditable]:not([contenteditable=false]),[role=textbox],script,style";
const host = location.hostname;
const siteKey = "site:" + host;

function clearMark(el) {
  const mark = marks.get(el);
  if (!mark) return;
  mark.badge.remove();
  if (!mark.hadDim) el.classList.remove("cbm-dim");
  if (!mark.hadMark) el.classList.remove("cbm-marked");
  marks.delete(el);
  cache.delete(el);
}

function mark(el, best) {
  const badge = document.createElement("span");
  badges.add(badge);
  badge.className = "cbm-badge";
  badge.setAttribute("data-cbm-owned", "");
  badge.textContent = "☠ 殺人標題";
  badge.title = "殺人標題（" + best.score + " 分）：" +
    [...new Set(best.reasons)].join("、");
  marks.set(el, { badge, hadDim: el.classList.contains("cbm-dim"),
    hadMark: el.classList.contains("cbm-marked") });
  el.classList.add("cbm-marked");
  if (dimMode) el.classList.add("cbm-dim");
  el.before(badge);
}

// Bound work even when a candidate contains a large subtree.
function sample(el) {
  const tree = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
      return badges.has(node) || node.matches(excluded) || node.hidden
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }
  });
  let raw = "";
  for (let i = 0; i < 256 && raw.length < 4096; i++) {
    const node = tree.nextNode();
    if (!node) break;
    if (node.nodeType === 3) raw += node.data.slice(0, 4096 - raw.length);
    else if (node.matches("br,p,div")) raw += "\n";
  }
  return raw;
}

function check(el) {
  if (!el.isConnected || !el.matches(SELECTOR) || el.closest(excluded + ",[hidden]") ||
      el.childElementCount > 8 || el.hidden) {
    clearMark(el);
    return;
  }
  const raw = sample(el);
  const previous = cache.get(el);
  const best = previous?.raw === raw ? previous.best : bestLine(raw);
  if (!best || best.score < THRESHOLD) clearMark(el);
  else {
    // Prefer a matching child to a surrounding card.
    for (let p = el.parentElement; p; p = p.parentElement) clearMark(p);
    if (el.querySelector(".cbm-marked")) clearMark(el);
    else if (!marks.has(el) || previous?.raw !== raw) {
      clearMark(el);
      mark(el, best);
    }
  }
  cache.set(el, { raw, best });
}

function* candidates(root) {
  if (!root.isConnected) return;
  const tree = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let node = root;
  do {
    yield node;
    node = tree.nextNode();
  } while (node && root.contains(node));
}

function schedule() {
  if (timer == null && enabled) timer = setTimeout(batch, 32);
}

function batch() {
  timer = null;
  if (!enabled) return;
  if (dirty) {
    dirty = false;
    for (const [el, { badge }] of marks) {
      if (!el.isConnected || !badge.isConnected || badge.nextSibling !== el) {
        clearMark(el);
        if (el.isConnected) roots.add(el);
      }
    }
  }
  const end = performance.now() + 8;
  for (let i = 0; i < 300 && performance.now() < end; i++) {
    if (changed.size && (i % 2 === 0 || (!walker && !roots.size))) {
      const el = changed.values().next().value;
      changed.delete(el);
      check(el);
      continue;
    }
    if (!walker) {
      if (!roots.size) return;
      const root = roots.values().next().value;
      roots.delete(root);
      walker = candidates(root);
    }
    const { done, value } = walker.next();
    if (done) walker = null;
    else if (!badges.has(value) && (marks.has(value) || value.matches(SELECTOR))) check(value);
  }
  schedule();
}

const observer = new MutationObserver(records => {
  for (const record of records) {
    if (record.type === "childList") {
      if ([...record.addedNodes, ...record.removedNodes].every(n => badges.has(n))) {
        if (record.removedNodes.length) {
          dirty = true;
        }
        continue;
      }
      if (record.removedNodes.length) dirty = true;
      for (const n of record.addedNodes) if (n.nodeType === 1) roots.add(n);
    }
    const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
    if (!target || badges.has(target)) continue;
    if (record.type === "attributes") roots.add(target);
    for (let p = target; p; p = p.parentElement) {
      if (p.matches(SELECTOR) || marks.has(p)) changed.add(p);
    }
  }
  schedule();
});

const changed = new Set();
let revision = 0;
async function reload() {
  const current = ++revision;
  enabled = false;
  observer.disconnect();
  clearTimeout(timer);
  timer = walker = null;
  roots.clear();
  changed.clear();
  for (const el of marks.keys()) clearMark(el);
  cache = new WeakMap();
  const cfg = await cbmSettings.read(host);
  if (current !== revision || !cfg.enabled || !cfg.allowed) return;
  enabled = true;
  dimMode = cfg.dim;
  customWords = [...new Set(cfg.customWords.split("\n").map(w => w.trim()).filter(Boolean))];
  observer.observe(document.documentElement, { childList: true, subtree: true,
    characterData: true, attributes: true, attributeFilter: ["contenteditable", "hidden", "role", "dir", "id", "data-testid"] });
  roots.add(document.documentElement);
  schedule();
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type === "cbm-ask") reply({ host, count: marks.size });
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && ["enabled", "dim", "customWords", "onlyListed", siteKey].some(k => k in changes)) reload();
});
reload();
})();
