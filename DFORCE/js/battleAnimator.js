/**
 * DFORCE Web Remake - Canvas 2D Battle Cutscene Animator
 * Plays authentic BMAP + FG + ACK1/ACK2 attack frames + MAGIC1/MAGIC2 spell frames
 * using exact (x, y, w, h) coordinates and DFORCE.ORI animation_frame_delays.
 */

export class BattleAnimator {
  constructor(canvas, loader) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.loader = loader;
  }

  async playPhysical(attacker, defender, bgId, events) {
    const ctx = this.ctx;
    const W = this.canvas.width; // 360
    const H = this.canvas.height; // 144

    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const fgRes = await this.loader.loadImage(this.loader.getFgRelPath(bgId % 64));
    const ackAnim = this.loader.getAckAnimation(attacker.charId);
    const defAnim = this.loader.getAckAnimation(defender.charId);

    const attFrames = ackAnim
      ? await Promise.all(ackAnim.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];
    const defIdle = defAnim && defAnim.frames[0]
      ? await this.loader.loadImage(defAnim.frames[0].path).then((r) => ({ ...defAnim.frames[0], res: r }))
      : null;

    const delays = this.loader.specs.rules.animation_frame_delays.entries[attacker.charId] || [];
    const totalFrames = Math.max(1, attFrames.length);
    const hit1 = events.find((e) => e.type === "attack");

    for (let i = 0; i < totalFrames; i++) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      if (fgRes) ctx.drawImage(fgRes.img, 0, H - 48, 160, 48);

      // Draw defender idle on left/right depending on faction
      const attOnRight = attacker.faction === "ally";
      if (defIdle && defIdle.res) {
        const dx = attOnRight ? 52 : W - 52 - defIdle.w;
        const dy = Math.min(H - defIdle.h - 6, Math.max(8, defIdle.y));
        const shake = i >= Math.floor(totalFrames / 2) && hit1 && !hit1.miss ? (i % 2 === 0 ? -4 : 4) : 0;
        ctx.drawImage(defIdle.res.img, dx + shake, dy, defIdle.w, defIdle.h);
      }

      // Draw attacker animation frame
      const af = attFrames[i];
      if (af && af.res) {
        ctx.save();
        if (attOnRight) {
          ctx.drawImage(af.res.img, Math.min(W - af.w - 4, Math.max(8, af.x)), Math.min(H - af.h - 4, Math.max(4, af.y)), af.w, af.h);
        } else {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(af.res.img, Math.min(W - af.w - 4, Math.max(8, af.x)), Math.min(H - af.h - 4, Math.max(4, af.y)), af.w, af.h);
        }
        ctx.restore();
      }

      // Flash impact on hit frame
      if (i === Math.floor(totalFrames / 2) && hit1 && !hit1.miss) {
        ctx.fillStyle = hit1.crit ? "rgba(255, 230, 80, 0.45)" : "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(0, 0, W, H);
      }

      const tickDelay = Math.max(2, delays[i] || 3) * 45;
      await new Promise((r) => setTimeout(r, tickDelay));
    }
  }

  async playMagic(caster, target, bgId, spellId) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const magAnim = this.loader.getMagicAnimation(spellId);
    const frames = magAnim
      ? await Promise.all(magAnim.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];

    for (let i = 0; i < Math.max(1, frames.length); i++) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      const mf = frames[i];
      if (mf && mf.res) {
        ctx.drawImage(mf.res.img, mf.x, mf.y, mf.w, mf.h);
      }
      await new Promise((r) => setTimeout(r, 85));
    }
  }
}
