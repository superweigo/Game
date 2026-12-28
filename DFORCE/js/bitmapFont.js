/**
 * DFORCE Web Remake - Authentic 16x15 Original FONT1616.BLK Bitmap Font Renderer
 * Renders exact 1-bit 16x15 glyphs from DATA/FONT1616.BLK (30 bytes per glyph) onto Canvas 2D.
 */

export class BitmapFontRenderer {
  constructor() {
    this.buf = null;
    this.enabled = false; // toggled via 系統設定 -> 字型樣式
    this.charToGlyph = new Map();
  }

  get ready() {
    return !!this.buf;
  }

  async init() {
    try {
      const res = await fetch("assets/fonts/font1616.bin");
      if (res.ok) this.buf = new Uint8Array(await res.arrayBuffer());
    } catch {}
  }

  /**
   * Build a char -> FONT1616 glyph_id lookup from TALK.BLK dialogues so arbitrary UI text can render in 1-bit glyphs.
   */
  buildCharMap(dialogues = []) {
    this.charToGlyph.clear();
    for (const d of dialogues) {
      if (!d || !d.text || !Array.isArray(d.glyph_ids)) continue;
      const clean = d.text.replace(/<CTRL_\d+>/g, "");
      const gids = d.glyph_ids.filter((g) => g < 0x8000);
      if (clean.length === gids.length) {
        for (let i = 0; i < clean.length; i++) {
          if (!this.charToGlyph.has(clean[i])) this.charToGlyph.set(clean[i], gids[i]);
        }
      }
    }
  }

  /**
   * Draw an array of original FONT1616 glyph IDs onto a canvas with authentic 1px drop shadow.
   */
  drawGlyphIds(canvas, glyphIds, opts = {}) {
    if (!this.buf || !canvas) return;
    const color = typeof opts === "string" ? opts : (opts.color || "#ffffff");
    const shadow = typeof opts === "object" && opts.shadow ? opts.shadow : "#0a2a24";
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let cx = 4;
    let cy = 4;
    for (const g of glyphIds) {
      if (g >= 0x8000 || g * 30 + 30 > this.buf.length) continue;
      if (cx + 16 > canvas.width - 4) {
        cx = 4;
        cy += 18;
        if (cy + 15 > canvas.height) break;
      }
      const base = g * 30;
      for (let r = 0; r < 15; r++) {
        const w = (this.buf[base + r * 2] << 8) | this.buf[base + r * 2 + 1];
        if (w === 0) continue;
        for (let c = 0; c < 16; c++) {
          if (w & (0x8000 >> c)) {
            ctx.fillStyle = shadow;
            ctx.fillRect(cx + c + 1, cy + r + 1, 1, 1);
            ctx.fillStyle = color;
            ctx.fillRect(cx + c, cy + r, 1, 1);
          }
        }
      }
      cx += 16;
    }
  }

  drawText(canvas, text, opts = {}) {
    if (!this.ready || !canvas || !text) return;
    const gids = [];
    for (const ch of text) {
      const g = this.charToGlyph.get(ch);
      if (g != null) gids.push(g);
    }
    if (gids.length) this.drawGlyphIds(canvas, gids, opts);
  }
}
