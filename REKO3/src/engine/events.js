/**
 * Verbatim 1995 REKO3 Chapter 0 dialogues extracted directly from SNR0M.R3 & HEXGRP.R3.
 */
export const CAMP_DIALOGUES = {
  0: [
    { generalId: 1, text: '大哥，董卓部下華雄守在汜水關，我軍隨時可以出征．' },
    { generalId: 2, text: '大哥，快出征吧，準備好的話，跟關羽說一聲．' },
    { generalId: 0, text: '華雄乃勇猛之人，交戰時要注意步、弓、騎三兵種相剋．' },
  ],
  1: [
    { generalId: 1, text: '敵人好像逃到了前面的虎牢關．大哥，該怎麼辦？' },
    { generalId: 2, text: '說什麼呀？現在當然是乘勝追擊了，我去！' },
    { generalId: 0, text: '沒辦法，好！跟上張飛！整備完畢就進軍虎牢關！' },
  ],
  2: [
    { generalId: 0, text: '對董卓來說，汜水關和虎牢關的陷落事關重大．' },
    { generalId: 1, text: '聽說董卓決定挾持獻帝逃離洛陽，我們先在此休整待命．' },
  ],
};

export const STAGE_1_INTRO_SCRIPT = [
  { generalId: 0, text: '敵人在汜水關，火速進軍．' },
  { generalId: null, text: '勝利條件：\n一、擊破華雄．' },
  { generalId: 5, text: '吃一次虧也不長一智，聯軍還來自找麻煩，是誰的部隊？' },
  { generalId: 20, text: '主將好像是個叫劉備的人．' },
  { generalId: 5, text: '劉備？這個名字沒聽說過，為何叫這種無名鼠輩來．看不起我嗎？' },
  { generalId: 20, text: '大概是聯軍沒人了．' },
  { generalId: 5, text: '管他是誰，殺了他祭旗，眾將士，出征迎敵．' },
  { generalId: 2, text: '大哥，我先活動一下身體吧．' },
  { generalId: 1, text: '大哥，這個交給我吧，我一定取華雄首級來見你．' },
];

export const STAGE_2_INTRO_SCRIPT = [
  { generalId: 0, text: '跟上張飛！進軍虎牢關！' },
  { generalId: null, text: '勝利條件：\n一、擊破呂布．' },
  { generalId: 4, text: '什麼？聯軍攻來了，還殺了華雄？好厲害，不過，他們的好運也就到此為止了．' },
  { generalId: 6, text: '呂布將軍，現在讓他們知道一下我軍的厲害．' },
  { generalId: 4, text: '好，全軍出擊！聯軍，好好看看我的厲害．' },
  { generalId: 2, text: '主將何在？不能只讓關羽逞雄風，我也要出風頭．' },
  { generalId: 1, text: '這裡好像是呂布把守，呂布座下赤兔馬，據說日行千里．' },
  { generalId: 2, text: '呂布算什麼？讓他看看我的厲害．' },
];

export const DUEL_GUANYU_HUAXIONG_SCRIPT = [
  { side: 'left', generalId: 1, text: '對面的可是華雄，我要與你單挑！' },
  { side: 'right', generalId: 5, text: '向我挑戰？好大的膽，通名受死．' },
  { side: 'left', generalId: 1, text: '我乃關羽關雲長，華雄，我關羽決不容你們這些董卓軍胡作非為．' },
  { side: 'right', generalId: 5, text: '哼，還逞威風，不過一看就是無名小卒．還能勝我嗎？' },
  { side: 'left', generalId: 1, text: '敢把我看成無名小卒，送你上西天．' },
  { side: 'left', generalId: 1, text: '接我一刀！', flash: true },
  { side: 'right', generalId: 5, text: '好厲害！' },
  { side: 'left', generalId: 1, text: '華雄！要你的命！', flash: true },
  { side: 'right', generalId: 5, text: '呀！失手了！', defeatRight: true },
  { side: 'left', generalId: 1, text: '先割下華雄首級．' },
  { side: 'system', generalId: 1, text: '關羽的等級上昇了！' },
  { side: 'left', generalId: 2, text: '大哥，關羽好像斬了華雄．' },
  { side: 'left', generalId: 0, text: '嗯，我軍勝利了．' },
  { side: 'system', generalId: null, text: '劉備軍打敗華雄軍，占領汜水關．' },
];

export const DUEL_ZHANGFEI_LUBU_SCRIPT = [
  { side: 'left', generalId: 2, text: '對面可是呂布，來與我一決勝負！' },
  { side: 'right', generalId: 4, text: '還有人敢向我挑戰！報上名來！' },
  { side: 'left', generalId: 2, text: '我乃劉備義弟，張飛張翼德是也！呂布！我要取你項上人頭！' },
  { side: 'right', generalId: 4, text: '哈哈！無名小卒，好大膽，我呂布來戰一戰你．來吧！' },
  { side: 'left', generalId: 2, text: '別小看我，你會後悔的．', flash: true },
  { side: 'right', generalId: 4, text: '還真有兩下子．' },
  { side: 'right', generalId: 4, text: '不愧勇夫，不過，躲得過我這一槍嗎？', flash: true },
  { side: 'left', generalId: 2, text: '休得猖狂！', flash: true },
  { side: 'left', generalId: 0, text: '張飛，我們來幫你．' },
  { side: 'left', generalId: 1, text: '呂布，你的剋星來了．' },
  { side: 'right', generalId: 4, text: '幫手來了，沒辦法，撤退．赤兔，全靠你了．', defeatRight: true },
  { side: 'left', generalId: 2, text: '別跑！呂布！站住！' },
  { side: 'left', generalId: 1, text: '不愧是赤兔馬，我們根本追不上．' },
  { side: 'system', generalId: 2, text: '張飛的等級上升了．' },
  { side: 'left', generalId: 0, text: '太好了！我們打敗了呂布．' },
  { side: 'system', generalId: null, text: '呂布軍敗退，劉備軍占領了虎牢關．' },
];

// Authentic retreat lines extracted verbatim from HEXGRP.R3[1] (all 28 player/key generals + enemy bosses)
export const RETREAT_LINES = {
  0: '全軍，撤退！',
  1: '兄長，我對不起您……．',
  2: '大哥，對不起，沒想到會被……．',
  3: '可惡！沒辦法，全軍撤退．',
  4: '幫手來了，沒辦法，撤退．赤兔，全靠你了．',
  5: '糟了，不應是這種結局……．',
  6: '沒想到我的計謀被識破……．',
  8: '現在不得不撤退了……．',
  10: '現在不得不撤退了……．',
  20: '沒想到我的計謀被識破……．',
  21: '糟了，現在只有退兵了．',
  29: '我玷汙了父親大人的名聲……．',
  30: '糟了，不應是這種結局……．',
  43: '我玷汙了父親大人的名聲……．',
  53: '沒有完成使命，是武將的恥辱……．',
  63: '主公，我沒能守住．',
  64: '主公，不能再打下去了，是我的過錯……．',
  81: '現在不得不撤退了……．',
  82: '糟了，現在只有退兵了．',
  111: '沒想到我的計謀被識破……．',
  113: '劉備大人，不能再打下去了，是我的過錯．',
  116: '現在不得不撤退了……．',
  125: '沒有完成主公的期望，請允許我們撤退．',
  126: '即使拿出全部武力，也不能打啊！',
  127: '主公、父親大人，饒了我吧．',
  132: '計謀被識破了，你這個混帳……．',
  154: '關羽將軍，是我的過錯……．',
  169: '我亦老邁無用了，在戰場廝殺不如……．',
  174: '主公，是我的失策……．',
  187: '主公，是我的失策……．',
  189: '我不認輸！再殺一場！',
  202: '最近，揮動大刀不利落了……．',
  203: '我軍……怎麼打了大敗仗……．',
  220: '哎呀，我的武藝也就這些了……．',
  243: '我不服！主公，再給我一次機會！',
  252: '父親大人，我是怕上戰場的……．',
};

/**
 * Authentic mid-battle historical events & story branches for Chapters 1-4.
 * Triggered on specific stageIndex + turn during player phase start.
 */
export const MID_BATTLE_EVENTS = {
  3: {
    turn: 2,
    generalId: 1,
    text: '【清河之戰】\n關羽：「大哥，好像晚了一步，嚴綱被斬，清河北平軍潰敗了．」\n麴義：「那不是劉備軍嗎？我麴義不讓你們去支援公孫瓚！」',
    effect: 'none',
  },
  5: {
    turn: 3,
    generalId: 53,
    text: '【歷史事件・界橋趙雲馳援】\n趙雲：「常山趙子龍奉命前來助陣！公孫將軍、劉玄德公，請讓我助一臂之力！」（趙雲率軍抵達戰場，我軍全體士氣大振！）',
    effect: 'ally_heal',
    reinforcements: [
      { generalId: 53, faction: 'ally', classKey: 'light_cavalry', level: 8 },
    ],
  },
  11: {
    turn: 3,
    generalId: 4,
    text: '【歷史事件・呂布奇襲】\n呂布：「劉備！趁你出征之際，徐州已是我的囊中之物了！」',
    effect: 'none',
  },
  18: {
    turn: 3,
    generalId: 125,
    text: '【歷史事件・官渡伏兵】\n劉備：「敵軍陣形已亂，全軍趁勢突破！」（我軍援軍抵達，全體回復兵力與士氣！）',
    effect: 'ally_heal',
    reinforcements: [
      { generalId: 256, faction: 'ally', classKey: 'light_cavalry', level: 12 },
    ],
  },
  23: {
    turn: 3,
    generalId: 125,
    text: '【歷史事件・火燒博望坡】\n諸葛亮：「敵軍已入伏擊圈！放火！」（熊熊烈火席捲敵陣，全體敵軍兵力大減！）',
    effect: 'enemy_fire',
  },
  27: {
    turn: 3,
    generalId: 2,
    text: '【歷史事件・長坂橋一喝】\n張飛：「燕人張翼德在此！誰敢來決一死戰！」（我軍全體士氣昂揚，曹軍伏兵現身！）',
    effect: 'ally_heal',
    reinforcements: [
      { generalId: 256, faction: 'enemy', classKey: 'light_cavalry', level: 14 },
      { generalId: 257, faction: 'enemy', classKey: 'light_cavalry', level: 14 },
    ],
  },
  28: {
    turn: 2,
    generalId: 125,
    text: '【歷史事件・借東風火攻】\n諸葛亮：「東南風已起，火攻正逢其時！」（天候轉晴，全體敵軍遭火計重創！）',
    effect: 'enemy_fire',
  },
  31: {
    turn: 2,
    generalId: 0,
    text: '【關鍵分支・桂陽智取】\n劉備：「切記以仁義服人，不可濫殺無辜！」（我軍士氣全滿！）',
    effect: 'ally_heal',
  },
  35: {
    turn: 2,
    generalId: 0,
    text: '【關鍵分支・落鳳坡救龐統】\n劉備：「士元切莫輕進落鳳坡！快退回本陣！」\n龐統聽從勸諫避開埋伏，成功保住性命！（歷史分支已記錄）',
    effect: 'save_pangtong',
  },
  40: {
    turn: 3,
    generalId: 169,
    text: '【歷史事件・定軍山奇襲】\n黃忠：「夏侯淵大意失守，隨老夫居高臨下衝殺！」（我軍全體回復兵力與策略值！）',
    effect: 'ally_heal',
  },
  45: {
    turn: 2,
    generalId: 1,
    text: '【關鍵分支・麥城救援關羽】\n劉備與諸葛亮火速派援軍趕到麥城！\n關羽：「多謝大哥與軍師相救，關某定斬敵將！」（援軍抵達戰場，歷史分支已記錄）',
    effect: 'save_guanyu',
    reinforcements: [
      { generalId: 130, faction: 'ally', classKey: 'heavy_cavalry', level: 28 },
    ],
  },
  47: {
    turn: 3,
    generalId: 0,
    text: '【歷史事件・夷陵連營警戒】\n諸葛亮急信傳來：「陸遜善用火攻，切記穩守反擊！」（我軍士氣回穩！）',
    effect: 'ally_heal',
  },
  56: {
    turn: 3,
    generalId: 125,
    text: '【歷史事件・中原對峙司馬懿】\n諸葛亮：「司馬懿老謀深算，諸將務必步步為營！」（我軍全體回復策略值與士氣！）',
    effect: 'ally_heal',
  },
  60: {
    turn: 3,
    generalId: 0,
    text: '【最終決戰・漢室中興】\n劉備：「諸位將士，復興大漢就在今日！全軍奮勇向前！」（全軍士氣全滿！）',
    effect: 'ally_heal',
  },
};

/**
 * Authentic 1995 REKO3 Historical Persuasion (說得 / 勸降) dialogue table.
 * Verified against exact generals.json IDs (fixed 嚴顏=202, 關平=127, 周倉=154, 姜維=243, 張遼=79, 張郃=102 + added Ch.1-Ch.4 generals).
 */
export const HISTORICAL_PERSUASIONS = {
  '0:53': '趙雲：「久聞玄德公仁德布於四海，雲願終身追隨左右！」',
  '0:169': '黃忠：「劉皇叔寬厚仁義，老夫黃漢升願效犬馬之勞！」',
  '0:126': '魏延：「韓玄昏庸無道，延願獻城歸降劉皇叔！」',
  '0:189': '馬超：「孟起久仰仁義之名，今願歸順共討國賊曹操！」',
  '0:203': '馬岱：「既蒙皇叔禮遇孟起兄長，馬岱願率西涼鐵騎效力！」',
  '0:125': '諸葛亮：「亮感明公三顧之恩，願竭股肱之力！」',
  '0:132': '龐統：「既蒙皇叔禮賢下士，統自當竭智盡忠！」',
  '0:187': '法正：「劉璋暗弱不能守土，孝直願獻益州圖策助明公成大業！」',
  '0:199': '吳懿：「劉皇叔仁名播於西川，吳懿願率部眾歸降！」',
  '0:200': '吳蘭：「明公恩威並濟，吳蘭願效死力！」',
  '0:201': '雷銅：「雷銅感佩皇叔大義，願歸順蜀漢！」',
  '2:202': '嚴顏：「張將軍義薄雲天，老夫甘心歸服劉皇叔！」',
  '0:202': '嚴顏：「劉皇叔仁德愛民，老夫願獻巴郡效命！」',
  '1:127': '關平：「孩兒願隨義父征戰沙場，萬死不辭！」',
  '1:154': '周倉：「終於找到關將軍了！周倉願為將軍扛刀效命！」',
  '1:33': '廖化：「廖化仰慕關將軍忠義已久，願隨軍效力！」',
  '125:243': '姜維：「丞相神機妙算，維深感佩服，願歸順蜀漢！」',
  '0:243': '姜維：「明公興復漢室之志令人動容，姜維願盡忠效力！」',
  '125:251': '王平：「丞相用兵如神，王平願率無當飛軍歸順！」',
  '0:253': '李嚴：「見皇叔仁政寬厚，李嚴願率軍歸降共安巴蜀！」',
  '0:190': '孟達：「既承明公不棄，孟達願獻關隘歸順！」',
  '0:195': '張任：「劉皇叔仁義過人，任感念知遇，願息兵歸順！」',
  '0:116': '劉封：「孩兒願為父王衝鋒陷陣！」',
  '1:79': '張遼：「關兄忠義雙全，今日既見玄德公之仁，遼願助一臂之力！」',
  '0:102': '張郃：「明公禮賢下士，郃願棄暗投明，歸順仁義之師！」',
  '1:78': '徐晃：「關兄大義參天，晃敬佩不已，願暫棄干戈歸順！」',
};

/**
 * Authentic 1995 REKO3 Story Retreat-Allowed Battles (撤退不判定 Game Over，保留經驗回營帳).
 */
export const RETREAT_ALLOWED_STAGES = new Set([11, 21, 26, 27, 45, 46, 47]);
