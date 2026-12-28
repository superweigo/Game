/**
 * DFORCE Web Remake - Canvas 2D Battle Cutscene Animator (100% Parity)
 * Plays authentic BMAP + FG + ACK1/ACK2 attacker & counterattack frames +
 * MAGIC1/MAGIC2 spell frames + live HP bars using DFORCE.ORI frame delays.
 */

export class BattleAnimator {
  constructor(canvas, loader) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.loader = loader;
    this.speedMultiplier = 1.0; // 1.0 = normal, 0.4 = fast, 0 = off
  }

  _drawHpHud(ctx, W, leftUnit, leftHp, rightUnit, rightHp) {
    const drawBox = (x, unit, hpVal, isAlly) => {
      ctx.fillStyle = "rgba(8, 12, 22, 0.82)";
      ctx.fillRect(x, 4, 136, 22);
      ctx.strokeStyle = "#c8a253";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, 4.5, 135, 21);

      ctx.font = "bold 9px 'Microsoft JhengHei', sans-serif";
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "left";
      ctx.fillText(`${unit.name} Lv.${unit.level}`, x + 4, 14);
      ctx.textAlign = "right";
      ctx.fillText(`${hpVal}/${unit.hpMax}`, x + 132, 14);

      const ratio = Math.max(0, Math.min(1, hpVal / Math.max(1, unit.hpMax)));
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(x + 4, 18, 128, 5);
      ctx.fillStyle = isAlly ? (ratio > 0.35 ? "#4ade80" : "#facc15") : "#f87171";
      ctx.fillRect(x + 4, 18, Math.round(128 * ratio), 5);
    };
    drawBox(6, leftUnit, leftHp, leftUnit.faction === "ally");
    drawBox(W - 142, rightUnit, rightHp, rightUnit.faction === "ally");
  }

  async _playSwing(bgRes, fgRes, actor, target, actorFrames, targetIdle, delays, hitEvent, hpState, actorOnRight) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const total = Math.max(1, actorFrames.length);
    const impactFrame = Math.floor(total / 2);

    for (let i = 0; i < total; i++) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      if (fgRes) ctx.drawImage(fgRes.img, 0, H - 48, 160, 48);

      if (i === impactFrame && hitEvent && !hitEvent.miss) {
        if (actorOnRight) hpState.left = Math.max(0, hpState.left - hitEvent.damage);
        else hpState.right = Math.max(0, hpState.right - hitEvent.damage);
      }

      if (targetIdle && targetIdle.res) {
        const dx = actorOnRight ? 52 : W - 52 - targetIdle.w;
        const dy = Math.min(H - targetIdle.h - 6, Math.max(28, targetIdle.y));
        const shake = i >= impactFrame && hitEvent && !hitEvent.miss ? (i % 2 === 0 ? -4 : 4) : 0;
        ctx.drawImage(targetIdle.res.img, dx + shake, dy, targetIdle.w, targetIdle.h);
      }

      const af = actorFrames[i];
      if (af && af.res) {
        ctx.save();
        const ax = Math.min(W - af.w - 4, Math.max(8, af.x));
        const ay = Math.min(H - af.h - 4, Math.max(24, af.y));
        if (actorOnRight) {
          ctx.drawImage(af.res.img, ax, ay, af.w, af.h);
        } else {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(af.res.img, ax, ay, af.w, af.h);
        }
        ctx.restore();
      }

      if (i === impactFrame && hitEvent && !hitEvent.miss) {
        ctx.fillStyle = hitEvent.crit ? "rgba(255, 230, 80, 0.45)" : "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(0, 0, W, H);
      }

      const leftU = actorOnRight ? target : actor;
      const rightU = actorOnRight ? actor : target;
      this._drawHpHud(ctx, W, leftU, hpState.left, rightU, hpState.right);

      const tickDelay = Math.max(12, Math.round(Math.max(2, delays[i] || 3) * 42 * this.speedMultiplier));
      await new Promise((r) => setTimeout(r, tickDelay));
    }
  }

  async playPhysical(attacker, defender, bgId, events) {
    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const fgRes = await this.loader.loadImage(this.loader.getFgRelPath(bgId % 64));
    const ackAtt = this.loader.getAckAnimation(attacker.charId);
    const ackDef = this.loader.getAckAnimation(defender.charId);

    const attFrames = ackAtt
      ? await Promise.all(ackAtt.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];
    const defFrames = ackDef
      ? await Promise.all(ackDef.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];

    const hit1 = events.find((e) => e.type === "attack");
    const hit2 = events.find((e) => e.type === "counter");
    const attOnRight = attacker.faction === "ally";

    // Reconstruct pre-hit HP values for smooth HP bar drain
    const attPreHp = attacker.hp + (hit2 && !hit2.miss ? hit2.damage : 0);
    const defPreHp = defender.hp + (hit1 && !hit1.miss ? hit1.damage : 0);
    const hpState = {
      left: attOnRight ? defPreHp : attPreHp,
      right: attOnRight ? attPreHp : defPreHp,
    };

    const attDelays = this.loader.specs.rules.animation_frame_delays.entries[attacker.charId] || [];
    await this._playSwing(bgRes, fgRes, attacker, defender, attFrames, defFrames[0] || null, attDelays, hit1, hpState, attOnRight);

    // Animate defender counterattack if it happened!
    if (hit2) {
      const defDelays = this.loader.specs.rules.animation_frame_delays.entries[defender.charId] || [];
      await this._playSwing(bgRes, fgRes, defender, attacker, defFrames, attFrames[0] || null, defDelays, hit2, hpState, !attOnRight);
    }
  }

  async playMagic(caster, target, bgId, spellId, level = 1) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const magAnim = this.loader.getMagicAnimation(spellId, level);
    const frames = magAnim
      ? await Promise.all(magAnim.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];

    for (let i = 0; i < Math.max(1, frames.length); i++) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      const mf = frames[i];
      if (mf && mf.res) ctx.drawImage(mf.res.img, mf.x, mf.y, mf.w, mf.h);
      await new Promise((r) => setTimeout(r, Math.max(16, Math.round(80 * this.speedMultiplier))));
    }
  }
}
