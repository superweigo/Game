/**
 * DFORCE Web Remake - Spec & Asset Data Loader (100% Original Parity)
 * Supports Style C HD overrides, ACK/MAGIC RLE animations, FACEBG/FG layers,
 * TALK.BLK dialogues, NAME.TAB Bopomofo input, and BIGMAP world data.
 */

const OCR_FIXES = [
  [/申「/g, "「"],
  [/〃/g, "。"],
  [/閡/g, "開"],
  [/瑣/g, "項"],
  [/劊/g, "劍"],
  [/頤/g, "頭"],
  [/價/g, "僧"],
  [/溝布/g, "瀑布"],
  [/小蛆/g, "小組"],
  [/闢閉/g, "關閉"],
  [/機闢/g, "機關"],
  [/幔速/g, "慢速"],
  [/請閨/g, "請問"],
  [/砸/g, "砲"],
  [/髑手/g, "觸手"],
  [/旦斧/g, "巨斧"],
  [/旦魔/g, "巨魔"],
  [/賽在/g, "實在"],
  [/也誅/g, "也許"],
  [/堅胰/g, "堅硬"],
  [/頡手/g, "順手"],
  [/用它埋/g, "用它來"],
  [/椅良/g, "精良"],
  [/羶製/g, "仿製"],
  [/再吹/g, "再次"],
  [/糈/g, "稱"],
  [/貰/g, "頁"],
];

export function cleanText(str, heroName = "主角") {
  if (!str) return "";
  let s = str;
  for (const [re, rep] of OCR_FIXES) {
    s = s.replace(re, rep);
  }
  s = s.replace(/<CTRL_0>/g, heroName);
  s = s.replace(/<CTRL_\d+>/g, "");
  return s;
}

export class DataLoader {
  constructor() {
    this.specs = {};
    this.hdManifest = {};
    this.assetsManifest = {};
    this.imageCache = new Map();
  }

  async init(onProgress = () => {}) {
    onProgress("載入原版遊戲規格資料...");
    const [
      characters,
      stages,
      maps,
      rules,
      worldMap,
      sysStrings,
      dialogues,
      nameInput,
      assetsManifest,
      hdManifest,
    ] = await Promise.all([
      this.fetchJSON("spec/gameplay/characters.json"),
      this.fetchJSON("spec/gameplay/stages.json"),
      this.fetchJSON("spec/gameplay/maps.json"),
      this.fetchJSON("spec/gameplay/rules.json"),
      this.fetchJSON("spec/gameplay/world_map.json"),
      this.fetchJSON("spec/text/sys_strings.json"),
      this.fetchJSON("spec/text/dialogues.json"),
      this.fetchJSON("spec/text/name_input.json"),
      this.fetchJSON("assets/assets_manifest.json"),
      this.fetchJSON("assets_hd/hd_manifest.json").catch(() => ({})),
    ]);

    this.specs = {
      characters,
      stages,
      maps,
      rules,
      worldMap,
      sysStrings,
      dialogues,
      nameInput,
    };
    this.assetsManifest = assetsManifest;
    this.hdManifest = hdManifest;

    // Clean item & spell names in-place for crisp UI
    rules.items.forEach((it) => {
      it.name = cleanText(it.name);
    });
    rules.spells.forEach((sp) => {
      sp.name = cleanText(sp.name);
    });
    characters.characters.forEach((ch) => {
      ch.name = cleanText(ch.name);
      ch.class_name = cleanText(ch.class_name);
      ch.inventory.forEach((it) => {
        it.item_name = cleanText(it.item_name);
      });
      ch.spells.forEach((sp) => {
        sp.spell_name = cleanText(sp.spell_name);
      });
    });
    stages.stages.forEach((st) => {
      if (st.title) st.title = cleanText(st.title);
      st.enemy_roster.forEach((r) => {
        r.name = cleanText(r.name);
      });
      st.units.forEach((u) => {
        if (u.resolved_name) u.resolved_name = cleanText(u.resolved_name);
        if (u.drop_item_name) u.drop_item_name = cleanText(u.drop_item_name);
      });
    });

    this.itemById = new Map(rules.items.map((it) => [it.item_id, it]));
    this.spellById = new Map(rules.spells.map((sp) => [sp.spell_id, sp]));
    this.charById = new Map(characters.characters.map((ch) => [ch.id, ch]));
    this.dialogueById = new Map(dialogues.dialogues.map((d) => [d.id, d]));

    onProgress("載入精靈表、圖示與標題畫面...");
    await Promise.all([
      this.loadImage("images/sheets/chr.png"),
      this.loadImage("images/sheets/icon.png"),
      this.loadImage("images/sheets/staut.png"),
      this.loadImage("images/pcx360/pcx360_00.png"),
    ]);
  }

  async fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
    return res.json();
  }

  resolveImageUrl(relPath) {
    if (this.hdManifest && this.hdManifest[relPath]) {
      return { url: this.hdManifest[relPath], isHD: true };
    }
    return { url: `assets/${relPath}`, isHD: false };
  }

  loadImage(relPath) {
    if (this.imageCache.has(relPath)) return this.imageCache.get(relPath);
    const { url, isHD } = this.resolveImageUrl(relPath);
    const promise = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ img, isHD, url });
      img.onerror = () => {
        if (isHD) {
          const fallback = new Image();
          fallback.onload = () => resolve({ img: fallback, isHD: false, url: `assets/${relPath}` });
          fallback.onerror = () => resolve(null);
          fallback.src = `assets/${relPath}`;
        } else {
          resolve(null);
        }
      };
      img.src = url;
    });
    this.imageCache.set(relPath, promise);
    return promise;
  }

  getPortraitRelPath(charId) {
    const id = Math.max(0, charId || 1);
    if (id < 64) return `images/face1/face1_${String(id).padStart(2, "0")}.png`;
    return `images/face2/face2_${String(Math.min(63, id - 64)).padStart(2, "0")}.png`;
  }

  getFaceBgRelPath(charId) {
    const id = Math.max(0, Math.min(99, charId || 0));
    if (id < 64) return `images/facebg1/facebg1_${String(id).padStart(2, "0")}.png`;
    return `images/facebg2/facebg2_${String(Math.min(35, id - 64)).padStart(2, "0")}.png`;
  }

  getBattleBgRelPath(bmapId) {
    const id = Math.max(1, Math.min(99, bmapId || 1));
    if (id < 64) return `images/bmap1/bmap1_${String(id).padStart(2, "0")}.png`;
    return `images/bmap2/bmap2_${String(id - 64).padStart(2, "0")}.png`;
  }

  getFgRelPath(fgId) {
    const id = Math.max(0, Math.min(121, fgId || 0));
    if (id < 64) return `images/fg0/fg0_${String(id).padStart(2, "0")}.png`;
    return `images/fg1/fg1_${String(id - 64).padStart(2, "0")}.png`;
  }

  getTownBgRelPath(bgId) {
    const id = Math.max(0, Math.min(31, bgId || 0));
    return `images/bg/bg_${String(id).padStart(2, "0")}.png`;
  }

  getMapTilesetRelPath(mapId) {
    const id = Math.max(0, Math.min(30, mapId || 0));
    return `images/map/map_${String(id).padStart(2, "0")}.png`;
  }

  /**
   * Look up ACK1/ACK2 battle attack animation frames for charId (0..90).
   */
  getAckAnimation(charId) {
    const id = Math.max(0, Math.min(90, charId || 1));
    const bank = id < 64 ? "ACK1.LZS" : "ACK2.LZS";
    const slot = id < 64 ? id : id - 64;
    const list = this.assetsManifest.images[bank] || [];
    return list.find((a) => a.slot === slot) || list[0] || null;
  }

  /**
   * Look up MAGIC1/MAGIC2 spell animation frames for spellId (1..18).
   */
  getMagicAnimation(spellId) {
    const slot = Math.max(0, Math.min(37, (spellId || 1) - 1));
    const list = this.assetsManifest.images["MAGIC1.LZS"] || [];
    return list.find((a) => a.slot === slot) || list[0] || null;
  }

  getDialogueText(id, heroName = "主角") {
    const d = this.dialogueById.get(id);
    if (!d) return "";
    return cleanText(d.text, heroName);
  }

  getItemDescription(itemId, heroName = "主角") {
    // Original TALK.BLK stores item descriptions at id = 10 + itemId
    return this.getDialogueText(10 + itemId, heroName) || "無詳細說明。";
  }
}
