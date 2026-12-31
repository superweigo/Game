import { SCALE, UI_COLORS } from './constants.js';
import { STAGES } from './engine/stages.js';
import { UNIT_CLASSES } from './engine/classes.js';
import { ITEMS, CHENLIU_SHOP_IDS, SHOP_ITEM_IDS, DEFAULT_INVENTORY } from './engine/items.js';
import { STRATEGIES, CLASS_STRATEGY_LEVELS, getLearnedStrategies } from './engine/strategies.js';
import { buildStageFromExtracted } from './engine/scenario_loader.js?v=79';
import { saveStore } from './save_store.js';

// Authentic historical chapter intro CGs from PACKGRP.R3
const CHAPTER_INTROS = {
  0: {
    cgKey: 'cg_03',
    title: '序章　群雄起兵討伐董卓',
    lines: [
      '西元一八九年，董卓專權亂政，曹操發矯詔召集天下群雄討伐董卓。',
      '劉備率領關羽、張飛趕赴陳留會盟，一場波瀾壯闊的征戰就此揭幕……',
    ],
  },
  1: {
    cgKey: 'cg_04',
    title: '第一章界橋之戰',
    lines: [
      '董卓敗退長安，中原進入群雄割據之局。',
      '劉備奔走公孫瓚、陶謙帳下，常山趙雲（子龍）亦前來相投！',
    ],
  },
  2: {
    cgKey: 'cg_06',
    title: '第二章　官渡之戰',
    lines: [
      '劉備從曹操那裡逃到了冀州的鄴城．治理冀州的袁紹，擁有比曹操更強大的兵力，',
      '倚仗著這個兵力，他決心和曹操進行決戰．曹操雖然實力不如袁紹，但也不屈服，兩人在官渡展開了一場大戰．',
    ],
  },
  3: {
    cgKey: 'cg_08',
    title: '第三章　荊州南部征服戰',
    lines: [
      '赤壁之戰後，曹操敗退返回許昌，命曹仁死守江陵，夏侯惇鎮守襄陽．',
      '周瑜與劉備軍各自整軍備戰，爭奪荊州南部四郡的戰火隨即展開！',
    ],
  },
  4: {
    cgKey: 'cg_10',
    title: '第四章　奪回荊州',
    lines: [
      '劉備為消滅魏國曹丕，已與東吳結為同盟．一心想復興漢室的蜀國，與妄想擴張領土的吳國，',
      '各懷鬼胎的兩國終於聯手．蜀國重臣集中到成都會議廳，共謀打敗曹魏的大計．',
    ],
  },
};

// Authentic 1995 REKO3 Story CG Interludes (FUCKGRP2.R3 cg_12..cg_33) wired to exact historical stage milestones
const STAGE_STORY_CGS = {
  18: { cgKey: 'cg_12', title: '官渡前夕・袁曹對峙', lines: ['曹操與袁紹大軍陳兵官渡，中原霸權決戰一觸即發。', '劉備暫居袁紹帳下，密尋時機與關羽、張飛重聚！'] },
  19: { cgKey: 'cg_13', title: '火燒烏巢・官渡風雲', lines: ['曹操奇襲烏巢焚毀袁軍糧草，北方大局驟然逆轉。', '劉備趁勢脫離河北，轉進汝南、古城再圖興復！'] },
  21: { cgKey: 'cg_14', title: '駐守新野・招賢納士', lines: ['劉備得荊州劉表託付鎮守新野，禮賢下士、休養生息。', '徐庶與諸將齊聚議事廳，共商抵禦曹軍南下之策。'] },
  23: { cgKey: 'cg_15', title: '曹軍壓境・風雨欲來', lines: ['曹操平定北方後親率大軍南征，旌旗蔽日直指荊州。', '新野小城首當其衝，一場以寡敵眾的智戰即將打響！'] },
  24: { cgKey: 'cg_16', title: '隆中對策・臥龍出山', lines: ['諸葛亮於茅廬之中剖析天下三分之勢，獻上隆中對。', '臥龍既出，博望坡火計正待夏侯惇踏入天羅地網！'] },
  26: { cgKey: 'cg_17', title: '攜民渡江・長坂風雲', lines: ['劉備不忍棄百姓而去，率軍民緩步南行撤往江夏。', '曹操虎豹騎日夜急追，常山趙雲單騎救主名震千古！'] },
  27: { cgKey: 'cg_18', title: '百萬雄師・兵臨長江', lines: ['曹操收降荊州水軍，號稱八十萬大軍進逼長江北岸。', '孫劉兩家危在旦夕，唯合縱連橫方有一線生機！'] },
  28: { cgKey: 'cg_19', title: '舌戰群儒・瑜亮鬥智', lines: ['諸葛亮隻身過江促成孫劉聯盟，與東吳大都督周瑜共謀破曹。', '火攻赤壁之計已定，江陵與荊州之爭亦暗潮湧動！'] },
  29: { cgKey: 'cg_20', title: '赤壁餘波・平定荊南', lines: ['赤壁烈火燒盡曹軍鐵索連舟，天下三分之局初成。', '劉備乘勝進軍零陵、桂陽、武陵、長沙四郡以固根本！'] },
  33: { cgKey: 'cg_21', title: '孫劉暗鬥・智取荊州', lines: ['東吳周瑜頻頻施壓欲索荊州，孫劉同盟暗藏機鋒。', '劉備與諸葛亮沉著應對，為西進益州鋪平道路。'] },
  34: { cgKey: 'cg_23', title: '西進益州・圖謀巴蜀', lines: ['劉備與龐統展開西川地圖，決意入主沃野千里的益州。', '劍閣險峻、關隘重重，蜀漢基業在此一舉！'] },
  36: { cgKey: 'cg_26', title: '葭萌風雲・英雄相惜', lines: ['西涼錦馬超威震關中，劉備以仁德與大義相待。', '英雄相惜之下，蜀軍再添一員絕世虎將！'] },
  37: { cgKey: 'cg_29', title: '落鳳坡痛・決戰成都', lines: ['益州征戰歷經血火考驗，痛失英才更令全軍悲憤激昂。', '劉備重整旗鼓直指成都，誓成漢室中興大業！'] },
  38: { cgKey: 'cg_24', title: '威震華夏・北進漢中', lines: ['關羽坐鎮荊州威震華夏，劉備親率主力北上爭奪漢中。', '陽平關、定軍山激戰連場，與曹魏主力正面交鋒！'] },
  40: { cgKey: 'cg_22', title: '定軍山戰・曹操親征', lines: ['老將黃忠斬夏侯淵於定軍山，曹軍震動。', '曹操聞訊親自率領精銳趕赴漢中，欲與劉備一決雌雄！'] },
  44: { cgKey: 'cg_25', title: '進位漢中王・誓師興漢', lines: ['漢中大捷後，群臣共推劉備進位漢中王。', '劉備拔劍誓師，宣示討賊復漢之志永不動搖！'] },
  45: { cgKey: 'cg_27', title: '荊州生變・麥城悲歌', lines: ['東吳呂蒙白衣渡江奇襲荊州，關羽腹背受敵退守麥城。', '全軍聞變心急如焚，務必力挽狂瀾救援二弟！'] },
  46: { cgKey: 'cg_28', title: '東征夷陵・烽火連天', lines: ['劉備親率蜀軍東下討伐東吳，連破數營直逼夷陵。', '沿江七百里連營綿延，戰火照亮整片長江夜空！'] },
  47: { cgKey: 'cg_31', title: '猇亭之危・陸遜火攻', lines: ['東吳青年大都督陸遜按兵不動，伺機發動火燒連營！', '面對滔天烈焰，蜀軍諸將奮力突圍化險為夷！'] },
  48: { cgKey: 'cg_30', title: '曹魏稱帝・北伐揭幕', lines: ['曹丕篡漢稱帝，蜀漢大軍整裝待發正式展開北伐。', '自宛城、許昌一路推進，直指曹魏中原心腹！'] },
  51: { cgKey: 'cg_32', title: '破關斬將・兵臨關中', lines: ['蜀漢精銳勢如破竹，連克曹魏重鎮與堅城。', '旗開得勝之下，長安與中原指日可下！'] },
  56: { cgKey: 'cg_33', title: '翻越秦嶺・決戰司馬懿', lines: ['蜀軍翻越險峻秦嶺棧道，與司馬懿大軍展開最終智鬥。', '跨過此關便直逼洛陽與鄴城，漢室一統就在眼前！'] },
};

// Authentic historical story recruitments aligned with BAKDATA.R3 @ 0x3080 (exact classes & levels!)
// Authentic 1995 REKO3: Battlefield-joined story generals (while town-hall/mansion/garden generals like 簡雍/孫乾/糜竺/諸葛亮/龐統/黃忠/魏延/馬超/姜維 join when visited & spoken to inside town rooms!)
const STORY_RECRUITS = {
  3:  [
    { gid: 244, level: 4,  classKey: 'light_infantry', msg: '信都守將 韓英（短兵 Lv.4）感念救城之恩，加入劉備軍！' },
    { gid: 245, level: 4,  classKey: 'light_infantry', msg: '信都守將 郭適（短兵 Lv.4）感念救城之恩，加入劉備軍！' },
  ],
  6:  [{ gid: 53,  level: 11, classKey: 'light_cavalry', msg: '公孫瓚命常山趙雲（輕騎兵 Lv.11）隨劉備一同支援徐州！' }],
  9:  [
    { gid: 63,  level: 8,  classKey: 'supply_wagon',   msg: '陶謙命 孫乾（運輸隊 Lv.8）隨劉備駐守小沛！' },
    { gid: 81,  level: 9,  classKey: 'light_infantry', msg: '糜芳（子方，短兵 Lv.9）加入劉備軍！' },
  ],
  18: [
    { gid: 127, level: 22, classKey: 'heavy_cavalry', msg: '關平（重騎兵 Lv.22）於古城會合隨關羽前來效力！' },
    { gid: 154, level: 22, classKey: 'evil_bandit',   msg: '周倉（惡賊 Lv.22）於古城慕名加入劉備軍！' },
  ],
};

// Exact 640x400 logical hitboxes measured from frame_camp_hd.png (1280x800)
// Exact MAIN.EXE (0x3973a..0x39874) SFX test catalog + authentic camp/shop/deploy/save strings
const MAIN_SFX_CATALOG = [
  { name: '警告', fn: 'sfxCancel' }, { name: '購買物品', fn: 'sfxGold' }, { name: '賣出物品', fn: 'sfxGold' },
  { name: '選擇部隊', fn: 'sfxSelect' }, { name: '開城門', fn: 'sfxSelect' }, { name: '等級上升', fn: 'sfxLevelUp' },
  { name: '變換級別', fn: 'sfxLevelUp' }, { name: '撤退', fn: 'sfxCancel' }, { name: '不能選擇', fn: 'sfxCancel' },
  { name: '水攻事件發生', fn: 'sfxFire' }, { name: '火攻事件發生', fn: 'sfxFire' }, { name: '援軍配置', fn: 'sfxLevelUp' },
  { name: '步兵移動', fn: 'sfxStep' }, { name: '車部隊移動', fn: 'sfxStep' }, { name: '騎兵隊移動', fn: 'sfxStep' },
  { name: '騎馬', fn: 'sfxStep' }, { name: '攻擊聲', fn: 'sfxHit' }, { name: '發石車', fn: 'sfxHit' },
  { name: '猛獸驅使', fn: 'sfxHit' }, { name: '軍樂隊', fn: 'sfxHeal' }, { name: '水攻策略', fn: 'sfxFire' },
  { name: '火攻策略', fn: 'sfxFire' }, { name: '落石', fn: 'sfxHit' }, { name: '士氣下降', fn: 'sfxConfuse' },
  { name: '混亂', fn: 'sfxConfuse' }, { name: '兵力上升', fn: 'sfxHeal' }, { name: '兵力和士氣上升', fn: 'sfxHeal' },
  { name: '士氣上升', fn: 'sfxHeal' }, { name: '全軍兵力上升', fn: 'sfxHeal' }, { name: '全軍士氣上升', fn: 'sfxHeal' },
  { name: '炸彈', fn: 'sfxFire' }, { name: '移動結束', fn: 'sfxStep' },
];

const MSG_SPEED_LABELS = ['不等待', '快', '普通', '慢'];

const MAIN_CAMP_STRINGS = {
  noFaction: '無所屬',
  cannotShow: '不能顯示這個畫面．',
  quitAsk: '結束遊戲嗎？',
  saveAsk: '現在儲存嗎？',
  noSaveAsk: '不儲存了，可以嗎？',
  emptySlot: '未使用檔案',
  saveConfirm: (slot) => `儲存在第${slot}號，可以嗎？`,
  loadConfirm: (slot) => `載入在第${slot}進度，可以嗎？`,
  savingNow: '現在正在製作儲存檔案．',
  saveFailed: '儲存檔案製作失敗．',
  shopBuyAsk: '買什麼？',
  shopWho: '哪位要？',
  shopBagFull: '那位不能再帶東西了，別人吧？',
  shopGiveConfirm: (name) => `可以交給${name}嗎？`,
  shopBuyMore: '再買點嗎？',
  shopSellWho: '想賣哪位的東西？',
  shopSellWhat: '賣什麼？',
  shopSellOffer: (price) => `用${price}黃金收購，想賣點什麼嗎？`,
  shopWelcomeAgain: '歡迎再來．',
  exAsk: '交換道具嗎？',
  exWho: '交換哪名武將的道具？請選擇．',
  exWhich: '請選擇要交換的道具．',
  exToWhom: '交給誰？',
  exFull: '已不能再持有道具．',
  exNothing: '什麼也沒有．',
  deployMax: '現在是可以參戰的最大人數．',
  deployWho: '讓哪名武將參加戰鬥？',
  deployLocked: '不能解除那名武將．',
  deployCannot: '不能再參戰了．',
  deployConfirm: '編組完畢，可以嗎？',
  buildingsExtra: ['議政廳', '藥　舖'],
};

// Authentic Chapter 0-4 Multi-Choice Story Branches affecting Reputation (人望), Ambition (野心), rewards & ending routes!
const CHAPTER_STORY_CHOICES = {
  0: {
    id: 'ch0_huaxiong',
    prompt: '聯軍先鋒敗退，眾諸侯畏懼華雄不敢出戰，劉備該如何決斷？',
    options: [
      { label: '主動請纓，率關張兄弟迎戰華雄', rep: 10, amb: 0, item: 'bean', msg: '「我們兄弟願往！」仁義之舉令眾諸侯敬佩（人望+10、獲「豆」×1）！' },
      { label: '先穩守大營、籌措軍資再出兵', rep: 0, amb: 8, gold: 200, msg: '暗中籌備軍費以備長遠之計（野心+8、軍資金+200）！' },
    ],
  },
  1: {
    id: 'ch1_xuzhou',
    prompt: '陶謙三讓徐州，百姓夾道挽留，是否接掌徐州牧？',
    options: [
      { label: '順應民意，接任徐州牧保境安民', rep: 15, amb: 5, item: 'qingnang_book', msg: '劉備接掌徐州，深得民心（人望+15、獲秘寶「青囊書」）！' },
      { label: '謙辭州牧，僅以客軍助守小沛', rep: 8, amb: -5, gold: 300, msg: '謙遜之名傳遍天下（人望+8、軍資金+300）！' },
    ],
  },
  2: {
    id: 'ch2_jingzhou',
    prompt: '劉表病重託孤，諸葛亮問是否趁勢奪取荊州基業？',
    options: [
      { label: '以仁義為重，絕不乘人之危', rep: 15, amb: -5, item: 'imperial_seal', msg: '玄德仁德感天，獲傳國「玉璽」（人望+15、每回合士氣全滿）！' },
      { label: '順勢接管荊州，速圖中原霸業', rep: -5, amb: 15, gold: 500, msg: '果斷掌握荊州軍政大權（野心+15、軍資金+500）！' },
    ],
  },
  3: {
    id: 'ch3_luofeng',
    prompt: '進軍西川之際，龐統欲走落鳳坡小道突襲，該如何下令？',
    options: [
      { label: '切莫輕進落鳳坡！穩紮穩打避開埋伏', rep: 10, amb: 0, flag: 'pangTongSaved', msg: '龐統聽從勸諫避開伏兵，成功保全性命！（人望+10、觸發隱藏救龐統路線）' },
      { label: '採奇襲上策，火速直逼成都', rep: 0, amb: 12, item: 'bomb', msg: '大軍奇襲西川，士氣高昂（野心+12、獲「炸彈」×1）！' },
    ],
  },
  4: {
    id: 'ch4_maicheng',
    prompt: '麥城急報！關羽陷入東吳重圍，是否立即派重兵馳援？',
    options: [
      { label: '不惜代價，立即星夜馳援麥城救二弟！', rep: 15, amb: 0, flag: 'guanYuSaved', msg: '援軍及時殺到麥城，成功救出關羽！（人望+15、觸發完美結局路線）' },
      { label: '以大局為重，固守漢中蓄力北伐', rep: -8, amb: 12, gold: 800, msg: '集中兵力籌備北伐大軍（野心+12、軍資金+800）！' },
    ],
  },
};

export const CAMP_LAYOUT = {
  MAIN_VIEW: { x: 15, y: 14, w: 514, h: 322 },
  PORTRAIT_BOX: { x: 546, y: 18, w: 76, h: 92 },
  BTN_TALK: { x: 546, y: 242, w: 36, h: 42 },   // 左上：劇情情報
  BTN_ROSTER: { x: 586, y: 242, w: 36, h: 42 }, // 右上：武將
  BTN_MARCH: { x: 546, y: 288, w: 36, h: 42 },  // 左下：全體圖
  BTN_SAVE: { x: 586, y: 288, w: 36, h: 42 },   // 右下：功能
  // Authentic 1995 REKO3 Hidden Command Mode Border Hotspots (measured directly from frame_camp_hd.png!)
  CHEAT_PEARL: { x: 0, y: 0, w: 18, h: 16 },       // b. 左上邊框大珠：劉備全能力100、Lv.99、金10000
  CHEAT_HOOK1: { x: 0, y: 16, w: 16, h: 14 },      // c. 左上邊框下第一金勾：除劉備外我軍全員Lv.99
  CHEAT_HOOK2: { x: 0, y: 30, w: 16, h: 14 },      // d. 左上邊框下第二金勾：開啟隱藏音樂模式
  CHEAT_SMALL_BEAD: { x: 0, y: 46, w: 16, h: 18 }, // e. 第二金勾下第二個小珠：神兵寶書極限強化（攻12382/防13930無敵）
  CHEAT_MID_GEM: { x: 0, y: 168, w: 18, h: 26 },   // f. 左側邊框正中央藍寶石：隱藏修改器（自由調整武將等級與武器／兵書／名馬／道具）
};

const SAVE_KEY = 'reko3_web_save_v1';

// Exact SNR0D.R3 Scene 4 FINAL Chenliu War Tent positions @ 0x03a1 (100% pixel-exact match to DOSBox!)
const CHAPTER_CAMP_NPCS = {
  0: [
    { id: 'yuanshao', generalId: 9, spriteRow: 13, x: 376, y: 128, facing: 'DL' },   // 袁紹 tile(23,7) dir=DL
    { id: 'caocao', generalId: 8, spriteRow: 5, x: 280, y: 176, facing: 'DL' },      // 曹操 tile(17,10) dir=DL (上前替劉備解圍後位置!)
    { id: 'yuanshu', generalId: 11, spriteRow: 15, x: 248, y: 144, facing: 'DR' },   // 袁術 tile(15,8) dir=DR
    { id: 'gongsun', generalId: 12, spriteRow: 7, x: 248, y: 176, facing: 'DR' },    // 公孫瓚 tile(15,10) dir=DR (劉備後方!)
    { id: 'taoqian', generalId: 15, spriteRow: 14, x: 344, y: 192, facing: 'UL' },   // 陶謙 tile(21,11) dir=UL
    { id: 'kongrong', generalId: 7, spriteRow: 15, x: 280, y: 224, facing: 'UL' },   // 孔融 tile(17,13) dir=UL
    { id: 'liubei', generalId: 0, spriteRow: 0, x: 264, y: 192, facing: 'UR' },      // 劉備 tile(16,11) dir=UR (大帳正中央!)
    { id: 'guanyu', generalId: 1, spriteRow: 1, x: 200, y: 208, facing: 'UR' },      // 關羽 tile(12,12) dir=UR (劉備左後方!)
    { id: 'zhangfei', generalId: 2, spriteRow: 2, x: 232, y: 224, facing: 'UR' },    // 張飛 tile(14,13) dir=UR (劉備正後方!)
    { id: 'shopkeeper', generalId: null, name: '道具屋', spriteRow: 27, x: 152, y: 240, facing: 'UR' }, // 道具屋 tile(9,14) dir=UR
  ],
  // Chapters 1-4 town SMAP views: authentic 1995 REKO3 has ONLY Liu Bei walking on the streets;
  // clicking real buildings on the town map walks Liu Bei to the doorway and enters the indoor PMAP!
  1: [{ id: 'liubei', generalId: 0, spriteRow: 0, x: 316, y: 138, facing: 'DL' }],
  2: [{ id: 'liubei', generalId: 0, spriteRow: 0, x: 312, y: 162, facing: 'DL' }],
  3: [{ id: 'liubei', generalId: 0, spriteRow: 0, x: 286, y: 174, facing: 'DL' }],
  4: [{ id: 'liubei', generalId: 0, spriteRow: 0, x: 330, y: 128, facing: 'DL' }],
};

// Pixel-exact building & gate clickable hitboxes measured directly from smap2/3/4/5_hd.png (512x320)!
const CHAPTER_TOWN_BUILDINGS = {
  // Chapter 1: 平原 (smap2_hd.png)
  1: [
    { id: 'hall',       label: '議事廳', x: 392, y: 2,   w: 116, h: 82, doorX: 440, doorY: 88 },
    { id: 'tavern',     label: '酒　館', x: 108, y: 80,  w: 50,  h: 44, doorX: 144, doorY: 128 },
    { id: 'shopkeeper', label: '道具屋', x: 154, y: 98,  w: 46,  h: 44, doorX: 186, doorY: 146 },
    { id: 'apothecary', label: '藥　舖', x: 192, y: 116, w: 46,  h: 46, doorX: 220, doorY: 164 },
    { id: 'academy',    label: '學　堂', x: 64,  y: 112, w: 48,  h: 44, doorX: 98,  doorY: 162 },
    { id: 'assembly',   label: '集會所', x: 104, y: 132, w: 46,  h: 44, doorX: 136, doorY: 180 },
    { id: 'mansion',    label: '官　邸', x: 140, y: 150, w: 48,  h: 46, doorX: 172, doorY: 198 },
    { id: 'garden',     label: '庭　園', x: 254, y: 214, w: 118, h: 78, doorX: 292, doorY: 228 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  // Chapter 2: 新野 (smap3_hd.png)
  2: [
    { id: 'hall',       label: '議事廳', x: 400, y: 2,   w: 108, h: 106, doorX: 438, doorY: 112 },
    { id: 'tavern',     label: '酒　館', x: 72,  y: 118, w: 52,  h: 46, doorX: 106, doorY: 170 },
    { id: 'shopkeeper', label: '道具屋', x: 116, y: 100, w: 48,  h: 46, doorX: 148, doorY: 152 },
    { id: 'apothecary', label: '藥　舖', x: 152, y: 86,  w: 48,  h: 44, doorX: 184, doorY: 136 },
    { id: 'academy',    label: '學　堂', x: 134, y: 152, w: 54,  h: 46, doorX: 172, doorY: 204 },
    { id: 'assembly',   label: '集會所', x: 178, y: 134, w: 48,  h: 46, doorX: 210, doorY: 186 },
    { id: 'mansion',    label: '官　邸', x: 212, y: 120, w: 48,  h: 44, doorX: 244, doorY: 170 },
    { id: 'garden',     label: '茅廬庭園', x: 316, y: 256, w: 44, h: 52, doorX: 312, doorY: 274 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  // Chapter 3: 成都／益州 (smap4_hd.png)
  3: [
    { id: 'hall',       label: '宮　殿', x: 392, y: 2,   w: 116, h: 82, doorX: 438, doorY: 92 },
    { id: 'academy',    label: '軍師學堂', x: 276, y: 66, w: 58,  h: 52, doorX: 306, doorY: 126 },
    { id: 'shopkeeper', label: '道具屋', x: 46,  y: 104, w: 50,  h: 46, doorX: 84,  doorY: 156 },
    { id: 'apothecary', label: '藥　舖', x: 86,  y: 124, w: 50,  h: 46, doorX: 120, doorY: 176 },
    { id: 'tavern',     label: '酒　館', x: 390, y: 174, w: 52,  h: 46, doorX: 404, doorY: 224 },
    { id: 'assembly',   label: '集會所', x: 428, y: 154, w: 52,  h: 46, doorX: 442, doorY: 204 },
    { id: 'mansion',    label: '官　邸', x: 286, y: 238, w: 48,  h: 46, doorX: 304, doorY: 248 },
    { id: 'garden',     label: '宮廷庭園', x: 324, y: 256, w: 52, h: 48, doorX: 344, doorY: 266 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  // Chapter 4: 許昌／北伐本陣 (smap5_hd.png)
  4: [
    { id: 'hall',       label: '宮　殿', x: 400, y: 2,   w: 108, h: 106, doorX: 438, doorY: 112 },
    { id: 'shopkeeper', label: '道具屋', x: 164, y: 86,  w: 54,  h: 46, doorX: 196, doorY: 138 },
    { id: 'apothecary', label: '藥　舖', x: 204, y: 70,  w: 48,  h: 46, doorX: 234, doorY: 122 },
    { id: 'tavern',     label: '軍中酒館', x: 240, y: 52, w: 48,  h: 46, doorX: 270, doorY: 104 },
    { id: 'garden',     label: '後苑庭園', x: 250, y: 136, w: 76, h: 60, doorX: 286, doorY: 174 },
    { id: 'academy',    label: '兵法學堂', x: 358, y: 184, w: 52, h: 46, doorX: 378, doorY: 234 },
    { id: 'assembly',   label: '集會所', x: 396, y: 168, w: 48,  h: 46, doorX: 416, doorY: 218 },
    { id: 'mansion',    label: '官　邸', x: 428, y: 152, w: 50,  h: 46, doorX: 448, doorY: 202 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
};

// Pixel-exact building hitboxes measured from smap1 & smap6..11 (512x320) so ALL 12 original SMAP towns are interactive!
const SMAP_TOWN_BUILDINGS = {
  1: [
    { id: 'hall',       label: '議事廳', x: 424, y: 2,   w: 86,  h: 86, doorX: 448, doorY: 94 },
    { id: 'academy',    label: '學　堂', x: 274, y: 18,  w: 54,  h: 52, doorX: 298, doorY: 76 },
    { id: 'tavern',     label: '酒　館', x: 78,  y: 84,  w: 58,  h: 54, doorX: 108, doorY: 144 },
    { id: 'shopkeeper', label: '道具屋', x: 116, y: 52,  w: 56,  h: 48, doorX: 146, doorY: 104 },
    { id: 'apothecary', label: '藥　舖', x: 172, y: 74,  w: 58,  h: 48, doorX: 200, doorY: 124 },
    { id: 'assembly',   label: '集會所', x: 300, y: 204, w: 58,  h: 54, doorX: 328, doorY: 260 },
    { id: 'mansion',    label: '官　邸', x: 372, y: 202, w: 112, h: 66, doorX: 410, doorY: 270 },
    { id: 'garden',     label: '庭　園', x: 248, y: 124, w: 46,  h: 48, doorX: 270, doorY: 174 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  6: [
    { id: 'hall',       label: '議事廳', x: 424, y: 2,   w: 86,  h: 86, doorX: 448, doorY: 94 },
    { id: 'academy',    label: '學　堂', x: 210, y: 16,  w: 58,  h: 52, doorX: 238, doorY: 74 },
    { id: 'mansion',    label: '官　邸', x: 272, y: 48,  w: 56,  h: 54, doorX: 300, doorY: 106 },
    { id: 'tavern',     label: '酒　館', x: 56,  y: 102, w: 58,  h: 54, doorX: 86,  doorY: 160 },
    { id: 'assembly',   label: '集會所', x: 120, y: 132, w: 56,  h: 54, doorX: 148, doorY: 188 },
    { id: 'shopkeeper', label: '道具屋', x: 98,  y: 78,  w: 58,  h: 48, doorX: 126, doorY: 130 },
    { id: 'apothecary', label: '藥　舖', x: 156, y: 100, w: 58,  h: 48, doorX: 184, doorY: 152 },
    { id: 'garden',     label: '庭　園', x: 388, y: 120, w: 58,  h: 54, doorX: 414, doorY: 178 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  7: [
    { id: 'hall',       label: '議事廳', x: 424, y: 2,   w: 86,  h: 86, doorX: 448, doorY: 94 },
    { id: 'academy',    label: '學　堂', x: 254, y: 28,  w: 58,  h: 54, doorX: 282, doorY: 86 },
    { id: 'mansion',    label: '官　邸', x: 158, y: 72,  w: 58,  h: 54, doorX: 186, doorY: 130 },
    { id: 'tavern',     label: '酒　館', x: 72,  y: 118, w: 58,  h: 54, doorX: 100, doorY: 176 },
    { id: 'shopkeeper', label: '道具屋', x: 136, y: 142, w: 72,  h: 52, doorX: 170, doorY: 196 },
    { id: 'apothecary', label: '藥　舖', x: 210, y: 114, w: 72,  h: 52, doorX: 246, doorY: 168 },
    { id: 'assembly',   label: '集會所', x: 288, y: 248, w: 62,  h: 54, doorX: 318, doorY: 266 },
    { id: 'garden',     label: '水池庭園', x: 384, y: 202, w: 98, h: 72, doorX: 416, doorY: 230 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  8: [
    { id: 'hall',       label: '村長大宅', x: 268, y: 56, w: 64,  h: 60, doorX: 298, doorY: 122 },
    { id: 'shopkeeper', label: '道具屋', x: 128, y: 92,  w: 54,  h: 48, doorX: 156, doorY: 146 },
    { id: 'apothecary', label: '藥　舖', x: 192, y: 62,  w: 54,  h: 48, doorX: 220, doorY: 116 },
    { id: 'tavern',     label: '酒　館', x: 304, y: 204, w: 54,  h: 48, doorX: 330, doorY: 256 },
    { id: 'garden',     label: '林間庭園', x: 396, y: 118, w: 46, h: 48, doorX: 418, doorY: 170 },
    { id: 'city_gate',  label: '出　陣', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  9: [
    { id: 'hall',       label: '大　帳', x: 332, y: 168, w: 64,  h: 58, doorX: 362, doorY: 230 },
    { id: 'shopkeeper', label: '道具屋', x: 128, y: 92,  w: 54,  h: 48, doorX: 156, doorY: 146 },
    { id: 'apothecary', label: '藥　舖', x: 192, y: 62,  w: 54,  h: 48, doorX: 220, doorY: 116 },
    { id: 'garden',     label: '古　亭', x: 396, y: 118, w: 46,  h: 48, doorX: 418, doorY: 170 },
    { id: 'city_gate',  label: '出　陣', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  10: [
    { id: 'hall',       label: '漢中王府', x: 424, y: 2, w: 86,  h: 86, doorX: 448, doorY: 94 },
    { id: 'academy',    label: '兵法學堂', x: 210, y: 16, w: 58, h: 52, doorX: 238, doorY: 74 },
    { id: 'mansion',    label: '官　邸', x: 272, y: 48,  w: 56,  h: 54, doorX: 300, doorY: 106 },
    { id: 'shopkeeper', label: '道具屋', x: 46,  y: 26,  w: 86,  h: 52, doorX: 88,  doorY: 84 },
    { id: 'apothecary', label: '藥　舖', x: 52,  y: 96,  w: 110, h: 64, doorX: 108, doorY: 166 },
    { id: 'tavern',     label: '酒　館', x: 388, y: 120, w: 58,  h: 54, doorX: 414, doorY: 178 },
    { id: 'assembly',   label: '集會所', x: 262, y: 220, w: 110, h: 64, doorX: 314, doorY: 286 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
  11: [
    { id: 'hall',       label: '行宮大殿', x: 424, y: 2, w: 86,  h: 86, doorX: 448, doorY: 94 },
    { id: 'garden',     label: '御池庭園', x: 24, y: 4,  w: 170, h: 96, doorX: 110, doorY: 108 },
    { id: 'academy',    label: '學　堂', x: 192, y: 102, w: 62,  h: 56, doorX: 222, doorY: 162 },
    { id: 'tavern',     label: '酒　館', x: 92,  y: 150, w: 62,  h: 56, doorX: 122, doorY: 210 },
    { id: 'shopkeeper', label: '道具屋', x: 320, y: 168, w: 60,  h: 56, doorX: 350, doorY: 228 },
    { id: 'apothecary', label: '藥　舖', x: 412, y: 120, w: 60,  h: 56, doorX: 442, doorY: 180 },
    { id: 'assembly',   label: '集會所', x: 224, y: 218, w: 60,  h: 56, doorX: 254, doorY: 276 },
    { id: 'mansion',    label: '官　邸', x: 286, y: 52,  w: 56,  h: 56, doorX: 314, doorY: 112 },
    { id: 'city_gate',  label: '城　門', x: 2,   y: 204, w: 90,  h: 110, doorX: 96,  doorY: 248 },
  ],
};

export class CampController {
  constructor(generals, maps, allBattles, getFace, onStartStage, audio = null) {
    this.generals = generals;
    this._origLiuBeiStats = generals?.[0] ? { war: generals[0].war, intel: generals[0].intel, lead: generals[0].lead } : null;
    this.maps = maps;
    this.allBattles = allBattles || [];
    this.getFace = getFace;
    this.onStartStage = onStartStage;
    this.audio = audio;

    this.stageIndex = 0; // 0..60 across all 5 chapters!
    this.rosterPage = 0;
    this.gold = 500; // Authentic 1995 starting gold (金 500 in Chenliu Camp!)
    this.inventory = { ...DEFAULT_INVENTORY };
    this.campaignFlags = {
      pangTongSaved: false,
      guanYuSaved: false,
      taoqianJoinedSishui: false,
      gongsunJoinedSishui: false,
      superEquipCheat: false,
      recruitedGenerals: [],
      reputation: 50,
      ambition: 50,
      resolvedChoices: {},
    };
    // Authentic BAKDATA.R3 @ 0x3080 starting roster & initial weapons (關羽: 青龍偃月刀 0x0c, 張飛: 蛇矛 0x0f)!
    this.roster = {
      0: { level: 1, exp: 0, loyalty: 100, classKey: 'light_infantry', equipment: { weapon: null, horse: null, book: null }, bag: ['bean', 'wine'] },
      1: { level: 1, exp: 0, loyalty: 100, classKey: 'light_cavalry', equipment: { weapon: 'qinglong_blade', horse: null, book: null }, bag: ['qinglong_blade', 'bean'] },
      2: { level: 1, exp: 0, loyalty: 100, classKey: 'light_cavalry', equipment: { weapon: 'serpent_spear', horse: null, book: null }, bag: ['serpent_spear', 'fire_scroll'] },
    };
    this.deployOrder = [0, 1, 2]; // Preserves player-chosen deployment slot order (1號位..8號位)

    this.subView = 'MAP'; // 'MAP' | 'STORY_INFO' | 'WORLD_OVERVIEW' | 'INDOOR_ROOM' | 'GENERAL_SUB' | 'GENERAL_INFO' | 'EXCHANGE' | 'FUNC_MENU' | 'SHOP' | 'SAVE_MENU' | 'MUSIC_ROOM' | 'DEPLOY'
    this.saveMenuMode = 'SAVE'; // 'SAVE' | 'LOAD'
    this.indoorRoom = null; // { id, title, mapKey, pmapId, npcs }
    this.townData = null;
    this.getPmapImage = null;
    this.chatterIdx = 0;
    this.selectedGeneralId = 0;
    this.exchangePending = null; // { fromGid, slot, itemId }
    this.shopMode = 'BUY'; // 'BUY' | 'SELL'
    this.shopSelectedIdx = 0;
    this.shopPage = 0;
    this.musicTestIdx = 0;
    this.musicRoomLabel = '';
    this.onQuitToTitle = null;
    this.onCycleVisualMode = null;
    this.deploySelected = new Set([0, 1, 2]);
    this.activeDialogue = null;
    this.activeChapterCg = CHAPTER_INTROS[0]; // Show authentic Prologue CG on new game
    this.seenChapters = new Set([0]);
    this.liuBeiPortraitClicks = 0; // Custom REKO3 hidden cheat: click Liu Bei portrait 25 times!
    this.cheatModeUnlocked = false; // Unlocked after 25 clicks + confirming [是]
    this.statusMsg = '點擊城內武將對話、點道具店補給，點關羽出征。';
    this.hoverLabel = null;
    this.hoverNpcId = null;
    this.tick = 0;
  }

  resetNewGame() {
    this.stageIndex = 0;
    this.rosterPage = 0;
    this.gold = 500;
    this.inventory = { ...DEFAULT_INVENTORY };
    this.campaignFlags = {
      pangTongSaved: false,
      guanYuSaved: false,
      taoqianJoinedSishui: false,
      gongsunJoinedSishui: false,
      superEquipCheat: false,
      recruitedGenerals: [],
      reputation: 50,
      ambition: 50,
      resolvedChoices: {},
    };
    if (this._origLiuBeiStats && this.generals?.[0]) {
      this.generals[0].war = this._origLiuBeiStats.war;
      this.generals[0].intel = this._origLiuBeiStats.intel;
      this.generals[0].lead = this._origLiuBeiStats.lead;
    }
    this.roster = {
      0: { level: 1, exp: 0, loyalty: 100, classKey: 'light_infantry', equipment: { weapon: null, horse: null, book: null }, bag: ['bean', 'wine'] },
      1: { level: 1, exp: 0, loyalty: 100, classKey: 'light_cavalry', equipment: { weapon: 'qinglong_blade', horse: null, book: null }, bag: ['qinglong_blade', 'bean'] },
      2: { level: 1, exp: 0, loyalty: 100, classKey: 'light_cavalry', equipment: { weapon: 'serpent_spear', horse: null, book: null }, bag: ['serpent_spear', 'fire_scroll'] },
    };
    this.deployOrder = [0, 1, 2];
    this.deploySelected = new Set([0, 1, 2]);
    this.subView = 'MAP';
    this.indoorRoom = null;
    this.indoorLiubeiWalk = null;
    this.liubeiPos = null;
    this.liubeiWalk = null;
    this.selectedGeneralId = 0;
    this.exchangeSecondGid = undefined;
    this.exchangePending = null;
    this.exchangeUseMode = false;
    this.exchangeListScroll = 0;
    this.generalListScroll = 0;
    this.pendingLaunchAfterSave = false;
    this.activeDialogue = null;
    this.activeChapterCg = null;
    this.seenChapters = new Set([0]);
    this.liuBeiPortraitClicks = 0;
    this.cheatModeUnlocked = false;
    this.statusMsg = '點擊城內武將對話、點道具店補給，點關羽出征。';
  }

  getTotalStages() {
    // Main campaign spans 0..60 (61 stages ending at 鄴城之戰); index 61 is optional Ch.1 branch 廣川之戰.
    return 61;
  }

  getNextStageTitle() {
    if (this.stageIndex < STAGES.length) return STAGES[this.stageIndex].title;
    const SPECIAL_TITLES = {
      2: '第一章　信都之戰',
      3: '第一章　清河之戰',
      4: '第一章　巨鹿之戰',
      5: '第一章　界橋之戰',
      61: '第一章　廣川之戰',
    };
    if (SPECIAL_TITLES[this.stageIndex]) return SPECIAL_TITLES[this.stageIndex];
    const b = this.allBattles[this.stageIndex];
    if (b) {
      const chNames = ['序章', '第一章', '第二章', '第三章', '第四章'];
      return `${chNames[b.chapter] || `第${b.chapter}章`}　${b.boss}之戰`;
    }
    return '全章節通關！';
  }

  getStageConfigForIndex(idx, rosterOverride = null) {
    if (idx < STAGES.length) return STAGES[idx];
    const b = this.allBattles[idx];
    if (b) return buildStageFromExtracted(b, this.maps, rosterOverride || this.roster, this.generals);
    return STAGES[0];
  }

  checkStoryRecruits() {
    const joined = [];
    const effectiveStage = this.stageIndex === 61 ? 2 : this.stageIndex;
    const recruitOne = (rec) => {
      if (!this.roster[rec.gid]) {
        const ng = this.campaignFlags?.ngPlusRoster?.[String(rec.gid)];
        this.roster[rec.gid] = ng
          ? {
              level: ng.level,
              exp: 0,
              classKey: ng.classKey,
              equipment: { ...ng.equipment },
              bag: [...(ng.bag || [])],
              loyalty: 100,
            }
          : { level: rec.level, exp: 0, classKey: rec.classKey };
        if (this.generals[rec.gid]) this.getFace(this.generals[rec.gid].faceId);
        joined.push(ng ? `${rec.msg}（二周目繼承 Lv.99 滿裝！）` : rec.msg);
      }
    };
    // Authentic SNR1M.R3 Ch.1 route-specific recruits: 信都 -> 藩宮(220), 廣川 -> 韓英(244) & 郭適(245)
    if (effectiveStage >= 3) {
      if (this.campaignFlags?.wonXindu) {
        recruitOne({ gid: 220, level: 4, classKey: 'martial_artist', msg: '藩宮（武道家 Lv.4）感念救信都之恩，加入了劉備軍！' });
      }
      if (this.campaignFlags?.wonGuangchuan || !this.campaignFlags?.wonXindu) {
        for (const rec of STORY_RECRUITS[3]) recruitOne(rec);
      }
    }
    for (const [reqStageStr, list] of Object.entries(STORY_RECRUITS)) {
      const req = Number(reqStageStr);
      if (req === 3) continue;
      if (effectiveStage >= req) {
        for (const rec of list) recruitOne(rec);
      }
    }
    return joined;
  }

  applyBattleProgress(stageId, progress) {
    this.gold = progress.gold;
    if (progress.inventory) this.inventory = { ...progress.inventory };
    const leftGenerals = [];
    for (const [gidStr, st] of Object.entries(progress.roster)) {
      const gid = Number(gidStr);
      if (this.roster[gid]) {
        this.roster[gid].level = st.level;
        this.roster[gid].exp = st.exp;
        if (st.classKey) this.roster[gid].classKey = st.classKey;
        if (Array.isArray(st.bag)) {
          this.roster[gid].bag = [...st.bag];
          this.syncEquipmentFromBag(this.roster[gid]);
        }
        if (this.roster[gid].loyalty === undefined) this.roster[gid].loyalty = gid <= 2 ? 100 : 85;
        // P2-1: Non-leader battle retreat penalty (-8 loyalty, -15 EXP; non-brother leaves if loyalty < 30)
        if (st.retreated && gid !== 0) {
          this.roster[gid].exp = Math.max(0, (this.roster[gid].exp || 0) - 15);
          if (gid > 2) {
            this.roster[gid].loyalty = Math.max(0, this.roster[gid].loyalty - 8);
            if (this.roster[gid].loyalty < 30) {
              leftGenerals.push(this.generals[gid]?.name || `#${gid}`);
              delete this.roster[gid];
              this.deploySelected.delete(gid);
            }
          }
        } else if (!st.retreated && gid > 2) {
          this.roster[gid].loyalty = Math.min(100, this.roster[gid].loyalty + 2);
        }
      }
    }
    // Authentic 1995 SNR1M.R3 route convergence:
    // - Winning 虎牢關 (stage 1) -> 平原城 (reset Ch.1 first route choice: 信都 vs 廣川)
    // - Winning 信都 (stage 2) or 廣川 (stage 61) -> 信都城 / 廣川營帳 (stage 3, reset 清河 vs 巨鹿 choice)
    // - Choosing 清河路線 (stage 3) leads directly to 界橋之戰 (stage 5)!
    // - Choosing 夏丘路線 (stage 13) leads directly to 下邳之戰 (stage 15)!
    if (stageId === 1) {
      this.campaignFlags.ch1FirstRoute = null;
      this.stageIndex = 2;
    } else if (stageId === 2) {
      this.campaignFlags.wonXindu = true;
      this.campaignFlags.ch1Route = null;
      this.stageIndex = 3;
    } else if (stageId === 61) {
      this.campaignFlags.wonGuangchuan = true;
      this.campaignFlags.ch1Route = null;
      this.stageIndex = 3;
    } else if (stageId === 3 && this.campaignFlags?.ch1Route === 'qinghe') {
      this.stageIndex = 5;
    } else if (stageId === 13 && this.campaignFlags?.ch1LuBuRoute === 'xiaqiu') {
      this.stageIndex = 15;
    } else {
      this.stageIndex = Math.min(this.getTotalStages(), stageId + 1);
    }
    const newCh = this.getCurrentChapter();
    if (CHAPTER_INTROS[newCh] && !this.seenChapters.has(newCh)) {
      this.seenChapters.add(newCh);
      this.activeChapterCg = CHAPTER_INTROS[newCh];
    } else if (STAGE_STORY_CGS[this.stageIndex]) {
      this.activeChapterCg = STAGE_STORY_CGS[this.stageIndex];
      if (this.getStoryCg) this.getStoryCg(this.activeChapterCg.cgKey);
    }
    const recruits = this.checkStoryRecruits();
    this.liubeiPos = null;
    this.liubeiWalk = null;
    this.activeDialogue = null;
    // Authentic SNR1D.R3 Chapter 1 opening: start inside 平原議事廳 (PMAP #2) with 劉備/關羽/張飛/簡雍!
    if (this.stageIndex === 2) {
      this.indoorRoom = this.buildIndoorRoom('hall');
      this.subView = 'INDOOR_ROOM';
    } else {
      this.indoorRoom = null;
      this.subView = 'MAP';
    }
    if (leftGenerals.length > 0) {
      this.audio?.sfxCancel();
      this.statusMsg = `【忠誠過低】${leftGenerals.join('、')} 因久戰受挫離隊而去……`;
    } else if (recruits.length > 0) {
      this.audio?.sfxLevelUp();
      this.statusMsg = recruits[0];
    } else {
      this.statusMsg =
        this.stageIndex < this.getTotalStages()
          ? `凱旋回營！下一戰：${this.getNextStageTitle()}`
          : '恭喜通關《三國志英傑傳》全 61 場戰役！';
    }
  }

  /**
   * Classic REKO3 Retreat Leveling Trick (撤退練功法): keep all earned levels/exp/gold/items on retreat or defeat!
   */
  applyRetreatProgress(progress) {
    this.gold = progress.gold;
    if (progress.inventory) this.inventory = { ...progress.inventory };
    const leftGenerals = [];
    for (const [gidStr, st] of Object.entries(progress.roster)) {
      const gid = Number(gidStr);
      if (this.roster[gid]) {
        this.roster[gid].level = st.level;
        this.roster[gid].exp = st.exp;
        if (st.classKey) this.roster[gid].classKey = st.classKey;
        if (Array.isArray(st.bag)) {
          this.roster[gid].bag = [...st.bag];
          this.syncEquipmentFromBag(this.roster[gid]);
        }
        if (this.roster[gid].loyalty === undefined) this.roster[gid].loyalty = gid <= 2 ? 100 : 85;
        // P2-1: Non-leader battle retreat penalty (-8 loyalty, -15 EXP; non-brother leaves if loyalty < 30)
        if (st.retreated && gid !== 0) {
          this.roster[gid].exp = Math.max(0, (this.roster[gid].exp || 0) - 15);
          if (gid > 2) {
            this.roster[gid].loyalty = Math.max(0, this.roster[gid].loyalty - 8);
            if (this.roster[gid].loyalty < 30) {
              leftGenerals.push(this.generals[gid]?.name || `#${gid}`);
              delete this.roster[gid];
              this.deploySelected.delete(gid);
            }
          }
        } else if (!st.retreated && gid > 2) {
          this.roster[gid].loyalty = Math.min(100, this.roster[gid].loyalty + 2);
        }
      }
    }
    this.subView = 'MAP';
    this.activeDialogue = null;
    this.statusMsg = '已撤回營帳（保留本戰獲得的等級、經驗與道具）！';
  }

  getCurrentChapter() {
    if (this.stageIndex < 2) return 0;
    const b = this.allBattles[this.stageIndex];
    if (b && typeof b.chapter === 'number') return b.chapter;
    return 4;
  }

  getStageShopConfig() {
    const byStage = this.townData?.stageShops?.[String(this.stageIndex)];
    if (byStage) return byStage;
    const ch = String(this.getCurrentChapter());
    return this.townData?.chapters?.[ch] || null;
  }

  getLocationName() {
    if (this.stageIndex === 0 || this.stageIndex === 1) return '陳留';
    if (this.stageIndex === 2) return '平原';
    if (this.stageIndex === 61) return '廣川';
    if (this.stageIndex === 3 && this.campaignFlags?.wonGuangchuan && !this.campaignFlags?.wonXindu) return '廣川營帳';
    const stageShop = this.townData?.stageShops?.[String(this.stageIndex)];
    if (stageShop?.townName) return stageShop.townName;
    const b = this.allBattles[this.stageIndex];
    if (b) {
      const names = ['陳留', '界橋', '新野', '益州', '許昌'];
      return names[b.chapter] || '大營';
    }
    return '鄴城';
  }

  getShopItemIds() {
    if (this.shopType === 'APOTHECARY') {
      const ch = this.getCurrentChapter();
      const medPool =
        ch <= 1
          ? ['bean', 'wheat', 'wine', 'fine_wine', 'medicine', 'herb']
          : ['bean', 'wheat', 'rice', 'wine', 'fine_wine', 'old_wine', 'medicine', 'herb', 'tea'];
      const valid = medPool.filter((id) => Boolean(ITEMS[id]));
      if (valid.length > 0) return valid;
    }
    const stageShop = this.getStageShopConfig();
    if (Array.isArray(stageShop?.shopItems) && stageShop.shopItems.length > 0) {
      return stageShop.shopItems;
    }
    return this.getCurrentChapter() === 0 ? CHENLIU_SHOP_IDS : SHOP_ITEM_IDS;
  }

  getNextBattleBrief() {
    const b = this.allBattles[this.stageIndex];
    const st = STAGES[this.stageIndex];
    const title = this.getNextStageTitle();
    if (b) {
      const enemies = b.enemies || [];
      const boss = enemies.find((e) => e.isBoss) || enemies[0];
      const bossName = boss ? (this.generals[boss.generalId]?.name || '敵軍主將') : '敵軍主將';
      const duel = b.duels && b.duels[0];
      const duelHint = duel
        ? `（傳聞可觸發單挑：${this.generals[duel.attackerGeneralId]?.name || ''} vs ${this.generals[duel.defenderGeneralId]?.name || ''}）`
        : '';
      return `【敵情簡報】下一戰「${title}」，敵方主將為「${bossName}」，敵軍共 ${enemies.length} 支部隊，限 ${b.maxTurns || 30} 回合內擊破敵軍主將！${duelHint}`;
    }
    if (st) {
      const enemies = (st.units || []).filter((u) => u.faction === 'enemy');
      const boss = enemies.find((e) => e.isBoss) || enemies[0];
      const bossName = boss ? (this.generals[boss.generalId]?.name || '敵軍主將') : '敵軍主將';
      return `【敵情簡報】下一戰「${title}」，敵方主將「${bossName}」，敵軍共 ${enemies.length} 支部隊，限 ${st.maxTurns || 30} 回合！`;
    }
    return `【敵情簡報】下一戰「${title}」，請整備軍資、確認編制後再由城門出陣！`;
  }

  getNextBattleTreasureHint() {
    const b = this.allBattles[this.stageIndex];
    const st = STAGES[this.stageIndex];
    const treasures = b?.hiddenTreasures || st?.hiddenTreasures || [];
    if (treasures.length > 0) {
      const tips = treasures.slice(0, 3).map((t) => {
        const reward = t.itemId ? (ITEMS[t.itemId]?.name || t.itemId) : t.gold ? `黃金 ${t.gold}` : '隱藏軍資';
        return `(${t.hx},${t.hy})「${reward}」`;
      });
      return `【酒館密報】噓……聽說「${this.getNextStageTitle()}」戰場藏有秘寶：${tips.join('、')}，行軍經過時務必派兵搜索！`;
    }
    return `【酒館密報】「${this.getNextStageTitle()}」戰場的鹿砦、兵營與村莊皆可回復兵力，善用地形防禦加成可事半功倍！`;
  }

  buildIndoorRoom(roomId, clickedNpc) {
    const ch = this.getCurrentChapter();
    const chCfg = this.townData?.chapters?.[String(ch)];
    const bld = chCfg?.buildings?.find((b) => b.id === roomId);
    const metaMap = {
      hall: {
        title: bld?.label || (ch >= 3 ? '宮　殿' : ch === 2 ? '議事廳' : '議政廳'),
        mapKey: 'hall',
        pmapId: bld?.pmapId ?? [1, 2, 0, 3, 4][Math.min(4, ch === 1 && this.stageIndex >= 9 ? 3 : ch === 3 && this.stageIndex >= 38 ? 4 : ch)],
        actions: [
          { id: 'hall_choice', label: '軍議決策' },
          { id: 'hall_intel', label: '敵情簡報' },
          { id: 'hall_deploy', label: '點將出陣' },
        ],
      },
      tavern: {
        title: bld?.label || '酒　館',
        mapKey: 'tavern',
        pmapId: bld?.pmapId ?? [6, 7, 14, 15, 16][(ch + (this.stageIndex % 2)) % 5],
        actions: [
          { id: 'tavern_rumor', label: '打聽傳聞' },
          { id: 'tavern_secret', label: '請客探密(50金)' },
        ],
      },
      academy: {
        title: bld?.label || '學　堂',
        mapKey: 'academy',
        pmapId: bld?.pmapId ?? [9, 10, 17, 18][ch % 4],
        actions: [
          { id: 'academy_tri', label: '兵種相剋' },
          { id: 'academy_strat', label: '策略查詢' },
          { id: 'academy_promo', label: '轉職指南' },
        ],
      },
      assembly: {
        title: bld?.label || '集會所',
        mapKey: 'assembly',
        pmapId: bld?.pmapId ?? [8, 19, 20][ch % 3],
        actions: [
          { id: 'asm_info', label: '武將情報' },
          { id: 'asm_exchange', label: '交換道具' },
          { id: 'asm_deploy', label: '編制出陣' },
        ],
      },
      garden: {
        title: bld?.label || '庭　園',
        mapKey: 'garden',
        pmapId: bld?.pmapId ?? [12, 21][ch % 2],
        actions: [
          { id: 'garden_tea', label: '品茗雅談' },
        ],
      },
      mansion: {
        title: bld?.label || '官　邸',
        mapKey: 'mansion',
        pmapId: bld?.pmapId ?? [13, 22][ch % 2],
        actions: [
          { id: 'mansion_visit', label: '拜訪名士' },
        ],
      },
      shopkeeper: {
        title: '道具屋',
        mapKey: null,
        pmapId: 11,
        actions: [],
      },
      apothecary: {
        title: '藥　舖',
        mapKey: null,
        pmapId: 9,
        actions: [],
      },
    };
    const meta = metaMap[roomId] || metaMap.tavern;
    if (this.getPmapImage) this.getPmapImage(meta.pmapId);

    let npcs = [];
    if (roomId === 'assembly') {
      const rosterIds = Object.keys(this.roster).map(Number).filter((g) => g !== 0).sort((a, b) => a - b).slice(0, 4);
      const spots = [
        { x: 184, y: 128, facing: 'DR' },
        { x: 298, y: 128, facing: 'DL' },
        { x: 164, y: 186, facing: 'DR' },
        { x: 326, y: 184, facing: 'DL' },
      ];
      npcs = rosterIds.map((gid, i) => ({
        id: `roster_${gid}`,
        generalId: gid,
        name: this.generals[gid]?.name || `武將${gid}`,
        spriteRow: gid === 1 ? 1 : gid === 2 ? 2 : gid === 125 ? 3 : 5 + (gid % 6),
        x: spots[i].x,
        y: spots[i].y,
        facing: spots[i].facing,
      }));
      npcs.push({ id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 244, y: 204, facing: 'UR' });
    } else if (roomId === 'hall') {
      if (ch === 1) {
        // Exact SNR1D.R3 @ 0x0153 平原議事廳 (PMAP #2): 劉備(7,15), 關羽(12,11), 張飛(16,13), 簡雍(10,14)!
        meta.mapKey = null;
        meta.pmapId = 2;
        if (this.getPmapImage) this.getPmapImage(2);
        meta.title = '平原議事廳';
        npcs = [
          { id: 'guanyu', generalId: 1, name: '關羽', spriteRow: 1, x: 192, y: 176, facing: 'DL' },
          { id: 'zhangfei', generalId: 2, name: '張飛', spriteRow: 2, x: 256, y: 208, facing: 'DL' },
          { id: 'jianyong', generalId: 82, name: '簡雍', spriteRow: 13, x: 160, y: 224, facing: 'DL' },
          { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 112, y: 240, facing: 'UR' },
        ];
      } else if (ch === 2) {
        meta.title = '新野縣衙';
        npcs = [
          { id: 'guanyu', generalId: 1, name: '關羽', spriteRow: 1, x: 286, y: 132, facing: 'DL' },
          { id: 'zhangfei', generalId: 2, name: '張飛', spriteRow: 2, x: 226, y: 156, facing: 'DR' },
          { id: 'hist_zhaoyun', generalId: 53, name: '趙雲', spriteRow: 5, x: 318, y: 174, facing: 'UL' },
          { id: 'hist_sunqian', generalId: 63, name: '孫乾', spriteRow: 13, x: 176, y: 178, facing: 'DR' },
          { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 238, y: 208, facing: 'UR' },
        ];
      } else if (ch === 3) {
        meta.mapKey = 'luoyang';
        meta.title = '蜀王宮殿';
        npcs = [
          { id: 'hist_zhuge', generalId: 125, name: '諸葛亮', spriteRow: 3, x: 292, y: 138, facing: 'DL' },
          { id: 'hist_pangtong', generalId: 132, name: '龐統', spriteRow: 12, x: 224, y: 158, facing: 'DR' },
          { id: 'guanyu', generalId: 1, name: '關羽', spriteRow: 1, x: 326, y: 178, facing: 'UL' },
          { id: 'hist_zhaoyun', generalId: 53, name: '趙雲', spriteRow: 5, x: 178, y: 184, facing: 'DR' },
          { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 244, y: 212, facing: 'UR' },
        ];
      } else {
        meta.mapKey = 'luoyang';
        meta.title = '北伐議事殿';
        npcs = [
          { id: 'hist_zhuge', generalId: 125, name: '諸葛亮', spriteRow: 3, x: 292, y: 138, facing: 'DL' },
          { id: 'guanyu', generalId: 1, name: '關羽', spriteRow: 1, x: 224, y: 158, facing: 'DR' },
          { id: 'hist_machao', generalId: 189, name: '馬超', spriteRow: 7, x: 326, y: 178, facing: 'UL' },
          { id: 'hist_jiangwei', generalId: 243, name: '姜維', spriteRow: 6, x: 178, y: 184, facing: 'DR' },
          { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 244, y: 212, facing: 'UR' },
        ];
      }
    } else if (roomId === 'tavern') {
      npcs = [
        { id: 'tavern', generalId: null, name: '酒館掌櫃', spriteRow: 12, x: 266, y: 138, facing: 'DL' },
        { id: 'tavern_guest', generalId: null, name: '江湖豪傑', spriteRow: 10, x: 168, y: 176, facing: 'DR' },
        { id: 'tavern_traveler', generalId: null, name: '四方旅人', spriteRow: 15, x: 332, y: 176, facing: 'DL' },
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 236, y: 212, facing: 'UR' },
      ];
    } else if (roomId === 'academy') {
      npcs = [
        { id: 'academy', generalId: null, name: '學堂先生', spriteRow: 14, x: 268, y: 142, facing: 'DL' },
        { id: 'academy_student', generalId: null, name: '兵法學徒', spriteRow: 13, x: 184, y: 178, facing: 'DR' },
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 238, y: 210, facing: 'UR' },
      ];
    } else if (roomId === 'shopkeeper') {
      npcs = [
        { id: 'open_shop_item', generalId: null, name: '道具屋老闆', spriteRow: 12, x: 278, y: 148, facing: 'DL' },
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 168, y: 222, facing: 'UR' },
      ];
    } else if (roomId === 'apothecary') {
      npcs = [
        { id: 'open_shop_apoth', generalId: null, name: '藥舖老闆', spriteRow: 14, x: 274, y: 146, facing: 'DL' },
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 168, y: 222, facing: 'UR' },
      ];
    } else if (roomId === 'garden') {
      const gNpc =
        ch === 1
          ? { id: 'hist_garden_1', generalId: 15, name: '陶謙使者', spriteRow: 14, x: 274, y: 148, facing: 'DL' }
          : ch === 2
            ? { id: 'hist_garden_2', generalId: null, name: '司馬徽', spriteRow: 15, x: 274, y: 148, facing: 'DL' }
            : ch === 3
              ? { id: 'hist_garden_3', generalId: 169, name: '黃忠', spriteRow: 10, x: 274, y: 148, facing: 'DL' }
              : { id: 'hist_garden_4', generalId: 127, name: '關平', spriteRow: 5, x: 274, y: 148, facing: 'DL' };
      npcs = [
        gNpc,
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 214, y: 204, facing: 'UR' },
      ];
    } else {
      const mList =
        ch === 1
          ? [
              { id: 'hist_sunqian', generalId: 63, name: '孫乾', spriteRow: 13, x: 272, y: 144, facing: 'DL' },
              { id: 'hist_mizhu', generalId: 64, name: '糜竺', spriteRow: 14, x: 188, y: 168, facing: 'DR' },
            ]
          : ch === 2
            ? [
                { id: 'hist_xushu', generalId: 111, name: '徐庶', spriteRow: 12, x: 272, y: 144, facing: 'DL' },
                { id: 'hist_zhuge', generalId: 125, name: '諸葛亮', spriteRow: 3, x: 188, y: 168, facing: 'DR' },
              ]
            : ch === 3
              ? [
                  { id: 'hist_weiyan', generalId: 126, name: '魏延', spriteRow: 10, x: 272, y: 144, facing: 'DL' },
                  { id: 'jianyong', generalId: 82, name: '簡雍', spriteRow: 13, x: 188, y: 168, facing: 'DR' },
                ]
              : [
                  { id: 'hist_huangzhong', generalId: 169, name: '黃忠', spriteRow: 10, x: 272, y: 144, facing: 'DL' },
                  { id: 'hist_weiyan', generalId: 126, name: '魏延', spriteRow: 9, x: 188, y: 168, facing: 'DR' },
                ];
      npcs = [
        ...mList,
        { id: 'liubei', generalId: 0, name: '劉備', spriteRow: 0, x: 236, y: 206, facing: 'UR' },
      ];
    }

    return {
      id: roomId,
      title: meta.title,
      mapKey: meta.mapKey,
      pmapId: meta.pmapId,
      actions: meta.actions,
      npcs,
    };
  }

  handleIndoorAction(actionId) {
    const ch = this.getCurrentChapter();
    if (actionId === 'hall_choice') {
      this.indoorRoom = null;
      this.subView = 'STORY_INFO';
      return;
    }
    if (actionId === 'hall_intel') {
      this.activeDialogue = { generalId: this.roster[125] ? 125 : 1, text: this.getNextBattleBrief(), askMarch: false };
      return;
    }
    if (actionId === 'hall_deploy' || actionId === 'asm_deploy') {
      this.indoorRoom = null;
      this.openDeployPicker();
      return;
    }
    if (actionId === 'asm_info') {
      this.indoorRoom = null;
      this.subView = 'GENERAL_INFO';
      return;
    }
    if (actionId === 'asm_exchange') {
      this.indoorRoom = null;
      this.exchangePending = null;
      this.subView = 'EXCHANGE';
      return;
    }
    if (actionId === 'tavern_rumor') {
      this.activeDialogue = { ...this.getNpcLine('tavern'), anchorY: 140 };
      return;
    }
    if (actionId === 'tavern_secret') {
      if (this.gold < 50) {
        this.audio?.sfxCancel();
        this.activeDialogue = { generalId: 0, text: '【酒館掌櫃】客官，黃金不足 50 兩，改日備足酒錢再來打聽吧！', askMarch: false };
        return;
      }
      this.gold -= 50;
      this.audio?.sfxGold();
      this.activeDialogue = { generalId: 0, text: this.getNextBattleTreasureHint(), askMarch: false };
      return;
    }
    if (actionId === 'academy_tri') {
      this.activeDialogue = {
        generalId: 0,
        text: '【學堂兵法】原版三系相剋：步兵（含戰車）剋弓兵（含發石車）→ 弓兵剋騎兵 → 騎兵剋步兵（增傷25%/減傷20%）。晴天助火計、雨天禁火計但水計威力+35%！',
        askMarch: false,
      };
      return;
    }
    if (actionId === 'academy_strat') {
      const lb = this.roster[0];
      const cls = UNIT_CLASSES[lb.classKey];
      const learned = getLearnedStrategies(lb.classKey, lb.level).map((s) => s.name.replace(/\u3000/g, ''));
      const tbl = CLASS_STRATEGY_LEVELS[lb.classKey] || {};
      const nextEntries = Object.entries(tbl)
        .filter(([, reqLv]) => reqLv > lb.level)
        .sort((a, b) => a[1] - b[1]);
      const nextHint =
        nextEntries.length > 0
          ? `下一招：Lv.${nextEntries[0][1]} 習得「${(STRATEGIES.find((s) => s.id === nextEntries[0][0])?.name || nextEntries[0][0]).replace(/\u3000/g, '')}」`
          : '本兵種所有策略皆已習得（轉職或使用兵種書可學更多策略）';
      this.activeDialogue = {
        generalId: 0,
        text: `【策略查詢】劉備（${cls.name} Lv.${lb.level}）已習得：${learned.length ? learned.join('、') : '尚無'}。${nextHint}。`,
        askMarch: false,
      };
      return;
    }
    if (actionId === 'academy_promo') {
      const ready = Object.entries(this.roster)
        .filter(([, st]) => {
          const c = UNIT_CLASSES[st.classKey];
          const it = c?.promoteItem ? ITEMS[c.promoteItem] : null;
          return it && st.level >= it.minLevel;
        })
        .map(([gid, st]) => `${this.generals[Number(gid)]?.name}(需${ITEMS[UNIT_CLASSES[st.classKey].promoteItem].name})`);
      this.activeDialogue = {
        generalId: 0,
        text:
          ready.length > 0
            ? `【轉職指南】目前可立即進階轉職的武將：${ready.join('、')}！請至「武將→交換道具」使用對應轉職證。`
            : '【轉職指南】武將達 Lv.15 與 Lv.30 時，裝備對應轉職證（長槍、馬鎧、連弩、戰車等）即可進階轉職並大幅提升能力！',
        askMarch: false,
      };
      return;
    }
    if (actionId === 'garden_tea') {
      const flagKey = `gardenGift_ch${ch}`;
      if (!this.campaignFlags[flagKey]) {
        this.campaignFlags[flagKey] = true;
        this.campaignFlags.reputation = Math.min(100, (this.campaignFlags.reputation ?? 50) + 5);
        const giftId = ch >= 3 ? 'rice' : ch === 2 ? 'wheat' : 'herb';
        this.inventory[giftId] = (this.inventory[giftId] || 0) + 1;
        if (this.roster[0]?.bag && this.roster[0].bag.length < 8) {
          this.roster[0].bag.push(giftId);
          this.syncEquipmentFromBag(this.roster[0]);
        }
        this.audio?.sfxLevelUp();
        this.activeDialogue = {
          generalId: 0,
          text: `【庭園隱士】將軍仁德聞名天下，老朽贈與「${ITEMS[giftId]?.name || giftId}」×1 以助仁義之師！（人望+5）`,
          askMarch: false,
        };
      } else {
        this.activeDialogue = { ...this.getNpcLine('garden'), anchorY: 148 };
      }
      return;
    }
    if (actionId === 'mansion_visit') {
      const flagKey = `mansionGift_ch${ch}`;
      if (!this.campaignFlags[flagKey]) {
        this.campaignFlags[flagKey] = true;
        const grant = 150 + ch * 100;
        this.gold += grant;
        this.audio?.sfxGold();
        this.activeDialogue = {
          generalId: 0,
          text: `【地方名士】劉皇叔愛民如子，寒舍特奉上軍資黃金 ${grant} 兩，願助義軍早日匡扶漢室！`,
          askMarch: false,
        };
      } else {
        this.activeDialogue = {
          generalId: 0,
          text: `【地方名士】城中百姓皆盼望劉皇叔凱旋歸來，出征「${this.getNextStageTitle()}」務必保重龍體。`,
          askMarch: false,
        };
      }
    }
  }

  getActiveCampNpcs() {
    return CHAPTER_CAMP_NPCS[this.getCurrentChapter()] || CHAPTER_CAMP_NPCS[0];
  }

  getNpcLine(npcId) {
    if (npcId === 'guanyu' || npcId === 'city_gate') {
      return { generalId: 1, text: '準備好了嗎？', askMarch: true };
    }
    if (npcId.startsWith('roster_')) {
      const gid = Number(npcId.slice(7));
      const g = this.generals[gid];
      const st = this.roster[gid];
      const cls = st ? UNIT_CLASSES[st.classKey] : null;
      return {
        generalId: gid,
        text: `${g?.name || '我軍武將'}：「末將目前為${cls?.name || '步兵'} Lv.${st?.level || 1}（武${g?.war ?? 70}/智${g?.intel ?? 70}/統${g?.lead ?? 70}），隨時聽候主公調遣！」`,
        askMarch: false,
      };
    }
    // Authentic 1995 REKO3: Visiting & speaking to historical generals inside town rooms recruits them!
    const TOWN_RECRUIT_NPCS = {
      jianyong:        { gid: 82,  level: 3,  classKey: 'archer',        msg: '簡雍：「憲和願追隨玄德公左右！」\n（簡雍［弓兵 Lv.3］加入了我軍！）' },
      hist_sunqian:    { gid: 63,  level: 9,  classKey: 'supply_wagon',  msg: '孫乾：「公祐願替主公打理軍需補給！」\n（孫乾［運輸隊 Lv.9］加入了我軍！）' },
      hist_mizhu:      { gid: 64,  level: 10, classKey: 'drum_corps',    msg: '糜竺：「糜家願傾囊相助主公匡扶漢室！」\n（糜竺［軍樂隊 Lv.10］加入了我軍！）' },
      hist_zhaoyun:    { gid: 53,  level: 11, classKey: 'light_cavalry', msg: '趙雲：「常山趙子龍願為主公效犬馬之勞！」\n（趙雲［輕騎兵 Lv.11］加入了我軍！）' },
      hist_zhuge:      { gid: 125, level: 30, classKey: 'mystic',        msg: '諸葛亮：「蒙明公三顧茅廬，亮願竭愚忠！」\n（諸葛亮［妖術師 Lv.30］加入了我軍！）' },
      hist_pangtong:   { gid: 132, level: 34, classKey: 'mystic',        msg: '龐統：「鳳雛願助皇叔平定西川！」\n（龐統［妖術師 Lv.34］加入了我軍！）' },
      hist_huangzhong: { gid: 169, level: 35, classKey: 'crossbow',      msg: '黃忠：「老夫雖老，尚能挽強弓！」\n（黃忠［連弩兵 Lv.35］加入了我軍！）' },
      hist_garden_3:   { gid: 169, level: 35, classKey: 'crossbow',      msg: '黃忠：「老夫願隨玄德公征戰四方！」\n（黃忠［連弩兵 Lv.35］加入了我軍！）' },
      hist_weiyan:     { gid: 126, level: 34, classKey: 'heavy_cavalry', msg: '魏延：「主公儘管吩咐，延願為先鋒！」\n（魏延［重騎兵 Lv.34］加入了我軍！）' },
      hist_machao:     { gid: 189, level: 38, classKey: 'heavy_cavalry', msg: '馬超：「西涼馬孟起願助皇叔討伐曹賊！」\n（馬超［重騎兵 Lv.38］加入了我軍！）' },
      hist_jiangwei:   { gid: 243, level: 40, classKey: 'royal_cavalry', msg: '姜維：「伯約願承丞相遺志，北伐中原！」\n（姜維［近衛隊 Lv.40］加入了我軍！）' },
    };
    const tr = TOWN_RECRUIT_NPCS[npcId];
    if (tr && !this.roster[tr.gid]) {
      this.roster[tr.gid] = {
        level: tr.level,
        exp: 0,
        loyalty: 90,
        classKey: tr.classKey,
        equipment: { weapon: null, horse: null, book: null },
        bag: ['bean'],
      };
      if (this.deploySelected.size < 8) this.deploySelected.add(tr.gid);
      if (this.deployOrder && !this.deployOrder.includes(tr.gid)) this.deployOrder.push(tr.gid);
      this.audio?.sfxLevelUp();
      return { generalId: tr.gid, text: tr.msg, askMarch: false };
    }
    if (npcId.startsWith('hist_')) {
      const histMap = {
        hist_zhaoyun: { generalId: 53, text: '趙雲：「常山趙子龍隨時聽候主公差遣！凡遇強敵，請命子龍作先鋒！」' },
        hist_sunqian: { generalId: 63, text: '孫乾：「公祐願竭盡所能替主公打理內政與外交，出征前別忘了添購恢復豆與酒。」' },
        hist_mizhu: { generalId: 64, text: '糜竺：「徐州富庶，糜家願傾囊相助主公匡扶漢室，軍需補給請交給我！」' },
        hist_xushu: { generalId: 111, text: '徐庶：「曹軍雖眾，只要善用地形與火水計謀，定能以寡擊眾．」' },
        hist_zhuge: { generalId: 125, text: `諸葛亮：「亮觀天象與敵勢，${this.getNextBattleBrief()}」` },
        hist_pangtong: { generalId: 132, text: '龐統：「入蜀之路山勢險峻，宜多攜帶山岳適性佳的步兵與賊兵，並提防敵軍伏兵．」' },
        hist_weiyan: { generalId: 126, text: '魏延：「主公儘管下令，敵陣再堅固，我也一刀劈開！」' },
        hist_huangzhong: { generalId: 169, text: '黃忠：「莫看老夫年邁，百步穿楊的箭術與寶刀可從未生鏽！」' },
        hist_machao: { generalId: 189, text: '馬超：「西涼鐵騎願為主公衝鋒陷陣，誓斬曹賊以報父仇！」' },
        hist_jiangwei: { generalId: 243, text: '姜維：「丞相授我兵法奧義，維定當竭力輔佐大漢北伐中原！」' },
        hist_garden_1: { generalId: 15, text: '陶謙使者：「徐州百姓感念劉皇叔仁德，若曹軍來犯，懇請玄德公仗義相救！」' },
        hist_garden_2: { generalId: null, text: '司馬徽（水鏡先生）：「臥龍、鳳雛，兩人得一，可安天下．主公切莫錯過臥龍先生啊！」' },
        hist_garden_3: { generalId: 169, text: '黃忠：「養精蓄銳方能決勝千里，主公不妨在庭園稍作歇息再行出兵．」' },
        hist_garden_4: { generalId: 127, text: '關平：「孩兒正隨父親勤練刀法，北伐大業定不負伯父所託！」' },
      };
      return { ...(histMap[npcId] || { generalId: 0, text: this.getNextBattleBrief() }), askMarch: false };
    }
    if (npcId === 'hall_advisor' || npcId === 'hall_clerk') {
      return { generalId: npcId === 'hall_advisor' ? (this.roster[125] ? 125 : 1) : 0, text: this.getNextBattleBrief(), askMarch: false };
    }
    if (npcId === 'tavern_guest') {
      return { generalId: 0, text: '【江湖豪傑】聽說若能壓低敵軍士氣至 0，敵部隊便會鬥志盡失陷入混亂，甚至無法反擊！', askMarch: false };
    }
    if (npcId === 'tavern_traveler') {
      return { generalId: 0, text: this.getNextBattleTreasureHint(), askMarch: false };
    }
    if (npcId === 'academy_student') {
      return { generalId: 0, text: '【兵法學徒】妖術師在 Lv.40 前可習得高達 30 種策略，軍樂隊與運輸隊在戰場輔助也能穩定賺經驗升級！', askMarch: false };
    }
    if (npcId === 'mansion' || npcId === 'mansion_steward') {
      const ch = this.getCurrentChapter();
      const flagKey = `mansionGift_ch${ch}`;
      if (npcId === 'mansion' && !this.campaignFlags[flagKey]) {
        this.campaignFlags[flagKey] = true;
        const grant = 150 + ch * 100;
        this.gold += grant;
        this.audio?.sfxGold();
        return { generalId: 0, text: `【地方名士】劉皇叔愛民如子，寒舍特奉上軍資黃金 ${grant} 兩，願助義軍早日匡扶漢室！`, askMarch: false };
      }
      return { generalId: 0, text: `【官邸】城中百姓皆盼望劉皇叔凱旋歸來，出征「${this.getNextStageTitle()}」務必保重。`, askMarch: false };
    }
    if (npcId === 'garden') {
      const ch = this.getCurrentChapter();
      const flagKey = `gardenGift_ch${ch}`;
      if (!this.campaignFlags[flagKey]) {
        this.campaignFlags[flagKey] = true;
        const giftId = ch >= 3 ? 'rice' : ch === 2 ? 'wheat' : 'herb';
        this.inventory[giftId] = (this.inventory[giftId] || 0) + 1;
        if (this.roster[0]?.bag && this.roster[0].bag.length < 8) this.roster[0].bag.push(giftId);
        this.audio?.sfxLevelUp();
        return { generalId: 0, text: `【庭園隱士】將軍仁德聞名天下，老朽贈與「${ITEMS[giftId]?.name || giftId}」×1 以助仁義之師！`, askMarch: false };
      }
    }
    if (npcId === 'tavern' || npcId === 'academy' || npcId === 'assembly' || npcId === 'garden') {
      const ch = this.getCurrentChapter();
      const chKey = `ch${ch}`;
      const poolKey = npcId === 'tavern' ? 'tavern' : npcId === 'academy' ? 'academy' : chKey;
      const pool = this.townData?.chatter?.[poolKey]?.length ? this.townData.chatter[poolKey] : this.townData?.chatter?.general;
      if (pool && pool.length > 0) {
        const line = pool[this.chatterIdx % pool.length];
        this.chatterIdx += 1;
        const prefix = { tavern: '【酒館】', academy: '【學堂】', assembly: '【集會所】', garden: '【庭園】' }[npcId];
        return { generalId: 0, text: `${prefix}${line}`, askMarch: false };
      }
      const fallback = {
        tavern: `【酒館情報】聽說下一戰「${this.getNextStageTitle()}」敵軍防守嚴密，善用火計、決口與挑撥降敵士氣可輕鬆破敵！`,
        academy: '【學堂兵法】步剋弓、弓剋騎、騎剋步！武將 Lv.15 與 Lv.30 可用轉職證進階！',
        assembly: `【集會所】目前麾下共有 ${Object.keys(this.roster).length} 位武將集結待命！`,
        garden: '【庭園】微風拂過竹林與花木……在出征前稍作歇息，整理思緒再赴沙場吧。',
      };
      return { generalId: 0, text: fallback[npcId], askMarch: false };
    }
    if (npcId === 'yuanshao') {
      return { generalId: 9, text: '好，就讓你們去，快去準備，你們可以充份調用軍需．出征前最好和別人打聲招呼，也可能得到點消息．', askMarch: false };
    }
    if (npcId === 'yuanshu') {
      return { generalId: 11, text: '哼，小兵如何拼命也註定要失敗，想不去還來得及．', askMarch: false };
    }
    if (npcId === 'gongsun') {
      this.campaignFlags.gongsunJoinedSishui = true;
      return { generalId: 12, text: '我也參加這次作戰，也許能幫上忙．', askMarch: false };
    }
    if (npcId === 'taoqian') {
      this.campaignFlags.taoqianJoinedSishui = true;
      return { generalId: 15, text: '我的部隊也參加，一起討伐敵軍．', askMarch: false };
    }
    if (npcId === 'kongrong') {
      return { generalId: 7, text: '希望你們勇猛作戰．', askMarch: false };
    }
    if (npcId === 'jianyong') {
      return {
        generalId: 82,
        text: '兄長，公孫瓚軍和袁紹軍在界橋對峙已久！平原城裡有酒館、道具屋、藥舖與學堂，整備完畢後請由城門出發！',
        askMarch: false,
      };
    }
    if (npcId === 'zhaoyun') {
      return { generalId: 53, text: '子龍願隨玄德公征戰四方，赴湯蹈火在所不辭！', askMarch: false };
    }
    if (npcId === 'zhugeliang') {
      return { generalId: 125, text: '出征前務必備齊策略與道具，善用天時地利，方能百戰百勝。', askMarch: false };
    }
    if (npcId === 'huangzhong') {
      return { generalId: 169, text: '老夫寶刀未老，這張強弓定能助主公攻克西川與漢中！', askMarch: false };
    }
    if (npcId === 'machao') {
      return { generalId: 189, text: '錦馬超誓破曹軍，直搗許昌與鄴城！', askMarch: false };
    }
    if (npcId === 'zhangfei') {
      const ch = this.getCurrentChapter();
      const nextBoss = this.allBattles?.[this.stageIndex]?.boss || '敵軍';
      const nextTitle = this.getNextStageTitle();
      let zfText = '大哥，快出征吧，準備好的話，跟關羽說一聲．';
      if (this.stageIndex === 1) {
        zfText = '說什麼呀？現在當然是乘勝追擊虎牢關了！';
      } else if (ch === 1) {
        zfText = `大哥！聽說下一戰要對上「${nextBoss}」（${nextTitle}），俺老張的丈八蛇矛早就按捺不住了！`;
      } else if (ch === 2) {
        zfText = `曹操大軍步步進逼！下一戰「${nextTitle}」，大哥快下令，讓俺去把${nextBoss}打得落花流水！`;
      } else if (ch === 3) {
        zfText = `不管是西川還是漢中，俺老張都不怕！整備完畢就立刻出發打「${nextTitle}」吧！`;
      } else if (ch >= 4) {
        zfText = `終於殺到中原腹地了！下一戰「${nextTitle}」，俺一定要親手擊破${nextBoss}，助大哥復興漢室！`;
      }
      return { generalId: 2, text: zfText, askMarch: false };
    }
    if (npcId === 'caocao') {
      return {
        generalId: 8,
        text:
          this.stageIndex === 0
            ? '華雄乃勇猛之人，要小心．你們是步兵，華雄是騎兵，彼此的兵種不同，所以交戰時要注意這個區別，否則你們要吃虧．'
            : '汜水關既破，董卓主力與呂布退守虎牢關，務必小心應戰！',
        askMarch: false,
      };
    }
    const nextTitle = this.getNextStageTitle();
    return {
      generalId: 0,
      text:
        this.stageIndex === 0
          ? '討伐董卓的聯軍陷入困境，我們不能坐視不管．'
          : this.stageIndex === 1
            ? '敵人逃到了前面的虎牢關，先整備好再出發吧．'
            : `下一戰是「${nextTitle}」，先在城內整備好兵馬與道具再出發吧．`,
      askMarch: false,
    };
  }

  syncEquipmentFromBag(st) {
    if (!st) return;
    if (!st.bag) st.bag = [];
    const eq = { weapon: null, horse: null, book: null };
    for (const id of st.bag) {
      const it = ITEMS[id];
      if (it?.category === 'equip' && it.slot && !eq[it.slot]) {
        eq[it.slot] = id;
      }
    }
    st.equipment = eq;
  }

  buyItem(itemId, targetGid = null) {
    const item = ITEMS[itemId];
    if (!item) return;
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const gid = targetGid !== null && this.roster[targetGid] ? targetGid : (this.roster[this.selectedGeneralId] ? this.selectedGeneralId : ids[0]);
    const st = this.roster[gid];
    if (!st.bag) st.bag = [];
    if (st.bag.length >= 8) {
      this.audio?.sfxCancel();
      this.statusMsg = MAIN_CAMP_STRINGS.shopBagFull;
      return;
    }
    if (this.gold < item.price) {
      this.audio?.sfxCancel();
      this.statusMsg = `看來黃金不夠了！（需要 ${item.price} 金）`;
      return;
    }
    this.gold -= item.price;
    this.inventory[itemId] = (this.inventory[itemId] || 0) + 1;
    st.bag.push(itemId);
    this.syncEquipmentFromBag(st);
    this.audio?.sfxGold();
    this.statusMsg = `多謝了！交給了${this.generals[gid].name}「${item.name}」（${st.bag.length}/8）`;
  }

  sellItem(itemId, ownerGid = null, bagIdx = -1) {
    const item = ITEMS[itemId];
    if (!item) return;
    // Authentic 1995 REKO3: Unique treasures (price === 0: 青龍偃月刀/赤兔馬/孫子兵法/玉璽/赦命書/援軍報告...) CANNOT be sold!
    if (!item.price || item.price <= 0) {
      this.audio?.sfxCancel();
      this.statusMsg = `「${item.name}」是不能賣的稀世珍寶．`;
      return;
    }
    if (ownerGid !== null && this.roster[ownerGid]?.bag) {
      const bag = this.roster[ownerGid].bag;
      const idx = bagIdx >= 0 && bag[bagIdx] === itemId ? bagIdx : bag.indexOf(itemId);
      if (idx === -1) return;
      bag.splice(idx, 1);
      this.syncEquipmentFromBag(this.roster[ownerGid]);
      if (this.inventory[itemId] > 0) {
        this.inventory[itemId] -= 1;
        if (this.inventory[itemId] <= 0) delete this.inventory[itemId];
      }
    } else {
      if (!this.inventory[itemId] || this.inventory[itemId] <= 0) return;
      this.inventory[itemId] -= 1;
      if (this.inventory[itemId] <= 0) delete this.inventory[itemId];
    }
    const sellPrice = Math.max(25, Math.floor((item.price || 100) * 0.5));
    this.gold += sellPrice;
    this.audio?.sfxGold();
    this.statusMsg = `賣出了「${item.name}」，獲得黃金 ${sellPrice}！`;
  }

  getShopSellEntries() {
    const entries = [];
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    for (const gid of ids) {
      const bag = this.roster[gid]?.bag || [];
      bag.forEach((itemId, bIdx) => {
        if (ITEMS[itemId]) {
          entries.push({ itemId, gid, bagIdx: bIdx, ownerName: this.generals[gid]?.name || '' });
        }
      });
    }
    return entries;
  }

  tryClassChange(gid, itemId) {
    const item = ITEMS[itemId];
    if (!item || item.category !== 'class_change') return;
    if (gid === 0) {
      this.audio?.sfxCancel();
      this.statusMsg = '玩家主將劉備不能使用跨系轉職書！';
      return;
    }
    const st = this.roster[gid];
    if (st.classKey === item.toClass) {
      this.audio?.sfxCancel();
      this.statusMsg = '不能變換成相同屬性．';
      return;
    }
    if (!this.inventory[itemId] || this.inventory[itemId] <= 0) return;
    this.inventory[itemId] -= 1;
    if (this.inventory[itemId] <= 0) delete this.inventory[itemId];
    st.classKey = item.toClass;
    const newCls = UNIT_CLASSES[st.classKey];
    this.audio?.sfxLevelUp();
    this.statusMsg = `${this.generals[gid].name} 轉系成為「${newCls.name}」！`;
  }

  tryEquipTreasure(gid) {
    const st = this.roster[gid];
    if (!st.equipment) st.equipment = { weapon: null, horse: null, book: null };
    const equippableIds = Object.keys(this.inventory).filter(
      (id) => (this.inventory[id] || 0) > 0 && ITEMS[id]?.category === 'equip'
    );
    if (equippableIds.length === 0) {
      this.audio?.sfxCancel();
      this.statusMsg = '背包目前沒有可裝備的神兵、名馬或兵書。';
      return;
    }
    const itemId = equippableIds[0];
    const item = ITEMS[itemId];
    const prev = st.equipment[item.slot];
    if (prev) this.inventory[prev] = (this.inventory[prev] || 0) + 1;
    this.inventory[itemId] -= 1;
    st.equipment[item.slot] = itemId;
    this.audio?.sfxGold();
    this.statusMsg = `${this.generals[gid].name} 已裝備「${item.name}」（${item.desc}）！`;
  }

  tryPromote(gid) {
    const st = this.roster[gid];
    const cls = UNIT_CLASSES[st.classKey];
    if (!cls.promoteItem || !cls.promoteTo) return;
    const item = ITEMS[cls.promoteItem];
    if (st.level < item.minLevel) {
      this.audio?.sfxCancel();
      this.statusMsg = `需要等級 Lv.${item.minLevel} 才能使用「${item.name}」轉職！`;
      return;
    }
    if (!this.inventory[item.id] || this.inventory[item.id] <= 0) {
      this.audio?.sfxCancel();
      this.statusMsg = `背包沒有「${item.name}」，請至城內道具店購買。`;
      return;
    }
    this.inventory[item.id] -= 1;
    st.classKey = cls.promoteTo;
    const newCls = UNIT_CLASSES[st.classKey];
    this.audio?.sfxLevelUp();
    this.statusMsg = `${this.generals[gid].name} 成功轉職為「${newCls.name}」！`;
  }

  getSlotKey(slot = 1) {
    return slot === 1 ? SAVE_KEY : `${SAVE_KEY}_slot_${slot}`;
  }

  getSlotMeta(slot = 1) {
    try {
      const raw = localStorage.getItem(this.getSlotKey(slot));
      if (!raw) return { empty: true };
      const d = JSON.parse(raw);
      const stIdx = d.stageIndex ?? 0;
      const ch = stIdx <= 1 ? 0 : stIdx <= 17 ? 1 : stIdx <= 27 ? 2 : stIdx <= 47 ? 3 : 4;
      const chNames = ['序章　群雄起兵討伐董卓', '第一章界橋之戰', '第二章　官渡之戰', '第三章　荊州南部征服戰', '第四章　奪回荊州'];
      const locs = ['陳留', '平原', '新野', '江陵', '許昌'];
      const b = this.allBattles?.[stIdx];
      const stageTitle = b?.title || `第${stIdx + 1}戰`;
      return {
        empty: false,
        stageIndex: stIdx,
        chapterName: chNames[ch] || '序章',
        location: locs[ch] || '陳留',
        stageTitle: stageTitle.replace(/^第\d+關[：:]?\s*/, ''),
        level: d.roster?.[0]?.level ?? 1,
        gold: d.gold ?? 0,
        savedAt: d.savedAt || '95/05/05  11:00',
      };
    } catch {
      return { empty: true, corrupt: true };
    }
  }

  getSlotSummary(slot = 1) {
    const m = this.getSlotMeta(slot);
    if (m.corrupt) return '（損毀）';
    if (m.empty) return '未使用檔案';
    return `${m.chapterName}`;
  }

  saveGame(slot = 1) {
    try {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const savedAt = `${pad(now.getFullYear() % 100)}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}  ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const payload = {
        stageIndex: this.stageIndex,
        gold: this.gold,
        inventory: this.inventory,
        campaignFlags: this.campaignFlags,
        roster: this.roster,
        savedAt,
      };
      saveStore.save(this.getSlotKey(slot), payload);
      const syncTag = saveStore.serverOnline ? '（已同步伺服器）' : '（本機瀏覽器）';
      this.statusMsg = `進度已保存至記錄檔 ${slot}${syncTag}！`;
    } catch {
      this.statusMsg = '存檔失敗（瀏覽器限制）';
    }
  }

  loadGame(slot = 1) {
    try {
      const data = saveStore.load(this.getSlotKey(slot));
      if (!data) {
        this.statusMsg = `記錄檔 ${slot} 為空白。`;
        return;
      }
      this.stageIndex = data.stageIndex ?? 0;
      this.gold = data.gold ?? 200;
      if (data.inventory) this.inventory = data.inventory;
      if (data.campaignFlags) this.campaignFlags = { ...this.campaignFlags, ...data.campaignFlags };
      if (data.roster) this.roster = data.roster;
      this.subView = 'MAP';
      this.activeDialogue = null;
      this.statusMsg = `已讀取記錄檔 ${slot}（${this.getLocationName()}）！`;
    } catch {
      this.statusMsg = '讀取記錄檔失敗。';
    }
  }

  recruitGeneral(generalId, level, classKey) {
    if (!this.roster[generalId]) {
      this.roster[generalId] = {
        level,
        exp: 0,
        classKey: classKey || 'light_infantry',
        equipment: { weapon: null, horse: null, book: null },
      };
      if (!this.campaignFlags.recruitedGenerals.includes(generalId)) {
        this.campaignFlags.recruitedGenerals.push(generalId);
      }
    }
  }

  hit(p, r) {
    return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  }

  getNpcRect(npc) {
    const mv = CAMP_LAYOUT.MAIN_VIEW;
    return { x: mv.x + npc.x - 16, y: mv.y + npc.y - 36, w: 32, h: 40 };
  }

  getCurrentSmapId() {
    const ch = this.getCurrentChapter();
    const s = this.stageIndex;
    if (ch === 0) return 0;
    if (ch === 1) {
      if (s <= 5) return 2;   // 平原
      if (s <= 8) return 6;   // 廣川／北海
      return 1;               // 徐州／小沛
    }
    if (ch === 2) {
      if (s <= 20) return 9;  // 汝南／古城
      if (s <= 24) return 3;  // 新野
      return 8;               // 隆中／江夏
    }
    if (ch === 3) {
      if (s <= 33) return 7;  // 荊南／江陵
      if (s <= 37) return 4;  // 成都／益州
      return 10;              // 漢中
    }
    if (s <= 54) return 5;    // 許昌
    return 11;                // 洛陽／鄴城前線
  }

  getActiveTownBuildings() {
    const smapId = this.getCurrentSmapId();
    if (SMAP_TOWN_BUILDINGS[smapId]) return SMAP_TOWN_BUILDINGS[smapId];
    return CHAPTER_TOWN_BUILDINGS[this.getCurrentChapter()] || [];
  }

  getBuildingRect(b) {
    const mv = CAMP_LAYOUT.MAIN_VIEW;
    return { x: mv.x + b.x, y: mv.y + b.y, w: b.w, h: b.h };
  }

  handleMouseMove(p) {
    this.hoverNpcId = null;
    this.hoverBuildingId = null;
    if (this.hit(p, CAMP_LAYOUT.BTN_TALK)) this.hoverLabel = '劇情情報';
    else if (this.hit(p, CAMP_LAYOUT.BTN_ROSTER)) this.hoverLabel = '武將';
    else if (this.hit(p, CAMP_LAYOUT.BTN_MARCH)) this.hoverLabel = '全體圖';
    else if (this.hit(p, CAMP_LAYOUT.BTN_SAVE)) this.hoverLabel = '功能';
    else if (this.subView === 'MAP') {
      for (const b of this.getActiveTownBuildings()) {
        if (this.hit(p, this.getBuildingRect(b))) {
          this.hoverBuildingId = b.id;
          this.hoverLabel = b.label;
          return;
        }
      }
      for (const npc of this.getActiveCampNpcs()) {
        if (this.hit(p, this.getNpcRect(npc))) {
          this.hoverNpcId = npc.id;
          this.hoverLabel = npc.name || this.generals[npc.generalId].name;
          return;
        }
      }
      this.hoverLabel = null;
    } else if (this.subView === 'SAVE_MENU') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const wx = mv.x + 16;
      const wy = mv.y + 72;
      const ww = mv.w - 32;
      this.saveHoverSlot = 0;
      for (let slot = 1; slot <= 7; slot++) {
        const ry = wy + 8 + (slot - 1) * 25;
        if (this.hit(p, { x: wx + 6, y: ry, w: ww - 12, h: 23 })) {
          this.saveHoverSlot = slot;
          break;
        }
      }
      this.hoverLabel = null;
    } else if (this.subView === 'DEPLOY') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const page = this.deployPage || 0;
      const slice = ids.slice(page * 6, page * 6 + 6);
      const colX = [16, 160];
      const rowY = [64, 128, 192];
      this.deployHoverGid = null;
      slice.forEach((gid, idx) => {
        const col = Math.floor(idx / 3);
        const row = idx % 3;
        const cx = mv.x + colX[col] - 2;
        const cy = mv.y + rowY[row] - 2;
        if (this.hit(p, { x: cx, y: cy, w: 136, h: 56 })) {
          this.deployHoverGid = gid;
        }
      });
      this.hoverLabel = null;
    } else {
      this.saveHoverSlot = 0;
      this.hoverLabel = null;
    }
  }

  handleClick(p) {
    if (this.activeChapterCg) {
      this.activeChapterCg = null;
      return;
    }

    // Hidden Cheat a: Click Liu Bei's portrait 25 times to unlock Hidden Command Mode!
    if (this.hit(p, CAMP_LAYOUT.PORTRAIT_BOX)) {
      this.liuBeiPortraitClicks += 1;
      if (this.liuBeiPortraitClicks >= 25) {
        this.liuBeiPortraitClicks = 0;
        this.audio?.sfxLevelUp();
        this.subView = 'MAP';
        this.activeDialogue = {
          generalId: 0,
          text: '禁止的隱含命令模式\n對執行結果不負任何責任．\n而且對此的詢問也不解答．\n可以進入命令鍵入狀態嗎？',
          askCheat: true,
        };
      }
      return;
    } else {
      this.liuBeiPortraitClicks = 0;
    }

    // Authentic 1995 Hidden Command Mode Border Hotspots (active once cheatModeUnlocked === true!)
    if (this.cheatModeUnlocked) {
      // b. 左上邊框大珠：劉備全能力100、等級99、黃金10000
      if (this.hit(p, CAMP_LAYOUT.CHEAT_PEARL)) {
        this.generals[0].war = 100;
        this.generals[0].intel = 100;
        this.generals[0].lead = 100;
        this.roster[0].level = 99;
        this.roster[0].exp = 0;
        this.gold = 10000;
        this.audio?.sfxLevelUp();
        this.statusMsg = '【密技b】劉備全能力100、等級99、黃金10000！';
        return;
      }
      // c. 左上邊框下第一金勾：除劉備外我軍已加入武將等級99、經驗歸0
      if (this.hit(p, CAMP_LAYOUT.CHEAT_HOOK1)) {
        for (const gidStr of Object.keys(this.roster)) {
          const gid = Number(gidStr);
          if (gid !== 0) {
            this.roster[gid].level = 99;
            this.roster[gid].exp = 0;
          }
        }
        this.audio?.sfxLevelUp();
        this.statusMsg = '【密技c】除劉備外，我軍全員等級99！';
        return;
      }
      // d. 左上邊框下第二金勾：開啟隱藏音樂模式
      if (this.hit(p, CAMP_LAYOUT.CHEAT_HOOK2)) {
        this.activeDialogue = null;
        this.subView = 'MUSIC_ROOM';
        this.musicRoomLabel = this.audio?.playSongByIndex(this.musicTestIdx) || 'MUSIC #01';
        this.statusMsg = '【密技d】隱藏音樂模式已開啟！';
        return;
      }
      // e. 第二金勾下第二個小珠：全兵法書與武器、馬效果改變（無敵強化！）
      if (this.hit(p, CAMP_LAYOUT.CHEAT_SMALL_BEAD)) {
        this.campaignFlags.superEquipCheat = !this.campaignFlags.superEquipCheat;
        this.audio?.sfxLevelUp();
        this.statusMsg = this.campaignFlags.superEquipCheat
          ? '【密技e】全神兵、名馬與兵法書效果極限強化（無敵模式）！'
          : '【密技e】已恢復一般寶物效果。';
        return;
      }
      // f. 左側邊框正中央藍寶石：隱藏修改器（自由修改武將等級、武器、兵書、名馬與道具）
      if (this.hit(p, CAMP_LAYOUT.CHEAT_MID_GEM)) {
        this.activeDialogue = null;
        this.subView = 'CHEAT_EDITOR';
        this.cheatEditorGid = this.cheatEditorGid ?? 0;
        if (!this.roster[this.cheatEditorGid]) this.cheatEditorGid = 0;
        this.cheatEditorTab = this.cheatEditorTab || 'level';
        this.cheatEditorRosterPage = this.cheatEditorRosterPage || 0;
        this.cheatEditorItemPage = 0;
        this.cheatEditorMsg = '點選左側武將與上方分頁即可即時修改！';
        this.audio?.sfxLevelUp();
        this.statusMsg = '【密技f】隱藏修改器已開啟！';
        return;
      }
    }

    // Authentic 1995 REKO3 4 Bottom-Right Camp Icons (exact MAIN.EXE labels: 劇情情報 / 武將 / 全體圖 / 功能)
    if (this.hit(p, CAMP_LAYOUT.BTN_TALK)) {
      this.activeDialogue = null;
      this.exchangePending = null;
      this.subView = this.subView === 'STORY_INFO' ? 'MAP' : 'STORY_INFO';
      return;
    }
    if (this.hit(p, CAMP_LAYOUT.BTN_ROSTER)) {
      this.activeDialogue = null;
      this.exchangePending = null;
      this.subView = this.subView === 'GENERAL_SUB' ? 'MAP' : 'GENERAL_SUB';
      return;
    }
    if (this.hit(p, CAMP_LAYOUT.BTN_MARCH)) {
      this.activeDialogue = null;
      this.exchangePending = null;
      this.subView = this.subView === 'WORLD_OVERVIEW' ? 'MAP' : 'WORLD_OVERVIEW';
      return;
    }
    if (this.hit(p, CAMP_LAYOUT.BTN_SAVE)) {
      this.activeDialogue = null;
      this.exchangePending = null;
      this.subView = this.subView === 'FUNC_MENU' ? 'MAP' : 'FUNC_MENU';
      return;
    }

    if (this.activeDialogue) {
      if (this.activeDialogue.askCheat) {
        // Centered 1995 cheat dialog buttons [是] [否]
        if (this.hit(p, { x: 256, y: 214, w: 56, h: 24 })) {
          this.cheatModeUnlocked = true;
          this.audio?.sfxGold();
          this.activeDialogue = null;
          this.statusMsg = '已進入隱藏指令模式！請點擊左方金邊框大珠／金勾機關。';
          return;
        }
        if (this.hit(p, { x: 320, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          return;
        }
        return;
      } else if (this.activeDialogue.shopIntroNext) {
        const next = this.activeDialogue.shopIntroNext;
        this.activeDialogue = {
          generalId: null,
          speakerName: next.isApoth ? '藥舖' : '道具屋',
          text: '有什麼事情？',
          askShopGreeting: { openMode: next.openMode, isApoth: next.isApoth },
        };
        return;
      } else if (this.activeDialogue.askShopGreeting) {
        const sg = this.activeDialogue.askShopGreeting;
        const mv = CAMP_LAYOUT.MAIN_VIEW;
        const menuX = mv.x + 220;
        const menuY = mv.y + 124;
        if (this.hit(p, { x: menuX + 6, y: menuY + 6, w: 60, h: 24 })) {
          this.activeDialogue = null;
          sg.openMode('BUY');
          return;
        }
        if (this.hit(p, { x: menuX + 6, y: menuY + 34, w: 60, h: 24 })) {
          this.activeDialogue = null;
          sg.openMode('SELL');
          return;
        }
        // Clicking outside (or right-clicking) exits with authentic "歡迎再來．"
        this.activeDialogue = {
          generalId: null,
          speakerName: sg.isApoth ? '藥舖' : '道具屋',
          text: MAIN_CAMP_STRINGS.shopWelcomeAgain,
          anchorY: 240,
        };
        return;
      } else if (this.activeDialogue.afterMarchShout) {
        this.activeDialogue = null;
        this.launchSelectedBattle();
        return;
      } else if (this.activeDialogue.askStoryBranch) {
        const br = this.activeDialogue.askStoryBranch;
        if (!br.showOptions) {
          // Authentic 1995 DOSBox (step_1946 -> step_1951): click speaker prompt first, then show compact olive-tan choice box!
          br.showOptions = true;
          this.audio?.sfxSelect();
          return;
        }
        const mv = CAMP_LAYOUT.MAIN_VIEW;
        const maxLen = Math.max((br.yesLabel || '是').length, (br.noLabel || '否').length, 4);
        const cbw = Math.min(360, Math.max(120, maxLen * 16 + 36));
        const cbh = 68;
        const cbx = mv.x + Math.floor((mv.w - cbw) / 2);
        const cby = mv.y + Math.floor((mv.h - cbh) / 2) - 18;
        if (this.hit(p, { x: cbx + 6, y: cby + 6, w: cbw - 12, h: 26 })) {
          this.activeDialogue = null;
          this.audio?.sfxSelect();
          if (br.onYes) br.onYes();
          return;
        }
        if (this.hit(p, { x: cbx + 6, y: cby + 36, w: cbw - 12, h: 26 })) {
          this.activeDialogue = null;
          this.audio?.sfxSelect();
          if (br.onNo) br.onNo();
          return;
        }
        return;
      } else if (this.activeDialogue.askDeployConfirm) {
        if (this.hit(p, { x: 256, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          this.subView = 'MAP';
          this.promptPreMarchSave(MAIN_CAMP_STRINGS.saveAsk);
          return;
        }
        if (this.hit(p, { x: 320, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          this.subView = 'DEPLOY';
          return;
        }
        return;
      } else if (this.activeDialogue.askPreBattleExchange) {
        const goDeployAfter = Boolean(this.activeDialogue.goDeployAfter);
        if (this.hit(p, { x: 256, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          this.pendingMarchAfterExchange = true;
          this.pendingDeployAfterExchange = goDeployAfter;
          this.exchangePending = null;
          this.subView = 'EXCHANGE';
          this.statusMsg = '交換道具．';
          return;
        }
        if (this.hit(p, { x: 320, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          if (goDeployAfter) {
            this.subView = 'DEPLOY';
            this.statusMsg = '讓哪名武將參加戰鬥？';
          } else {
            this.promptPreMarchSave();
          }
          return;
        }
        return;
      } else if (this.activeDialogue.askPreMarchSave) {
        if (this.hit(p, { x: 256, y: 214, w: 56, h: 24 })) {
          this.activeDialogue = null;
          this.pendingLaunchAfterSave = true;
          this.saveMenuMode = 'SAVE';
          this.subView = 'SAVE_MENU';
          this.statusMsg = '請選擇存檔欄位（存檔後自動出征）';
          return;
        }
        if (this.hit(p, { x: 320, y: 214, w: 56, h: 24 })) {
          const onWorldMap = Boolean(this.activeDialogue.onWorldMap);
          this.activeDialogue = null;
          this.pendingLaunchAfterSave = false;
          if (!onWorldMap) {
            // Authentic 1995 DOS: Guan Yu shouts 「出征！」 before marching out!
            this.dialogueAlpha = 0;
            this.activeDialogue = {
              generalId: 1,
              text: '出征！',
              anchorY: 240,
              afterMarchShout: true,
            };
          } else {
            this.launchSelectedBattle();
          }
          return;
        }
        return;
      } else if (this.activeDialogue.askMarch) {
        const btnY = (this.lastDialogueBoxY ?? 220) + 54;
        if (this.hit(p, { x: 356, y: btnY, w: 68, h: 24 })) {
          this.activeDialogue = null;
          this.openDeployPicker();
          return;
        }
        if (this.hit(p, { x: 432, y: btnY, w: 68, h: 24 })) {
          this.activeDialogue = null;
          return;
        }
      } else {
        this.activeDialogue = null;
        return;
      }
    }

    if (this.subView === 'PRE_BATTLE_EXCHANGE') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const shownIds = ids.slice(0, 10);
      // Bottom-right 「出 陣」 button -> proceed to pre-battle save & march!
      if (this.hit(p, { x: mv.x + mv.w - 98, y: mv.y + mv.h - 34, w: 82, h: 24 })) {
        this.preExTransfer = null;
        this.subView = 'MAP';
        this.promptPreMarchSave();
        return;
      }
      // Left panel general list
      for (let i = 0; i < shownIds.length; i++) {
        const gy = mv.y + 38 + i * 24;
        if (this.hit(p, { x: mv.x + 14, y: gy, w: 146, h: 22 })) {
          const targetGid = shownIds[i];
          if (this.preExTransfer && this.preExTransfer.fromGid !== targetGid) {
            const fromSt = this.roster[this.preExTransfer.fromGid];
            const toSt = this.roster[targetGid];
            if (toSt && fromSt) {
              if (!toSt.bag) toSt.bag = [];
              if (toSt.bag.length >= 8) {
                this.statusMsg = `${this.generals[targetGid]?.name} 的道具欄已滿（8/8）！`;
              } else {
                const [moved] = fromSt.bag.splice(this.preExTransfer.slotIdx, 1);
                if (moved) {
                  toSt.bag.push(moved);
                  if (this.syncEquipmentFromBag) {
                    this.syncEquipmentFromBag(fromSt);
                    this.syncEquipmentFromBag(toSt);
                  }
                  this.statusMsg = `已將「${ITEMS[moved]?.name || moved}」交給 ${this.generals[targetGid]?.name}！`;
                }
              }
            }
            this.preExTransfer = null;
          } else {
            this.preExTransfer = null;
            this.preExSelectedGid = targetGid;
          }
          this.audio?.sfxSelect?.();
          return;
        }
      }
      // Right bottom panel: 8-slot personal bag
      const curGid = this.preExSelectedGid ?? (shownIds[0] ?? 0);
      const st = this.roster[curGid];
      if (st && Array.isArray(st.bag)) {
        for (let i = 0; i < 8; i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const ix = mv.x + 174 + col * 158;
          const iy = mv.y + 150 + row * 28;
          if (this.hit(p, { x: ix, y: iy, w: 152, h: 24 })) {
            const itemId = st.bag[i];
            if (!itemId) return;
            if (this.preExTransfer && this.preExTransfer.fromGid === curGid && this.preExTransfer.slotIdx === i) {
              // Clicking same item again: equip if equippable, else cancel selection
              const it = ITEMS[itemId];
              if (it?.category === 'equip') {
                this.equipItem(curGid, itemId);
              }
              this.preExTransfer = null;
            } else {
              this.preExTransfer = { fromGid: curGid, slotIdx: i, itemId };
              this.statusMsg = `請點選左側武將交出「${ITEMS[itemId]?.name || itemId}」（再點一次可裝備）`;
            }
            this.audio?.sfxSelect?.();
            return;
          }
        }
      }
      return;
    }

    if (this.subView === 'DEPLOY') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const totalPages = Math.max(1, Math.ceil(ids.length / 6));
      const page = Math.max(0, Math.min(totalPages - 1, this.deployPage || 0));
      this.deployPage = page;
      const maxDeploy = this.getMaxDeployCount();
      // Bottom-left 「結束」 button aligned to PACKGRP #02 (mv.x+240, mv.y+271, 48x34)
      if (this.hit(p, { x: mv.x + 238, y: mv.y + 269, w: 54, h: 38 })) {
        // Authentic 1995 DOS: clicking 結束 asks 「編組完畢，可以嗎？」 (是/否)
        this.dialogueAlpha = 0;
        this.activeDialogue = {
          generalId: null,
          text: '編組完畢，可以嗎？',
          askDeployConfirm: true,
        };
        return;
      }
      // Page up / down arrows aligned to PACKGRP #02 (mv.x+96, mv.y+271/288, 32x17)
      if (this.hit(p, { x: mv.x + 94, y: mv.y + 269, w: 36, h: 19 })) {
        this.deployPage = Math.max(0, page - 1);
        this.audio?.sfxSelect?.();
        return;
      }
      if (this.hit(p, { x: mv.x + 94, y: mv.y + 288, w: 36, h: 19 })) {
        this.deployPage = Math.min(totalPages - 1, page + 1);
        this.audio?.sfxSelect?.();
        return;
      }
      // Left 3x2 vertical column-major general cells aligned to PACKGRP #02!
      const slice = ids.slice(page * 6, page * 6 + 6);
      const colX = [16, 160];
      const rowY = [64, 128, 192];
      for (let idx = 0; idx < slice.length; idx++) {
        const gid = slice[idx];
        const col = Math.floor(idx / 3);
        const row = idx % 3;
        const cx = mv.x + colX[col] - 2;
        const cy = mv.y + rowY[row] - 2;
        if (this.hit(p, { x: cx, y: cy, w: 136, h: 56 })) {
          this.deployHoverGid = gid;
          if (gid === 0) {
            this.statusMsg = CAMP_MAIN_TEXT.deployLocked;
            this.audio?.sfxCancel?.();
            return;
          }
          if (this.deploySelected.has(gid)) {
            this.deploySelected.delete(gid);
            if (this.deployOrder) this.deployOrder = this.deployOrder.filter((x) => x !== gid);
          } else if (this.deploySelected.size < maxDeploy) {
            this.deploySelected.add(gid);
            if (!this.deployOrder) this.deployOrder = Array.from(this.deploySelected);
            if (!this.deployOrder.includes(gid)) this.deployOrder.push(gid);
          } else {
            this.statusMsg = CAMP_MAIN_TEXT.deployMax;
            this.audio?.sfxCancel?.();
            return;
          }
          this.audio?.sfxSelect?.();
          return;
        }
      }
      return;
    }

    // === Authentic 1995 "劇情情報" (with interactive Chapter Multi-Choice Branch!) & "全體圖" overlays ===
    if (this.subView === 'STORY_INFO') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ch = this.getCurrentChapter();
      const chChoice = CHAPTER_STORY_CHOICES[ch];
      const alreadyDone = Boolean(chChoice && this.campaignFlags.resolvedChoices?.[chChoice.id]);
      if (chChoice && !alreadyDone) {
        const bx = mv.x + 64;
        const by = mv.y + 42;
        for (let i = 0; i < chChoice.options.length; i++) {
          if (this.hit(p, { x: bx + 18, y: by + 166 + i * 28, w: 350, h: 24 })) {
            const opt = chChoice.options[i];
            this.campaignFlags.reputation = Math.max(0, Math.min(100, (this.campaignFlags.reputation ?? 50) + (opt.rep || 0)));
            this.campaignFlags.ambition = Math.max(0, Math.min(100, (this.campaignFlags.ambition ?? 50) + (opt.amb || 0)));
            if (opt.gold) this.gold += opt.gold;
            if (opt.item) this.inventory[opt.item] = (this.inventory[opt.item] || 0) + 1;
            if (opt.flag) this.campaignFlags[opt.flag] = true;
            if (!this.campaignFlags.resolvedChoices) this.campaignFlags.resolvedChoices = {};
            this.campaignFlags.resolvedChoices[chChoice.id] = i;
            this.audio?.sfxLevelUp();
            this.statusMsg = opt.msg;
            this.subView = 'MAP';
            return;
          }
        }
      }
      this.subView = 'MAP';
      return;
    }
    if (this.subView === 'WORLD_OVERVIEW') {
      this.subView = 'MAP';
      return;
    }

    // === Floating 2-item "武將" submenu (Screenshot #3: 武將情報 / 交換道具) ===
    if (this.subView === 'GENERAL_SUB') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      if (this.hit(p, { x: mv.x + 370, y: mv.y + 188, w: 92, h: 24 })) {
        this.subView = 'GENERAL_INFO';
        return;
      }
      if (this.hit(p, { x: mv.x + 370, y: mv.y + 214, w: 92, h: 24 })) {
        this.exchangePending = null;
        this.subView = 'EXCHANGE';
        this.statusMsg = '點擊寶物可交給右側「武將２」或卸下，點庫存裝備可直接配戴。';
        return;
      }
      this.subView = 'MAP';
      return;
    }

    // === Floating 9-item "功能" menu (Screenshot #2) with authentic 2nd-level submenus & quit confirm! ===
    if (this.subView === 'FUNC_MENU') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const fx = mv.x + 214;
      const fy = mv.y + 24;
      const fw = 114;
      const fh = 236;

      // Handle active 2nd-level submenu (移動單位 / 設定速度 / 背景音樂 / 音效 / 結束遊戲確認)
      if (this.funcSubMenu) {
        const sub = this.funcSubMenu;
        if (this.hit(p, sub)) {
          const sIdx = Math.floor((p.y - (sub.y + 8)) / 24);
          const sItem = sub.items[sIdx];
          if (sItem) {
            if (sub.kind === 'quit_confirm') {
              this.funcSubMenu = null;
              if (sItem.id === 'yes') {
                this.subView = 'MAP';
                if (this.onQuitToTitle) this.onQuitToTitle();
              }
            } else if (sub.kind === 'move_unit') {
              this.showEnemyMove = sItem.id === 'on';
              if (this.onSyncSettings) this.onSyncSettings({ showEnemyMove: this.showEnemyMove });
              this.statusMsg = `移動單位：${this.showEnemyMove ? '觀看' : '不觀看'}`;
              this.funcSubMenu = null;
            } else if (sub.kind === 'speed') {
              this.moveSpeedLevel = Number(sItem.id) || 3;
              if (this.onSyncSettings) this.onSyncSettings({ moveSpeedLevel: this.moveSpeedLevel });
              const labels = ['１速', '２速', '３速', '４速', '５速'];
              this.statusMsg = `設定速度：${labels[this.moveSpeedLevel - 1]}`;
              this.funcSubMenu = null;
            } else if (sub.kind === 'bgm') {
              const wantOn = sItem.id === 'on';
              if (this.audio && wantOn === this.audio.bgmMuted) this.audio.toggleBgm();
              this.statusMsg = `背景音樂：${this.audio?.bgmMuted ? '無' : '有'}`;
              this.funcSubMenu = null;
            } else if (sub.kind === 'sfx') {
              if (this.audio) this.audio.muted = sItem.id !== 'on';
              this.statusMsg = `音效：${this.audio?.muted ? '無' : '有'}`;
              this.funcSubMenu = null;
            }
          }
          return;
        }
        this.funcSubMenu = null;
        return;
      }

      if (this.hit(p, { x: fx, y: fy, w: fw, h: fh })) {
        const idx = Math.floor((p.y - (fy + 8)) / 24);
        const openSub = (kind, yOff, items) => {
          this.funcSubMenu = { kind, x: fx + fw + 6, y: fy + yOff, w: 86, h: 16 + items.length * 24, items };
        };
        if (idx === 0) {
          openSub('quit_confirm', 0, [{ id: 'yes', label: '　是　' }, { id: 'no', label: '　否　' }]);
        } else if (idx === 1) {
          openSub('move_unit', 24, [{ id: 'on', label: '觀　看' }, { id: 'off', label: '不觀看' }]);
        } else if (idx === 2) {
          openSub('speed', 48, [
            { id: '1', label: '１　速' },
            { id: '2', label: '２　速' },
            { id: '3', label: '３　速' },
            { id: '4', label: '４　速' },
            { id: '5', label: '５　速' },
          ]);
        } else if (idx === 3) {
          this.saveMenuMode = 'LOAD';
          this.subView = 'SAVE_MENU';
        } else if (idx === 4) {
          this.saveMenuMode = 'SAVE';
          this.subView = 'SAVE_MENU';
        } else if (idx === 5) {
          const modeName = this.onCycleVisualMode ? this.onCycleVisualMode() : 'HD-2D 光影';
          this.statusMsg = `畫面模式：${modeName}`;
        } else if (idx === 6) {
          openSub('bgm', 144, [{ id: 'on', label: '　有　' }, { id: 'off', label: '　無　' }]);
        } else if (idx === 7) {
          openSub('sfx', 168, [{ id: 'on', label: '　有　' }, { id: 'off', label: '　無　' }]);
        } else if (idx === 8) {
          this.musicTestIdx = (this.musicTestIdx + 1) % 3;
          const track = ['camp', 'battle', 'duel'][this.musicTestIdx];
          this.audio?.startBgm(track);
          this.statusMsg = `音樂的時間：正在播放原版曲目 (${track})`;
        }
        return;
      }
      this.funcSubMenu = null;
      this.subView = 'MAP';
      return;
    }

    // === Classic 1995 "武將情報" (Screenshot #4: left blue box + right scrollable name list!) ===
    if (this.subView === 'GENERAL_INFO') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const maxScroll = Math.max(0, ids.length - 6);
      const scroll = Math.max(0, Math.min(maxScroll, this.generalListScroll || 0));
      // Right name list + up/down scroll arrows (x: 454..470)
      if (this.hit(p, { x: mv.x + 362, y: mv.y + 162, w: 108, h: 140 })) {
        if (p.x >= mv.x + 450 && maxScroll > 0) {
          if (p.y < mv.y + 232) this.generalListScroll = Math.max(0, scroll - 1);
          else this.generalListScroll = Math.min(maxScroll, scroll + 1);
          return;
        }
        const idx = Math.floor((p.y - (mv.y + 172)) / 20);
        const picked = ids[scroll + idx];
        if (picked !== undefined) this.selectedGeneralId = picked;
        return;
      }
      // Click item box inside left panel to equip or promote!
      if (this.hit(p, { x: mv.x + 216, y: mv.y + 148, w: 122, h: 142 })) {
        const gid = this.roster[this.selectedGeneralId] ? this.selectedGeneralId : ids[0];
        this.tryEquipTreasure(gid);
        return;
      }
      // Click anywhere outside closes back to camp
      this.subView = 'MAP';
      return;
    }

    // === Authentic 1995 DOS "交換道具" (Screenshot #5: Top Liu Bei box + Symmetric Portraits + <=> Arrow!) ===
    if (this.subView === 'EXCHANGE') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const gid1 = this.roster[this.selectedGeneralId] ? this.selectedGeneralId : ids[0];
      if (this.exchangeSecondGid === undefined || !this.roster[this.exchangeSecondGid] || this.exchangeSecondGid === gid1) {
        this.exchangeSecondGid = ids.find((x) => x !== gid1) ?? gid1;
      }
      const gid2 = this.exchangeSecondGid;
      const st1 = this.roster[gid1];
      const st2 = this.roster[gid2];
      if (!st1.bag) st1.bag = [];
      if (!st2.bag) st2.bag = [];
      this.syncEquipmentFromBag(st1);
      this.syncEquipmentFromBag(st2);

      const by = mv.y + 132;
      if (this.hit(p, { x: mv.x + 36, y: by, w: 68, h: 126 })) {
        if (ids.length > 1) {
          const curIdx = ids.indexOf(gid1);
          let nextGid = ids[(curIdx + 1) % ids.length];
          if (nextGid === gid2 && ids.length > 2) nextGid = ids[(curIdx + 2) % ids.length];
          this.selectedGeneralId = nextGid;
          this.audio?.sfxSelect?.();
        }
        return;
      }
      if (this.hit(p, { x: mv.x + 266, y: by, w: 68, h: 126 })) {
        if (ids.length > 1) {
          const curIdx = ids.indexOf(gid2);
          let nextGid = ids[(curIdx + 1) % ids.length];
          if (nextGid === gid1 && ids.length > 2) nextGid = ids[(curIdx + 2) % ids.length];
          this.exchangeSecondGid = nextGid;
          this.audio?.sfxSelect?.();
        }
        return;
      }
      if (this.hit(p, { x: mv.x + 110, y: by, w: 112, h: 146 })) {
        const i = Math.floor((p.y - (by + 8)) / 17);
        if (i >= 0 && i < 8 && st1.bag[i]) {
          if (gid1 === gid2) {
            this.statusMsg = '沒有其他武將可交換道具．';
          } else if (st2.bag.length >= 8) {
            this.audio?.sfxCancel();
            this.statusMsg = `${this.generals[gid2].name}${MAIN_CAMP_STRINGS.exFull}`;
          } else {
            const moved = st1.bag.splice(i, 1)[0];
            st2.bag.push(moved);
            this.syncEquipmentFromBag(st1);
            this.syncEquipmentFromBag(st2);
            this.audio?.sfxGold();
            this.statusMsg = `將「${ITEMS[moved]?.name || moved}」交給了 ${this.generals[gid2].name}．`;
          }
        }
        return;
      }
      if (this.hit(p, { x: mv.x + 340, y: by, w: 112, h: 146 })) {
        const i = Math.floor((p.y - (by + 8)) / 17);
        if (i >= 0 && i < 8 && st2.bag[i]) {
          if (gid1 === gid2) return;
          if (st1.bag.length >= 8) {
            this.audio?.sfxCancel();
            this.statusMsg = `${this.generals[gid1].name}${MAIN_CAMP_STRINGS.exFull}`;
          } else {
            const moved = st2.bag.splice(i, 1)[0];
            st1.bag.push(moved);
            this.syncEquipmentFromBag(st1);
            this.syncEquipmentFromBag(st2);
            this.audio?.sfxGold();
            this.statusMsg = `將「${ITEMS[moved]?.name || moved}」交給了 ${this.generals[gid1].name}．`;
          }
        }
        return;
      }
      if (this.pendingMarchAfterExchange && this.hit(p, { x: mv.x + mv.w - 86, y: mv.y + mv.h - 32, w: 72, h: 22 })) {
        const goDeploy = Boolean(this.pendingDeployAfterExchange);
        this.pendingMarchAfterExchange = false;
        this.pendingDeployAfterExchange = false;
        if (goDeploy) {
          this.subView = 'DEPLOY';
          this.statusMsg = '讓哪名武將參加戰鬥？';
        } else {
          this.subView = 'MAP';
          this.promptPreMarchSave();
        }
        return;
      }
      const wasPreBattle = !!this.pendingMarchAfterExchange;
      const goDeploy = Boolean(this.pendingDeployAfterExchange);
      this.pendingMarchAfterExchange = false;
      this.pendingDeployAfterExchange = false;
      if (wasPreBattle && goDeploy) {
        this.subView = 'DEPLOY';
        this.statusMsg = '讓哪名武將參加戰鬥？';
      } else {
        this.subView = 'MAP';
        if (wasPreBattle) this.promptPreMarchSave();
      }
      return;
    }

    // === Authentic 1995 "道具屋" (MAIN.EXE: BUY -> 買什麼？ -> 可以交給誰？(paginated!) -> 確認; SELL -> 想賣哪位的東西？(paginated!) -> 賣什麼？ -> 黃金收購確認) ===
    if (this.subView === 'SHOP') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const lx = mv.x + 96;
      const ly = mv.y + 44;
      const allIds = Object.keys(this.roster).map(Number).sort((a, b) => a - b);

      // Step 3 Confirmation modal (BUY or SELL)
      if (this.shopPendingBuyConfirm || this.shopPendingSell) {
        const bx = mv.x + 116;
        const by = mv.y + 104;
        if (this.hit(p, { x: bx + 68, y: by + 84, w: 60, h: 24 })) {
          if (this.shopPendingBuyConfirm) {
            const { itemId, targetGid } = this.shopPendingBuyConfirm;
            this.shopPendingBuyConfirm = null;
            this.shopPendingItemId = null;
            this.buyItem(itemId, targetGid);
          } else if (this.shopPendingSell) {
            const { itemId, gid, bagIdx } = this.shopPendingSell;
            this.shopPendingSell = null;
            this.sellItem(itemId, gid, bagIdx);
            const rem = this.roster[gid]?.bag?.length || 0;
            if (rem === 0) this.shopSellOwnerGid = null;
          }
          return;
        }
        if (this.hit(p, { x: bx + 148, y: by + 84, w: 60, h: 24 })) {
          this.shopPendingBuyConfirm = null;
          this.shopPendingSell = null;
          return;
        }
        return;
      }

      // Authentic 1995 BUY Step 2: "可以交給誰？" paginated general recipient picker (7 per page!)
      if (this.shopMode === 'BUY' && this.shopPendingItemId) {
        const gPage = this.shopGeneralPage || 0;
        const gMaxPage = Math.max(0, Math.ceil(allIds.length / 7) - 1);
        const pageIds = allIds.slice(gPage * 7, gPage * 7 + 7);
        const rx = lx + 216;
        const ry = ly;
        if (this.hit(p, { x: rx, y: ry + 180, w: 178, h: 28 })) {
          this.shopGeneralPage = gPage >= gMaxPage ? 0 : gPage + 1;
          return;
        }
        if (this.hit(p, { x: rx, y: ry, w: 178, h: 178 })) {
          const idx = Math.floor((p.y - (ry + 30)) / 21);
          const targetGid = pageIds[idx];
          if (targetGid !== undefined) {
            const bagLen = (this.roster[targetGid]?.bag || []).length;
            if (bagLen >= 8) {
              this.audio?.sfxCancel();
              this.statusMsg = MAIN_CAMP_STRINGS.shopBagFull;
            } else {
              const item = ITEMS[this.shopPendingItemId];
              this.shopPendingBuyConfirm = { itemId: this.shopPendingItemId, targetGid, price: item?.price || 0 };
            }
          }
          return;
        }
        // Clicking outside cancels recipient picker
        this.shopPendingItemId = null;
        return;
      }

      // Top BUY / SELL tabs
      if (this.hit(p, { x: lx, y: ly - 28, w: 96, h: 24 })) {
        this.shopMode = 'BUY';
        this.shopPage = 0;
        this.shopGeneralPage = 0;
        this.shopSelectedIdx = 0;
        this.shopPendingItemId = null;
        this.shopSellOwnerGid = null;
        this.shopPendingSell = null;
        this.shopPendingBuyConfirm = null;
        this.statusMsg = MAIN_CAMP_STRINGS.shopBuyAsk;
        return;
      }
      if (this.hit(p, { x: lx + 104, y: ly - 28, w: 96, h: 24 })) {
        this.shopMode = 'SELL';
        this.shopPage = 0;
        this.shopGeneralPage = 0;
        this.shopSelectedIdx = 0;
        this.shopPendingItemId = null;
        this.shopSellOwnerGid = null;
        this.shopPendingSell = null;
        this.shopPendingBuyConfirm = null;
        this.statusMsg = '想賣哪位的東西？';
        return;
      }

      // Right-side bottom button: Page switch OR "換武將" in SELL bag view
      if (this.hit(p, { x: lx + 216, y: ly + 144, w: 178, h: 28 })) {
        if (this.shopMode === 'BUY') {
          const fullList = this.getShopItemIds();
          const maxPage = Math.max(0, Math.ceil(fullList.length / 8) - 1);
          this.shopPage = this.shopPage >= maxPage ? 0 : this.shopPage + 1;
          this.shopSelectedIdx = 0;
        } else if (this.shopSellOwnerGid === null || this.shopSellOwnerGid === undefined) {
          const gMaxPage = Math.max(0, Math.ceil(allIds.length / 7) - 1);
          this.shopGeneralPage = (this.shopGeneralPage || 0) >= gMaxPage ? 0 : (this.shopGeneralPage || 0) + 1;
          this.shopSelectedIdx = 0;
        } else {
          // Back to "想賣哪位的東西？"
          this.shopSellOwnerGid = null;
          this.shopSelectedIdx = 0;
          this.statusMsg = '想賣哪位的東西？';
        }
        return;
      }

      // Left list clicks
      if (this.hit(p, { x: lx, y: ly, w: 208, h: 210 })) {
        if (this.shopMode === 'BUY') {
          const idx = Math.floor((p.y - (ly + 14)) / 23);
          const fullList = this.getShopItemIds();
          const itemId = fullList.slice(this.shopPage * 8, this.shopPage * 8 + 8)[idx];
          if (itemId) {
            this.shopSelectedIdx = idx;
            const item = ITEMS[itemId];
            if (this.gold < (item?.price || 0)) {
              this.audio?.sfxCancel();
              this.statusMsg = `看來黃金不夠了！（需要 ${item.price} 金）`;
            } else {
              this.shopPendingItemId = itemId;
              this.shopGeneralPage = 0;
              this.statusMsg = MAIN_CAMP_STRINGS.shopWho;
            }
          }
        } else if (this.shopSellOwnerGid === null || this.shopSellOwnerGid === undefined) {
          // SELL Step 1: Pick which general's items to sell ("想賣哪位的東西？")
          const idx = Math.floor((p.y - (ly + 32)) / 23);
          const gPage = this.shopGeneralPage || 0;
          const gid = allIds.slice(gPage * 7, gPage * 7 + 7)[idx];
          if (gid !== undefined) {
            const bag = this.roster[gid]?.bag || [];
            if (bag.length === 0) {
              this.audio?.sfxCancel();
              this.statusMsg = '您沒有什麼東西可賣．';
            } else {
              this.shopSellOwnerGid = gid;
              this.shopSelectedIdx = 0;
              this.statusMsg = `${this.generals[gid]?.name}：${MAIN_CAMP_STRINGS.shopSellWhat}`;
            }
          }
        } else {
          // SELL Step 2: Pick item from selected general's 8-slot bag ("賣什麼？")
          const idx = Math.floor((p.y - (ly + 30)) / 22);
          const bag = this.roster[this.shopSellOwnerGid]?.bag || [];
          const itemId = bag[idx];
          if (itemId && ITEMS[itemId]) {
            this.shopSelectedIdx = idx;
            const item = ITEMS[itemId];
            if (!item.price || item.price <= 0) {
              this.audio?.sfxCancel();
              this.statusMsg = `「${item.name}」是不能賣的稀世珍寶．`;
            } else {
              const sellPrice = Math.max(25, Math.floor(item.price * 0.5));
              this.shopPendingSell = { gid: this.shopSellOwnerGid, bagIdx: idx, itemId, price: sellPrice };
            }
          }
        }
        return;
      }
      this.shopPendingItemId = null;
      this.shopSellOwnerGid = null;
      this.shopPendingSell = null;
      this.shopPendingBuyConfirm = null;
      this.subView = 'MAP';
      return;
    }

    // === Hidden Music Room (密技 d: 25 original songs!) ===
    if (this.subView === 'MUSIC_ROOM') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      if (this.hit(p, { x: mv.x + 110, y: mv.y + 188, w: 72, h: 28 })) {
        this.musicTestIdx = (this.musicTestIdx - 1 + 25) % 25;
        this.musicRoomLabel = this.audio?.playSongByIndex(this.musicTestIdx) || '';
        return;
      }
      if (this.hit(p, { x: mv.x + 188, y: mv.y + 188, w: 72, h: 28 })) {
        this.musicTestIdx = (this.musicTestIdx + 1) % 25;
        this.musicRoomLabel = this.audio?.playSongByIndex(this.musicTestIdx) || '';
        return;
      }
      if (this.hit(p, { x: mv.x + 266, y: mv.y + 188, w: 76, h: 28 })) {
        // Authentic MAIN.EXE (0x3993f) "欣賞音效" — full 32 original SFX catalog
        this.sfxTestIdx = ((this.sfxTestIdx ?? -1) + 1) % MAIN_SFX_CATALOG.length;
        const entry = MAIN_SFX_CATALOG[this.sfxTestIdx];
        if (this.audio && typeof this.audio[entry.fn] === 'function') this.audio[entry.fn]();
        this.musicRoomLabel = `欣賞音效：${entry.name} (${this.sfxTestIdx + 1}/${MAIN_SFX_CATALOG.length})`;
        return;
      }
      if (this.hit(p, { x: mv.x + 348, y: mv.y + 188, w: 62, h: 28 })) {
        this.audio?.startBgm('camp');
        this.subView = 'MAP';
        return;
      }
      return;
    }

    // === Hidden Cheat f Editor (自由修改武將等級／武器／兵書／名馬／道具) ===
    if (this.subView === 'CHEAT_EDITOR') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const wx = mv.x + 6;
      const wy = mv.y + 6;
      const tabs = [
        { id: 'level', label: '等級' },
        { id: 'weapon', label: '武器' },
        { id: 'book', label: '兵書' },
        { id: 'horse', label: '名馬' },
        { id: 'item', label: '道具' },
      ];
      // Close button
      if (this.hit(p, { x: wx + 436, y: wy + 6, w: 56, h: 22 })) {
        this.audio?.sfxCancel();
        this.subView = 'MAP';
        return;
      }
      // Top Tabs
      for (let i = 0; i < tabs.length; i++) {
        if (this.hit(p, { x: wx + 154 + i * 55, y: wy + 6, w: 52, h: 22 })) {
          this.cheatEditorTab = tabs[i].id;
          this.cheatEditorItemPage = 0;
          this.audio?.sfxSelect();
          return;
        }
      }
      // Left Roster List (8 per page)
      const allGids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
      const maxRPage = Math.max(0, Math.ceil(allGids.length / 8) - 1);
      const rPage = Math.min(this.cheatEditorRosterPage || 0, maxRPage);
      if (this.hit(p, { x: wx + 10, y: wy + 278, w: 60, h: 22 })) {
        this.cheatEditorRosterPage = Math.max(0, rPage - 1);
        this.audio?.sfxSelect();
        return;
      }
      if (this.hit(p, { x: wx + 76, y: wy + 278, w: 60, h: 22 })) {
        this.cheatEditorRosterPage = Math.min(maxRPage, rPage + 1);
        this.audio?.sfxSelect();
        return;
      }
      const pageGids = allGids.slice(rPage * 8, rPage * 8 + 8);
      for (let i = 0; i < pageGids.length; i++) {
        if (this.hit(p, { x: wx + 8, y: wy + 34 + i * 30, w: 136, h: 27 })) {
          this.cheatEditorGid = pageGids[i];
          this.audio?.sfxSelect();
          return;
        }
      }
      // Right Panel Actions
      const gid = this.roster[this.cheatEditorGid] ? this.cheatEditorGid : 0;
      const st = this.roster[gid];
      const gen = this.generals[gid];
      if (!st || !gen) return;
      if (!st.equipment) st.equipment = { weapon: null, horse: null, book: null };
      if (!st.bag) st.bag = [];

      const rx = wx + 154;
      const tab = this.cheatEditorTab || 'level';
      if (tab === 'level') {
        const lvBtns = [
          { x: rx + 6,   y: wy + 122, w: 72, h: 28, delta: -10 },
          { x: rx + 84,  y: wy + 122, w: 72, h: 28, delta: -1 },
          { x: rx + 162, y: wy + 122, w: 72, h: 28, delta: 1 },
          { x: rx + 240, y: wy + 122, w: 72, h: 28, delta: 10 },
          { x: rx + 6,   y: wy + 158, w: 150, h: 28, setTo: 1 },
          { x: rx + 162, y: wy + 158, w: 150, h: 28, setTo: 99 },
        ];
        for (const b of lvBtns) {
          if (this.hit(p, b)) {
            const nextLv = b.setTo !== undefined ? b.setTo : Math.max(1, Math.min(99, (st.level || 1) + b.delta));
            st.level = nextLv;
            st.exp = 0;
            this.audio?.sfxLevelUp();
            this.cheatEditorMsg = `${gen.name} 等級已調整為 Lv.${nextLv}！`;
            return;
          }
        }
        // Sync all generals to this level
        if (this.hit(p, { x: rx + 6, y: wy + 196, w: 306, h: 28 })) {
          const targetLv = st.level || 1;
          for (const gKey of Object.keys(this.roster)) {
            this.roster[gKey].level = targetLv;
            this.roster[gKey].exp = 0;
          }
          this.audio?.sfxLevelUp();
          this.cheatEditorMsg = `我軍全員 ${allGids.length} 名武將已同步設為 Lv.${targetLv}！`;
          return;
        }
      } else {
        const list = this._getCheatItemsForTab(tab);
        const perPage = 10;
        const maxIPage = Math.max(0, Math.ceil(list.length / perPage) - 1);
        const iPage = Math.min(this.cheatEditorItemPage || 0, maxIPage);
        const shown = list.slice(iPage * perPage, iPage * perPage + perPage);
        for (let i = 0; i < shown.length; i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const bx = rx + 6 + col * 164;
          const by = wy + 104 + row * 31;
          if (this.hit(p, { x: bx, y: by, w: 158, h: 27 })) {
            const it = shown[i];
            if (tab === 'weapon' || tab === 'book' || tab === 'horse') {
              // Authentic 1995 REKO3: Passive relics (玉璽/赦命書/援軍報告) coexist freely in the 8-slot bag with any weapon/book/horse!
              const isRelic = Boolean(it.turnStartFullHp || it.turnStartFullMorale);
              if (isRelic) {
                if (!st.bag.includes(it.id)) {
                  if (st.bag.length < 8) {
                    st.bag.push(it.id);
                    this.cheatEditorMsg = `已將神器「${it.name}」加入 ${gen.name} 道具欄（可與兵書／武器共存生效）！`;
                  } else {
                    this.cheatEditorMsg = `${gen.name} 道具欄已滿(8/8)，請先清出 1 格再加入「${it.name}」！`;
                  }
                } else {
                  this.cheatEditorMsg = `${gen.name} 道具欄已持有「${it.name}」（每回合自動生效）！`;
                }
              } else {
                const oldEqId = st.equipment[tab];
                st.equipment[tab] = it.id;
                // Keep equipment synchronized inside 8-slot bag so it can be freely exchanged with any general!
                if (oldEqId && oldEqId !== it.id) {
                  const oldIdx = st.bag.indexOf(oldEqId);
                  if (oldIdx >= 0) st.bag.splice(oldIdx, 1);
                }
                if (!st.bag.includes(it.id) && st.bag.length < 8) {
                  st.bag.push(it.id);
                }
                this.cheatEditorMsg = `已為 ${gen.name} 裝備「${it.name}」（可與玉璽／神器共存且可自由交換）！`;
              }
              this.audio?.sfxGold();
            } else {
              this.inventory[it.id] = (this.inventory[it.id] || 0) + 1;
              if (st.bag.length < 8) {
                st.bag.push(it.id);
                this.cheatEditorMsg = `已加入「${it.name}」至 ${gen.name} 道具欄 (${st.bag.length}/8) 與軍需庫！`;
              } else {
                this.cheatEditorMsg = `${gen.name} 道具欄已滿(8/8)，已改加入軍需庫「${it.name}」+1！`;
              }
              this.audio?.sfxGold();
            }
            return;
          }
        }
        // Bottom action bar: prev / next / clear or unequip
        if (this.hit(p, { x: rx + 6, y: wy + 278, w: 68, h: 22 })) {
          this.cheatEditorItemPage = Math.max(0, iPage - 1);
          this.audio?.sfxSelect();
          return;
        }
        if (this.hit(p, { x: rx + 80, y: wy + 278, w: 68, h: 22 })) {
          this.cheatEditorItemPage = Math.min(maxIPage, iPage + 1);
          this.audio?.sfxSelect();
          return;
        }
        if (this.hit(p, { x: rx + 168, y: wy + 278, w: 156, h: 22 })) {
          if (tab === 'weapon' || tab === 'book' || tab === 'horse') {
            const oldEqId = st.equipment[tab];
            st.equipment[tab] = null;
            if (oldEqId) {
              const oldIdx = st.bag.indexOf(oldEqId);
              if (oldIdx >= 0) st.bag.splice(oldIdx, 1);
            }
            this.cheatEditorMsg = `已卸下 ${gen.name} 的${tab === 'weapon' ? '武器' : tab === 'book' ? '兵書' : '名馬'}！`;
          } else {
            st.bag = [];
            this.cheatEditorMsg = `已清空 ${gen.name} 的個人道具欄！`;
          }
          this.audio?.sfxCancel();
          return;
        }
      }
      return;
    }

    // === Authentic 1995 DOS Save / Load Menu (Screenshot #3: Olive-green strips inside navy frame!) ===
    if (this.subView === 'SAVE_MENU') {
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      const wx = mv.x + 16;
      const wy = mv.y + 72;
      const ww = mv.w - 32;
      const wh = 191;
      if (this.saveConfirmSlot) {
        const slot = this.saveConfirmSlot;
        const cx = mv.x + 112;
        const cy = mv.y + 114;
        if (this.hit(p, { x: cx + 48, y: cy + 56, w: 68, h: 24 })) {
          this.saveConfirmSlot = null;
          if (this.saveMenuMode === 'SAVE') {
            this.saveGame(slot);
            if (this.pendingLaunchAfterSave) {
              this.pendingLaunchAfterSave = false;
              this.subView = 'MAP';
              this.launchSelectedBattle();
            }
          } else {
            this.pendingLaunchAfterSave = false;
            this.loadGame(slot);
          }
          return;
        }
        if (this.hit(p, { x: cx + 148, y: cy + 56, w: 68, h: 24 }) || !this.hit(p, { x: cx, y: cy, w: 264, h: 92 })) {
          this.saveConfirmSlot = null;
          this.audio?.sfxCancel?.();
          return;
        }
        return;
      }
      for (let slot = 1; slot <= 7; slot++) {
        const ry = wy + 8 + (slot - 1) * 25;
        if (this.hit(p, { x: wx + 6, y: ry, w: ww - 12, h: 23 })) {
          const meta = this.getSlotMeta(slot);
          if (this.saveMenuMode === 'LOAD' && meta.empty) {
            this.statusMsg = `第 ${slot} 號為未使用檔案。`;
            this.audio?.sfxCancel?.();
            return;
          }
          this.saveConfirmSlot = slot;
          this.audio?.sfxSelect?.();
          return;
        }
      }
      if (!this.hit(p, { x: wx, y: wy, w: ww, h: wh })) {
        this.saveConfirmSlot = null;
        this.subView = 'MAP';
        if (this.pendingLaunchAfterSave) {
          this.pendingLaunchAfterSave = false;
          this.launchSelectedBattle();
        }
      }
      return;
    }

    if (this.subView === 'INDOOR_ROOM') {
      if (this.indoorLiubeiWalk) return;
      const mv = CAMP_LAYOUT.MAIN_VIEW;
      // Authentic 1995 REKO3: clicking the room's drawn doorway / stone steps walks Liu Bei to the exit and leaves!
      const exitZones = [
        { x: mv.x + 12, y: mv.y + 236, w: 112, h: 80, walkX: 76, walkY: 274 }, // Bottom-left stone steps / entrance
        { x: mv.x + 48, y: mv.y + 82, w: 84, h: 68, walkX: 100, walkY: 152 },  // Upper-left lattice double doors
      ];
      const hitExit = exitZones.find((z) => this.hit(p, z));
      if (hitExit) {
        const lbNpc = this.indoorRoom?.npcs?.find((n) => n.id === 'liubei');
        const leaveRoom = () => {
          this.indoorRoom = null;
          this.indoorLiubeiWalk = null;
          this.subView = 'MAP';
          this.roomFadeAlpha = 1;
        };
        if (lbNpc && Math.hypot(hitExit.walkX - lbNpc.x, hitExit.walkY - lbNpc.y) > 18) {
          this.indoorLiubeiWalk = {
            lbNpc,
            fromX: lbNpc.x,
            fromY: lbNpc.y,
            toX: hitExit.walkX,
            toY: hitExit.walkY,
            facing: 'DL',
            step: 0,
            totalSteps: 14,
            onArrive: leaveRoom,
          };
        } else {
          leaveRoom();
        }
        return;
      }
      if (this.indoorRoom) {
        for (const npc of this.indoorRoom.npcs) {
          if (this.hit(p, this.getNpcRect(npc))) {
            const lbNpc = this.indoorRoom.npcs.find((n) => n.id === 'liubei');
            const openNpcShopOrTalk = () => {
              if (npc.id === 'open_shop_item' || npc.id === 'open_shop_apoth') {
                const isApoth = npc.id === 'open_shop_apoth';
                const openMode = (mode) => {
                  this.shopType = isApoth ? 'APOTHECARY' : 'SHOP';
                  const shopPmapId = isApoth ? 9 : 11;
                  if (this.getPmapImage) this.getPmapImage(shopPmapId);
                  this.subView = 'SHOP';
                  this.roomFadeAlpha = 1;
                  this.shopMode = mode;
                  this.shopPage = 0;
                  this.shopGeneralPage = 0;
                  this.shopSelectedIdx = 0;
                  this.shopPendingItemId = null;
                  this.shopSellOwnerGid = null;
                  this.shopPendingSell = null;
                  this.shopPendingBuyConfirm = null;
                  this.statusMsg = mode === 'BUY' ? MAIN_CAMP_STRINGS.shopBuyAsk : '想賣哪位的東西？';
                };
                this.dialogueAlpha = 0;
                this.activeDialogue = {
                  generalId: null,
                  speakerName: isApoth ? '藥舖' : '道具屋',
                  text: isApoth ? '我是藥舖老闆．' : '我是商人．',
                  anchorY: 240,
                  shopIntroNext: { openMode, isApoth },
                };
                return;
              }
              this.activeDialogue = { ...this.getNpcLine(npc.id), anchorY: npc.y };
            };
            if (lbNpc && npc.id !== 'liubei') {
              const dx = npc.x - lbNpc.x;
              const dy = npc.y - lbNpc.y;
              const dist = Math.hypot(dx, dy);
              const faceDir = dy < 0 ? (dx >= 0 ? 'UR' : 'UL') : (dx >= 0 ? 'DR' : 'DL');
              if (dist > 28) {
                const toX = Math.round(npc.x - (dx / dist) * 26);
                const toY = Math.round(npc.y - (dy / dist) * 26);
                this.indoorLiubeiWalk = {
                  lbNpc,
                  fromX: lbNpc.x,
                  fromY: lbNpc.y,
                  toX,
                  toY,
                  facing: faceDir,
                  step: 0,
                  totalSteps: Math.max(8, Math.min(20, Math.round(dist / 7))),
                  onArrive: openNpcShopOrTalk,
                };
                return;
              }
              lbNpc.facing = faceDir;
            }
            openNpcShopOrTalk();
            return;
          }
        }
      }
      return;
    }

    if (this.subView === 'MAP') {
      if (this.liubeiWalk) return;
      const triggerLocation = (locId, anchorY = 160) => {
        if ((locId === 'shopkeeper' || locId === 'apothecary') && this.getCurrentChapter() >= 1) {
          // Authentic 1995 REKO3: enter the shop room first; player walks to the shopkeeper to buy/sell!
          this.indoorRoom = this.buildIndoorRoom(locId, null);
          this.subView = 'INDOOR_ROOM';
          this.roomFadeAlpha = 1;
          return;
        }
        if (locId === 'shopkeeper' || locId === 'apothecary') {
          const isApoth = locId === 'apothecary';
          const openMode = (mode) => {
            this.shopType = isApoth ? 'APOTHECARY' : 'SHOP';
            const shopCfg = this.getStageShopConfig();
            const shopPmapId =
              this.shopType === 'APOTHECARY'
                ? 9
                : shopCfg?.shopPmapId ?? (this.getCurrentChapter() === 0 ? 14 : 11);
            if (this.getPmapImage && shopPmapId !== 14) this.getPmapImage(shopPmapId);
            this.subView = 'SHOP';
            this.shopMode = mode;
            this.shopPage = 0;
            this.shopGeneralPage = 0;
            this.shopSelectedIdx = 0;
            this.shopPendingItemId = null;
            this.shopSellOwnerGid = null;
            this.shopPendingSell = null;
            this.shopPendingBuyConfirm = null;
            this.statusMsg = mode === 'BUY' ? MAIN_CAMP_STRINGS.shopBuyAsk : '想賣哪位的東西？';
          };
          this.dialogueAlpha = 0;
          this.activeDialogue = {
            generalId: null,
            speakerName: isApoth ? '藥舖' : '道具屋',
            text: isApoth ? '我是藥舖老闆．' : '我是商人．',
            anchorY: 240,
            shopIntroNext: { openMode, isApoth },
          };
        } else if (
          locId === 'hall' ||
          locId === 'tavern' ||
          locId === 'academy' ||
          locId === 'assembly' ||
          locId === 'garden' ||
          locId === 'mansion'
        ) {
          this.indoorRoom = this.buildIndoorRoom(locId, null);
          this.subView = 'INDOOR_ROOM';
          this.roomFadeAlpha = 1;
        } else {
          this.activeDialogue = { ...this.getNpcLine(locId), anchorY };
        }
      };

      // 1) Authentic Chapters 1-4: clicking real buildings/doors on SMAP walks Liu Bei to the doorway and enters!
      for (const b of this.getActiveTownBuildings()) {
        if (this.hit(p, this.getBuildingRect(b))) {
          const lbNpc = this.getActiveCampNpcs().find((n) => n.id === 'liubei');
          const fromX = this.liubeiPos ? this.liubeiPos.x : (lbNpc?.x ?? 256);
          const fromY = this.liubeiPos ? this.liubeiPos.y : (lbNpc?.y ?? 160);
          const dx = b.doorX - fromX;
          const dy = b.doorY - fromY;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            const faceDir = dy < 0 ? (dx >= 0 ? 'UR' : 'UL') : (dx >= 0 ? 'DR' : 'DL');
            this.liubeiWalk = {
              fromX,
              fromY,
              toX: b.doorX,
              toY: b.doorY,
              facing: faceDir,
              step: 0,
              totalSteps: Math.max(10, Math.min(24, Math.round(dist / 7))),
              onArrive: () => triggerLocation(b.id, b.doorY),
            };
          } else {
            triggerLocation(b.id, b.doorY);
          }
          return;
        }
      }

      // 2) Chapter 0 Chenliu War Tent NPCs (or Liu Bei self-click)
      for (const npc of this.getActiveCampNpcs()) {
        if (this.hit(p, this.getNpcRect(npc))) {
          const openNpcAction = () => triggerLocation(npc.id, npc.y);

          // Authentic 1995 REKO3: Liu Bei walks smoothly over to the clicked NPC and faces them before talking!
          const lbNpc = this.getActiveCampNpcs().find((n) => n.id === 'liubei');
          if (lbNpc && npc.id !== 'liubei') {
            const fromX = this.liubeiPos ? this.liubeiPos.x : lbNpc.x;
            const fromY = this.liubeiPos ? this.liubeiPos.y : lbNpc.y;
            const dx = npc.x - fromX;
            const dy = npc.y - fromY;
            const dist = Math.hypot(dx, dy);
            if (dist > 28) {
              const stopDist = 26;
              const toX = Math.round(npc.x - (dx / dist) * stopDist);
              const toY = Math.round(npc.y - (dy / dist) * stopDist);
              const faceDir = dy < 0 ? (dx >= 0 ? 'UR' : 'UL') : (dx >= 0 ? 'DR' : 'DL');
              this.liubeiWalk = {
                fromX,
                fromY,
                toX,
                toY,
                facing: faceDir,
                step: 0,
                totalSteps: Math.max(10, Math.min(24, Math.round(dist / 7))),
                onArrive: openNpcAction,
              };
              return;
            }
          }
          openNpcAction();
          return;
        }
      }
    }
  }

  openDeployPicker(skipRouteChoice = false) {
    // Authentic 1995 SNR1M.R3 pre-march route choices when departing 平原城 or 信都城/廣川營帳!
    if (!skipRouteChoice) {
      if (this.stageIndex === 2 && !this.campaignFlags?.ch1FirstRoute) {
        this.dialogueAlpha = 0;
        this.activeDialogue = {
          generalId: 1,
          onWorldMap: true,
          text: '兄長，你要走廣川這條路，還是走信都城這條路？',
          askStoryBranch: {
            yesLabel: '走信都城',
            noLabel: '走廣川',
            onYes: () => {
              this.campaignFlags.ch1FirstRoute = 'xindu';
              this.stageIndex = 2;
              this.openDeployPicker(true);
            },
            onNo: () => {
              this.campaignFlags.ch1FirstRoute = 'guangchuan';
              this.stageIndex = 61;
              this.openDeployPicker(true);
            },
          },
        };
        return;
      }
      if (this.stageIndex === 3 && !this.campaignFlags?.ch1Route) {
        this.dialogueAlpha = 0;
        this.activeDialogue = {
          generalId: 2,
          onWorldMap: true,
          text: '有就有吧．我來解決他們．大哥，清河和巨鹿，你選擇哪條路？快決定吧．',
          askStoryBranch: {
            // Exact 1995 DOSBox live capture (step_2275.png): Top = 通過巨鹿, Bottom = 通過清河!
            yesLabel: '通過巨鹿',
            noLabel: '通過清河',
            onYes: () => {
              this.campaignFlags.ch1Route = 'julu';
              this.stageIndex = 4;
              this.openDeployPicker(true);
            },
            onNo: () => {
              this.campaignFlags.ch1Route = 'qinghe';
              this.stageIndex = 3;
              this.openDeployPicker(true);
            },
          },
        };
        return;
      }
    }
    for (const gidStr of Object.keys(this.roster)) {
      const gid = Number(gidStr);
      if (this.deploySelected.size < 8) {
        this.deploySelected.add(gid);
        if (this.deployOrder && !this.deployOrder.includes(gid)) this.deployOrder.push(gid);
      }
    }
    if (this.getCurrentChapter() === 0 && Object.keys(this.roster).length <= 8) {
      // Authentic 1995 DOS Prologue: clicking Guan Yu "是" goes directly to 「現在儲存嗎？」 (no exchange prompt)
      this.promptPreMarchSave(MAIN_CAMP_STRINGS.saveAsk);
    } else {
      // Authentic 1995 DOS Ch.1+: 「交換道具嗎？」 -> 「讓哪名武將參加戰鬥？」 -> 「編組完畢，可以嗎？」
      this.promptPreBattleExchange(true);
    }
  }

  launchSelectedBattle() {
    const targetIdx = this.stageIndex < this.allBattles.length ? this.stageIndex : this.getTotalStages() - 1;
    const filteredRoster = {};
    for (const [gidStr, st] of Object.entries(this.roster)) {
      const gid = Number(gidStr);
      if (gid === 0 || this.deploySelected.has(gid)) {
        filteredRoster[gid] = st;
      }
    }
    const stageCfg = this.getStageConfigForIndex(targetIdx, filteredRoster);
    this.subView = 'MAP';
    this.onStartStage(stageCfg, {
      gold: this.gold,
      inventory: { ...this.inventory },
      roster: filteredRoster,
      campaignFlags: { ...this.campaignFlags },
    });
  }

  render(renderer, campFrameImg, campMaps, campNpcsImg, storyCgs = {}, unitSpritesImg = null, worldMapImg = null, indoorMaps = {}) {
    this.tick++;
    const { ctx } = renderer;
    renderer.clear();

    const mv = CAMP_LAYOUT.MAIN_VIEW;
    ctx.fillStyle = '#000000';
    ctx.fillRect(mv.x, mv.y, mv.w, mv.h);

    const chapter = this.getCurrentChapter();
    const smapId = this.getCurrentSmapId();
    const dynSmap = (smapId !== 0 && this.getSmapImage) ? this.getSmapImage(smapId) : null;
    const campMapImg = dynSmap || (Array.isArray(campMaps) ? (campMaps[chapter] || campMaps[0]) : campMaps);

    if (this.activeChapterCg) {
      const cg = this.activeChapterCg;
      const cgImg = storyCgs[cg.cgKey] || (this.getStoryCg ? this.getStoryCg(cg.cgKey) : null);
      ctx.fillStyle = '#0c0907';
      ctx.fillRect(mv.x + 1, mv.y + 1, 512, 320);
      if (cgImg) {
        const dw = 358;
        const dh = 230;
        const dx = mv.x + 1 + Math.floor((512 - dw) / 2);
        const dy = mv.y + 10;
        ctx.drawImage(cgImg, 0, 0, cgImg.width, cgImg.height, dx, dy, dw, dh);
        ctx.strokeStyle = '#c8a862';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx - 1, dy - 1, dw + 2, dh + 2);
      }
      renderer.drawKoeiPopup(mv.x + 14, mv.y + 244, 486, 70);
      renderer.drawText(cg.title, mv.x + 26, mv.y + 252, UI_COLORS.TEXT_YELLOW, 14);
      renderer.drawWrappedText((cg.lines || []).join('\n'), mv.x + 26, mv.y + 272, 460, 18, UI_COLORS.TEXT_WHITE, 12, 2);
      renderer.drawText('▼ 點擊進入營帳', mv.x + 402, mv.y + 254, '#ffd870', 11);
    } else {
      // ALWAYS draw live Chenliu Tent / Town + standing coalition lords underneath floating 1995 menus!
      if (campMapImg) {
        ctx.drawImage(campMapImg, 0, 0, campMapImg.width, campMapImg.height, mv.x + 1, mv.y + 1, 512, 320);
      }
      // HD-2D warm flickering candlelight glow on Chenliu War Tent's 6 candelabras & candlesticks!
      if (chapter === 0 && this.visualMode !== 'sharp') {
        const candles = [
          { x: 272, y: 68, r: 44 },  // top-center 3-candle candelabra
          { x: 446, y: 158, r: 42 }, // mid-right 3-candle candelabra
          { x: 32, y: 148, r: 28 },  // far-left candlestick
          { x: 126, y: 108, r: 28 }, // upper-left candlestick
          { x: 412, y: 238, r: 28 }, // lower-right candlestick
          { x: 316, y: 292, r: 28 }, // bottom-center candlestick
        ];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        candles.forEach((c, idx) => {
          const pulse = 0.88 + 0.12 * Math.sin(this.tick * 0.14 + idx * 1.9);
          const rad = c.r * pulse;
          const g = ctx.createRadialGradient(mv.x + c.x, mv.y + c.y, 1, mv.x + c.x, mv.y + c.y, rad);
          g.addColorStop(0, 'rgba(255, 220, 120, 0.34)');
          g.addColorStop(0.5, 'rgba(255, 150, 45, 0.12)');
          g.addColorStop(1, 'rgba(255, 100, 0, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(mv.x + c.x - rad, mv.y + c.y - rad, rad * 2, rad * 2);
        });
        ctx.restore();
      }
      // Advance Liu Bei authentic 2:1 isometric right-angle walking animation in camp/town!
      if (this.liubeiWalk) {
        const w = this.liubeiWalk;
        if (!w.legs) {
          const dx = w.toX - w.fromX;
          const dy = w.toY - w.fromY;
          const a = (dx / 2 + dy) / 2;
          const b = (dx / 2 - dy) / 2;
          w.legs = [];
          let cx = w.fromX;
          let cy = w.fromY;
          if (Math.abs(a) > 1.5) {
            const nx = Math.abs(b) > 1.5 ? cx + 2 * a : w.toX;
            const ny = Math.abs(b) > 1.5 ? cy + a : w.toY;
            w.legs.push({ fromX: cx, fromY: cy, toX: nx, toY: ny, len: Math.hypot(nx - cx, ny - cy), facing: a >= 0 ? 'DR' : 'UL' });
            cx = nx;
            cy = ny;
          }
          if (Math.abs(b) > 1.5 || w.legs.length === 0) {
            w.legs.push({ fromX: cx, fromY: cy, toX: w.toX, toY: w.toY, len: Math.hypot(w.toX - cx, w.toY - cy), facing: b >= 0 ? 'UR' : 'DL' });
          }
          w.legIdx = 0;
          w.legDist = 0;
          w.speed = 3.2;
        }
        const leg = w.legs[w.legIdx];
        if (!leg) {
          const cb = w.onArrive;
          this.liubeiWalk = null;
          if (cb) cb();
        } else {
          w.legDist += w.speed;
          if (leg.len <= 0.01 || w.legDist >= leg.len) {
            w.legIdx += 1;
            w.legDist = 0;
            const finished = w.legIdx >= w.legs.length;
            this.liubeiPos = {
              x: Math.round(leg.toX),
              y: Math.round(leg.toY),
              facing: finished ? w.facing : w.legs[w.legIdx].facing,
            };
            if (finished) {
              const cb = w.onArrive;
              this.liubeiWalk = null;
              if (cb) cb();
            }
          } else {
            const t = w.legDist / leg.len;
            this.liubeiPos = {
              x: Math.round(leg.fromX + (leg.toX - leg.fromX) * t),
              y: Math.round(leg.fromY + (leg.toY - leg.fromY) * t),
              facing: leg.facing,
            };
          }
        }
      }
      const idleFrame = 0;
      const walkFrame = Math.floor(this.tick / 6) % 2;
      const npcScale = campNpcsImg ? campNpcsImg.width / 128 : 1;
      // Apply live walked Liu Bei position when rendering & Y-sorting NPCs!
      const liveNpcs = this.getActiveCampNpcs().map((n) =>
        n.id === 'liubei' && this.liubeiPos
          ? { ...n, x: this.liubeiPos.x, y: this.liubeiPos.y, facing: this.liubeiPos.facing }
          : n
      );
      const sortedNpcs = liveNpcs.sort((a, b) => a.y - b.y);
      for (const npc of sortedNpcs) {
        const r = this.getNpcRect(npc);
        if (campNpcsImg) {
          const dir = npc.facing || 'DL';
          const isBack = dir === 'UL' || dir === 'UR';
          const flipX = dir === 'DR' || dir === 'UR';
          const animF = npc.id === 'liubei' && this.liubeiWalk ? walkFrame : idleFrame;
          const col = (isBack ? 2 : 0) + animF;
          ctx.save();
          if (flipX) {
            ctx.translate(r.x + 32, r.y);
            ctx.scale(-1, 1);
            ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, 0, 0, 32, 40);
          } else {
            ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, r.x, r.y, 32, 40);
          }
          ctx.restore();
        }
        if (false && this.subView === 'MAP' && this.hoverNpcId === npc.id) {
          ctx.strokeStyle = UI_COLORS.CURSOR_YELLOW;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
        }
      }

      // Authentic 1995 REKO3: NO yellow wireframe box or floating popup over town buildings!
      if (this.subView === 'MAP' && this.hoverBuildingId) {
        const hb = this.getActiveTownBuildings().find((b) => b.id === this.hoverBuildingId);
        if (hb) this.hoverLabel = hb.label;
      }

      if (this.subView === 'MAP' && this.activeDialogue) {
        if (this.activeDialogue.onWorldMap && worldMapImg) {
          ctx.drawImage(worldMapImg, 0, 0, worldMapImg.width, worldMapImg.height, mv.x + 1, mv.y + 1, 512, 320);
        }
        this.renderCampDialogue(renderer, mv, this.activeDialogue);
      } else if (this.subView === 'STORY_INFO') {
        this.renderStoryInfo(renderer, mv);
      } else if (this.subView === 'WORLD_OVERVIEW') {
        this.renderWorldOverview(renderer, mv, worldMapImg);
      } else if (this.subView === 'INDOOR_ROOM') {
        this.renderIndoorRoom(renderer, mv, campNpcsImg, indoorMaps);
        if (this.activeDialogue) {
          if (this.activeDialogue.onWorldMap && worldMapImg) {
            ctx.drawImage(worldMapImg, 0, 0, worldMapImg.width, worldMapImg.height, mv.x + 1, mv.y + 1, 512, 320);
          }
          this.renderCampDialogue(renderer, mv, this.activeDialogue);
        }
      } else if (this.subView === 'MUSIC_ROOM') {
        this.renderMusicRoom(renderer, mv);
      } else if (this.subView === 'CHEAT_EDITOR') {
        this.renderCheatEditor(renderer, mv);
      } else if (this.subView === 'FUNC_MENU') {
        this.renderFuncMenu(renderer, mv);
      } else if (this.subView === 'GENERAL_SUB') {
        this.renderGeneralSub(renderer, mv);
      } else if (this.subView === 'GENERAL_INFO') {
        this.renderGeneralInfo(renderer, mv, unitSpritesImg);
      } else if (this.subView === 'EXCHANGE') {
        this.renderExchange(renderer, mv);
      } else if (this.subView === 'SHOP') {
        this.renderShop(renderer, mv, campNpcsImg);
      } else if (this.subView === 'DEPLOY') {
        this.renderDeployPicker(renderer, mv, unitSpritesImg, worldMapImg, storyCgs?.deploy_bg || null);
        if (this.activeDialogue) {
          this.renderCampDialogue(renderer, mv, this.activeDialogue);
        }
      } else if (this.subView === 'PRE_BATTLE_EXCHANGE') {
        this.renderPreBattleExchange(renderer, mv);
      } else if (this.subView === 'SAVE_MENU') {
        this.renderSaveMenu(renderer, mv);
      }
    }
    if ((this.roomFadeAlpha || 0) > 0) {
      this.roomFadeAlpha = Math.max(0, this.roomFadeAlpha - 0.085);
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${this.roomFadeAlpha.toFixed(2)})`;
      ctx.fillRect(mv.x, mv.y, mv.w, mv.h);
      ctx.restore();
    }

    const pb = CAMP_LAYOUT.PORTRAIT_BOX;
    const liuBeiFace = this.getFace(this.generals[0].faceId);
    if (liuBeiFace) {
      ctx.drawImage(liuBeiFace, 0, 0, liuBeiFace.width, liuBeiFace.height, pb.x + 2, pb.y + 2, pb.w - 4, pb.h - 4);
    }

    renderer.drawBattleFrame(campFrameImg);

    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    // Pixel-exact measured blue boxes on frame_camp_hd.png (640x400):
    // 金: x=568.5..613.5 (cx=591, y=136..151), 等級: x=585.5..614 (cx=600, y=160..175), 現在地: x=571.5..613 (cx=592, y=198.5..215)
    renderer.drawCenteredText(String(this.gold), 591, 138, UI_COLORS.TEXT_YELLOW, 11);
    renderer.drawCenteredText(String(this.roster[0].level), 600, 162, UI_COLORS.TEXT_WHITE, 11);
    renderer.drawCenteredText(this.getLocationName(), 592, 201, '#ffffff', 12);

    // Exact 1995 DOSBox bottom-left box: verbatim SNR0M..4M.R3 18 Sub-Chapter Titles!
    const chTitles = [
      '序章　群雄起兵討伐董卓',
      '第一章界橋之戰',
      '第二章　官渡之戰',
      '第三章　荊州南部征服戰',
      '第四章　奪回荊州',
    ];
    const curBattle = this.allBattles?.[this.stageIndex];
    const chTitle = curBattle?.subChapterTitle || chTitles[this.getCurrentChapter()] || chTitles[0];
    renderer.drawText(chTitle, 24, 360, UI_COLORS.TEXT_WHITE, 12);
    const midHint = this.hoverLabel || (this.subView !== 'MAP' ? this.statusMsg.slice(0, 8) : '');
    if (midHint) {
      renderer.drawText(midHint, 286, 360, UI_COLORS.TEXT_YELLOW, 12);
    }
  }

  addItemToArmy(itemId, qty = 1) {
    if (!itemId || qty <= 0) return;
    this.inventory[itemId] = (this.inventory[itemId] || 0) + qty;
  }

  hasStoryBranchChoice(wonStageId) {
    // Stage 2 (信都) / Stage 61 (廣川) route choice (清河 vs 巨鹿) now triggers authentically on pre-march departure from 信都城/廣川營帳!
    return [7, 8, 12, 15, 18, 20, 21, 23, 24, 25, 28, 32, 36, 37, 40, 44, 47, 49, 51].includes(wonStageId);
  }

  checkStoryBranchChoice(wonStageId) {
    const BRANCHES = {
      7: {
        generalId: 1,
        text: '兄長，是與曹操作戰，還是派張飛前去求和？',
        yesLabel: '與曹操作戰',
        noLabel: '派張飛求和',
        onYes: () => {
          this.stageIndex = 8;
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 10;
          this.activeDialogue = { generalId: 0, text: '我選擇交戰．盡管對方強大，但我方在士氣上沒有輸．' };
        },
        onNo: () => {
          this.stageIndex = 9;
          this.campaignFlags.peaceWithCao = true;
          const recs = this.checkStoryRecruits();
          const recNote = recs.length ? `\n${recs.join('\n')}` : '';
          this.activeDialogue = { generalId: 0, text: `曹操軍非常強大，還是派張飛去求和吧．${recNote}` };
        },
      },
      12: {
        generalId: 2,
        onWorldMap: true,
        text: '大哥，去哪裡？',
        yesLabel: '去夏丘',
        noLabel: '去彭城',
        onYes: () => {
          this.stageIndex = 13;
          this.campaignFlags.ch1LuBuRoute = 'xiaqiu';
          this.gold += 300;
          this.activeDialogue = { generalId: 8, text: '那麼我們就向彭城進軍吧，劉備，夏丘方面就交給你了．' };
        },
        onNo: () => {
          this.stageIndex = 14;
          this.campaignFlags.ch1LuBuRoute = 'pengcheng';
          this.gold += 300;
          this.activeDialogue = { generalId: 8, text: '那麼我們就向夏丘進軍，劉備，彭城方面就交給你了．' };
        },
      },
      15: {
        generalId: 8,
        text: '劉備，你看怎麼辦？把你的看法講給我聽．',
        yesLabel: '寬恕呂布',
        noLabel: '不寬恕呂布',
        onYes: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '呂布雖勇猛，若能收服必是一大助力……' };
        },
        onNo: () => {
          this.campaignFlags.ambition = (this.campaignFlags.ambition || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '明公不見丁建陽、董太師之事乎？' };
        },
      },
      8: {
        generalId: 15,
        text: '老夫年邁體衰，懇請玄德公接掌徐州牧之位！',
        yesLabel: '接受徐州',
        noLabel: '推辭不受',
        onYes: () => {
          this.campaignFlags.ambition = (this.campaignFlags.ambition || 0) + 15;
          this.campaignFlags.acceptedXuzhou = true;
          this.addItemToArmy('sunzi_book', 1);
          this.activeDialogue = { generalId: 0, text: '既然民心所向，備便暫領徐州牧，以安百姓！（獲得「孫子兵法」）' };
        },
        onNo: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.gold += 500;
          this.activeDialogue = { generalId: 0, text: '備豈敢乘人之危！陶公既苦勸，唯有勉力協守徐州！' };
        },
      },
      18: {
        generalId: 9,
        text: '劉備，你到底還是私通曹操啊！連文醜也給殺了，招認吧，那員武將是不是關羽．',
        yesLabel: '這實際是曹操的計謀．',
        noLabel: '這不妙，快逃吧．',
        onYes: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 10;
          this.gold += 300;
          this.activeDialogue = { generalId: 0, text: '這實際是曹操的計謀．' };
        },
        onNo: () => {
          this.campaignFlags.ambition = (this.campaignFlags.ambition || 0) + 10;
          this.activeDialogue = { generalId: 0, text: '這不妙，快逃吧．' };
        },
      },
      20: {
        generalId: 1,
        onWorldMap: true,
        text: '主公，去哪裡呢？您想好了嗎？',
        yesLabel: '在汝南戰曹操',
        noLabel: '逃到襄陽',
        onYes: () => {
          this.stageIndex = 21;
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 10;
          this.activeDialogue = { generalId: 0, text: '就在汝南與曹軍決一勝負！' };
        },
        onNo: () => {
          this.stageIndex = 22;
          this.campaignFlags.fledToXiangyang = true;
          this.activeDialogue = { generalId: 0, text: '先撤往襄陽投奔景升兄吧．' };
        },
      },
      21: {
        generalId: null,
        text: '以前我一直聽從袁紹的擺佈，但現在不了．請帶我走吧．',
        yesLabel: '帶上劉辟',
        noLabel: '不帶劉辟去',
        onYes: () => {
          this.gold += 400;
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 10;
          this.activeDialogue = { generalId: 0, text: '好，就一起走吧．' };
        },
        onNo: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '此行凶險，還是別連累你了．' };
        },
      },
      23: {
        generalId: 125,
        text: '啊，劉皇叔，雖說是不知大駕光臨．但剛才午睡實在失禮，對不起．啊，請進！',
        yesLabel: '說服',
        noLabel: '哭泣',
        onYes: () => {
          this.addItemToArmy('sunzi_book', 1);
          this.activeDialogue = { generalId: 125, text: '是的．要三分天下，需讓曹操和孫權對抗．這就是三分天下之計謀．（獲得「孫子兵法」）' };
        },
        onNo: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.activeDialogue = { generalId: 125, text: '劉皇叔，為何突然哭了．無論如何請你抬起頭來．亮願效犬馬之勞！' };
        },
      },
      24: {
        generalId: 125,
        text: '劉表病危，荊州無人統領，主公意下如何？',
        yesLabel: '趁機奪取荊州',
        noLabel: '堅守仁義不奪',
        onYes: () => {
          this.campaignFlags.ambition = (this.campaignFlags.ambition || 0) + 20;
          this.gold += 600;
          this.activeDialogue = { generalId: 0, text: '亂世之中唯有先據險要，方能匡扶漢室！' };
        },
        onNo: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 20;
          this.addItemToArmy('rice', 1);
          this.activeDialogue = { generalId: 0, text: '景升兄臨終託孤，備寧死不為不義之事！' };
        },
      },
      25: {
        generalId: 125,
        onWorldMap: true,
        text: '我們進軍襄陽還是江夏，請主公決定．',
        yesLabel: '去襄陽',
        noLabel: '去江夏',
        onYes: () => {
          this.stageIndex = 26;
          this.activeDialogue = { generalId: 0, text: '先去襄陽吧．' };
        },
        onNo: () => {
          this.stageIndex = 27;
          this.campaignFlags.skippedXiangyang = true;
          this.activeDialogue = { generalId: 0, text: '往江夏進軍吧．' };
        },
      },
      28: {
        generalId: 174,
        text: '馬謖也想為您效力，不知尊意如何？',
        yesLabel: '帶馬謖走',
        noLabel: '不帶馬謖走',
        onYes: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 10;
          this.gold += 400;
          this.activeDialogue = { generalId: 0, text: '好，帶馬謖一起出征荊南四郡吧．' };
        },
        onNo: () => {
          this.activeDialogue = { generalId: 0, text: '江陵重地不可有失，馬謖就留守城池吧．' };
        },
      },
      32: {
        generalId: null,
        text: '噢，這次來是受我主孫權的吩咐，專為荊州之事．出借荊州已經這麼長時間了，該還給我們了吧．',
        yesLabel: '哭',
        noLabel: '假裝不知',
        onYes: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '嗚嗚嗚……待備取下西川之後，定當奉還荊州……' };
        },
        onNo: () => {
          this.campaignFlags.ambition = (this.campaignFlags.ambition || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '荊州本係劉表基業，與東吳何干！' };
        },
      },
      36: {
        generalId: 189,
        text: '下決心了嗎？是否交給馬超前去勸降劉璋？',
        yesLabel: '交給馬超辦',
        noLabel: '不交給馬超辦',
        onYes: () => {
          this.stageIndex = 38;
          this.campaignFlags.machaoSurrenderedChengdu = true;
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 20;
          this.activeDialogue = { generalId: 0, text: '孟起威震西涼，劉璋果然開城歸降！' };
        },
        onNo: () => {
          this.stageIndex = 37;
          this.activeDialogue = { generalId: 0, text: '全軍推進成都城下，一舉平定益州！' };
        },
      },
      37: {
        generalId: 125,
        onWorldMap: true,
        text: '夏侯德在葭萌關前布下了幾道複雜的陣勢．決定了嗎？',
        yesLabel: '增援葭萌關',
        noLabel: '進攻定軍山',
        onYes: () => {
          this.stageIndex = 38;
          this.activeDialogue = { generalId: 0, text: '速派大軍增援葭萌關！' };
        },
        onNo: () => {
          this.stageIndex = 40;
          this.activeDialogue = { generalId: 0, text: '全軍進攻定軍山！' };
        },
      },
      40: {
        generalId: 125,
        onWorldMap: true,
        text: '究竟進攻那裡，請選擇．',
        yesLabel: '進攻天蕩山',
        noLabel: '進攻漢水',
        onYes: () => {
          this.stageIndex = 41;
          this.activeDialogue = { generalId: 0, text: '全軍進攻天蕩山！' };
        },
        onNo: () => {
          this.stageIndex = 42;
          this.activeDialogue = { generalId: 0, text: '全軍進攻漢水！' };
        },
      },
      44: {
        generalId: null,
        text: '劉備大人，您決定了嗎？您將做何答覆？',
        yesLabel: '結盟',
        noLabel: '不結盟',
        onYes: () => {
          this.stageIndex = 48;
          this.campaignFlags.alliedWu = true;
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 20;
          this.activeDialogue = { generalId: 0, text: '聯吳抗魏，合兵北伐曹魏！' };
        },
        onNo: () => {
          this.stageIndex = 45;
          this.activeDialogue = { generalId: 0, text: '你馬上回去傳話吧，蜀選擇戰爭．' };
        },
      },
      47: {
        generalId: 125,
        text: '關中嗎？關中是漢中以北一帶的總稱，陳倉和長安等處也屬關中．主公，下決定了嗎？',
        yesLabel: '派遣奇襲隊',
        noLabel: '不派遣奇襲隊',
        onYes: () => {
          this.gold += 500;
          this.activeDialogue = { generalId: 0, text: '即刻派遣奇襲隊斷敵糧道！' };
        },
        onNo: () => {
          this.campaignFlags.reputation = (this.campaignFlags.reputation || 0) + 15;
          this.activeDialogue = { generalId: 0, text: '主力正面穩健推進！' };
        },
      },
      49: {
        generalId: 125,
        onWorldMap: true,
        text: '一同伐魏吧．主公，考慮得如何了？',
        yesLabel: '請孫權攻合淝',
        noLabel: '不邀請',
        onYes: () => {
          this.stageIndex = 51;
          this.campaignFlags.wuAttackHefei = true;
          this.activeDialogue = { generalId: 0, text: '遣使請孫權發兵攻打合淝！' };
        },
        onNo: () => {
          this.stageIndex = 50;
          this.activeDialogue = { generalId: 0, text: '蜀軍獨力強攻即可！' };
        },
      },
      51: {
        generalId: 125,
        onWorldMap: true,
        text: '如果拿下新野和南郡，後面就只剩下宛城了．考慮的如何了？',
        yesLabel: '請陸遜去攻打南郡',
        noLabel: '請陸遜去攻打新野',
        onYes: () => {
          this.stageIndex = 52;
          this.activeDialogue = { generalId: 0, text: '請陸遜去攻打南郡！' };
        },
        onNo: () => {
          this.stageIndex = 53;
          this.activeDialogue = { generalId: 0, text: '請陸遜去攻打新野！' };
        },
      },
    };
    const br = BRANCHES[wonStageId];
    if (!br) return false;
    this.dialogueAlpha = 0;
    this.activeDialogue = {
      generalId: br.generalId !== undefined ? br.generalId : null,
      onWorldMap: Boolean(br.onWorldMap),
      text: br.text,
      askStoryBranch: br,
    };
    return true;
  }

  promptPreBattleExchange(goDeployAfter = false) {
    this.dialogueAlpha = 0;
    this.activeDialogue = {
      generalId: null,
      text: MAIN_CAMP_STRINGS.exAsk,
      askPreBattleExchange: true,
      goDeployAfter: Boolean(goDeployAfter),
    };
  }

  promptPreMarchSave(customText = null, onWorldMap = false) {
    this.dialogueAlpha = 0;
    this.activeDialogue = {
      generalId: null,
      onWorldMap: Boolean(onWorldMap),
      text: customText || `即將出征「${this.getNextStageTitle()}」．\n${MAIN_CAMP_STRINGS.saveAsk}`,
      askPreMarchSave: true,
    };
  }

  // Authentic 1995 REKO3 dynamic TOP / MIDDLE / BOTTOM dialogue box with smooth fade-in!
  renderCampDialogue(renderer, mv, d) {
    const { ctx } = renderer;
    if (this._lastDialogueObj !== d) {
      this._lastDialogueObj = d;
      this.dialogueAlpha = 0;
    }
    this.dialogueAlpha = Math.min(1, (this.dialogueAlpha ?? 0) + 0.14);
    ctx.save();
    ctx.globalAlpha = this.dialogueAlpha;
    if (d.askShopGreeting) {
      // Authentic 1995 DOS Shopkeeper: TOP dialogue 「有什麼事情？」 + stacked 2-button 「買／賣」 wooden menu!
      const bx = mv.x + 48;
      const by = mv.y + 12;
      const bw = 416;
      const bh = 96;
      renderer.drawKoeiPopup(bx, by, bw, bh);
      if (d.speakerName) {
        renderer.drawText(d.speakerName, bx + 18, by + 14, UI_COLORS.TEXT_YELLOW, 14);
      }
      renderer.drawWrappedText(d.text, bx + 18, by + 38, bw - 36, 20, UI_COLORS.TEXT_WHITE, 14, 2);
      const menuX = mv.x + 220;
      const menuY = mv.y + 124;
      renderer.drawKoeiPopup(menuX, menuY, 72, 64);
      const btns = [
        { y: menuY + 6, label: '　買　' },
        { y: menuY + 34, label: '　賣　' },
      ];
      for (const b of btns) {
        ctx.fillStyle = '#5c7c78';
        ctx.fillRect(menuX + 6, b.y, 60, 24);
        ctx.strokeStyle = '#c8c090';
        ctx.strokeRect(menuX + 6.5, b.y + 0.5, 59, 23);
        renderer.drawCenteredText(b.label, menuX + 36, b.y + 5, UI_COLORS.TEXT_WHITE, 13);
      }
      ctx.restore();
      return;
    }
    if (d.askStoryBranch) {
      // Authentic 1995 REKO3 Named Route/Story Choice UI:
      // Top wide dialogue box with speaker portrait + Bottom dedicated named option buttons (NO generic 是/否 clipping!)
      const br = d.askStoryBranch;
      const rawLines = String(d.text || '').split('\n');
      let yesLabel = br.yesLabel || null;
      let noLabel = br.noLabel || null;
      const promptLines = [];
      for (const ln of rawLines) {
        if (ln.startsWith('【是】')) {
          if (!yesLabel) yesLabel = ln.slice(3).trim();
        } else if (ln.startsWith('【否】')) {
          if (!noLabel) noLabel = ln.slice(3).trim();
        } else {
          promptLines.push(ln);
        }
      }
      yesLabel = yesLabel || '　是　';
      noLabel = noLabel || '　否　';

      if (!br.showOptions) {
        // Step 1 (live DOSBox step_1946): Lower-center speaker dialogue box over the Worldmap!
        const bx = mv.x + 48;
        const by = mv.y + 204;
        const bw = 416;
        const bh = 104;
        renderer.drawKoeiPopup(bx, by, bw, bh);
        const speaker = d.generalId !== null && d.generalId !== undefined ? this.generals[d.generalId] : null;
        const face = speaker ? this.getFace(speaker.faceId) : null;
        const tx = face ? bx + 88 : bx + 18;
        if (face) {
          ctx.drawImage(face, 0, 0, face.width, face.height, bx + 12, by + 12, 64, 80);
        }
        if (speaker) {
          renderer.drawText(speaker.name, tx, by + 14, UI_COLORS.TEXT_YELLOW, 14);
        }
        renderer.drawWrappedText(
          promptLines.join('\n'),
          tx,
          speaker ? by + 36 : by + 18,
          bx + bw - tx - 16,
          20,
          UI_COLORS.TEXT_WHITE,
          14,
          3
        );
        renderer.drawMousePromptIcon(bx + bw - 20, by + bh - 21, this.tick || 0);
        ctx.restore();
        return;
      }

      // Step 2 (live DOSBox final_step_1951.png): Compact ornate gold/blue dotted frame with 2 olive-tan option bars!
      const maxLen = Math.max(yesLabel.length, noLabel.length, 4);
      const cbw = Math.min(360, Math.max(120, maxLen * 16 + 36));
      const cbh = 68;
      const cbx = mv.x + Math.floor((mv.w - cbw) / 2);
      const cby = mv.y + Math.floor((mv.h - cbh) / 2) - 18;
      ctx.fillStyle = '#2a2210';
      ctx.fillRect(cbx, cby, cbw, cbh);
      ctx.strokeStyle = '#d8b454';
      ctx.lineWidth = 2;
      ctx.strokeRect(cbx, cby, cbw, cbh);
      ctx.strokeStyle = '#4a88c8';
      ctx.lineWidth = 1;
      ctx.strokeRect(cbx + 3, cby + 3, cbw - 6, cbh - 6);
      const olivePat = renderer._getKoeiOlivePattern ? renderer._getKoeiOlivePattern() : '#7a7846';
      const optBtns = [
        { y: cby + 6, label: yesLabel },
        { y: cby + 36, label: noLabel },
      ];
      for (const ob of optBtns) {
        ctx.fillStyle = olivePat;
        ctx.fillRect(cbx + 6, ob.y, cbw - 12, 26);
        ctx.strokeStyle = '#d8d4a8';
        ctx.lineWidth = 1;
        ctx.strokeRect(cbx + 6.5, ob.y + 0.5, cbw - 13, 25);
        renderer.drawCenteredText(ob.label, cbx + cbw / 2, ob.y + 6, UI_COLORS.TEXT_WHITE, 14);
      }
      ctx.restore();
      return;
    }
    if (d.askCheat || d.askPreMarchSave || d.askPreBattleExchange || d.askDeployConfirm) {
      const bx = mv.x + 128;
      const by = mv.y + 104;
      const bw = 258;
      const bh = 128;
      renderer.drawKoeiPopup(bx, by, bw, bh);
      renderer.drawWrappedText(d.text, bx + 16, by + 14, bw - 32, 20, UI_COLORS.TEXT_WHITE, 13, 4);
      renderer.drawGreyButton(256, 214, 56, 24, '是', false, false);
      renderer.drawGreyButton(320, 214, 56, 24, '否', false, false);
      ctx.restore();
      return;
    }

    const speaker = d.generalId !== null && d.generalId !== undefined ? this.generals[d.generalId] : null;
    let anchorY = d.anchorY;
    if (anchorY === undefined || anchorY === null) {
      const list = this.subView === 'INDOOR_ROOM' && this.indoorRoom ? this.indoorRoom.npcs : this.getActiveCampNpcs();
      const foundNpc = list.find((n) => n.generalId === d.generalId);
      if (foundNpc) anchorY = foundNpc.y;
    }
    const bx = mv.x + 14;
    const by =
      anchorY === undefined || anchorY === null
        ? mv.y + 114 // MIDDLE for system narration
        : anchorY >= 165
          ? mv.y + 12 // TOP when speaker is in lower half
          : mv.y + 220; // BOTTOM when speaker is in upper half
    this.lastDialogueBoxY = by;
    const bw = mv.w - 28;
    const bh = 90;
    renderer.drawKoeiPopup(bx, by, bw, bh);
    const face = speaker ? this.getFace(speaker.faceId) : null;
    if (face) {
      ctx.drawImage(face, 0, 0, face.width, face.height, bx + 10, by + 10, 56, 70);
    }
    const displaySpeaker = speaker ? speaker.name : (d.speakerName || null);
    if (displaySpeaker) {
      renderer.drawText(displaySpeaker, bx + (face ? 78 : 18), by + 10, UI_COLORS.TEXT_YELLOW, 14);
    }
    renderer.drawWrappedText(
      d.text,
      bx + (face ? 78 : 18),
      by + (displaySpeaker ? 30 : 18),
      bw - (face ? 92 : 36),
      18,
      UI_COLORS.TEXT_WHITE,
      13,
      3
    );

    if (d.askMarch) {
      const btnY = by + 54;
      renderer.drawGreyButton(356, btnY, 68, 24, '　是　', false, false);
      renderer.drawGreyButton(432, btnY, 68, 24, '　否　', false, false);
    } else {
      renderer.drawMousePromptIcon(bx + bw - 20, by + bh - 21, this.tick || 0);
    }
    ctx.restore();
  }

  drawCornerBadge(renderer, mv, label) {
    const bw = label.length > 2 ? 78 : 54;
    renderer.drawKoeiPopup(mv.x + 14, mv.y + 12, bw, 36);
    renderer.drawText(label, mv.x + 14 + Math.floor((bw - label.length * 14) / 2), mv.y + 22, '#ffffff', 14);
  }

  // Exact 1995 9-item floating Function Menu (Screenshot #2!)
  renderFuncMenu(renderer, mv) {
    this.drawCornerBadge(renderer, mv, '功能');
    const fx = mv.x + 214;
    const fy = mv.y + 24;
    const fw = 114;
    const items = ['結束遊戲', '移動單位', '設定速度', '載　入', '儲　存', '螢幕檢測', '背景音樂', '音　效', '音樂的時間'];
    renderer.drawKoeiPopup(fx, fy, fw, 16 + items.length * 24);
    items.forEach((label, idx) => {
      const iy = fy + 8 + idx * 24;
      renderer.ctx.fillStyle = '#7c8a5c';
      renderer.ctx.fillRect(fx + 8, iy, fw - 16, 21);
      renderer.ctx.strokeStyle = '#d8e0b8';
      renderer.ctx.strokeRect(fx + 8.5, iy + 0.5, fw - 17, 20);
      const tx = fx + Math.floor((fw - label.length * 13) / 2);
      renderer.drawText(label, tx, iy + 4, '#ffffff', 13);
    });
    if (this.funcSubMenu) {
      const sub = this.funcSubMenu;
      renderer.drawKoeiPopup(sub.x, sub.y, sub.w, sub.h);
      sub.items.forEach((it, idx) => {
        const sy = sub.y + 8 + idx * 24;
        renderer.ctx.fillStyle = '#7c8a5c';
        renderer.ctx.fillRect(sub.x + 8, sy, sub.w - 16, 21);
        renderer.ctx.strokeStyle = '#d8e0b8';
        renderer.ctx.strokeRect(sub.x + 8.5, sy + 0.5, sub.w - 17, 20);
        const stx = sub.x + Math.floor((sub.w - it.label.length * 13) / 2);
        renderer.drawText(it.label, stx, sy + 4, '#ffffff', 13);
      });
    }
  }

  // Exact 1995 2-item "武將" submenu (Screenshot #3: 武將情報 / 交換道具)
  renderGeneralSub(renderer, mv) {
    this.drawCornerBadge(renderer, mv, '武將');
    const gx = mv.x + 362;
    const gy = mv.y + 180;
    renderer.drawKoeiPopup(gx, gy, 108, 66);
    ['武將情報', '交換道具'].forEach((label, idx) => {
      const iy = gy + 8 + idx * 26;
      renderer.ctx.fillStyle = '#7c8a5c';
      renderer.ctx.fillRect(gx + 8, iy, 92, 22);
      renderer.ctx.strokeStyle = '#d8e0b8';
      renderer.ctx.strokeRect(gx + 8.5, iy + 0.5, 91, 21);
      renderer.drawText(label, gx + 24, iy + 4, '#ffffff', 13);
    });
  }

  // Exact 1995 "武將情報" blue-lattice overlay + right general list (Screenshot #4, ZERO cards!)
  renderGeneralInfo(renderer, mv, unitSpritesImg) {
    const { ctx } = renderer;
    this.drawCornerBadge(renderer, mv, '武將情報');
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const gid = this.roster[this.selectedGeneralId] ? this.selectedGeneralId : ids[0];
    const g = this.generals[gid];
    const st = this.roster[gid];
    const cls = UNIT_CLASSES[st.classKey] || UNIT_CLASSES.light_infantry;
    const maxHp = cls.baseHp + (st.level - 1) * cls.hpPerLevel;
    const eq = st.equipment || {};
    let bestWarBonus = eq.weapon && ITEMS[eq.weapon]?.warBonus ? ITEMS[eq.weapon].warBonus : 0;
    let bestBookDef = eq.book && ITEMS[eq.book]?.intelBonus ? ITEMS[eq.book].intelBonus : 0;
    for (const bid of (st.bag || [])) {
      const it = ITEMS[bid];
      if (it?.slot === 'weapon' && (it.warBonus || 0) > bestWarBonus) bestWarBonus = it.warBonus;
      if (it?.slot === 'book' && (it.intelBonus || 0) > bestBookDef) bestBookDef = it.intelBonus;
    }
    const effWar = g.war + bestWarBonus;
    const bookDef = bestBookDef;
    let atk = Math.round((effWar * 1.4 + 178 + (st.level - 1) * 23.85) * cls.atkMod);
    let def = Math.round(((g.lead + bookDef) * 1.35 + 160 + (st.level - 1) * 24.85) * cls.defMod);
    if (this.campaignFlags.superEquipCheat) {
      // Exact 1995 Cheat e: Lv.99 all-100 Liu Bei (3488/3924) + weapon & book -> 12382 ATK / 13930 DEF!
      const hasW = Boolean(eq.weapon);
      const hasB = Boolean(eq.book);
      if (hasW && hasB) {
        atk = Math.round(atk * 3.55);
        def = Math.round(def * 3.55);
      } else if (hasW) {
        atk = Math.round(atk * 2.4);
      } else if (hasB) {
        def = Math.round(def * 2.4);
      }
    }

    // Left main blue-lattice status panel
    const px = mv.x + 100;
    const py = mv.y + 18;
    const pw = 246;
    const ph = 282;
    renderer.drawKoeiPopup(px, py, pw, ph);

    // Name, mini class sprite, Class & Level
    renderer.drawText(g.name, px + 18, py + 16, '#ffffff', 16);
    if (unitSpritesImg) {
      const uScale = Math.max(1, Math.round(unitSpritesImg.width / 128));
      const row =
        gid === 0
          ? (st.classKey === 'chariot' ? 40 : (st.classKey === 'heavy_infantry' || st.classKey === 'guard_infantry') ? 39 : 38)
          : cls.spriteRow.player;
      const sy = row * 16 * uScale;
      ctx.fillStyle = '#081230';
      ctx.fillRect(px + 108, py + 10, 36, 36);
      ctx.strokeStyle = '#88ccff';
      ctx.strokeRect(px + 108, py + 10, 36, 36);
      ctx.drawImage(unitSpritesImg, 0, sy, 32 * uScale, 16 * uScale, px + 110, py + 12, 32, 16);
      ctx.drawImage(unitSpritesImg, 32 * uScale, sy, 32 * uScale, 16 * uScale, px + 110, py + 28, 32, 16);
    }
    renderer.drawText(cls.name, px + 158, py + 12, '#ffffff', 14);
    renderer.drawText(`等級 ${st.level}`, px + 158, py + 30, '#ffffff', 14);

    // Left: HD Portrait + 3 Stat bars (武力 / 智力 / 統率)
    const face = this.getFace(g.faceId);
    if (face) {
      ctx.drawImage(face, 0, 0, face.width, face.height, px + 18, py + 62, 74, 92);
      ctx.strokeStyle = '#d4af5a';
      ctx.strokeRect(px + 18, py + 62, 74, 92);
    }
    const stats = [
      { label: '武', val: g.war, col: '#28cc78' },
      { label: '智', val: g.intel, col: '#e8d444' },
      { label: '統', val: g.lead, col: '#28cc78' },
    ];
    stats.forEach((s, i) => {
      const sy = py + 182 + i * 28;
      if (renderer.statIconsImg && renderer.statIconsImg.complete && renderer.statIconsImg.naturalWidth > 0) {
        const sw = Math.floor(renderer.statIconsImg.naturalWidth / 3);
        const sh = renderer.statIconsImg.naturalHeight;
        ctx.drawImage(renderer.statIconsImg, i * sw, 0, sw, sh, px + 14, sy - 1, 16, 16);
      } else {
        renderer.drawText(s.label, px + 16, sy, '#99ddff', 12);
      }
      ctx.fillStyle = '#102040';
      ctx.fillRect(px + 34, sy + 3, 52, 8);
      ctx.fillStyle = s.col;
      ctx.fillRect(px + 34, sy + 3, Math.round((s.val / 100) * 52), 8);
      renderer.drawText(String(s.val), px + 88, sy, '#ffffff', 12);
    });

    // Right: 兵力 / 攻擊力 / 防禦力 + Equipped items box
    renderer.drawText(`兵　力 ${String(maxHp).padStart(5, ' ')}`, px + 118, py + 62, '#ffffff', 13);
    renderer.drawText(`攻擊力 ${String(atk).padStart(5, ' ')}`, px + 118, py + 84, '#ffffff', 13);
    renderer.drawText(`防禦力 ${String(def).padStart(5, ' ')}`, px + 118, py + 106, '#ffffff', 13);

    // Exact 1995 8-slot personal held item list (ZERO duplicate weapons!)
    renderer.drawKoeiPopup(px + 116, py + 130, 120, 140);
    const bagList = [...(st.bag || [])];
    for (const eqId of [eq.weapon, eq.horse, eq.book]) {
      if (eqId && !bagList.includes(eqId)) bagList.unshift(eqId);
    }
    bagList.filter(Boolean).slice(0, 8).forEach((id, idx) => {
      const it = ITEMS[id];
      const name = it?.name || id;
      const iy = py + 137 + idx * 16;
      renderer.drawItemIcon(it || id, px + 121, iy, 12);
      renderer.drawText(name, px + 136, iy, '#ffffff', 12);
    });

    // Right scrollable General Name List with authentic ▲ / ▼ arrows (Screenshot #4!)
    const lx = mv.x + 362;
    const ly = mv.y + 162;
    renderer.drawKoeiPopup(lx, ly, 108, 140);
    const maxScroll = Math.max(0, ids.length - 6);
    const scroll = Math.max(0, Math.min(maxScroll, this.generalListScroll || 0));
    ids.slice(scroll, scroll + 6).forEach((id, idx) => {
      const iy = ly + 10 + idx * 20;
      if (id === gid) {
        ctx.fillStyle = 'rgba(120, 180, 255, 0.38)';
        ctx.fillRect(lx + 8, iy - 1, 78, 18);
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(lx + 8, iy - 1, 78, 18);
      }
      renderer.drawText(this.generals[id].name, lx + 18, iy + 1, '#ffffff', 13);
    });
    if (maxScroll > 0) {
      ctx.fillStyle = '#305088';
      ctx.fillRect(lx + 88, ly + 8, 14, 124);
      renderer.drawText('▲', lx + 90, ly + 10, scroll > 0 ? '#ffffff' : '#6688aa', 10);
      renderer.drawText('▼', lx + 90, ly + 118, scroll < maxScroll ? '#ffffff' : '#6688aa', 10);
    }
  }

  // Authentic 1995 REKO3 "劇情情報": Chronological historical chronicle log (大事記回顧清單!)
  renderStoryInfo(renderer, mv) {
    this.drawCornerBadge(renderer, mv, '劇情情報');
    const bx = mv.x + 64;
    const by = mv.y + 42;
    const bw = 386;
    const bh = 236;
    renderer.drawKoeiPopup(bx, by, bw, bh);
    const ch = this.getCurrentChapter();
    const chIntro = CHAPTER_INTROS[ch] || CHAPTER_INTROS[0];
    renderer.drawText(chIntro.title, bx + 18, by + 14, UI_COLORS.TEXT_YELLOW, 14);
    renderer.drawText(`現在地：${this.getLocationName()}　目標：${this.getNextStageTitle()}`, bx + 18, by + 36, UI_COLORS.TEXT_CYAN, 11);

    const chronicle = [
      { minStage: 0,  text: '・桃園三結義，劉關張起兵討伐黃巾與董卓' },
      { minStage: 0,  text: '・十八路諸侯會盟陳留，自請出征汜水關' },
      { minStage: 1,  text: '・關羽溫酒斬華雄，聯軍追擊董卓至虎牢關' },
      { minStage: 2,  text: '・董卓遷都長安，劉備就任平原相、簡雍來投' },
      { minStage: 3,  text: '・馳援公孫瓚界橋之戰，常山趙雲加入麾下' },
      { minStage: 6,  text: '・救援徐州陶謙，孫乾、糜竺、糜芳前來輔佐' },
      { minStage: 18, text: '・屯兵新野三顧茅廬，臥龍諸葛亮與龐統出世' },
      { minStage: 28, text: '・赤壁大捷後平定荊南，黃忠、魏延歸順入蜀' },
      { minStage: 38, text: '・錦馬超來投，進取漢中與曹操分庭抗禮' },
      { minStage: 45, text: '・姜維歸順，興師北伐中原直指許昌與鄴城' },
    ];
    const unlocked = chronicle.filter((e) => this.stageIndex >= e.minStage).slice(-7);
    let y = by + 62;
    for (const entry of unlocked) {
      renderer.drawText(entry.text, bx + 18, y, '#ffffff', 12);
      y += 22;
    }
  }

  // Authentic 1995 "全體圖" China World Map overview (Bottom-Left icon)
  renderWorldOverview(renderer, mv, worldMapImg) {
    const { ctx } = renderer;
    const ch = this.getCurrentChapter();
    const cityPos = [
      { x: 624, y: 880, name: '陳留' },
      { x: 976, y: 416, name: '界橋' },
      { x: 776, y: 1440, name: '新野' },
      { x: 496, y: 1040, name: '益州' },
      { x: 584, y: 1216, name: '許昌' },
    ][ch] || { x: 624, y: 880, name: '陳留' };

    // Authentic 1995 DOSBox 全體圖 (final_step_3221.png):
    // Top-left 「全體圖」 badge + centered square KOEI frame with full China minimap & blinking white dot
    // + bottom-right scrollable city name list box!
    if (worldMapImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(mv.x + 1, mv.y + 1, 512, 320);
      ctx.clip();
      const camX = Math.max(0, Math.min(worldMapImg.width - 512, cityPos.x - 256));
      const camY = Math.max(0, Math.min(worldMapImg.height - 320, cityPos.y - 160));
      ctx.drawImage(worldMapImg, camX, camY, 512, 320, mv.x + 1, mv.y + 1, 512, 320);
      ctx.restore();
    }
    this.drawCornerBadge(renderer, mv, '全體圖');

    // Centered square overview frame
    const fx = mv.x + 98;
    const fy = mv.y + 18;
    const fw = 284;
    const fh = 284;
    renderer.drawKoeiPopup(fx, fy, fw, fh);
    const mx = fx + 42;
    const my = fy + 42;
    const mw = 200;
    const mh = 200;
    if (worldMapImg) {
      ctx.drawImage(worldMapImg, 0, 0, worldMapImg.width, worldMapImg.height, mx, my, mw, mh);
      const px = mx + Math.round((cityPos.x / worldMapImg.width) * mw);
      const py = my + Math.round((cityPos.y / worldMapImg.height) * mh);
      const blink = Math.floor(this.tick / 14) % 2 === 0;
      ctx.fillStyle = blink ? '#ffffff' : '#ffee66';
      ctx.fillRect(px - 3, py - 3, 7, 7);
    }

    // Bottom-right independent scrollable city list frame (平原 / 許昌 / 淮南 / 夏丘 / 下邳 / 信都...)
    const lx = mv.x + 392;
    const ly = mv.y + 164;
    const lw = 112;
    const lh = 138;
    renderer.drawKoeiPopup(lx, ly, lw, lh);
    const curLoc = this.getLocationName();
    const overviewCities = [curLoc, '平原', '許昌', '淮南', '夏丘', '下邳', '信都', '陳留', '洛陽', '新野', '成都']
      .filter((v, i, arr) => v && arr.indexOf(v) === i)
      .slice(0, 6);
    overviewCities.forEach((cname, i) => {
      const col = i === 0 ? '#ffee66' : '#ffffff';
      renderer.drawCenteredText(cname, lx + 44, ly + 10 + i * 20, col, 13);
    });
    // Classic vertical scrollbar track on the right edge of the city list
    ctx.fillStyle = '#182850';
    ctx.fillRect(lx + lw - 18, ly + 8, 10, lh - 16);
    ctx.fillStyle = '#88a8d8';
    ctx.fillRect(lx + lw - 17, ly + 10, 8, 22);
  }

  // Authentic 1995 DOS "交換道具" (100% match to DOSBox Screenshot #5: Top Liu Bei box + Symmetric Portraits + <=> Arrow!)
  renderExchange(renderer, mv) {
    const { ctx } = renderer;
    this.drawCornerBadge(renderer, mv, '交換道具');
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const gid1 = this.roster[this.selectedGeneralId] ? this.selectedGeneralId : ids[0];
    if (this.exchangeSecondGid === undefined || !this.roster[this.exchangeSecondGid] || this.exchangeSecondGid === gid1) {
      this.exchangeSecondGid = ids.find((x) => x !== gid1) ?? gid1;
    }
    const gid2 = this.exchangeSecondGid;
    const st1 = this.roster[gid1];
    const st2 = this.roster[gid2];
    if (!st1.bag) st1.bag = [];
    if (!st2.bag) st2.bag = [];
    this.syncEquipmentFromBag(st1);
    this.syncEquipmentFromBag(st2);

    // 1) Top wide Liu Bei dialogue box (Screenshot #5!)
    const dx = mv.x + 104;
    const dy = mv.y + 12;
    const dw = mv.w - 116;
    const dh = 86;
    renderer.drawKoeiPopup(dx, dy, dw, dh);
    const lbFace = this.getFace(this.generals[0].faceId);
    if (lbFace) {
      ctx.drawImage(lbFace, 0, 0, lbFace.width, lbFace.height, dx + 12, dy + 8, 56, 70);
      ctx.strokeStyle = '#d8b454';
      ctx.strokeRect(dx + 12, dy + 8, 56, 70);
    }
    renderer.drawText('劉備', dx + 82, dy + 12, UI_COLORS.TEXT_YELLOW, 13);
    renderer.drawWrappedText(this.statusMsg || '交換道具．', dx + 82, dy + 32, dw - 96, 18, '#ffffff', 13, 2);

    // Helper for symmetric general portrait + name box + 8-slot diagonal-weave bag
    const drawSide = (sx, tag, gid, st) => {
      const by = mv.y + 132;
      // Top olive-grey label tag ("武將 1" / "武將 2")
      ctx.fillStyle = '#7c8a62';
      ctx.fillRect(sx + 2, by - 20, 48, 17);
      ctx.strokeStyle = '#d4dcb8';
      ctx.strokeRect(sx + 2.5, by - 19.5, 47, 16);
      renderer.drawCenteredText(tag, sx + 26, by - 17, '#ffffff', 11);

      // Left: Portrait frame + separate Name box directly below
      renderer.drawKoeiPopup(sx, by, 68, 84);
      const face = this.getFace(this.generals[gid]?.faceId ?? 0);
      if (face) {
        ctx.drawImage(face, 0, 0, face.width, face.height, sx + 6, by + 7, 56, 70);
      }
      renderer.drawKoeiPopup(sx, by + 86, 68, 40);
      renderer.drawCenteredText(this.generals[gid]?.name || '', sx + 34, by + 100, '#ffffff', 13);

      // Right: Deep navy 8-slot bag panel
      renderer.drawKoeiPopup(sx + 74, by, 112, 146);
      for (let i = 0; i < 8; i++) {
        const iy = by + 8 + i * 17;
        const itemId = st.bag[i];
        const it = itemId ? ITEMS[itemId] : null;
        if (it) {
          renderer.drawText(it.name, sx + 82, iy, '#ffffff', 12);
        }
      }
    };

    drawSide(mv.x + 36, '武將 1', gid1, st1);
    drawSide(mv.x + 266, '武將 2', gid2, st2);

    // Center metallic blue-silver double-headed arrow (<=>) (Screenshot #5!)
    const ax = mv.x + 244;
    const ay = mv.y + 206;
    ctx.save();
    ctx.fillStyle = '#88c8f8';
    ctx.strokeStyle = '#182850';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax - 16, ay);
    ctx.lineTo(ax - 6, ay - 9);
    ctx.lineTo(ax - 6, ay - 4);
    ctx.lineTo(ax + 6, ay - 4);
    ctx.lineTo(ax + 6, ay - 9);
    ctx.lineTo(ax + 16, ay);
    ctx.lineTo(ax + 6, ay + 9);
    ctx.lineTo(ax + 6, ay + 4);
    ctx.lineTo(ax - 6, ay + 4);
    ctx.lineTo(ax - 6, ay + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (this.pendingMarchAfterExchange) {
      renderer.drawGreyButton(mv.x + mv.w - 86, mv.y + mv.h - 32, 72, 22, '結　束', false);
    }
  }

  // Classic 1995 "道具屋" (PMAP #11 / Ch0 PMAP #14) & "藥舖" (PMAP #10) interior + blue-lattice menu!
  renderShop(renderer, mv, campNpcsImg = null) {
    const { ctx } = renderer;
    const isApothecary = this.shopType === 'APOTHECARY';
    const shopCfg = this.getStageShopConfig();
    const shopPmapId = isApothecary ? 9 : (shopCfg?.shopPmapId ?? (this.getCurrentChapter() === 0 ? 14 : 11));
    if (shopPmapId !== 14 && this.getPmapImage) {
      const shopBg = this.getPmapImage(shopPmapId);
      if (shopBg) {
        ctx.drawImage(shopBg, 0, 0, shopBg.width, shopBg.height, mv.x + 1, mv.y + 1, 512, 320);
      } else {
        ctx.fillStyle = '#2a2016';
        ctx.fillRect(mv.x + 1, mv.y + 1, 512, 320);
      }
      if (campNpcsImg) {
        const idleFrame = 0;
        const npcScale = campNpcsImg.width / 128;
        const shopNpcs = [
          { spriteRow: isApothecary ? 14 : 12, x: 56, y: 120, facing: 'DR' }, // 店舖老闆 visible on left!
          { spriteRow: 0, x: 24, y: 162, facing: 'UR' },                      // 劉備 facing merchant
        ];
        for (const npc of shopNpcs) {
          const rx = mv.x + npc.x;
          const ry = mv.y + npc.y;
          const isBack = npc.facing === 'UL' || npc.facing === 'UR';
          const flipX = npc.facing === 'DR' || npc.facing === 'UR';
          const col = (isBack ? 2 : 0) + idleFrame;
          ctx.save();
          if (flipX) {
            ctx.translate(rx + 32, ry);
            ctx.scale(-1, 1);
            ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, 0, 0, 32, 40);
          } else {
            ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, rx, ry, 32, 40);
          }
          ctx.restore();
        }
      }
    }
    const lx = mv.x + 96;
    const ly = mv.y + 44;

    // Authentic 買入 / 賣出 tabs
    renderer.drawKoeiPopup(lx, ly - 28, 96, 24);
    renderer.drawText('買　入', lx + 26, ly - 22, this.shopMode === 'BUY' ? UI_COLORS.TEXT_YELLOW : '#99aacc', 13);
    renderer.drawKoeiPopup(lx + 104, ly - 28, 96, 24);
    renderer.drawText('賣　出', lx + 130, ly - 22, this.shopMode === 'SELL' ? UI_COLORS.TEXT_YELLOW : '#99aacc', 13);

    const isBuy = this.shopMode === 'BUY';
    const allIds = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const fullList = isBuy ? this.getShopItemIds() : [];
    const pageItems = isBuy ? fullList.slice(this.shopPage * 8, this.shopPage * 8 + 8) : [];

    renderer.drawKoeiPopup(lx, ly, 208, 210);
    if (isBuy) {
      pageItems.forEach((itemId, idx) => {
        const item = ITEMS[itemId];
        const iy = ly + 14 + idx * 23;
        const price = item.price;
        const canAct = this.gold >= price;
        if (idx === this.shopSelectedIdx) {
          renderer.ctx.fillStyle = 'rgba(110, 170, 255, 0.32)';
          renderer.ctx.fillRect(lx + 8, iy - 2, 192, 20);
        }
        renderer.drawItemIcon(item, lx + 11, iy, 13);
        renderer.drawText(item.name, lx + 27, iy, canAct ? '#ffffff' : '#778899', 12);
        renderer.drawText(`${price}金`, lx + 150, iy, canAct ? '#ffee66' : '#aa6655', 12);
      });
    } else if (this.shopSellOwnerGid === null || this.shopSellOwnerGid === undefined) {
      // Authentic 1995 SELL Step 1: "想賣哪位的東西？" paginated general list!
      renderer.drawText('想賣哪位的東西？', lx + 14, ly + 10, UI_COLORS.TEXT_YELLOW, 12);
      const gPage = this.shopGeneralPage || 0;
      const gSlice = allIds.slice(gPage * 7, gPage * 7 + 7);
      gSlice.forEach((gid, idx) => {
        const g = this.generals[gid];
        const bagLen = (this.roster[gid]?.bag || []).length;
        const iy = ly + 32 + idx * 23;
        if (idx === this.shopSelectedIdx) {
          renderer.ctx.fillStyle = 'rgba(110, 170, 255, 0.32)';
          renderer.ctx.fillRect(lx + 8, iy - 2, 192, 20);
        }
        renderer.drawText(g?.name || `#${gid}`, lx + 16, iy, bagLen > 0 ? '#ffffff' : '#778899', 12);
        renderer.drawText(`攜帶 ${bagLen}/8`, lx + 132, iy, bagLen > 0 ? UI_COLORS.TEXT_CYAN : '#778899', 11);
      });
    } else {
      // Authentic 1995 SELL Step 2: Selected general's 8-slot bag ("賣什麼？")
      const ownerName = this.generals[this.shopSellOwnerGid]?.name || '';
      const bag = this.roster[this.shopSellOwnerGid]?.bag || [];
      renderer.drawText(`${ownerName} 的攜帶品：`, lx + 14, ly + 10, UI_COLORS.TEXT_YELLOW, 12);
      if (bag.length === 0) {
        renderer.drawText('您沒有什麼東西可賣．', lx + 20, ly + 38, '#99aacc', 12);
      } else {
        bag.forEach((itemId, idx) => {
          const item = ITEMS[itemId];
          if (!item) return;
          const iy = ly + 30 + idx * 22;
          const isRare = !item.price || item.price <= 0;
          const price = isRare ? 0 : Math.max(25, Math.floor(item.price * 0.5));
          if (idx === this.shopSelectedIdx) {
            renderer.ctx.fillStyle = 'rgba(110, 170, 255, 0.32)';
            renderer.ctx.fillRect(lx + 8, iy - 2, 192, 19);
          }
          renderer.drawItemIcon(item, lx + 11, iy, 13);
          renderer.drawText(item.name, lx + 27, iy, isRare ? '#99aacc' : '#ffffff', 12);
          renderer.drawText(isRare ? '非賣品' : `${price}金`, lx + 148, iy, isRare ? '#8899aa' : '#ffee66', 11);
        });
      }
    }

    // Right box: either authentic 1995 "可以交給誰？" paginated recipient picker OR item detail!
    if (isBuy && this.shopPendingItemId) {
      const pendingItem = ITEMS[this.shopPendingItemId];
      const gPage = this.shopGeneralPage || 0;
      const gTotalPages = Math.max(1, Math.ceil(allIds.length / 7));
      const pageIds = allIds.slice(gPage * 7, gPage * 7 + 7);
      renderer.drawKoeiPopup(lx + 216, ly, 178, 178);
      renderer.drawText(`可以交給誰？(${pendingItem?.name || ''})`, lx + 224, ly + 10, UI_COLORS.TEXT_YELLOW, 11);
      pageIds.forEach((gid, idx) => {
        const g = this.generals[gid];
        const bagLen = (this.roster[gid]?.bag || []).length;
        const ry = ly + 32 + idx * 21;
        renderer.drawText(g.name, lx + 230, ry, bagLen >= 8 ? '#778899' : '#ffffff', 12);
        renderer.drawText(`${bagLen}/8`, lx + 344, ry, bagLen >= 8 ? '#ff7766' : UI_COLORS.TEXT_CYAN, 11);
      });
      renderer.drawKoeiPopup(lx + 216, ly + 180, 178, 28);
      renderer.drawText(`翻頁 (${gPage + 1}/${gTotalPages})`, lx + 266, ly + 187, UI_COLORS.TEXT_CYAN, 12);
    } else {
      let selId = null;
      if (isBuy) {
        selId = pageItems[this.shopSelectedIdx] || pageItems[0] || null;
      } else if (this.shopSellOwnerGid !== null && this.shopSellOwnerGid !== undefined) {
        const bag = this.roster[this.shopSellOwnerGid]?.bag || [];
        selId = bag[this.shopSelectedIdx] || bag[0] || null;
      }
      const sel = selId ? ITEMS[selId] : null;
      renderer.drawKoeiPopup(lx + 216, ly, 178, 134);
      if (sel) {
        renderer.drawItemIcon(sel, lx + 226, ly + 14, 15);
        renderer.drawText(sel.name, lx + 245, ly + 14, UI_COLORS.TEXT_YELLOW, 14);
        renderer.drawText(`所持黃金：${this.gold} 金`, lx + 230, ly + 38, UI_COLORS.TEXT_CYAN, 12);
        renderer.drawWrappedText(sel.desc, lx + 230, ly + 62, 152, 18, '#ffffff', 12, 3);
      } else {
        renderer.drawText('歡迎光臨！', lx + 230, ly + 22, '#ffffff', 13);
        renderer.drawText(isBuy ? MAIN_CAMP_STRINGS.shopBuyAsk : '想賣哪位的東西？', lx + 230, ly + 48, '#ffd870', 12);
        renderer.drawText(`所持黃金：${this.gold} 金`, lx + 230, ly + 74, UI_COLORS.TEXT_CYAN, 12);
      }
      renderer.drawText(isBuy ? '買什麼？／框外：離開' : '賣什麼？／框外：離開', lx + 224, ly + 114, '#ffd870', 10);

      // Right-bottom action button: Page switch OR "換武將"
      renderer.drawKoeiPopup(lx + 216, ly + 144, 178, 28);
      if (isBuy) {
        const totalPages = Math.max(1, Math.ceil(fullList.length / 8));
        renderer.drawText(`翻頁 (${this.shopPage + 1}/${totalPages})`, lx + 266, ly + 151, UI_COLORS.TEXT_CYAN, 12);
      } else if (this.shopSellOwnerGid === null || this.shopSellOwnerGid === undefined) {
        const gTotalPages = Math.max(1, Math.ceil(allIds.length / 7));
        renderer.drawText(`武將翻頁 (${(this.shopGeneralPage || 0) + 1}/${gTotalPages})`, lx + 250, ly + 151, UI_COLORS.TEXT_CYAN, 12);
      } else {
        renderer.drawText('← 換一位武將', lx + 260, ly + 151, UI_COLORS.TEXT_YELLOW, 12);
      }
    }

    // Authentic 1995 BUY / SELL confirmation modal ("黃金收購 / 交給誰確認")
    if (this.shopPendingBuyConfirm || this.shopPendingSell) {
      const bx = mv.x + 116;
      const by = mv.y + 104;
      const bw = 280;
      const bh = 118;
      renderer.drawKoeiPopup(bx, by, bw, bh);
      let msg = '';
      if (this.shopPendingBuyConfirm) {
        const { itemId, targetGid, price } = this.shopPendingBuyConfirm;
        msg = `將「${ITEMS[itemId]?.name || ''}」（${price} 金）交給 ${this.generals[targetGid]?.name || ''}，可以嗎？`;
      } else {
        const { itemId, price } = this.shopPendingSell;
        msg = `「${ITEMS[itemId]?.name || ''}」以黃金 ${price} 收購，可以嗎？`;
      }
      renderer.drawWrappedText(msg, bx + 16, by + 18, bw - 32, 22, '#ffffff', 13, 3);
      renderer.drawGreyButton(bx + 68, by + 84, 60, 24, '　是　', false);
      renderer.drawGreyButton(bx + 148, by + 84, 60, 24, '　否　', false);
    }
  }

  // Authentic 1995 DOS Deployment Picker (100% match to DOSBox Screenshot #6: Map Watermark + 2x3 Sprites + Right Live Preview!)
  getMaxDeployCount() {
    const b = this.allBattles?.[this.stageIndex];
    const playerSlots = Array.isArray(b?.playerSpawns)
      ? b.playerSpawns.filter((sp) => !sp.isAlly && (sp.generalId === 0 || sp.generalId === null || sp.generalId === undefined)).length
      : 0;
    return Math.max(3, playerSlots || 8);
  }

  renderDeployPicker(renderer, mv, unitSpritesImg = null, worldMapImg = null, deployBgImg = null) {
    const { ctx } = renderer;
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const totalPages = Math.max(1, Math.ceil(ids.length / 6));
    const page = Math.max(0, Math.min(totalPages - 1, this.deployPage || 0));
    const slice = ids.slice(page * 6, page * 6 + 6);
    const maxDeploy = this.getMaxDeployCount();
    // Clamp selected count to current stage's authentic maxDeploy
    if (this.deploySelected.size > maxDeploy) {
      const keep = new Set([0]);
      for (const g of this.deploySelected) {
        if (keep.size >= maxDeploy) break;
        keep.add(g);
      }
      this.deploySelected = keep;
    }
    // Authentic 1995 REKO3: right preview is BLANK until mouse hovers a general!
    const previewGid =
      this.deployHoverGid !== null && this.deployHoverGid !== undefined && this.roster[this.deployHoverGid]
        ? this.deployHoverGid
        : null;

    ctx.save();
    // 1) Authentic 1995 PACKGRP.R3 #02 olive-green deployment background (512x320 exact!)
    if (deployBgImg) {
      ctx.drawImage(deployBgImg, 0, 0, deployBgImg.width, deployBgImg.height, mv.x, mv.y, mv.w, mv.h);
    } else {
      ctx.fillStyle = '#8b9674';
      ctx.fillRect(mv.x, mv.y, mv.w, mv.h);
    }

    // 2) Top-left prompt text inside PACKGRP #02 prompt bar
    renderer.drawText(this.statusMsg || '讓哪名武將參加戰鬥？', mv.x + 18, mv.y + 16, '#ffffff', 13);

    // 3) Left 2 cols × 3 rows (COLUMN-MAJOR: fill left col top->bottom, then right col top->bottom!)
    const colX = [16, 160];
    const rowY = [64, 128, 192];
    slice.forEach((gid, idx) => {
      const g = this.generals[gid];
      const st = this.roster[gid];
      const cls = UNIT_CLASSES[st.classKey] || UNIT_CLASSES.light_infantry;
      const maxHp = cls.baseHp + (st.level - 1) * cls.hpPerLevel;
      const selected = gid === 0 || this.deploySelected.has(gid);
      const col = Math.floor(idx / 3);
      const row = idx % 3;
      const sx0 = mv.x + colX[col];
      const sy0 = mv.y + rowY[row];

      // Mini battlefield sprite inside PACKGRP #02 black box (32x32)
      if (unitSpritesImg) {
        const uScale = Math.max(1, Math.round(unitSpritesImg.width / 128));
        const sRow =
          gid === 0
            ? (st.classKey === 'chariot' ? 40 : (st.classKey === 'heavy_infantry' || st.classKey === 'guard_infantry') ? 39 : 38)
            : cls.spriteRow.player;
        const sy = sRow * 16 * uScale;
        ctx.drawImage(unitSpritesImg, 0, sy, 32 * uScale, 16 * uScale, sx0, sy0, 32, 16);
        ctx.drawImage(unitSpritesImg, 32 * uScale, sy, 32 * uScale, 16 * uScale, sx0, sy0 + 16, 32, 16);
      }
      // Lv number right next to baked "Lv" label at bottom of sprite box
      renderer.drawText(String(st.level).padStart(2, ' '), sx0 + 17, sy0 + 35, '#ffffff', 10);

      // HP number inside baked HP box (sx0+88, sy0+10, 42x16)
      renderer.drawCenteredText(String(maxHp), sx0 + 109, sy0 + 11, '#ffffff', 12);

      // General Name directly below 兵力/HP box (orange-red if selected, crisp white if unselected!)
      renderer.drawCenteredText(g.name, sx0 + 88, sy0 + 34, selected ? '#ff5522' : '#ffffff', 13);
    });

    // 4) Bottom-left counters inside PACKGRP #02 baked boxes (頁 X/Y, 剩餘 N人)
    renderer.drawCenteredText(`${page + 1} / ${totalPages}`, mv.x + 71, mv.y + 281, '#ffffff', 13);
    const remaining = Math.max(0, maxDeploy - this.deploySelected.size);
    renderer.drawCenteredText(`${remaining}人`, mv.x + 199, mv.y + 281, '#ffffff', 13);

    // 5) Right side live preview — ONLY populated when hovering a general (100% match to DOSBox photo-6!)
    if (previewGid !== null) {
      const pg = this.generals[previewGid];
      const pst = this.roster[previewGid];
      const pcls = UNIT_CLASSES[pst?.classKey] || UNIT_CLASSES.light_infantry;
      const pFace = pg ? this.getFace(pg.faceId) : null;
      if (pFace) {
        ctx.drawImage(pFace, 0, 0, pFace.width, pFace.height, mv.x + 320, mv.y + 15, 64, 80);
      }
      // Top-right box = General Name; Below-portrait box = Class Name (exact 1995 positions!)
      if (pg) {
        renderer.drawCenteredText(pg.name, mv.x + 441, mv.y + 11, '#ffffff', 13);
      }
      renderer.drawCenteredText(pcls.name, mv.x + 352, mv.y + 121, '#ffffff', 12);

      // 4 stat values inside baked dark-olive boxes (部隊等級 / 統御力 / 武力 / 智力)
      renderer.drawCenteredText(String(pst?.level ?? 1), mv.x + 472, mv.y + 34, '#ffffff', 12);
      renderer.drawCenteredText(String(pg?.lead ?? 0), mv.x + 468, mv.y + 66, '#ffffff', 12);
      renderer.drawCenteredText(String(pg?.war ?? 0), mv.x + 468, mv.y + 98, '#ffffff', 12);
      renderer.drawCenteredText(String(pg?.intel ?? 0), mv.x + 468, mv.y + 130, '#ffffff', 12);

      // Bottom-right 8-slot item box (mv.x+318, mv.y+174)
      const pBag = pst?.bag || [];
      for (let i = 0; i < Math.min(8, pBag.length); i++) {
        const it = ITEMS[pBag[i]];
        if (!it) continue;
        const iy = mv.y + 174 + i * 16;
        renderer.drawItemIcon(it, mv.x + 322, iy, 12);
        renderer.drawText(it.name, mv.x + 338, iy, '#ffffff', 12);
      }
    }
    ctx.restore();
  }

  // Authentic 1995 Indoor Building Room using REAL unpacked PMAP.R3 maps (酒館 / 學堂 / 集會所 / 庭園)
  renderIndoorRoom(renderer, mv, campNpcsImg, indoorMaps = {}) {
    if (!this.indoorRoom) return;
    const { ctx } = renderer;
    const roomImg =
      indoorMaps[this.indoorRoom.mapKey] ||
      (this.indoorRoom.pmapId !== undefined && this.getPmapImage ? this.getPmapImage(this.indoorRoom.pmapId) : null);
    if (roomImg) {
      ctx.drawImage(roomImg, 0, 0, roomImg.width, roomImg.height, mv.x + 1, mv.y + 1, 512, 320);
    } else {
      ctx.fillStyle = '#2c2016';
      ctx.fillRect(mv.x + 1, mv.y + 1, 512, 320);
    }
    // HD-2D Atmospheric Lighting for ALL indoor rooms (warm flickering lanterns or sunlit garden motes!)
    if (this.visualMode !== 'sharp') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (this.indoorRoom.id === 'garden') {
        for (let i = 0; i < 12; i++) {
          const mx = mv.x + ((i * 47 + this.tick * 0.35) % 500) + 6;
          const my = mv.y + ((i * 39 + Math.sin(this.tick * 0.04 + i) * 14 + 310) % 300) + 10;
          const a = 0.18 + 0.16 * Math.sin(this.tick * 0.06 + i * 1.4);
          ctx.fillStyle = `rgba(255, 245, 180, ${a.toFixed(2)})`;
          ctx.fillRect(mx, my, 2.5, 2.5);
        }
      } else {
        const lanterns = [
          { x: 140, y: 98, r: 58 },
          { x: 368, y: 108, r: 62 },
          { x: 256, y: 176, r: 74 },
        ];
        lanterns.forEach((l, idx) => {
          const pulse = 0.90 + 0.10 * Math.sin(this.tick * 0.12 + idx * 2.1);
          const rad = l.r * pulse;
          const g = ctx.createRadialGradient(mv.x + l.x, mv.y + l.y, 2, mv.x + l.x, mv.y + l.y, rad);
          g.addColorStop(0, 'rgba(255, 215, 120, 0.24)');
          g.addColorStop(0.55, 'rgba(255, 150, 55, 0.09)');
          g.addColorStop(1, 'rgba(255, 100, 0, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(mv.x + l.x - rad, mv.y + l.y - rad, rad * 2, rad * 2);
        });
      }
      ctx.restore();
    }
    if (this.indoorLiubeiWalk) {
      const w = this.indoorLiubeiWalk;
      if (!w.legs) {
        const dx = w.toX - w.fromX;
        const dy = w.toY - w.fromY;
        const a = (dx / 2 + dy) / 2;
        const b = (dx / 2 - dy) / 2;
        w.legs = [];
        let cx = w.fromX;
        let cy = w.fromY;
        if (Math.abs(a) > 1.5) {
          const nx = Math.abs(b) > 1.5 ? cx + 2 * a : w.toX;
          const ny = Math.abs(b) > 1.5 ? cy + a : w.toY;
          w.legs.push({ fromX: cx, fromY: cy, toX: nx, toY: ny, len: Math.hypot(nx - cx, ny - cy), facing: a >= 0 ? 'DR' : 'UL' });
          cx = nx;
          cy = ny;
        }
        if (Math.abs(b) > 1.5 || w.legs.length === 0) {
          w.legs.push({ fromX: cx, fromY: cy, toX: w.toX, toY: w.toY, len: Math.hypot(w.toX - cx, w.toY - cy), facing: b >= 0 ? 'UR' : 'DL' });
        }
        w.legIdx = 0;
        w.legDist = 0;
        w.speed = 3.2;
      }
      const leg = w.legs[w.legIdx];
      if (!leg) {
        const cb = w.onArrive;
        this.indoorLiubeiWalk = null;
        if (cb) cb();
      } else {
        w.legDist += w.speed;
        if (leg.len <= 0.01 || w.legDist >= leg.len) {
          w.lbNpc.x = Math.round(leg.toX);
          w.lbNpc.y = Math.round(leg.toY);
          w.legIdx += 1;
          w.legDist = 0;
          if (w.legIdx >= w.legs.length) {
            w.lbNpc.facing = w.facing;
            const cb = w.onArrive;
            this.indoorLiubeiWalk = null;
            if (cb) cb();
          } else {
            w.lbNpc.facing = w.legs[w.legIdx].facing;
          }
        } else {
          const t = w.legDist / leg.len;
          w.lbNpc.x = Math.round(leg.fromX + (leg.toX - leg.fromX) * t);
          w.lbNpc.y = Math.round(leg.fromY + (leg.toY - leg.fromY) * t);
          w.lbNpc.facing = leg.facing;
        }
      }
    }
    const idleFrame = 0;
    const walkFrame = Math.floor(this.tick / 6) % 2;
    const npcScale = campNpcsImg ? campNpcsImg.width / 128 : 1;
    const sortedIndoor = [...this.indoorRoom.npcs].sort((a, b) => a.y - b.y);
    for (const npc of sortedIndoor) {
      const r = this.getNpcRect(npc);
      if (campNpcsImg) {
        const isBack = npc.facing === 'UL' || npc.facing === 'UR';
        const flipX = npc.facing === 'DR' || npc.facing === 'UR';
        const f = npc.id === 'liubei' && this.indoorLiubeiWalk ? walkFrame : idleFrame;
        const col = (isBack ? 2 : 0) + f;
        ctx.save();
        // Authentic 1995 DOSBox indoor NPC hover highlight (solid white silhouette matching final_step_3036.png!)
        if (this.hoverNpcId === npc.id && npc.id !== 'liubei') {
          ctx.filter = 'brightness(4.5) contrast(1.4)';
        }
        if (flipX) {
          ctx.translate(r.x + 32, r.y);
          ctx.scale(-1, 1);
          ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, 0, 0, 32, 40);
        } else {
          ctx.drawImage(campNpcsImg, col * 32 * npcScale, npc.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, r.x, r.y, 32, 40);
        }
        ctx.restore();
      }
    }
    // Authentic 1995 REKO3: NO yellow '出口' box overlay — clicking the room's drawn doorway exits!
  }

  // Authentic 1995 Hidden Music Room (密技 d: 25 original REKO3 tracks!)
  renderMusicRoom(renderer, mv) {
    this.drawCornerBadge(renderer, mv, '音樂鑑賞');
    renderer.drawKoeiPopup(mv.x + 86, mv.y + 72, 342, 162);
    renderer.drawText('── 隱藏音樂模式（原版 25 首全收錄）──', mv.x + 116, mv.y + 88, UI_COLORS.TEXT_YELLOW, 14);
    renderer.drawText(`正在播放：${this.musicRoomLabel || 'MUSIC #01'}`, mv.x + 136, mv.y + 128, UI_COLORS.TEXT_CYAN, 15);
    renderer.drawText('收錄 MUSIC.R3 (1~20) ＋ OPMUSIC ＋ EDMUSIC', mv.x + 114, mv.y + 158, '#cccccc', 11);
    renderer.drawKoeiPopup(mv.x + 110, mv.y + 188, 72, 28);
    renderer.drawText('◀上首', mv.x + 124, mv.y + 195, '#ffffff', 12);
    renderer.drawKoeiPopup(mv.x + 188, mv.y + 188, 72, 28);
    renderer.drawText('下首▶', mv.x + 202, mv.y + 195, '#ffffff', 12);
    renderer.drawKoeiPopup(mv.x + 266, mv.y + 188, 76, 28);
    renderer.drawText('欣賞音效', mv.x + 278, mv.y + 195, '#88ffcc', 12);
    renderer.drawKoeiPopup(mv.x + 348, mv.y + 188, 62, 28);
    renderer.drawText('返回', mv.x + 365, mv.y + 195, UI_COLORS.TEXT_YELLOW, 12);
  }

  _getCheatItemsForTab(tab) {
    const all = Object.values(ITEMS);
    if (tab === 'weapon') return all.filter((it) => it.slot === 'weapon');
    if (tab === 'book') return all.filter((it) => it.slot === 'book');
    if (tab === 'horse') return all.filter((it) => it.slot === 'horse');
    return all.filter((it) => !it.slot);
  }

  // Hidden Cheat f Editor UI (自由修改武將等級、武器、兵書、名馬與全套道具!)
  renderCheatEditor(renderer, mv) {
    const { ctx } = renderer;
    const wx = mv.x + 6;
    const wy = mv.y + 6;
    const ww = 500;
    const wh = 308;
    renderer.drawKoeiPopup(wx, wy, ww, wh);
    renderer.drawText('密技f 隱藏修改器', wx + 12, wy + 10, UI_COLORS.TEXT_YELLOW, 13);

    const tabs = [
      { id: 'level', label: '等級' },
      { id: 'weapon', label: '武器' },
      { id: 'book', label: '兵書' },
      { id: 'horse', label: '名馬' },
      { id: 'item', label: '道具' },
    ];
    const curTab = this.cheatEditorTab || 'level';
    tabs.forEach((t, i) => {
      const tx = wx + 154 + i * 55;
      const active = curTab === t.id;
      ctx.fillStyle = active ? '#2b5cc8' : '#122458';
      ctx.fillRect(tx, wy + 6, 52, 22);
      ctx.strokeStyle = active ? '#ffee66' : '#7cb8f0';
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.strokeRect(tx + 0.5, wy + 6.5, 51, 21);
      renderer.drawCenteredText(t.label, tx + 26, wy + 11, active ? '#ffee66' : '#ffffff', 12);
    });
    renderer.drawGreyButton(wx + 436, wy + 6, 56, 22, '返回', false, false);

    // Left column: Recruited generals list (8 per page)
    const allGids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const maxRPage = Math.max(0, Math.ceil(allGids.length / 8) - 1);
    const rPage = Math.min(this.cheatEditorRosterPage || 0, maxRPage);
    const pageGids = allGids.slice(rPage * 8, rPage * 8 + 8);
    const curGid = this.roster[this.cheatEditorGid] ? this.cheatEditorGid : 0;

    pageGids.forEach((gid, i) => {
      const g = this.generals[gid];
      const st = this.roster[gid];
      const ry = wy + 34 + i * 30;
      const sel = gid === curGid;
      ctx.fillStyle = sel ? '#2654b8' : 'rgba(10, 22, 58, 0.85)';
      ctx.fillRect(wx + 8, ry, 136, 27);
      ctx.strokeStyle = sel ? '#ffee66' : '#5888c8';
      ctx.lineWidth = sel ? 1.5 : 1;
      ctx.strokeRect(wx + 8.5, ry + 0.5, 135, 26);
      renderer.drawText(g?.name || `#${gid}`, wx + 14, ry + 7, sel ? '#ffee66' : '#ffffff', 12);
      renderer.drawText(`Lv.${st?.level || 1}`, wx + 100, ry + 7, '#88ffaa', 12);
    });
    renderer.drawGreyButton(wx + 10, wy + 278, 60, 22, '▲上頁', rPage === 0, false);
    renderer.drawGreyButton(wx + 76, wy + 278, 60, 22, '▼下頁', rPage >= maxRPage, false);

    // Right column: Selected general header + active tab editor
    const rx = wx + 154;
    const g = this.generals[curGid];
    const st = this.roster[curGid];
    if (!g || !st) return;
    const eq = st.equipment || { weapon: null, horse: null, book: null };
    const cls = UNIT_CLASSES[st.classKey] || UNIT_CLASSES.light_infantry;

    renderer.drawKoeiPopup(rx, wy + 34, 338, 64);
    const face = this.getFace(g.faceId);
    if (face) {
      ctx.drawImage(face, 0, 0, face.width, face.height, rx + 8, wy + 40, 42, 52);
      ctx.strokeStyle = '#d8b454';
      ctx.strokeRect(rx + 8, wy + 40, 42, 52);
    }
    renderer.drawText(`${g.name}　${cls.name}　Lv.${st.level || 1}`, rx + 58, wy + 42, UI_COLORS.TEXT_YELLOW, 13);
    const wName = eq.weapon && ITEMS[eq.weapon] ? ITEMS[eq.weapon].name : '無';
    const bName = eq.book && ITEMS[eq.book] ? ITEMS[eq.book].name : '無';
    const hName = eq.horse && ITEMS[eq.horse] ? ITEMS[eq.horse].name : '無';
    renderer.drawText(`武：${wName}　書：${bName}`, rx + 58, wy + 62, '#aaddff', 11);
    renderer.drawText(`馬：${hName}　道具欄：${(st.bag || []).length}/8`, rx + 58, wy + 78, '#88ffcc', 11);

    if (curTab === 'level') {
      const lvBtns = [
        { x: rx + 6,   y: wy + 122, w: 72,  h: 28, label: '-10' },
        { x: rx + 84,  y: wy + 122, w: 72,  h: 28, label: '-1' },
        { x: rx + 162, y: wy + 122, w: 72,  h: 28, label: '+1' },
        { x: rx + 240, y: wy + 122, w: 72,  h: 28, label: '+10' },
        { x: rx + 6,   y: wy + 158, w: 150, h: 28, label: '設為 Lv.1' },
        { x: rx + 162, y: wy + 158, w: 150, h: 28, label: '設為 Lv.99' },
        { x: rx + 6,   y: wy + 196, w: 306, h: 28, label: '我軍全員同步設為此等級' },
      ];
      lvBtns.forEach((b) => {
        renderer.drawKoeiPopup(b.x, b.y, b.w, b.h);
        renderer.drawCenteredText(b.label, b.x + b.w / 2, b.y + 8, '#ffffff', 12);
      });
      renderer.drawText(this.cheatEditorMsg || '', rx + 8, wy + 244, '#ffee66', 11);
    } else {
      const list = this._getCheatItemsForTab(curTab);
      const perPage = 10;
      const maxIPage = Math.max(0, Math.ceil(list.length / perPage) - 1);
      const iPage = Math.min(this.cheatEditorItemPage || 0, maxIPage);
      const shown = list.slice(iPage * perPage, iPage * perPage + perPage);
      shown.forEach((it, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = rx + 6 + col * 164;
        const by = wy + 104 + row * 31;
        const isEquipped = (curTab === 'weapon' && eq.weapon === it.id)
          || (curTab === 'book' && (eq.book === it.id || (st.bag || []).includes(it.id)))
          || (curTab === 'horse' && eq.horse === it.id);
        ctx.fillStyle = isEquipped ? '#2c6848' : 'rgba(12, 26, 68, 0.9)';
        ctx.fillRect(bx, by, 158, 27);
        ctx.strokeStyle = isEquipped ? '#ffee66' : '#6ea8e0';
        ctx.lineWidth = isEquipped ? 1.5 : 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, 157, 26);
        renderer.drawItemIcon(it, bx + 5, by + 7, 13);
        const bonusTag = it.warBonus ? `+${it.warBonus}武`
          : it.moveBonus ? `+${it.moveBonus}移`
          : it.intelBonus ? `+${it.intelBonus}防`
          : it.turnStartFullHp && it.turnStartFullMorale ? '全回'
          : it.turnStartFullHp ? '回兵'
          : it.turnStartFullMorale ? '回士'
          : '';
        renderer.drawText(it.name, bx + 22, by + 7, isEquipped ? '#ffee66' : '#ffffff', 11);
        if (bonusTag) {
          renderer.drawText(bonusTag, bx + 114, by + 8, '#88ffaa', 10);
        }
      });
      renderer.drawText(this.cheatEditorMsg || '', rx + 8, wy + 262, '#ffee66', 10);
      renderer.drawGreyButton(rx + 6, wy + 278, 68, 22, `◀(${iPage + 1}/${maxIPage + 1})`, iPage === 0, false);
      renderer.drawGreyButton(rx + 80, wy + 278, 68, 22, '下頁▶', iPage >= maxIPage, false);
      renderer.drawGreyButton(
        rx + 168,
        wy + 278,
        156,
        22,
        curTab === 'item' ? '清空此將道具欄' : '卸下目前裝備',
        false,
        false
      );
    }
  }

  // Authentic 1995 DOS Save / Load Screen (100% match to DOSBox Screenshot #3: Navy outer frame + Olive-green woven strips + Timestamps!)
  renderSaveMenu(renderer, mv) {
    const { ctx } = renderer;
    const isSave = this.saveMenuMode === 'SAVE';

    // 1) Top floating narrow navy-lattice prompt box (Screenshot #3!)
    const tx = mv.x + 112;
    const ty = mv.y + 38;
    const tw = 166;
    const th = 40;
    renderer.drawKoeiPopup(tx, ty, tw, th);
    renderer.drawCenteredText(
      isSave ? '將檔案儲存在哪裡？' : '請選擇將載入的檔案',
      tx + tw / 2,
      ty + 13,
      '#ffffff',
      13
    );

    // 2) Main wide dark-navy outer frame containing 7 tightly stacked olive-green woven strips (Slot 7 = MSAVE0.R3S NG+ Lv.99!)
    const wx = mv.x + 16;
    const wy = mv.y + 72;
    const ww = mv.w - 32;
    const wh = 191;
    renderer.drawKoeiPopup(wx, wy, ww, wh);

    ctx.save();
    for (let slot = 1; slot <= 7; slot++) {
      const rx = wx + 6;
      const ry = wy + 8 + (slot - 1) * 25;
      const rw = ww - 12;
      const rh = 23;
      const isHover = !this.saveConfirmSlot && this.saveHoverSlot === slot;
      const meta = this.getSlotMeta(slot);

      // Authentic 1995 olive-green woven strip (koei_olive_weave.png)
      ctx.fillStyle = renderer._getKoeiOlivePattern ? renderer._getKoeiOlivePattern() : '#8a9c64';
      ctx.fillRect(rx, ry, rw, rh);
      if (isHover) {
        ctx.fillStyle = 'rgba(255, 240, 140, 0.22)';
        ctx.fillRect(rx, ry, rw, rh);
      }
      // Crisp 3D bevel border (gold on hover)
      ctx.strokeStyle = isHover ? '#ffee66' : '#d6e0b4';
      ctx.lineWidth = isHover ? 1.5 : 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

      if (meta.empty) {
        renderer.drawText(`${slot}.`, rx + 10, ry + 5, '#e86828', 13);
        renderer.drawCenteredText(meta.corrupt ? '損毀檔案' : '未使用檔案', rx + rw / 2, ry + 5, '#e86828', 13);
      } else {
        renderer.drawText(`${slot}.  ${meta.chapterName}`, rx + 10, ry + 5, '#ffffff', 13);
        renderer.drawText(meta.savedAt || '', rx + rw - 126, ry + 5, '#ffffff', 13);
      }
    }
    ctx.restore();

    // 3) Authentic 1995 Confirmation Dialog with stone-grey Yes/No buttons
    if (this.saveConfirmSlot) {
      const cx = mv.x + 112;
      const cy = mv.y + 114;
      renderer.drawKoeiPopup(cx, cy, 264, 92);
      const msg = isSave
        ? MAIN_CAMP_STRINGS.saveConfirm(this.saveConfirmSlot)
        : MAIN_CAMP_STRINGS.loadConfirm(this.saveConfirmSlot);
      renderer.drawCenteredText(msg, cx + 132, cy + 18, UI_COLORS.TEXT_WHITE, 13);
      renderer.drawGreyButton(cx + 48, cy + 56, 68, 24, '　是　', false, false);
      renderer.drawGreyButton(cx + 148, cy + 56, 68, 24, '　否　', false, false);
    }
  }

  /**
   * Authentic 1995 DOS REKO3 Grey-Background Pre-Battle Item Exchange Screen
   * (灰色底圖：左欄人員名單、右欄上方頭像與能力、右欄下方 8 格道具欄).
   */
  renderPreBattleExchange(renderer, mv) {
    const { ctx } = renderer;
    const ids = Object.keys(this.roster).map(Number).sort((a, b) => a - b);
    const shownIds = ids.slice(0, 10);
    const curGid = this.preExSelectedGid ?? (shownIds[0] ?? 0);
    const g = this.generals[curGid];
    const st = this.roster[curGid];
    const cls = UNIT_CLASSES[st?.classKey] || UNIT_CLASSES.light_infantry;

    // 1) Classic 1995 DOS stone-grey textured background
    ctx.save();
    ctx.fillStyle = '#8c8c84';
    ctx.fillRect(mv.x, mv.y, mv.w, mv.h);
    ctx.strokeStyle = 'rgba(52, 52, 48, 0.22)';
    ctx.lineWidth = 1;
    for (let gx = mv.x + 8; gx < mv.x + mv.w; gx += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, mv.y);
      ctx.lineTo(gx, mv.y + mv.h);
      ctx.stroke();
    }
    for (let gy = mv.y + 8; gy < mv.y + mv.h; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(mv.x, gy);
      ctx.lineTo(mv.x + mv.w, gy);
      ctx.stroke();
    }
    // Top title bar
    renderer.drawKoeiPopup(mv.x + 8, mv.y + 6, mv.w - 16, 26);
    renderer.drawText('戰前道具整備與交換（左：人員名單／右：頭像與 8 格道具欄）', mv.x + 18, mv.y + 13, UI_COLORS.TEXT_YELLOW, 12);

    // 2) Left panel: Personnel List (人員名單)
    renderer.drawKoeiPopup(mv.x + 8, mv.y + 34, 158, mv.h - 42);
    shownIds.forEach((gid, idx) => {
      const gy = mv.y + 38 + idx * 24;
      const isSel = gid === curGid;
      const isTransferTarget = Boolean(this.preExTransfer && this.preExTransfer.fromGid !== gid);
      if (isSel) {
        ctx.fillStyle = 'rgba(120, 185, 255, 0.36)';
        ctx.fillRect(mv.x + 14, gy, 146, 22);
        ctx.strokeStyle = '#ffee66';
        ctx.strokeRect(mv.x + 14.5, gy + 0.5, 145, 21);
      } else if (isTransferTarget) {
        ctx.fillStyle = 'rgba(255, 220, 90, 0.14)';
        ctx.fillRect(mv.x + 14, gy, 146, 22);
      }
      const gn = this.generals[gid]?.name || '';
      const bagCnt = (this.roster[gid]?.bag || []).length;
      renderer.drawText(gn, mv.x + 22, gy + 5, isSel ? '#ffee66' : '#ffffff', 12);
      renderer.drawText(`(${bagCnt}/8)`, mv.x + 114, gy + 5, bagCnt >= 8 ? '#ff8877' : '#99ddff', 11);
    });

    // 3) Right Top Panel: Selected General Portrait & Stats
    renderer.drawKoeiPopup(mv.x + 170, mv.y + 34, mv.w - 178, 102);
    if (g && st) {
      const face = this.getFace(g.faceId);
      if (face) {
        ctx.drawImage(face, 0, 0, face.width, face.height, mv.x + 182, mv.y + 44, 64, 80);
        ctx.strokeStyle = '#d8b858';
        ctx.lineWidth = 1;
        ctx.strokeRect(mv.x + 182, mv.y + 44, 64, 80);
      }
      const maxHp = cls.baseHp + (st.level - 1) * cls.hpPerLevel;
      const atk = Math.round((g.war * 0.8 + cls.atkBase) * (1 + st.level * 0.04));
      const def = Math.round((g.lead * 0.8 + cls.defBase) * (1 + st.level * 0.04));
      renderer.drawText(`${g.name}　${cls.name}`, mv.x + 258, mv.y + 46, UI_COLORS.TEXT_YELLOW, 14);
      renderer.drawText(`等級 ${st.level}　　兵力 ${maxHp}`, mv.x + 258, mv.y + 70, '#ffffff', 12);
      renderer.drawText(`武力 ${g.war}　智力 ${g.intel}　統率 ${g.lead}`, mv.x + 258, mv.y + 92, '#b8e4ff', 12);
      renderer.drawText(`攻擊力 ${atk}　防禦力 ${def}`, mv.x + 258, mv.y + 112, '#ffffff', 12);
    }

    // 4) Right Bottom Panel: 8-Slot Personal Item Bag (2 cols × 4 rows)
    renderer.drawKoeiPopup(mv.x + 170, mv.y + 142, mv.w - 178, mv.h - 150);
    const bag = st?.bag || [];
    for (let i = 0; i < 8; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ix = mv.x + 176 + col * 158;
      const iy = mv.y + 150 + row * 28;
      const itemId = bag[i];
      const it = itemId ? ITEMS[itemId] : null;
      const isPicked = Boolean(this.preExTransfer && this.preExTransfer.fromGid === curGid && this.preExTransfer.slotIdx === i);
      ctx.fillStyle = isPicked ? 'rgba(255, 220, 80, 0.30)' : 'rgba(10, 22, 54, 0.55)';
      ctx.fillRect(ix, iy, 152, 24);
      ctx.strokeStyle = isPicked ? '#ffee66' : '#4a6898';
      ctx.strokeRect(ix + 0.5, iy + 0.5, 151, 23);
      if (it) {
        renderer.drawItemIcon(it, ix + 5, iy + 5, 13);
        renderer.drawText(it.name, ix + 22, iy + 6, isPicked ? '#ffee66' : '#ffffff', 12);
      } else {
        renderer.drawText('──────', ix + 26, iy + 6, '#5c7090', 11);
      }
    }
    renderer.drawText(
      this.preExTransfer ? '請點左側武將接收道具' : '點道具選擇轉交／再點可裝備',
      mv.x + 178,
      mv.y + mv.h - 28,
      '#99ddff',
      11
    );
    renderer.drawGreyButton(mv.x + mv.w - 98, mv.y + mv.h - 34, 82, 24, '出　陣', false, false);
    ctx.restore();
  }
}
