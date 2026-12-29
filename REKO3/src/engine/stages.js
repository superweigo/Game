import {
  STAGE_1_INTRO_SCRIPT,
  STAGE_2_INTRO_SCRIPT,
  DUEL_GUANYU_HUAXIONG_SCRIPT,
  DUEL_ZHANGFEI_LUBU_SCRIPT,
} from './events.js';

/**
 * Campaign stage definitions (Chapter 0: Sishui Pass & Hulao Pass).
 */
export const STAGES = [
  {
    id: 0,
    mapIndex: 0,
    tileset: 'set2',
    title: '汜水關之戰',
    campName: '陳留',
    maxTurns: 30,
    startCam: { x: 340, y: 140 },
    objectiveTile: null,
    objectiveText: '一、擊破華雄．',
    hiddenTreasures: [
      // 100% 原版 SNR0D.R3 Scene 5 0x0306 精確隱藏寶物座標與獎勵!
      { hx: 6, hy: 7, gold: 100, msg: '在鹿砦發現隱藏軍資黃金 100！' },
      { hx: 12, hy: 6, itemId: 'bean', msg: '在兵營發現隱藏寶物「豆」！' },
    ],
    introScript: STAGE_1_INTRO_SCRIPT,
    duel: {
      attackerGeneralId: 1, // 關羽
      defenderGeneralId: 5, // 華雄
      leftName: '關羽',
      rightName: '華雄',
      script: DUEL_GUANYU_HUAXIONG_SCRIPT,
    },
    units: [
      // Player (100% 原版 SNR0D.R3 +0x178 精確格線座標與等級 1!)
      { generalId: 0, faction: 'player', classKey: 'light_infantry', level: 1, hx: 22, hy: 9, isLeader: true },
      { generalId: 1, faction: 'player', classKey: 'light_cavalry', level: 1, hx: 20, hy: 10 },
      { generalId: 2, faction: 'player', classKey: 'light_cavalry', level: 1, hx: 20, hy: 9 },
      // Optional Allies (100% 原版 SNR0D.R3 + BAKDATA.R3: 公孫瓚 Lv.4、陶謙 Lv.4!)
      { generalId: 12, faction: 'ally', classKey: 'light_cavalry', level: 4, hx: 16, hy: 7, optionalFlag: 'gongsunJoinedSishui' }, // 公孫瓚
      { generalId: 15, faction: 'ally', classKey: 'light_infantry', level: 4, hx: 16, hy: 6, optionalFlag: 'taoqianJoinedSishui' }, // 陶謙
      // Enemies (100% 原版 SNR0D.R3 第一關 汜水關之戰: 華雄 hold、關內三將 passive、前鋒三步兵 charge!)
      { generalId: 5, faction: 'enemy', classKey: 'light_cavalry', level: 5, hx: 3, hy: 9, isBoss: true, aiType: 'hold' },  // 華雄
      { generalId: 21, faction: 'enemy', classKey: 'light_infantry', level: 2, hx: 4, hy: 9, aiType: 'passive' },           // 胡軫
      { generalId: 20, faction: 'enemy', classKey: 'archer', level: 2, hx: 5, hy: 10, aiType: 'passive' },                  // 李肅
      { generalId: 27, faction: 'enemy', classKey: 'light_infantry', level: 2, hx: 6, hy: 9, aiType: 'passive' },           // 趙岑
      { generalId: 256, faction: 'enemy', classKey: 'light_infantry', level: 1, hx: 11, hy: 8 },             // 步兵隊
      { generalId: 257, faction: 'enemy', classKey: 'light_infantry', level: 1, hx: 11, hy: 10 },            // 步兵隊
      { generalId: 258, faction: 'enemy', classKey: 'light_infantry', level: 1, hx: 11, hy: 12 },            // 步兵隊
    ],
  },
  {
    id: 1,
    mapIndex: 1,
    tileset: 'set2',
    title: '虎牢關之戰',
    campName: '汜水關',
    maxTurns: 30,
    startCam: { x: 80, y: 400 },
    objectiveTile: null,
    objectiveText: '一、擊破呂布．',
    victoryGold: 100,
    hiddenTreasures: [
      // 100% 原版 SNR0D.R3 Scene 7 0x0306 精確隱藏寶物座標與獎勵!
      { hx: 13, hy: 10, itemId: 'fire_scroll', msg: '在鹿砦發現隱藏寶物「焦熱書」！' },
      { hx: 14, hy: 11, gold: 100, msg: '在兵營發現隱藏軍資黃金 100！' },
    ],
    introScript: STAGE_2_INTRO_SCRIPT,
    duel: {
      attackerGeneralId: 2, // 張飛
      defenderGeneralId: 4, // 呂布
      leftName: '張飛',
      rightName: '呂布',
      script: DUEL_ZHANGFEI_LUBU_SCRIPT,
    },
    units: [
      // Player (100% 原版 SNR0D.R3 Scene 7 精確開局座標，等級完全承接玩家進度!)
      { generalId: 0, faction: 'player', classKey: 'light_infantry', level: 1, hx: 15, hy: 21, isLeader: true },
      { generalId: 1, faction: 'player', classKey: 'light_cavalry', level: 1, hx: 13, hy: 21 },
      { generalId: 2, faction: 'player', classKey: 'light_cavalry', level: 1, hx: 12, hy: 20 },
      // Optional Allies (公孫瓚 & 陶謙: BAKDATA Lv.4)
      { generalId: 12, faction: 'ally', classKey: 'light_cavalry', level: 4, hx: 14, hy: 18, optionalFlag: 'gongsunJoinedSishui' },
      { generalId: 15, faction: 'ally', classKey: 'light_infantry', level: 4, hx: 13, hy: 18, optionalFlag: 'taoqianJoinedSishui' },
      // Enemies (100% 原版 SNR0D.R3 第二關 虎牢關之戰 精確座標與等級; 呂布 AI=0x02 死守關口!)
      { generalId: 4, faction: 'enemy', classKey: 'light_cavalry', level: 6, hx: 6, hy: 5, isBoss: true, aiType: 'hold' }, // 呂布
      { generalId: 79, faction: 'enemy', classKey: 'light_infantry', level: 3, hx: 3, hy: 7 },              // 張遼
      { generalId: 80, faction: 'enemy', classKey: 'light_cavalry', level: 3, hx: 6, hy: 8 },               // 侯成
      { generalId: 74, faction: 'enemy', classKey: 'archer', level: 3, hx: 10, hy: 8 },                     // 宋憲
      { generalId: 73, faction: 'enemy', classKey: 'light_infantry', level: 2, hx: 10, hy: 11 },            // 魏續
      { generalId: 274, faction: 'enemy', classKey: 'archer', level: 1, hx: 8, hy: 8 },                     // 弓兵隊
      { generalId: 275, faction: 'enemy', classKey: 'archer', level: 1, hx: 5, hy: 11 },                    // 弓兵隊
    ],
  },
];
