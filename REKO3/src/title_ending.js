import { UI_COLORS } from './constants.js';
import { CAMP_LAYOUT } from './camp.js';
import { WORLD_ROUTES, WORLD_CITIES } from './world_routes.js';

const LUOYANG_PT = WORLD_CITIES['洛陽'];
const SISHUI_PT = WORLD_CITIES['汜水關'];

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

// Authentic 1995 Verbatim SNR0M.R3 Prologue Sequence (序章標題框 → 董卓CG → 洛陽宮殿 → 陳留會盟 → 洛陽派兵 → 陳留營帳)
const PROLOGUE_STEPS = [
  // Phase 0: Authentic SNR0D.R3 Scene 0 Chapter Title Banner Box before animation starts!
  {
    type: 'chapter_title',
    location: '',
    footer: '序章　群雄起兵討伐董卓',
    lines: ['序章　群雄起兵討伐董卓'],
  },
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
    generalId: 382,
    lines: ['……'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    moveActor: { id: 'dongzhuo', toX: 56, toY: 288 }, // Dong Zhuo walks out of Luoyang Palace!
    lines: ['那麼，臣告辭了．'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    removeActors: ['dongzhuo'],
    moveActors: [
      { id: 'liru', toX: 56, toY: 288 },
      { id: 'huzhen', toX: 56, toY: 288 },
      { id: 'lisu', toX: 56, toY: 288 },
      { id: 'lijue', toX: 56, toY: 288 },
      { id: 'guosi', toX: 56, toY: 288 },
    ],
    lines: ['哼！皇帝現在只是個裝飾品，我才是一國之主，哈哈！'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董承',
    generalId: 383,
    removeActors: ['liru', 'huzhen', 'lisu', 'lijue', 'guosi'],
    lines: ['陛下，為了您著想，請不要頂撞董卓．'],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝',
    generalId: 382,
    lines: [
      '……嗯，朕絕不饒恕董卓．可是他大軍在握，朕無力抗拒他，',
      '難道國家就沒人能討伐董卓，重振漢室聲威？',
    ],
  },
  {
    type: 'indoor',
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董承',
    generalId: 383,
    lines: ['陛下，臣體諒陛下的心情，只是臣等力量不夠．'],
  },
  // Phase 2.5: 中原大地圖行軍過場 (洛陽 → 陳留，100% 還原原版黃土路 4 人行軍!)
  {
    type: 'worldmap_cut',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    waypoints: WORLD_ROUTES.prologue_to_chenliu.waypoints,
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
      // Exact SNR0D.R3 Scene 2: Cao Cao awaits; Yuan Shao & Yuan Shu walk in together!
      { id: 'caocao', spriteRow: 5, x: 376, y: 128, facing: 'DL' },     // 曹操 tile(23,7) dir=2
      { id: 'yuanshao', spriteRow: 13, x: 56, y: 288, facing: 'UR' },   // 袁紹 enters from tent door!
      { id: 'yuanshu', spriteRow: 15, x: 76, y: 296, facing: 'UR' },    // 袁術 enters together!
    ],
    moveActors: [
      { id: 'yuanshao', toX: 248, toY: 144, endFacing: 'DR' },
      { id: 'yuanshu', toX: 184, toY: 176, endFacing: 'DR' },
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
    spawnActors: [
      { id: 'taoqian', spriteRow: 14, x: 56, y: 288, facing: 'UR' },    // 陶謙 enters!
      { id: 'kongrong', spriteRow: 15, x: 76, y: 296, facing: 'UR' },   // 孔融 enters together!
    ],
    moveActors: [
      { id: 'taoqian', toX: 344, toY: 192, endFacing: 'UL' },
      { id: 'kongrong', toX: 280, toY: 224, endFacing: 'UL' },
    ],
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
    spawnActors: [
      { id: 'gongsun', spriteRow: 7, x: 56, y: 288, facing: 'UR' },     // 公孫瓚 enters!
      { id: 'liubei', spriteRow: 0, x: 56, y: 288, facing: 'UR' },      // 劉備 follows!
    ],
    moveActor: { id: 'gongsun', toX: 296, toY: 160 },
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
      '劉備有兩個兄弟，一個是關羽字雲長，一個是張飛字翼德，兩人都是出類拔萃的豪傑．',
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
      '劉備，關羽，張飛，此三人雖是偶然相遇，但相互被對方的志向所感動，結拜為兄弟，',
      '雖然彼此不是親兄弟．但關羽，張飛都稱劉備為大哥．',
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
    pmapId: 5,
    mapKey: 'hall',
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
    pmapId: 5,
    mapKey: 'hall',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    lines: ['華雄，把守汜水關的任務交給你了．'],
  },
  {
    type: 'indoor',
    pmapId: 5,
    mapKey: 'hall',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '華雄',
    generalId: 5,
    moveActor: { id: 'huaxiong', toX: 56, toY: 288 }, // 華雄領命出征！
    lines: ['是．'],
  },
  {
    type: 'indoor',
    pmapId: 5,
    mapKey: 'hall',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '呂布',
    generalId: 4,
    lines: ['父親，為何只命令華雄出征，難道忘了呂布？'],
  },
  {
    type: 'indoor',
    pmapId: 5,
    mapKey: 'hall',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓',
    generalId: 3,
    lines: ['哪裡？呂布，我最信任的人就是你，你去守虎牢關．'],
  },
  {
    type: 'indoor',
    pmapId: 5,
    mapKey: 'hall',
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
    waypoints: [LUOYANG_PT, LUOYANG_PT],
    lines: ['哼！誰說我就比不過呂布？最厲害的是我！'],
  },
  {
    type: 'worldmap_cut',
    location: '汜水關',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    waypoints: WORLD_ROUTES.huaxiong_to_sishui.waypoints,
    lines: [],
  },
  {
    type: 'worldmap_cut',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    waitClick: true,
    speakerName: '呂布',
    generalId: 4,
    staticUnits: [{ ...SISHUI_PT, spriteRow: 1 }],
    waypoints: [LUOYANG_PT, LUOYANG_PT],
    lines: ['他們能打敗華雄來到這裡嗎？打不過來吧．哈哈哈！！'],
  },
  {
    type: 'worldmap_cut',
    location: '虎牢關',
    footer: '序章　群雄起兵討伐董卓',
    spriteRow: 1,
    staticUnits: [{ ...SISHUI_PT, spriteRow: 1 }],
    waypoints: WORLD_ROUTES.lubu_to_hulao.waypoints,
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
    moveActor: { id: 'messenger', toX: 232, toY: 208, endFacing: 'UR' }, // tile(14,12)
    lines: ['稟告主帥，華雄率領的董卓軍攻過來了．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    moveActor: { id: 'messenger', toX: 56, toY: 288, endFacing: 'DL' }, // 傳令兵退下出帳!
    lines: ['知道了，我馬上派援軍．退下．', '話是這麼說，可是派誰去好呢？諸侯中有誰敢去迎戰華雄？'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '陶謙',
    generalId: 15,
    removeActors: ['messenger'],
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
    // Exact SNR0D.R3 @ 0x034c..0x0358: 劉備＋關羽＋張飛三兄弟一起往前走進大帳中央！
    moveActors: [
      { id: 'liubei', toX: 264, toY: 192, endFacing: 'UR' },   // tile(16,11)
      { id: 'guanyu', toX: 200, toY: 208, endFacing: 'UR' },   // tile(12,12)
      { id: 'zhangfei', toX: 232, toY: 224, endFacing: 'UR' }, // tile(14,13)
    ],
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
    moveActor: { id: 'gongsun', toX: 248, toY: 176, endFacing: 'UR' }, // tile(15,10)
    lines: ['他們是劉備的結義兄弟，關羽和張飛．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術',
    generalId: 11,
    moveActor: { id: 'yuanshu', toX: 296, toY: 176, endFacing: 'DL' }, // tile(18,10) 氣沖沖走上前！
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
    moveActors: [
      { id: 'yuanshu', toX: 248, toY: 144, endFacing: 'DR' }, // 袁術退回 tile(15,8)
      { id: 'caocao', toX: 280, toY: 176, endFacing: 'DL' },  // 曹操上前 tile(17,10)
    ],
    lines: ['袁術，稍等，雖是小吏，但敢如此說，或許有一定把握．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    spawnActors: [{ id: 'shopkeeper', spriteRow: 27, x: 56, y: 288, facing: 'UR' }],
    moveActors: [
      { id: 'shopkeeper', toX: 152, toY: 240, endFacing: 'UR' }, // 道具屋商人進場至 tile(9,14)
      { id: 'gongsun', toX: 248, toY: 176, endFacing: 'DR' },
    ],
    lines: ['好，就讓你們去，快去準備，你們可以充份調用軍需．喂，叫道具屋老闆來．'],
  },
  {
    type: 'indoor',
    mapKey: 'chenliu_tent',
    location: '陳留',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹',
    generalId: 9,
    lines: ['劉備，他是道具屋老闆，可提供軍需．'],
  },
];

// Authentic 6-Scene 1995 Ending Storyboard (END1GRP.R3 + END2GRP.R3 bit-exact NPK016 CGs)
// with Pang Tong & Guan Yu survival branches!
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
      cgKey: 'end1_19_march',
      title: '終章前篇　凱旋歸師・戰火平息',
      lines: [
        '歷經六十一場血戰，劉備軍終於攻克許昌、洛陽與鄴城！',
        '旌旗蔽日，大軍凱旋班師，長年的亂世戰火終告平息。',
        branchLine,
      ],
    },
    {
      cgKey: 'end1_38_palace',
      title: savedBoth ? '真結局　漢室中興・群英圓滿' : '終章　漢室中興・群臣朝賀',
      lines: [
        '洛陽大殿之上，文武百官齊聲朝賀，共迎仁德之君重興漢室。',
        '昔日奔走四方的草鞋英雄，如今終成一代明君。',
        '天下自此休養生息，史稱「大漢中興」。',
      ],
    },
    {
      cgKey: 'end1_33_dragon',
      title: '傳國玉璽・大漢重光',
      lines: [
        '漢室金龍徽印重輝於世，四海九州復歸一統。',
        '諸葛亮總理朝政、百廢俱興，百姓得以安居樂業。',
      ],
    },
    {
      cgKey: 'end1_47_liubei',
      title: '仁德明君・舉杯同慶',
      lines: [
        '春風拂過滿園桃花，劉備舉起酒爵，向天下黎民與諸位功臣致意。',
        '「今日漢室得以中興，全賴諸位將士與天下百姓同心協力！」',
      ],
    },
    {
      cgKey: 'end1_55_oath',
      title: '桃園之誓・永垂青史',
      lines: [
        '夕陽映照桃花林間，劉備、關羽、張飛三兄弟並肩舉杯。',
        '昔日桃園結義的誓言，今日終於化為天下太平的盛世。',
      ],
    },
    {
      cgKey: 'end2_09_peace',
      title: '尾聲　山河無恙・天下太平',
      lines: [
        '江山萬里雲開霧散，亂世英傑的傳奇永留青史。',
        '感謝遊玩《三國志英傑傳》4K HD-2D 網頁重製版！',
      ],
    },
  ];
}

// Exact SNR0D.R3 Scene 8 (火燒洛陽遷都長安) + Scene 9 (虎牢關營帳聯軍解散) verbatim from SNR0M.R3!
export const POST_HULAO_SCENES = [
  // === Scene 8: 洛陽宮殿 (PMAP[0]) — 董卓挾持獻帝火燒洛陽 ===
  {
    type: 'indoor',
    pmapId: 0,
    mapKey: 'luoyang',
    location: '洛陽',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    actors: [
      { id: 'emperor', spriteRow: 20, x: 408, y: 112, facing: 'DL' },
      { id: 'dongzhuo', spriteRow: 8, x: 280, y: 176, facing: 'UR' },
      { id: 'liru', spriteRow: 12, x: 248, y: 192, facing: 'UR' },
      { id: 'minister', spriteRow: 21, x: 248, y: 144, facing: 'DR' },
      { id: 'lijue', spriteRow: 10, x: 200, y: 176, facing: 'DR' },
      { id: 'guosi', spriteRow: 10, x: 152, y: 192, facing: 'DR' },
      { id: 'lisu', spriteRow: 10, x: 344, y: 192, facing: 'UL' },
      { id: 'huzhen', spriteRow: 10, x: 296, y: 224, facing: 'UL' },
    ],
    lines: ['對董卓來說，汜水關和虎牢關的陷落事關重大．', '董卓決定挾持獻帝逃離洛陽．'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓', generalId: 3,
    lines: ['要殺陛下的人已逼近洛陽，事已至此，離開洛陽吧．'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝', generalId: 382,
    lines: ['什麼？洛陽是以前就作為帝都才得以繁榮的．你是說要捨棄它？'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓', generalId: 3,
    lines: ['你好像沒聽懂我剛才說的話吧，我還要重複一遍嗎？'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝', generalId: 382,
    lines: ['這，朕知道了，就照你說的辦吧！'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '董卓', generalId: 3,
    moveActor: { id: 'dongzhuo', toX: 56, toY: 288 },
    lines: ['謝謝皇帝採納臣的建議，那麼就請快些走吧！', '對啦，李儒，不能輕易把洛陽留給賊軍，火燒洛陽，沒收城裡全部金銀財寶．'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '李儒', generalId: 6,
    removeActors: ['dongzhuo'],
    moveActor: { id: 'liru', toX: 56, toY: 288 },
    lines: ['是！'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: '獻帝', generalId: 382,
    removeActors: ['liru', 'lijue', 'guosi', 'lisu', 'huzhen'],
    lines: ['先帝呀！寬恕我的無能吧！我沒能守住先祖傳下來的這塊土地，難道漢室基業要毀在我手裡？'],
  },
  {
    type: 'indoor', pmapId: 0, mapKey: 'luoyang', location: '洛陽', footer: '序章　群雄起兵討伐董卓',
    speakerName: null, generalId: null,
    lines: ['就這樣，董卓把漢都從洛陽遷到長安，漢王朝就要因董卓的專橫而告終了．'],
  },
  // === Scene 9: 虎牢關營帳 (PMAP[15]) — 曹操怒辭聯軍・諸侯解散 ===
  {
    type: 'indoor',
    pmapId: 15,
    mapKey: 'chenliu_tent',
    location: '虎牢關',
    footer: '序章　群雄起兵討伐董卓',
    speakerName: null,
    generalId: null,
    actors: [
      { id: 'yuanshao', spriteRow: 13, x: 344, y: 144, facing: 'DL' },
      { id: 'caocao', spriteRow: 5, x: 296, y: 144, facing: 'DL' },
      { id: 'yuanshu', spriteRow: 15, x: 248, y: 144, facing: 'DR' },
      { id: 'gongsun', spriteRow: 7, x: 184, y: 176, facing: 'DR' },
      { id: 'taoqian', spriteRow: 14, x: 344, y: 192, facing: 'UL' },
      { id: 'kongrong', spriteRow: 15, x: 280, y: 224, facing: 'UL' },
      { id: 'liubei', spriteRow: 0, x: 264, y: 192, facing: 'UR' },
      { id: 'guanyu', spriteRow: 1, x: 200, y: 208, facing: 'UR' },
      { id: 'zhangfei', spriteRow: 2, x: 232, y: 224, facing: 'UR' },
    ],
    lines: ['攻克了汜水關和虎牢關，曹操等討伐董卓的聯軍正陶醉在勝利中，這時得到了董卓挾持獻帝逃走的消息．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操', generalId: 8,
    lines: ['據說董卓逃往洛陽西面的長安，現在就應追擊．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁紹', generalId: 9,
    lines: ['不，接連作戰，士兵太累了，現在應該在這裡休息．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '曹操', generalId: 8,
    lines: ['我等為討伐國賊才起兵的，可是，現在連追擊董卓都不肯，要讓天下百姓失望的．', '這裡已沒有與我同心之人，我要回領地去，告辭了．'],
    moveActor: { id: 'caocao', toX: 56, toY: 288 },
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '袁術', generalId: 11,
    removeActors: ['caocao'],
    lines: ['說什麼與你同心，他又不是名門望族，太囂張了．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '孔融', generalId: 7,
    moveActor: { id: 'kongrong', toX: 56, toY: 288 },
    lines: ['可是沒有曹操這個中心人物，這個聯軍就沒有意義了．劉備，有機會我們還會再見的．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '陶謙', generalId: 15,
    removeActors: ['kongrong'],
    moveActor: { id: 'taoqian', toX: 56, toY: 288 },
    lines: ['劉備將來會成就大事的，哈哈哈！我這老頭開玩笑，請別介意．那我告辭了．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: '公孫瓚', generalId: 12,
    removeActors: ['taoqian', 'yuanshao', 'yuanshu'],
    moveActor: { id: 'gongsun', toX: 56, toY: 288 },
    lines: ['那麼，劉備，再見了，如果有什麼事情，隨時可以跟我講．'],
  },
  {
    type: 'indoor', pmapId: 15, mapKey: 'chenliu_tent', location: '虎牢關', footer: '序章　群雄起兵討伐董卓',
    speakerName: null, generalId: null,
    removeActors: ['gongsun'],
    lines: ['就這樣，討伐董卓的聯軍解散了．在這個亂世上，圖謀天下的還不止董卓一個，有曹操，還有袁紹……', '處在這個亂世上，劉備兄弟們重振漢室的夢想能實現嗎？'],
  },
];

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
      this.hasSave = [1, 2, 3, 4, 5, 6, 7].some((s) =>
        Boolean(localStorage.getItem(s === 1 ? SAVE_KEY : `${SAVE_KEY}_slot_${s}`))
      );
    } catch {
      this.hasSave = false;
    }
  }

  startPrologue() {
    this.mode = 'PROLOGUE';
    this.activeSteps = PROLOGUE_STEPS;
    this.onCutsceneComplete = null;
    this.prologueIdx = 0;
    this.actors = [];
    this.movingActor = null;
    this.applyPrologueStep(0);
  }

  startCutscene(steps, onComplete = null) {
    if (!Array.isArray(steps) || steps.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    this.mode = 'PROLOGUE';
    this.activeSteps = steps;
    this.onCutsceneComplete = onComplete;
    this.prologueIdx = 0;
    this.actors = [];
    this.movingActor = null;
    this.applyPrologueStep(0);
  }

  applyPrologueStep(idx) {
    const steps = this.activeSteps || PROLOGUE_STEPS;
    const step = steps[idx];
    if (!step) return;
    if (step.type === 'worldmap_cut') {
      this.mapCutProgress = 0;
    }
    if (step.actors) {
      this.actors = step.actors.map((a) => ({ ...a }));
    }
    if (step.removeActors) {
      const rem = new Set(step.removeActors);
      this.actors = this.actors.filter((a) => !rem.has(a.id));
    }
    if (step.spawnActors) {
      for (const sa of step.spawnActors) {
        if (!this.actors.some((a) => a.id === sa.id)) this.actors.push({ ...sa });
      }
    }
    const moves = step.moveActors ? step.moveActors : step.moveActor ? [step.moveActor] : [];
    this.movingActors = [];
    for (const mv of moves) {
      const target = this.actors.find((a) => a.id === mv.id);
      if (target) {
        const dx = mv.toX - target.x;
        const dy = mv.toY - target.y;
        // Authentic 1995 REKO3 2:1 isometric right-angle (L-shaped) walking decomposition!
        // Axis A (+2,+1 DR / -2,-1 UL): a = (dx/2 + dy)/2
        // Axis B (+2,-1 UR / -2,+1 DL): b = (dx/2 - dy)/2
        const a = (dx / 2 + dy) / 2;
        const b = (dx / 2 - dy) / 2;
        const legs = [];
        let cx = target.x;
        let cy = target.y;
        if (Math.abs(a) > 1.5) {
          const nx = Math.abs(b) > 1.5 ? cx + 2 * a : mv.toX;
          const ny = Math.abs(b) > 1.5 ? cy + a : mv.toY;
          legs.push({
            fromX: cx,
            fromY: cy,
            toX: nx,
            toY: ny,
            len: Math.hypot(nx - cx, ny - cy),
            facing: a >= 0 ? 'DR' : 'UL',
          });
          cx = nx;
          cy = ny;
        }
        if (Math.abs(b) > 1.5 || legs.length === 0) {
          legs.push({
            fromX: cx,
            fromY: cy,
            toX: mv.toX,
            toY: mv.toY,
            len: Math.hypot(mv.toX - cx, mv.toY - cy),
            facing: b >= 0 ? 'UR' : 'DL',
          });
        }
        this.movingActors.push({
          actor: target,
          startX: target.x,
          startY: target.y,
          toX: mv.toX,
          toY: mv.toY,
          legs,
          legIdx: 0,
          legDist: 0,
          speed: 2.2,
          endFacing: mv.endFacing || null,
          progress: 0,
          done: false,
        });
      }
    }
    this.movingActor = this.movingActors[0] || null;
  }

  update() {
    this.tick++;
    if (this.mode === 'PROLOGUE') {
      const steps = this.activeSteps || PROLOGUE_STEPS;
      const step = steps[this.prologueIdx];
      if (step && step.type === 'worldmap_cut') {
        if (step.waitClick) return;
        const pts = step.waypoints || (step.from && step.to ? [step.from, step.to] : null);
        let totalDist = 180;
        if (pts && pts.length >= 2) {
          totalDist = 0;
          for (let i = 1; i < pts.length; i++) {
            totalDist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          }
          totalDist = Math.max(40, totalDist);
        }
        // Uniform constant marching speed (1.8 px/frame) matching worldmap.js & 1995 REKO3!
        this.mapCutProgress = Math.min(1, this.mapCutProgress + 1.8 / totalDist);
        if (this.tick % 14 === 0 && this.mapCutProgress < 0.96) {
          this.audio?.sfxStep();
        }
        if (this.mapCutProgress >= 1) {
          this.prologueIdx += 1;
          this.applyPrologueStep(this.prologueIdx);
        }
        return;
      }
      if (this.movingActors && this.movingActors.length > 0) {
        let anyWalking = false;
        for (const m of this.movingActors) {
          if (m.done) continue;
          const leg = m.legs[m.legIdx];
          if (!leg) {
            m.done = true;
            m.progress = 1;
            continue;
          }
          anyWalking = true;
          m.actor.facing = leg.facing;
          m.legDist += m.speed;
          if (leg.len <= 0.01 || m.legDist >= leg.len) {
            m.actor.x = leg.toX;
            m.actor.y = leg.toY;
            m.legIdx += 1;
            m.legDist = 0;
            if (m.legIdx >= m.legs.length) {
              m.done = true;
              m.progress = 1;
              if (m.endFacing) m.actor.facing = m.endFacing;
            } else {
              m.actor.facing = m.legs[m.legIdx].facing;
            }
          } else {
            const t = m.legDist / leg.len;
            m.actor.x = leg.fromX + (leg.toX - leg.fromX) * t;
            m.actor.y = leg.fromY + (leg.toY - leg.fromY) * t;
          }
        }
        if (anyWalking && this.tick % 12 === 0) {
          this.audio?.sfxStep();
        }
        if (!anyWalking) {
          this.movingActors = [];
          this.movingActor = null;
        }
      }
    }
  }

  startEnding(campaignFlags = {}, campaignSummary = null) {
    this.endingSlides = buildEndingSlides(campaignFlags);
    this.endingSummary = campaignSummary || {
      endingTitle: (campaignFlags?.guanYuSaved && campaignFlags?.pangTongSaved) ? '真結局・漢室中興' : '標準結局・大漢重光',
      stagesCleared: 61,
      rosterCount: 0,
      gold: 0,
      topGenerals: [],
    };
    this.mode = 'ENDING';
    this.slideIdx = 0;
    this.creditsScrollY = 0;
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
      if (this.movingActors && this.movingActors.length > 0) {
        for (const m of this.movingActors) {
          m.actor.x = m.toX;
          m.actor.y = m.toY;
          if (m.endFacing) m.actor.facing = m.endFacing;
        }
        this.movingActors = [];
        this.movingActor = null;
        return;
      }
      this.prologueIdx += 1;
      const steps = this.activeSteps || PROLOGUE_STEPS;
      if (this.prologueIdx >= steps.length) {
        if (this.onCutsceneComplete) {
          const cb = this.onCutsceneComplete;
          this.onCutsceneComplete = null;
          cb();
        } else {
          callbacks.onStartNewGame();
        }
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
        this.mode = 'ENDING_CREDITS';
        this.creditsScrollY = 0;
        this.tick = 0;
      }
      return;
    }

    if (this.mode === 'ENDING_CREDITS') {
      this.audio?.sfxSelect();
      this.mode = 'TITLE';
      this.refreshSaveStatus();
      callbacks.onReturnTitle();
    }
  }

  render(renderer, campFrameImg, storyCgs = {}, indoorMaps = {}, campNpcsImg = null, uiSettings = null, worldMapImg = null, unitSpritesImg = null, getPmapImage = null, getStoryCg = null) {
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
      const olivePat = renderer._getKoeiOlivePattern ? renderer._getKoeiOlivePattern() : '#7a7846';
      btns.forEach((b, i) => {
        ctx.fillStyle = olivePat;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (this.hoverBtn === i && !b.disabled) {
          ctx.fillStyle = 'rgba(255, 240, 140, 0.22)';
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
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
      const steps = this.activeSteps || PROLOGUE_STEPS;
      const step = steps[Math.min(this.prologueIdx, steps.length - 1)];
      const mv = CAMP_LAYOUT.MAIN_VIEW;

      // Draw viewport contents
      ctx.fillStyle = '#000000';
      ctx.fillRect(mv.x, mv.y, mv.w, mv.h);

      if (step.type === 'chapter_title') {
        // Authentic 1995 SNR0D.R3 opcode 0x0D (0D 17 00): centered blue lattice chapter title box on black viewport!
        const titleText = (step.lines && step.lines[0]) || step.footer || '序章　群雄起兵討伐董卓';
        const bw = Math.max(256, titleText.length * 16 + 48);
        const bh = 54;
        const bx = mv.x + Math.floor((mv.w - bw) / 2);
        const by = mv.y + Math.floor((mv.h - bh) / 2);
        renderer.drawKoeiPopup(bx, by, bw, bh);
        renderer.drawCenteredText(titleText, bx + bw / 2, by + 18, UI_COLORS.TEXT_WHITE, 16);
      } else if (step.type === 'cg') {
        const cgImg = storyCgs[step.cgKey] || (getStoryCg ? getStoryCg(step.cgKey) : null);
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
        // Real unpacked PMAP.R3 indoor map (never flash wrong fallback chenliu_tent while a specific pmapId loads!)
        const mapImg =
          step.pmapId !== undefined && getPmapImage
            ? getPmapImage(step.pmapId)
            : (indoorMaps[step.mapKey] || indoorMaps.chenliu_tent);
        if (mapImg) {
          ctx.drawImage(mapImg, 0, 0, mapImg.width, mapImg.height, mv.x + 1, mv.y + 1, 512, 320);
        }
        // Draw standing / walking indoor actors with exact 4-way isometric facing (DL/DR/UL/UR) & Y-depth sorting!
        if (campNpcsImg) {
          const npcScale = campNpcsImg.width / 128;
          const sortedActors = [...this.actors].sort((a, b) => a.y - b.y);
          for (const a of sortedActors) {
            const isWalking = Boolean(this.movingActors && this.movingActors.some((m) => m.actor === a && !m.done));
            let dir = a.facing || 'DL';
            if (dir === 'front') dir = 'DL';
            if (dir === 'back') dir = 'UL';
            const isBack = dir === 'UL' || dir === 'UR';
            const flipX = dir === 'DR' || dir === 'UR';
            const baseCol = isBack ? 2 : 0;
            const fr = baseCol + (isWalking ? (Math.floor(this.tick / 7) % 2) : 0);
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
        // Authentic 1995 REKO3 dynamic TOP / MIDDLE / BOTTOM dialogue box in indoor cutscenes (matches live DOSBox final_step_32.png!)
        const bx = mv.x + 48;
        const bw = 416;
        const bh = 104;
        const liveActors = (this.actors && this.actors.length > 0) ? this.actors : (step.actors || []);
        const NAME_TO_ACTOR_ID = {
          '獻帝': 'emperor', '漢獻帝': 'emperor', '董卓': 'dongzhuo', '董承': 'dongcheng',
          '李儒': 'liru', '胡軫': 'huzhen', '李肅': 'lisu', '李傕': 'lijue', '郭汜': 'guosi',
          '曹操': 'caocao', '袁紹': 'yuanshao', '袁術': 'yuanshu', '陶謙': 'taoqian',
          '孔融': 'kongrong', '公孫瓚': 'gongsun', '劉備': 'liubei', '關羽': 'guanyu',
          '張飛': 'zhangfei', '華雄': 'huaxiong', '呂布': 'lubu',
        };
        const expectedId = step.speakerName ? NAME_TO_ACTOR_ID[step.speakerName] : null;
        const speakingActor =
          (step.generalId !== null && step.generalId !== undefined
            ? liveActors.find((a) => a.generalId === step.generalId)
            : null) ||
          (expectedId ? liveActors.find((a) => a.id === expectedId) : null) ||
          null;
        const by =
          step.boxPos === 'top'
            ? mv.y + 12
            : step.boxPos === 'middle'
              ? mv.y + 108
              : step.boxPos === 'bottom'
                ? mv.y + 204
                : !speakingActor
                  ? mv.y + 204
                  : (speakingActor.y ?? 160) < 155
                    ? mv.y + 204
                    : mv.y + 12;
        renderer.drawKoeiPopup(bx, by, bw, bh);
        const face = step.generalId !== null && step.generalId !== undefined ? this.getFace(this.generals[step.generalId]?.faceId) : null;
        const textX = face ? bx + 88 : bx + 18;
        if (face) {
          ctx.drawImage(face, 0, 0, face.width, face.height, bx + 12, by + 12, 64, 80);
        }
        if (step.speakerName) {
          renderer.drawText(step.speakerName, textX, by + 14, UI_COLORS.TEXT_YELLOW, 14);
        }
        const textMaxW = bx + bw - textX - 16;
        renderer.drawWrappedText(step.lines.join('\n'), textX, by + 36, textMaxW, 20, UI_COLORS.TEXT_WHITE, 14, 3);
      } else if (step.type === 'worldmap_cut') {
        const pts = step.waypoints || [LUOYANG_PT, LUOYANG_PT];
        // Constant-speed tile-by-tile marching along MMAP.R3 road (distance-based, like original)
        let totalLen = 0;
        const segLens = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
          segLens.push(l);
          totalLen += l;
        }
        let remain = this.mapCutProgress * totalLen;
        let segIdx = 0;
        while (segIdx < segLens.length - 1 && remain > segLens[segIdx]) {
          remain -= segLens[segIdx];
          segIdx += 1;
        }
        const segT = segLens[segIdx] > 0 ? Math.min(1, remain / segLens[segIdx]) : 0;
        const pA = pts[segIdx];
        const pB = pts[Math.min(pts.length - 1, segIdx + 1)];
        const posX = pA.x + (pB.x - pA.x) * segT;
        const posY = pA.y + (pB.y - pA.y) * segT;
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
          const bw = mv.w - 72;
          const bh = 96;
          // Move worldmap dialogue box to TOP or BOTTOM so it never covers the marching army!
          const unitRelY = uy - mv.y;
          const by = unitRelY < 140 ? mv.y + 214 : mv.y + 12;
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

      // Exact centered sidebar values inside frame_camp_hd.png blue boxes (matches camp.js!)
      renderer.drawCenteredText('0', 591, 138, UI_COLORS.TEXT_YELLOW, 11);
      renderer.drawCenteredText('1', 600, 162, UI_COLORS.TEXT_WHITE, 11);
      if (step.location) {
        renderer.drawCenteredText(step.location, 592, 201, '#ffffff', 12);
      }
      renderer.drawText(step.footer || '序章　群雄起兵討伐董卓', 24, 360, UI_COLORS.TEXT_WHITE, 13);
      return;
    }

    // === Mode 5: Authentic 1995 REKO3 Ending Staff Credits Roll + Campaign Summary ===
    if (this.mode === 'ENDING_CREDITS') {
      this.creditsScrollY = (this.creditsScrollY || 0) + 0.45;
      ctx.fillStyle = '#08070d';
      ctx.fillRect(0, 0, 640, 400);
      ctx.strokeStyle = '#c8a454';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 12, 612, 376);

      // Left Panel: Full 61-Stage Campaign Battle Record Summary
      const sum = this.endingSummary || {};
      renderer.drawKoeiPopup(24, 26, 234, 348);
      renderer.drawText('── 通關總戰績 ──', 72, 38, UI_COLORS.TEXT_YELLOW, 14);
      renderer.drawText(`結局：${sum.endingTitle || '漢室中興'}`, 36, 66, '#ffd870', 12);
      renderer.drawText(`完成戰役：${sum.stagesCleared || 61} ／ 61 關`, 36, 88, '#ffffff', 12);
      renderer.drawText(`我軍總武將：${sum.rosterCount || '—'} 名`, 36, 110, '#ffffff', 12);
      renderer.drawText(`結餘軍資金：${sum.gold ?? 0} 金`, 36, 132, '#88ffaa', 12);
      renderer.drawText('── 功臣精銳 TOP 5 ──', 64, 162, UI_COLORS.TEXT_CYAN, 13);
      const tops = sum.topGenerals || [];
      if (tops.length > 0) {
        tops.slice(0, 5).forEach((g, idx) => {
          const ry = 188 + idx * 30;
          renderer.drawText(`${idx + 1}. ${g.name}`, 36, ry, idx === 0 ? '#ffd870' : '#ffffff', 13);
          renderer.drawText(`${g.className}  Lv.${g.level}`, 116, ry + 1, '#aaddff', 11);
        });
      } else {
        renderer.drawText('劉備・關羽・張飛・趙雲・諸葛亮', 36, 194, '#ffffff', 12);
      }
      renderer.drawText('點擊任意處返回主選單', 62, 346, '#ffd870', 11);

      // Right Panel: Scrolling Staff Credits Roll
      ctx.save();
      ctx.beginPath();
      ctx.rect(268, 26, 348, 348);
      ctx.clip();
      const creditLines = [
        { text: '三國志英傑傳', size: 20, col: '#ffd870' },
        { text: 'ROMANCE OF THE THREE KINGDOMS', size: 11, col: '#b8a878' },
        { text: 'LEGEND OF LIU BEI', size: 11, col: '#b8a878' },
        { text: '', size: 14, col: '#ffffff' },
        { text: '── 原作致敬 (1995 DOS) ──', size: 13, col: '#88ddff' },
        { text: 'Original Game: KOEI Co., Ltd.', size: 12, col: '#ffffff' },
        { text: 'Original Release: 1995', size: 12, col: '#ffffff' },
        { text: '全 41 檔 .R3 原檔規格解析還原', size: 12, col: '#d8e8ff' },
        { text: 'MAIN.EXE 傷害・命中・經驗・士氣公式 100% 對齊', size: 11, col: '#d8e8ff' },
        { text: '', size: 14, col: '#ffffff' },
        { text: '── 4K HD-2D 重製版製作 ──', size: 13, col: '#88ddff' },
        { text: '全戰場 61 關地圖與劇情事件還原', size: 12, col: '#ffffff' },
        { text: '4K HD-2D 戰場兵種・地形・城鎮・過場 CG 重繪', size: 12, col: '#ffffff' },
        { text: 'WebAudio 經典原版 BGM & SFX 引擎', size: 12, col: '#ffffff' },
        { text: '', size: 14, col: '#ffffff' },
        { text: '── 歷史名將 ──', size: 13, col: '#88ddff' },
        { text: '劉備 玄德　　關羽 雲長　　張飛 翼德', size: 12, col: '#ffffff' },
        { text: '諸葛亮 孔明　龐統 士元　　趙雲 子龍', size: 12, col: '#ffffff' },
        { text: '黃忠 漢升　　馬超 孟起　　魏延 文長', size: 12, col: '#ffffff' },
        { text: '法正 孝直　　姜維 伯約　　嚴顏 巴郡', size: 12, col: '#ffffff' },
        { text: '', size: 18, col: '#ffffff' },
        { text: '── FIN ──', size: 18, col: '#ffd870' },
        { text: '感謝遊玩《三國志英傑傳》4K HD-2D 重製版！', size: 12, col: '#88ffaa' },
      ];
      const totalH = creditLines.length * 26 + 340;
      const offsetY = 368 - (this.creditsScrollY % totalH);
      creditLines.forEach((line, idx) => {
        if (!line.text) return;
        const ly = offsetY + idx * 26;
        if (ly > 0 && ly < 390) {
          renderer.drawCenteredText(line.text, 442, ly, line.col, line.size);
        }
      });
      ctx.restore();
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
        this.mode === 'ENDING'
          ? (this.slideIdx + 1 >= slides.length ? '▼ 點擊觀看通關戰績與名單' : `▼ 點擊繼續 (${this.slideIdx + 1}/${slides.length})`)
          : `▼ 點擊繼續 (${this.slideIdx + 1}/${slides.length})`,
        452,
        294,
        '#ffd870',
        11
      );
    }
  }
}
