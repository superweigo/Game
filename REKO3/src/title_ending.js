import { UI_COLORS } from './constants.js';
import { CAMP_LAYOUT } from './camp.js';

const SAVE_KEY = 'reko3_web_save_v1';

// Authentic 1995 5-scene Opening Intro ("觀看劇情簡介")
const OPENING_INTRO_SLIDES = [
  {
    cgKey: 'op_sunrise',
    title: '漢末動盪・亂世將起',
    lines: [
      '東漢末年，朝政腐敗、黃巾蜂起，天下陷入一片混亂。',
      '百姓流離失所，各路豪傑紛紛在亂世之中崛起……',
    ],
  },
  {
    cgKey: 'op_zhuojun',
    title: '幽州涿郡・募兵榜文',
    lines: [
      '幽州涿郡城門前貼出了朝廷的募兵告示，百姓圍觀議論。',
      '織蓆販履的劉備望著榜文，不禁為國事長嘆一聲。',
    ],
  },
  {
    cgKey: 'op_zhangfei',
    title: '豪傑相逢・張飛喝問',
    lines: [
      '身後忽然傳來洪亮喝聲：「大丈夫不與國家出力，何故長嘆？」',
      '回頭一看，正是燕人張飛（翼德），兩人一見如故！',
    ],
  },
  {
    cgKey: 'op_tavern',
    title: '酒肆暢談・關羽現身',
    lines: [
      '劉備與張飛同赴酒肆暢談天下大勢之際，',
      '一位身長九尺、美髯飄逸的壯漢推門而入——正是關羽（雲長）！',
    ],
  },
  {
    cgKey: 'op_peach_garden',
    title: '桃園三結義',
    lines: [
      '三人志同道合，於桃園焚香結義：「不求同年同月同日生，但願同年同月同日死！」',
      '不久後，亂世的風暴便從洛陽席捲天下……',
    ],
  },
];

// Authentic 1995 Verbatim SNR0M.R3 Prologue Sequence (開始新遊戲 → 董卓CG → 洛陽宮殿 → 陳留會盟 → 洛陽派兵 → 陳留營帳)
const PROLOGUE_STEPS = [
  // Phase 1: Exact match to 1995 DOS Screenshot #2 (inside frame_camp_hd.png, cg_03 top + blue lattice box bottom)
  {
    type: 'cg',
    cgKey: 'cg_03',
    location: '',
    footer: '序章　群雄起兵討伐董卓',
    lines: [
      '時值東漢末年．',
      '　東漢末年，反叛和暴亂接連不斷，漢室衰微已顯而易見．',
      '　造成社會動亂的人是董卓．',
    ],
  },
  {
    type: 'cg',
    cgKey: 'cg_03',
    location: '',
    footer: '序章　群雄起兵討伐董卓',
    lines: [
      '董卓控制朝廷，漠視皇帝，為所欲為，原來反對董卓的人，',
      '也因懼怕他手中的兵權而對他阿諛奉承．',
      '皇帝的權威已不復存在．',
    ],
  },
  // Phase 2: Exact match to 1995 DOS Screenshot #3 (洛陽宮殿室內 + 人物站位與董卓走動離開!)
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    actors: [
      // Exact SNR0D.R3 Scene 1 (PMAP[0] 洛陽皇宮) 10 actors & exact tile*16 coordinates!
      { id: 'emperor', spriteRow: 16, x: 408, y: 112, facing: 'DL' },    // 漢獻帝 tile(25,6) dir=2
      { id: 'dongzhuo', spriteRow: 8, x: 264, y: 192, facing: 'UR' },    // 董卓 tile(16,11) dir=0
      { id: 'maid1', spriteRow: 18, x: 232, y: 192, facing: 'UR' },      // 少女 tile(14,11) dir=0
      { id: 'maid2', spriteRow: 19, x: 264, y: 208, facing: 'UR' },      // 夫人 tile(16,12) dir=0
      { id: 'dongcheng', spriteRow: 12, x: 248, y: 144, facing: 'DR' },  // 董承 tile(15,8) dir=1
      { id: 'liru', spriteRow: 12, x: 344, y: 192, facing: 'UL' },       // 李儒 tile(21,11) dir=3
      { id: 'huzhen', spriteRow: 10, x: 200, y: 176, facing: 'DR' },     // 胡軫 tile(12,10) dir=1
      { id: 'lisu', spriteRow: 10, x: 296, y: 224, facing: 'UL' },       // 李肅 tile(18,13) dir=3
      { id: 'lijue', spriteRow: 10, x: 152, y: 192, facing: 'DR' },      // 李傕 tile(9,11) dir=1
      { id: 'guosi', spriteRow: 10, x: 248, y: 240, facing: 'UL' },      // 郭汜 tile(15,14) dir=3
    ],
    lines: ['陛下，不要擔心，把所有朝政都交給臣．'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝',
    generalId: null,
    lines: ['……'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    moveActor: { id: 'dongzhuo', toX: 112, toY: 258 }, // Dong Zhuo walks toward exit!
    lines: ['那麼，臣告辭了．'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    lines: ['哼！皇帝現在只是個裝飾品，我才是一國之主，哈哈！'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '大臣',
    generalId: null,
    lines: ['陛下，為了您著想，請不要頂撞董卓．'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝',
    generalId: null,
    lines: [
      '……嗯，朕絕不饒恕董卓．可是他大軍在握，朕無力抗拒他，',
      '難道國家就沒人能討伐董卓，重振漢室聲威？',
    ],
  },
  // Phase 2.5: 中原大地圖行軍過場 (洛陽 → 陳留，100% 還原原版黃土路 4 人行軍!)
  {
    type: 'worldmap_cut',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    waypoints: [
      { x: 208, y: 972 },
      { x: 356, y: 1018 },
      { x: 496, y: 1040 },
      { x: 586, y: 976 },
      { x: 624, y: 872 },
    ],
    lines: [],
  },
  // Phase 3: 陳留會盟大帳 (諸侯集結 + 劉備走進大帳!)
  {
    type: 'cg',
    cgKey: 'cg_04',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    lines: [
      '宣誓忠於漢室的諸侯們對董卓的為所欲為深為不滿．',
      '曹操策劃謀殺董卓失敗後，向各地傳發討伐董卓的檄文，',
      '不久，諸侯率兵從各地向陳留集結．',
    ],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操',
    generalId: 8,
    actors: [
      // Exact SNR0D.R3 Scene 2 (PMAP[14] 陳留大帳!) with correct General IDs (陶謙=15, 孔融=7)!
      { id: 'caocao', spriteRow: 5, x: 376, y: 128, facing: 'DL' },     // 曹操 tile(23,7) dir=2
      { id: 'yuanshao', spriteRow: 13, x: 248, y: 144, facing: 'DR' },  // 袁紹 tile(15,8) dir=1
      { id: 'yuanshu', spriteRow: 15, x: 184, y: 176, facing: 'DR' },   // 袁術 tile(11,10) dir=1
      { id: 'taoqian', spriteRow: 14, x: 344, y: 192, facing: 'UL' },   // 陶謙 tile(21,11) dir=3
      { id: 'kongrong', spriteRow: 15, x: 280, y: 224, facing: 'UL' },  // 孔融 tile(17,13) dir=3
      { id: 'gongsun', spriteRow: 7, x: 296, y: 160, facing: 'UR' },    // 公孫瓚
      { id: 'liubei', spriteRow: 0, x: 56, y: 288, facing: 'UR' },      // 劉備 tile(3,17) 走進大帳!
    ],
    lines: ['袁紹，袁術，謝謝二位將軍響應檄文．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: ['我早看不慣董卓的專橫，這次一定要討伐反賊董卓，重振漢室聲威．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術',
    generalId: 11,
    lines: ['對，既然我們袁氏一家來了，就不會讓董卓好受，豈能容忍那老傢伙的專橫，讓他看看我們的厲害．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操',
    generalId: 8,
    lines: ['噢，陶謙，孔融，歡迎你們．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '陶謙',
    generalId: 15,
    lines: ['身為漢臣，豈能容忍董卓，我從徐州急速趕來，請讓我加入聯軍．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '孔融',
    generalId: 7,
    lines: ['我從北海率軍趕來，也加入聯軍．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操',
    generalId: 8,
    lines: ['公孫瓚也來了，遠道而來，辛苦了．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '公孫瓚',
    generalId: 12,
    moveActor: { id: 'liubei', toX: 248, toY: 192 }, // Liu Bei walks into Chenliu War Tent!
    lines: ['哪裡哪裡，我要給你介紹一個人．是劉備，請進來．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '劉備',
    generalId: 0,
    lines: ['我是劉備，字玄德，聽說要討伐董卓，便和公孫瓚一起趕到這裡．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    lines: [
      '現在出現的這個人物，是這個故事的主角，姓劉名備字玄德，',
      '他編賣過草蓆，是個在窮苦環境中長大的年輕人，',
      '可是，自從母親告訴他祖先是皇帝後，劉備的人生發生了變化．',
    ],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    lines: [
      '發生黃巾之亂時，劉備欲拯救亂世，率義勇軍討伐黃巾賊．',
      '劉備有兩個兄弟，一個是關羽字雲長，一個是張飛字翼德，',
      '三人結拜為兄弟，關羽、張飛都稱劉備為大哥．',
    ],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操',
    generalId: 8,
    lines: ['噢，是劉備嗎？我們以前見過．討黃巾賊時我被你的勇敢作戰所震驚，有你在，就更有把握了，拜託了．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '劉備',
    generalId: 0,
    lines: ['請多關照．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術',
    generalId: 11,
    lines: ['（劉備？我沒聽說過此人．）'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    lines: ['從匯集的諸侯中，袁紹被推為盟主，組成了討伐董卓的聯軍．'],
  },
  // Phase 4: 洛陽董卓官邸議事廳 — PMAP[5] (Exact SNR0D.R3 Scene 3: 9 actors!)
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    actors: [
      { id: 'dongzhuo', spriteRow: 8, x: 376, y: 128, facing: 'DL' },   // 董卓 tile(23,7) dir=2
      { id: 'lubu', spriteRow: 9, x: 328, y: 128, facing: 'DL' },       // 呂布 tile(20,7) dir=2
      { id: 'huaxiong', spriteRow: 10, x: 264, y: 192, facing: 'UR' },  // 華雄 tile(16,11) dir=0
      { id: 'liru', spriteRow: 12, x: 216, y: 144, facing: 'DR' },      // 李儒 tile(13,8) dir=1
      { id: 'lijue', spriteRow: 10, x: 152, y: 176, facing: 'DR' },     // 李傕 tile(9,10) dir=1
      { id: 'guosi', spriteRow: 10, x: 88, y: 208, facing: 'DR' },      // 郭汜 tile(5,12) dir=1
      { id: 'lisu', spriteRow: 10, x: 328, y: 224, facing: 'UL' },      // 李肅 tile(20,13) dir=3
      { id: 'huzhen', spriteRow: 10, x: 264, y: 256, facing: 'UL' },    // 胡軫 tile(16,15) dir=3
      { id: 'zhaocen', spriteRow: 10, x: 200, y: 288, facing: 'UL' },   // 趙岑 tile(12,17) dir=3
    ],
    lines: ['董卓對曹操等的行動馬上採取了對策，命令部下華雄和義子呂布準備迎戰．'],
  },
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    lines: ['華雄，把守汜水關的任務交給你了．'],
  },
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '華雄',
    generalId: 5,
    moveActor: { id: 'huaxiong', toX: 56, toY: 288 }, // 華雄領命出征！
    lines: ['是．'],
  },
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '呂布',
    generalId: 4,
    lines: ['父親，為何只命令華雄出征，難道忘了呂布？'],
  },
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    lines: ['哪裡？呂布，我最信任的人就是你，你去守虎牢關．'],
  },
  {
    type: 'indoor',
    mapKey: 'academy',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '呂布',
    generalId: 4,
    moveActor: { id: 'lubu', toX: 56, toY: 288 }, // 呂布領命出征！
    lines: ['是，謝謝父親，我去了．'],
  },
  // Phase 4b: 敵軍大地圖派軍過場 (Exact SNR0D.R3 @ 0x0249..0x0271: 華雄軍進駐汜水關 → 呂布軍進駐虎牢關!)
  {
    type: 'worldmap_cut',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    waitClick: true,
    speakerName: '華雄',
    generalId: 5,
    waypoints: [{ x: 208, y: 972 }, { x: 208, y: 972 }],
    lines: ['哼！誰說我就比不過呂布？最厲害的是我！'],
  },
  {
    type: 'worldmap_cut',
    location: '汜水關',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    waypoints: [
      { x: 208, y: 972 },
      { x: 356, y: 1018 },
      { x: 496, y: 1040 },
    ],
    lines: [],
  },
  {
    type: 'worldmap_cut',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    waitClick: true,
    speakerName: '董卓',
    generalId: 3,
    staticUnits: [{ x: 496, y: 1040, spriteRow: 1 }],
    waypoints: [{ x: 208, y: 972 }, { x: 208, y: 972 }],
    lines: ['他們能打敗華雄來到這裡嗎？打不過來吧．哈哈哈！！'],
  },
  {
    type: 'worldmap_cut',
    location: '虎牢關',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    staticUnits: [{ x: 496, y: 1040, spriteRow: 1 }],
    waypoints: [
      { x: 208, y: 972 },
      { x: 356, y: 1018 },
    ],
    lines: [],
  },
  // Phase 5: 陳留營帳 — 聯軍先鋒敗退・劉備自請出戰 (Exact SNR0D.R3 Scene 4 cast & tile coords!)
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    actors: [
      { id: 'yuanshao', spriteRow: 13, x: 376, y: 128, facing: 'DL' },   // 袁紹 tile(23,7)
      { id: 'caocao', spriteRow: 5, x: 328, y: 128, facing: 'DL' },      // 曹操 tile(20,7)
      { id: 'yuanshu', spriteRow: 15, x: 248, y: 144, facing: 'DR' },    // 袁術 tile(15,8)
      { id: 'gongsun', spriteRow: 7, x: 184, y: 176, facing: 'DR' },     // 公孫瓚 tile(11,10)
      { id: 'taoqian', spriteRow: 14, x: 344, y: 192, facing: 'UL' },    // 陶謙 tile(21,11)
      { id: 'kongrong', spriteRow: 15, x: 280, y: 224, facing: 'UL' },   // 孔融 tile(17,13)
      { id: 'guanyu', spriteRow: 1, x: 120, y: 192, facing: 'DR' },      // 關羽 tile(7,11)
      { id: 'liubei', spriteRow: 0, x: 120, y: 208, facing: 'DR' },      // 劉備 tile(7,12)
      { id: 'zhangfei', spriteRow: 2, x: 88, y: 208, facing: 'DR' },     // 張飛 tile(5,12)
      { id: 'messenger', spriteRow: 10, x: 56, y: 288, facing: 'UR' },   // 傳令兵 tile(3,17)
    ],
    lines: [
      '討伐董卓的聯軍先鋒被華雄率領的董卓軍打敗了．',
      '討伐董卓的聯軍陷入了困境．',
    ],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '傳令兵',
    generalId: null,
    moveActor: { id: 'messenger', toX: 280, toY: 176 },
    lines: ['稟告主帥，華雄率領的董卓軍攻過來了．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: ['知道了，我馬上派援軍．退下．', '話是這麼說，可是派誰去好呢？諸侯中有誰敢去迎戰華雄？'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '陶謙',
    generalId: 15,
    lines: ['慚愧，我軍力量難以迎戰華雄．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '孔融',
    generalId: 7,
    lines: ['本來我可引兵前往，怎奈現在身體欠佳．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: ['難道沒有人了？'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '劉備',
    generalId: 0,
    moveActor: { id: 'liubei', toX: 266, toY: 158 }, // 劉備向前踏步自請出戰！
    lines: ['我們兄弟願往．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: ['劉備，你身後的人是誰？'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '公孫瓚',
    generalId: 12,
    lines: ['他們是劉備的結義兄弟，關羽和張飛．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術',
    generalId: 11,
    lines: ['哦？劉備的官職是…劉備這個名字，我沒聽說過．當大將的話，還是要有適當身份才行．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '公孫瓚',
    generalId: 12,
    lines: ['現在還只是平原縣令．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術',
    generalId: 11,
    lines: ['什麼？只是個小官吏，怎能當此大任？退下．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操',
    generalId: 8,
    lines: ['袁術，稍等，雖是小吏，但敢如此說，或許有一定把握．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: [
      '好，就讓你們去，快去準備，你們可以充份調用軍需．喂，叫道具屋老闆來．',
      '劉備，他是道具屋老闆，可提供軍需．出征前最好和別人打聲招呼，準備好就找關羽出征吧！',
    ],
  },
];

// Authentic Ending sequence builder with END1GRP + END2GRP & Pang Tong / Guan Yu survival branches!
function buildEndingSlides(flags = {}) {
  const savedBoth = Boolean(flags.pangTongSaved && flags.guanYuSaved);
  const branchLine = savedBoth
    ? '龐統於落鳳坡生還、關羽於麥城脫險，五虎上將與臥龍鳳雛齊聚一堂！'
    : flags.pangTongSaved
      ? '鳳雛龐統成功避過落鳳坡之劫，與孔明共同輔佐大漢盛世。'
      : flags.guanYuSaved
        ? '武聖關羽於麥城安然歸來，與劉備、張飛重溫桃園結義之情。'
        : '雖歷經落鳳坡與麥城之憾，諸將遺志終得實現，漢室重歸一統。';

  return [
    {
      cgKey: 'end1_scene',
      title: '終章前篇　鄴城陷落・戰火平息',
      lines: [
        '歷經六十一場血戰，劉備軍終於攻克許昌、洛陽與鄴城！',
        '曹操勢力瓦解，長年的亂世戰火終告平息。',
        branchLine,
      ],
    },
    {
      cgKey: 'end_scene1',
      title: savedBoth ? '真結局　漢室中興・群英圓滿' : '終章　漢室中興・天下歸心',
      lines: [
        '百姓歡聲雷動，迎接仁德之君重興大漢基業。',
        '昔日奔走四方的草鞋英雄，如今終成一代明君。',
        '天下自此休養生息，史稱「大漢中興」。',
      ],
    },
    {
      cgKey: 'end_scene2',
      title: '桃園之誓・永垂青史',
      lines: [
        '劉備、關羽、張飛與諸葛亮、趙雲、黃忠、馬超等群英並肩而立。',
        '昔日桃園結義的誓言，今日終於化為天下太平的盛世。',
        '感謝遊玩《三國志英傑傳》高畫質網頁重製版！',
      ],
    },
  ];
}

export class TitleEndingController {
  constructor(audio, getFace, generals) {
    this.audio = audio;
    this.getFace = getFace;
    this.generals = generals;
    this.mode = 'TITLE'; // 'TITLE' | 'SETTINGS' | 'OPENING_INTRO' | 'PROLOGUE' | 'ENDING'
    this.endingSlides = buildEndingSlides({});
    this.slideIdx = 0;
    this.prologueIdx = 0;
    this.actors = [];
    this.movingActor = null;
    this.mapCutProgress = 0;
    this.tick = 0;
    this.hoverBtn = 0;
    this.hasSave = false;
    this.refreshSaveStatus();
  }

  refreshSaveStatus() {
    try {
      this.hasSave = [1, 2, 3, 4, 5, 6].some((s) =>
        Boolean(localStorage.getItem(s === 1 ? SAVE_KEY : `${SAVE_KEY}_slot_${s}`))
      );
    } catch {
      this.hasSave = false;
    }
  }

  startPrologue() {
    this.mode = 'PROLOGUE';
    this.prologueIdx = 0;
    this.actors = [];
    this.movingActor = null;
    this.applyPrologueStep(0);
  }

  applyPrologueStep(idx) {
    const step = PROLOGUE_STEPS[idx];
    if (!step) return;
    if (step.type === 'worldmap_cut') {
      this.mapCutProgress = 0;
    }
    if (step.actors) {
      this.actors = step.actors.map((a) => ({ ...a }));
    }
    if (step.moveActor) {
      const target = this.actors.find((a) => a.id === step.moveActor.id);
      if (target) {
        this.movingActor = {
          actor: target,
          startX: target.x,
          startY: target.y,
          toX: step.moveActor.toX,
          toY: step.moveActor.toY,
          progress: 0,
        };
      }
    } else {
      this.movingActor = null;
    }
  }

  update() {
    this.tick++;
    if (this.mode === 'PROLOGUE') {
      const step = PROLOGUE_STEPS[this.prologueIdx];
      if (step && step.type === 'worldmap_cut') {
        if (step.waitClick) return;
        this.mapCutProgress = Math.min(1, this.mapCutProgress + 0.01);
        if (this.tick % 14 === 0 && this.mapCutProgress < 0.96) {
          this.audio?.sfxStep();
        }
        if (this.mapCutProgress >= 1) {
          this.prologueIdx += 1;
          this.applyPrologueStep(this.prologueIdx);
        }
        return;
      }
      if (this.movingActor) {
        const m = this.movingActor;
        m.progress = Math.min(1, m.progress + 0.025);
        m.actor.x = m.startX + (m.toX - m.startX) * m.progress;
        m.actor.y = m.startY + (m.toY - m.startY) * m.progress;
        const dx = m.toX - m.startX;
        const dy = m.toY - m.startY;
        m.actor.facing = dy < 0 ? (dx > 0 ? 'UR' : 'UL') : (dx > 0 ? 'DR' : 'DL');
        if (this.tick % 12 === 0 && m.progress < 1) {
          this.audio?.sfxStep();
        }
        if (m.progress >= 1) {
          this.movingActor = null;
        }
      }
    }
  }

  startEnding(campaignFlags = {}) {
    this.endingSlides = buildEndingSlides(campaignFlags);
    this.mode = 'ENDING';
    this.slideIdx = 0;
    this.tick = 0;
    this.audio?.startBgm('ending');
  }

  // Exact 4 buttons matching 1995 DOS Screenshot #1!
  getMainButtons() {
    return [
      { id: 'new_game', label: '開始新遊戲', x: 256, y: 152, w: 128, h: 24, disabled: false },
      { id: 'load_game', label: '讀取存檔', x: 256, y: 178, w: 128, h: 24, disabled: !this.hasSave },
      { id: 'settings', label: '功能設定', x: 256, y: 204, w: 128, h: 24, disabled: false },
      { id: 'watch_intro', label: '觀看劇情簡介', x: 256, y: 230, w: 128, h: 24, disabled: false },
    ];
  }

  getSettingsButtons(uiSettings) {
    const vLabels = { hd2d: 'HD-2D 光影', sharp: '清晰高畫質', crt: '懷舊掃描線' };
    const vLabel = vLabels[uiSettings?.visualMode || 'hd2d'] || 'HD-2D 光影';
    return [
      { id: 'toggle_bgm', label: this.audio?.bgmMuted ? '背景音樂：關' : '背景音樂：開', x: 222, y: 146, w: 196, h: 26 },
      { id: 'toggle_anim', label: uiSettings?.combatAnimEnabled ? '戰鬥動畫：開' : '戰鬥動畫：關', x: 222, y: 178, w: 196, h: 26 },
      { id: 'cycle_visual', label: `畫面模式：${vLabel}`, x: 222, y: 210, w: 196, h: 26 },
      { id: 'back', label: '返回主選單', x: 222, y: 248, w: 196, h: 26 },
    ];
  }

  hit(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  handleMouseMove(p, uiSettings = null) {
    const btns = this.mode === 'TITLE' ? this.getMainButtons() : this.mode === 'SETTINGS' ? this.getSettingsButtons(uiSettings) : [];
    this.hoverBtn = -1;
    btns.forEach((b, i) => {
      if (!b.disabled && this.hit(p, b)) this.hoverBtn = i;
    });
  }

  handleClick(p, callbacks, uiSettings = null) {
    this.audio?.ensureContext();
    if (this.mode === 'TITLE') {
      if (!this.audio?.currentBgm) this.audio?.startBgm('title');
      for (const b of this.getMainButtons()) {
        if (!b.disabled && this.hit(p, b)) {
          this.audio?.sfxSelect();
          if (b.id === 'new_game') {
            this.audio?.startBgm('camp');
            this.startPrologue();
          } else if (b.id === 'load_game') {
            callbacks.onLoadGame();
          } else if (b.id === 'settings') {
            this.mode = 'SETTINGS';
            this.hoverBtn = 0;
          } else if (b.id === 'watch_intro') {
            this.mode = 'OPENING_INTRO';
            this.slideIdx = 0;
            this.tick = 0;
            this.audio?.startBgm('title');
          }
          return;
        }
      }
      return;
    }

    if (this.mode === 'SETTINGS') {
      for (const b of this.getSettingsButtons(uiSettings)) {
        if (this.hit(p, b)) {
          this.audio?.sfxSelect();
          if (b.id === 'toggle_bgm') this.audio?.toggleBgm();
          else if (b.id === 'toggle_anim' && uiSettings) uiSettings.combatAnimEnabled = !uiSettings.combatAnimEnabled;
          else if (b.id === 'cycle_visual' && uiSettings) {
            const order = ['hd2d', 'sharp', 'crt'];
            uiSettings.visualMode = order[(order.indexOf(uiSettings.visualMode || 'hd2d') + 1) % order.length];
          } else if (b.id === 'back') this.mode = 'TITLE';
          return;
        }
      }
      return;
    }

    if (this.mode === 'PROLOGUE') {
      this.audio?.sfxSelect();
      if (this.movingActor) {
        this.movingActor.actor.x = this.movingActor.toX;
        this.movingActor.actor.y = this.movingActor.toY;
        this.movingActor = null;
        return;
      }
      this.prologueIdx += 1;
      if (this.prologueIdx >= PROLOGUE_STEPS.length) {
        callbacks.onStartNewGame();
      } else {
        this.applyPrologueStep(this.prologueIdx);
      }
      return;
    }

    if (this.mode === 'OPENING_INTRO') {
      this.audio?.sfxSelect();
      this.slideIdx += 1;
      if (this.slideIdx >= OPENING_INTRO_SLIDES.length) {
        this.mode = 'TITLE';
        this.refreshSaveStatus();
      }
      return;
    }

    if (this.mode === 'ENDING') {
      this.audio?.sfxSelect();
      this.slideIdx += 1;
      if (this.slideIdx >= this.endingSlides.length) {
        this.mode = 'TITLE';
        this.refreshSaveStatus();
        callbacks.onReturnTitle();
      }
    }
  }

  render(renderer, campFrameImg, storyCgs = {}, indoorMaps = {}, campNpcsImg = null, uiSettings = null, worldMapImg = null, unitSpritesImg = null) {
    const { ctx } = renderer;
    renderer.clear();

    // === Mode 1: Exact 1995 DOS 4-Option Main Menu (Screenshot #1) ===
    if (this.mode === 'TITLE') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 640, 400);

      // Authentic ornate gold-checkered frame around the 4 menu buttons
      ctx.fillStyle = '#2a2210';
      ctx.fillRect(248, 144, 144, 118);
      ctx.strokeStyle = '#d8b454';
      ctx.lineWidth = 2;
      ctx.strokeRect(248, 144, 144, 118);
      ctx.strokeStyle = '#4a88c8';
      ctx.lineWidth = 1;
      ctx.strokeRect(251, 147, 138, 112);

      const btns = this.getMainButtons();
      btns.forEach((b, i) => {
        ctx.fillStyle = this.hoverBtn === i && !b.disabled ? '#9c9254' : '#7a7846';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = this.hoverBtn === i && !b.disabled ? '#ffee66' : '#d8d4a8';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
        const col = b.disabled ? '#4a4a3a' : this.hoverBtn === i ? '#ffee66' : '#ffffff';
        const tx = b.x + Math.floor((b.w - b.label.length * 14) / 2);
        renderer.drawText(b.label, tx, b.y + 5, col, 14);
      });
      return;
    }

    // === Mode 2: Settings Menu ("功能設定") ===
    if (this.mode === 'SETTINGS') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 640, 400);
      renderer.drawKoeiPopup(206, 118, 228, 168);
      renderer.drawText('── 功 能 設 定 ──', 262, 128, UI_COLORS.TEXT_YELLOW, 14);
      const btns = this.getSettingsButtons(uiSettings);
      btns.forEach((b, i) => {
        renderer.drawKoeiPopup(b.x, b.y, b.w, b.h);
        const col = this.hoverBtn === i ? UI_COLORS.TEXT_YELLOW : UI_COLORS.TEXT_WHITE;
        renderer.drawText(b.label, b.x + 36, b.y + 7, col, 13);
      });
      return;
    }

    // === Mode 3: Authentic 1995 Prologue (Screenshots #2 & #3 inside frame_camp_hd.png!) ===
    if (this.mode === 'PROLOGUE') {
      const step = PROLOGUE_STEPS[Math.min(this.prologueIdx, PROLOGUE_STEPS.length - 1)];
      const mv = CAMP_LAYOUT.MAIN_VIEW;

      // Draw viewport contents
      ctx.fillStyle = '#000000';
      ctx.fillRect(mv.x, mv.y, mv.w, mv.h);

      if (step.type === 'cg') {
        const cgImg = storyCgs[step.cgKey];
        if (cgImg) {
          const dw = 264;
          const dh = 152;
          const dx = mv.x + Math.floor((mv.w - dw) / 2);
          const dy = mv.y + 16;
          ctx.drawImage(cgImg, 0, 0, cgImg.width, cgImg.height, dx, dy, dw, dh);
          ctx.strokeStyle = '#88ccff';
          ctx.lineWidth = 2;
          ctx.strokeRect(dx - 1, dy - 1, dw + 2, dh + 2);
        }
        // Bottom KOEI blue lattice narration box (exact match to Screenshot #2, auto-wrapped!)
        const bx = mv.x + 48;
        const by = mv.y + 184;
        const bw = mv.w - 96;
        const bh = 114;
        renderer.drawKoeiPopup(bx, by, bw, bh);
        renderer.drawWrappedText(step.lines.join('\n'), bx + 16, by + 16, bw - 32, 22, UI_COLORS.TEXT_WHITE, 13, 4);
      } else if (step.type === 'indoor') {
        // Real unpacked Luoyang Palace / Chenliu Hall indoor map (Screenshot #3!)
        const mapImg = indoorMaps[step.mapKey];
        if (mapImg) {
          ctx.drawImage(mapImg, 0, 0, mapImg.width, mapImg.height, mv.x + 1, mv.y + 1, 512, 320);
        }
        // Draw standing / walking indoor actors with exact 4-way isometric facing (DL/DR/UL/UR) & Y-depth sorting!
        if (campNpcsImg) {
          const npcScale = campNpcsImg.width / 128;
          const sortedActors = [...this.actors].sort((a, b) => a.y - b.y);
          for (const a of sortedActors) {
            const isWalking = this.movingActor && this.movingActor.actor === a;
            let dir = a.facing || 'DL';
            if (dir === 'front') dir = 'DL';
            if (dir === 'back') dir = 'UL';
            if (isWalking) {
              const dy = this.movingActor.toY - this.movingActor.startY;
              const dx = this.movingActor.toX - this.movingActor.startX;
              dir = dy < 0 ? (dx > 0 ? 'UR' : 'UL') : (dx > 0 ? 'DR' : 'DL');
            }
            const isBack = dir === 'UL' || dir === 'UR';
            const flipX = dir === 'DR' || dir === 'UR';
            const baseCol = isBack ? 2 : 0;
            const fr = baseCol + (isWalking ? (Math.floor(this.tick / 6) % 2) : (Math.floor(this.tick / 32) % 2));
            const drawX = mv.x + Math.round(a.x) - 16;
            const drawY = mv.y + Math.round(a.y) - 36;
            ctx.save();
            if (flipX) {
              ctx.translate(drawX + 32, drawY);
              ctx.scale(-1, 1);
              ctx.drawImage(campNpcsImg, fr * 32 * npcScale, a.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, 0, 0, 32, 40);
            } else {
              ctx.drawImage(campNpcsImg, fr * 32 * npcScale, a.spriteRow * 40 * npcScale, 32 * npcScale, 40 * npcScale, drawX, drawY, 32, 40);
            }
            ctx.restore();
          }
        }
        // Top KOEI blue lattice dialogue box with speaker HD portrait (exact match to Screenshot #3!)
        const bx = mv.x + 36;
        const by = mv.y + 12;
        const bw = mv.w - 72;
        const bh = 96;
        renderer.drawKoeiPopup(bx, by, bw, bh);
        const face = step.generalId !== null && step.generalId !== undefined ? this.getFace(this.generals[step.generalId]?.faceId) : null;
        const textX = face ? bx + 84 : bx + 18;
        if (face) {
          ctx.drawImage(face, 0, 0, face.width, face.height, bx + 14, by + 12, 58, 72);
          ctx.strokeStyle = '#88ccff';
          ctx.strokeRect(bx + 14, by + 12, 58, 72);
        }
        if (step.speakerName) {
          renderer.drawText(step.speakerName, textX, by + 14, UI_COLORS.TEXT_WHITE, 14);
        }
        const textMaxW = bx + bw - textX - 16;
        renderer.drawWrappedText(step.lines.join('\n'), textX, by + 36, textMaxW, 19, UI_COLORS.TEXT_WHITE, 13, 3);
      } else if (step.type === 'worldmap_cut') {
        const pts = step.waypoints || [{ x: 208, y: 972 }, { x: 624, y: 872 }];
        const segIdx = Math.min(pts.length - 2, Math.floor(this.mapCutProgress * (pts.length - 1)));
        const segT = (this.mapCutProgress * (pts.length - 1)) - segIdx;
        const posX = pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * segT;
        const posY = pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * segT;
        const mapW = worldMapImg ? worldMapImg.width : 1536;
        const mapH = worldMapImg ? worldMapImg.height : 1536;
        const camX = Math.max(0, Math.min(mapW - 512, Math.round(posX - 256)));
        const camY = Math.max(0, Math.min(mapH - 320, Math.round(posY - 160)));
        ctx.save();
        ctx.beginPath();
        ctx.rect(mv.x + 1, mv.y + 1, 512, 320);
        ctx.clip();
        if (worldMapImg) {
          ctx.drawImage(worldMapImg, camX, camY, 512, 320, mv.x + 1, mv.y + 1, 512, 320);
        }
        const ux = Math.round(mv.x + 1 + posX - camX);
        const uy = Math.round(mv.y + 1 + posY - camY);
        if (unitSpritesImg) {
          const uScale = Math.max(1, Math.round(unitSpritesImg.width / 128));
          const frameBase = Math.floor(this.tick / 7) % 2 === 0 ? 0 : 64;
          const drawSquad = (sx, sy, rowIdx) => {
            const sySrc = (rowIdx || 0) * 16 * uScale;
            for (const f of [{ dx: -10, dy: -8 }, { dx: 6, dy: -8 }, { dx: -10, dy: 4 }, { dx: 6, dy: 4 }]) {
              ctx.drawImage(unitSpritesImg, frameBase * uScale, sySrc, 32 * uScale, 16 * uScale, sx + f.dx - 12, sy + f.dy - 20, 24, 12);
              ctx.drawImage(unitSpritesImg, (frameBase + 32) * uScale, sySrc, 32 * uScale, 16 * uScale, sx + f.dx - 12, sy + f.dy - 8, 24, 12);
            }
          };
          if (step.staticUnits) {
            for (const su of step.staticUnits) {
              drawSquad(Math.round(mv.x + 1 + su.x - camX), Math.round(mv.y + 1 + su.y - camY), su.spriteRow ?? 1);
            }
          }
          drawSquad(ux, uy, step.spriteRow ?? 0);
        }
        ctx.restore();
        if (step.lines && step.lines.length > 0) {
          const bx = mv.x + 36;
          const by = mv.y + 12;
          const bw = mv.w - 72;
          const bh = 96;
          renderer.drawKoeiPopup(bx, by, bw, bh);
          const face = step.generalId !== null && step.generalId !== undefined ? this.getFace(this.generals[step.generalId]?.faceId) : null;
          const textX = face ? bx + 84 : bx + 18;
          if (face) {
            ctx.drawImage(face, 0, 0, face.width, face.height, bx + 14, by + 12, 58, 72);
            ctx.strokeStyle = '#88ccff';
            ctx.strokeRect(bx + 14, by + 12, 58, 72);
          }
          if (step.speakerName) {
            renderer.drawText(step.speakerName, textX, by + 14, UI_COLORS.TEXT_WHITE, 14);
          }
          const textMaxW = bx + bw - textX - 16;
          renderer.drawWrappedText(step.lines.join('\n'), textX, by + 36, textMaxW, 19, UI_COLORS.TEXT_WHITE, 13, 3);
        }
      }

      // Liu Bei portrait + authentic golden dragon camp frame (Screenshots #2 & #3!)
      const pb = CAMP_LAYOUT.PORTRAIT_BOX;
      const liuFace = this.getFace(this.generals[0].faceId);
      if (liuFace) {
        ctx.drawImage(liuFace, 0, 0, liuFace.width, liuFace.height, pb.x + 2, pb.y + 2, pb.w - 4, pb.h - 4);
      }
      renderer.drawBattleFrame(campFrameImg);

      // Exact sidebar values (金 0 / 等級 1 / 現在地 洛陽 or 陳留) & bottom-left title
      renderer.drawText('0', 596, 136, UI_COLORS.TEXT_WHITE, 12);
      renderer.drawText('1', 596, 160, UI_COLORS.TEXT_WHITE, 12);
      if (step.location) {
        renderer.drawText(step.location, 580, 200, UI_COLORS.TEXT_CYAN, 12);
      }
      renderer.drawText(step.footer || '序章　群雄起兵討伐董卓', 24, 360, UI_COLORS.TEXT_WHITE, 13);
      return;
    }

    // === Mode 4: OPENING_INTRO ("觀看劇情簡介") or ENDING slide view ===
    const slides = this.mode === 'ENDING' ? this.endingSlides : OPENING_INTRO_SLIDES;
    const slide = slides[Math.min(this.slideIdx, slides.length - 1)];
    const cgImg = storyCgs[slide.cgKey];

    ctx.fillStyle = '#0d0907';
    ctx.fillRect(0, 0, 640, 400);
    ctx.strokeStyle = '#c8a454';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 14, 608, 372);

    if (cgImg) {
      const maxW = 584;
      const maxH = 252;
      const ratio = Math.min(maxW / cgImg.width, maxH / cgImg.height);
      const dw = Math.round(cgImg.width * ratio);
      const dh = Math.round(cgImg.height * ratio);
      const dx = Math.floor((640 - dw) / 2);
      const dy = 22 + Math.floor((maxH - dh) / 2);
      ctx.drawImage(cgImg, 0, 0, cgImg.width, cgImg.height, dx, dy, dw, dh);
      ctx.strokeStyle = '#d4af5a';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx - 1, dy - 1, dw + 2, dh + 2);
    }

    renderer.drawKoeiPopup(32, 284, 576, 92);
    renderer.drawText(slide.title, 48, 292, UI_COLORS.TEXT_YELLOW, 15);
    renderer.drawWrappedText(slide.lines.join('\n'), 48, 316, 544, 19, UI_COLORS.TEXT_WHITE, 12, 3);
    const blink = Math.floor(this.tick / 25) % 2 === 0;
    if (blink) {
      renderer.drawText(
        this.mode === 'ENDING' ? '▼ 點擊繼續（結局）' : `▼ 點擊繼續 (${this.slideIdx + 1}/${slides.length})`,
        466,
        294,
        '#ffd870',
        11
      );
    }
  }
}
