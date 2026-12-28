/**
 * DFORCE Web Remake - Original DOS Deluxe Paint (.dfmov) Cutscene Movie Player
 * Decodes and plays OPEN.LZS, DIE.LZS, END.LZS, END1.LZS at native 320x200 pixel-perfect.
 */

export class MoviePlayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.cancelled = false;
  }

  stop() {
    this.cancelled = true;
  }

  async play(url, fps = 12) {
    this.cancelled = false;
    const res = await fetch(url);
    if (!res.ok) return;
    const buf = new Uint8Array(await res.arrayBuffer());
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

    // Header: "DFMV" (4B) + w(u16) + h(u16) + frameCount(u16) + pal(768B)
    const w = dv.getUint16(4, true);
    const h = dv.getUint16(6, true);
    const frameCount = dv.getUint16(8, true);
    const pal = buf.subarray(10, 778);

    const frameSizes = new Uint16Array(frameCount);
    let off = 778;
    for (let i = 0; i < frameCount; i++) {
      frameSizes[i] = dv.getUint16(off, true);
      off += 2;
    }

    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const imgData = ctx.createImageData(w, h);
    const rgba = imgData.data;
    const fb = new Uint8Array(w * h); // 8-bit indexed framebuffer

    const frameDelayMs = Math.max(40, Math.round(1000 / fps));

    for (let f = 0; f < frameCount; f++) {
      if (this.cancelled) break;
      const sz = frameSizes[f];
      this._applyDeltaFrame(buf, off, sz, fb);
      off += sz;

      // Blit indexed framebuffer -> RGBA via movie's own VGA palette
      for (let p = 0, q = 0; p < fb.length; p++, q += 4) {
        const ci = fb[p] * 3;
        rgba[q] = pal[ci];
        rgba[q + 1] = pal[ci + 1];
        rgba[q + 2] = pal[ci + 2];
        rgba[q + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      await new Promise((r) => setTimeout(r, frameDelayMs));
    }
  }

  _applyDeltaFrame(buf, start, len, fb) {
    let i = start + 4; // skip 4-byte 0x0042 header
    const end = start + len;
    let pos = 0;
    const fbLen = fb.length;

    while (i < end && pos < fbLen) {
      const b = buf[i++];
      if (b === 0) {
        const cnt = buf[i++];
        const val = buf[i++];
        const lim = Math.min(fbLen, pos + cnt);
        while (pos < lim) fb[pos++] = val;
      } else if (b < 0x80) {
        const lim = Math.min(fbLen, pos + b);
        while (pos < lim && i < end) fb[pos++] = buf[i++];
      } else if (b === 0x80) {
        const w = buf[i] | (buf[i + 1] << 8);
        i += 2;
        if (w === 0) break;
        if (w >= 0xc000) {
          const cnt = w & 0x3fff;
          const val = buf[i++];
          const lim = Math.min(fbLen, pos + cnt);
          while (pos < lim) fb[pos++] = val;
        } else if (w >= 0x8000) {
          const cnt = w & 0x3fff;
          const lim = Math.min(fbLen, pos + cnt);
          while (pos < lim && i < end) fb[pos++] = buf[i++];
        } else {
          pos += w;
        }
      } else {
        pos += b - 0x80;
      }
    }
  }
}
