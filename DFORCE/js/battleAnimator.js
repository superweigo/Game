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
    this.aborted = false;
  }

  abort() {
    this.aborted = true;
  }

  _drawHpHud(ctx, W, leftUnit, leftHp, rightUnit, rightHp) {
    const drawBox = (x, unit, hpVal, isAlly) => {
      // Authentic FRAME.BLK emerald-teal + silver-taupe pipe border HUD
      ctx.fillStyle = "rgba(27, 120, 103, 0.92)";
      ctx.fillRect(x, 4, 138, 22);
      ctx.strokeStyle = "#483636";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 4, 138, 22);
      ctx.strokeStyle = "#d8cccc";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, 5, 136, 20);

      ctx.font = "bold 9px PMingLiU, serif";
      ctx.fillStyle = "#fff2a6";
      ctx.textAlign = "left";
      ctx.fillText(`${unit.name} Lv.${unit.level}`, x + 4, 14);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "right";
      ctx.fillText(`${hpVal}/${unit.hpMax}`, x + 134, 14);

      const ratio = Math.max(0, Math.min(1, hpVal / Math.max(1, unit.hpMax)));
      ctx.fillStyle = "#0a2a24";
      ctx.fillRect(x + 4, 18, 130, 5);
      ctx.fillStyle = isAlly ? (ratio > 0.35 ? "#4ade80" : "#facc15") : "#f87171";
      ctx.fillRect(x + 4, 18, Math.round(130 * ratio), 5);
    };
    drawBox(5, leftUnit, leftHp, leftUnit.faction === "ally");
    drawBox(W - 143, rightUnit, rightHp, rightUnit.faction === "ally");
  }

  /**
   * Compute authentic Shining Force / DFORCE battle placement:
   *  - Enemy (front-view, facing RIGHT): stands on LEFT midground (centerX ~ 92, feetY ~ H - 18)
   *  - Ally  (back-view,  facing LEFT):  stands on RIGHT foreground platform (centerX ~ 262, feetY ~ H - 4)
   *  - NEVER horizontally flipped! Both ACK1[0..30] (allies) and ACK1[31..63]/ACK2 (enemies)
   *    are already natively drawn facing each other in this exact perspective.
   */
  _drawCombatant(ctx, frame, baseFrame, onRight, W, H, offsetX = 0, offsetY = 0) {
    if (!frame || !frame.res) return;
    const f0 = baseFrame || frame;
    const maxH = H - 26;
    const fitScale = f0.h > maxH ? maxH / f0.h : 1;

    const drawW = Math.round(frame.w * fitScale);
    const drawH = Math.round(frame.h * fitScale);
    const baseW = Math.round(f0.w * fitScale);
    const baseH = Math.round(f0.h * fitScale);

    // Preserve authentic frame-to-frame animation delta relative to idle frame 0
    const relDx = Math.round((frame.x - f0.x) * fitScale);
    const relDy = Math.round((frame.y - f0.y) * fitScale);

    const anchorCenterX = onRight ? Math.round(W * 0.73) : Math.round(W * 0.26);
    const anchorFeetY = onRight ? H - 4 : H - 18;

    let x = anchorCenterX - Math.round(baseW / 2) + relDx + offsetX;
    let y = anchorFeetY - baseH + relDy + offsetY;
    x = Math.max(2, Math.min(W - drawW - 2, x));
    y = Math.max(24, Math.min(H - drawH - 2, y));

    ctx.drawImage(frame.res.img, x, y, drawW, drawH);
  }

  async _playSwing(bgRes, fgRes, actor, target, actorFrames, targetIdle, delays, hitEvent, hpState, actorOnRight, isRanged = false) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const total = Math.max(1, actorFrames.length);
    const impactFrame = Math.floor(total / 2);
    const actorBase = actorFrames[0] || null;

    for (let i = 0; i < total; i++) {
      if (this.aborted) break;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      // FG0 foreground platform sits on the RIGHT-BOTTOM under the Ally!
      if (fgRes) ctx.drawImage(fgRes.img, W - 160, H - 48, 160, 48);

      if (i === impactFrame && hitEvent && !hitEvent.miss) {
        if (actorOnRight) hpState.left = Math.max(0, hpState.left - hitEvent.damage);
        else hpState.right = Math.max(0, hpState.right - hitEvent.damage);
      }

      // Authentic melee dash toward opponent (Ally on Right dashes LEFT; Enemy on Left dashes RIGHT)
      const lungeProgress = i <= impactFrame ? i / Math.max(1, impactFrame) : (total - 1 - i) / Math.max(1, total - 1 - impactFrame);
      const dashX = isRanged ? 0 : (actorOnRight ? -Math.round(lungeProgress * 42) : Math.round(lungeProgress * 42));
      const shake = i >= impactFrame && hitEvent && !hitEvent.miss ? (i % 2 === 0 ? -4 : 4) : 0;

      // Draw LEFT midground (Enemy) first, then RIGHT foreground (Ally) on top for authentic depth!
      if (actorOnRight) {
        // Target is Enemy (Left), Actor is Ally (Right)
        this._drawCombatant(ctx, targetIdle, targetIdle, false, W, H, shake, 0);
        this._drawCombatant(ctx, actorFrames[i], actorBase, true, W, H, dashX, 0);
      } else {
        // Actor is Enemy (Left), Target is Ally (Right)
        this._drawCombatant(ctx, actorFrames[i], actorBase, false, W, H, dashX, 0);
        this._drawCombatant(ctx, targetIdle, targetIdle, true, W, H, shake, 0);
      }

      // Draw flying arrow/bolt projectile for ranged weapons!
      if (isRanged && i > 0 && i <= impactFrame) {
        const prog = i / Math.max(1, impactFrame);
        const startX = actorOnRight ? Math.round(W * 0.68) : Math.round(W * 0.30);
        const endX = actorOnRight ? Math.round(W * 0.26) : Math.round(W * 0.72);
        const px = startX + (endX - startX) * prog;
        const py = 74 - Math.sin(prog * Math.PI) * 18;
        ctx.save();
        ctx.strokeStyle = "#fff2a6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - (actorOnRight ? -14 : 14), py);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px - 2, py - 2, 4, 4);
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

  async playPhysical(attacker, defender, bgId, events, attRange = 1, defRange = 1, fgId = null) {
    this.aborted = false;
    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const fgRes = await this.loader.loadImage(this.loader.getFgRelPath(fgId != null ? fgId : (bgId % 122)));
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

    const attPreHp = attacker.hp + (hit2 && !hit2.miss ? hit2.damage : 0);
    const defPreHp = defender.hp + (hit1 && !hit1.miss ? hit1.damage : 0);
    const hpState = {
      left: attOnRight ? defPreHp : attPreHp,
      right: attOnRight ? attPreHp : defPreHp,
    };

    const attDelays = this.loader.specs.rules.animation_frame_delays.entries[attacker.charId] || [];
    await this._playSwing(bgRes, fgRes, attacker, defender, attFrames, defFrames[0] || null, attDelays, hit1, hpState, attOnRight, attRange >= 2);

    if (hit2 && !this.aborted) {
      const defDelays = this.loader.specs.rules.animation_frame_delays.entries[defender.charId] || [];
      await this._playSwing(bgRes, fgRes, defender, attacker, defFrames, attFrames[0] || null, defDelays, hit2, hpState, !attOnRight, defRange >= 2);
    }
  }

  async playMagic(caster, target, bgId, spellId, level = 1, fgId = null) {
    this.aborted = false;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const bgRes = await this.loader.loadImage(this.loader.getBattleBgRelPath(bgId));
    const fgRes = await this.loader.loadImage(this.loader.getFgRelPath(fgId != null ? fgId : (bgId % 122)));
    const ackCaster = caster ? this.loader.getAckAnimation(caster.charId) : null;
    const ackTarget = target ? this.loader.getAckAnimation(target.charId) : null;
    const casterIdle = ackCaster && ackCaster.frames[0]
      ? { ...ackCaster.frames[0], res: await this.loader.loadImage(ackCaster.frames[0].path) }
      : null;
    const targetIdle = ackTarget && ackTarget.frames[0]
      ? { ...ackTarget.frames[0], res: await this.loader.loadImage(ackTarget.frames[0].path) }
      : null;

    const magAnim = this.loader.getMagicAnimation(spellId, level);
    const frames = magAnim
      ? await Promise.all(magAnim.frames.map((f) => this.loader.loadImage(f.path).then((r) => ({ ...f, res: r }))))
      : [];

    const casterOnRight = !caster || caster.faction === "ally";
    for (let i = 0; i < Math.max(1, frames.length); i++) {
      if (this.aborted) break;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      if (bgRes) ctx.drawImage(bgRes.img, 0, 0, W, H);
      if (fgRes) ctx.drawImage(fgRes.img, W - 160, H - 48, 160, 48);
      if (casterOnRight) {
        if (targetIdle) this._drawCombatant(ctx, targetIdle, targetIdle, false, W, H, 0, 0);
        if (casterIdle) this._drawCombatant(ctx, casterIdle, casterIdle, true, W, H, 0, 0);
      } else {
        if (casterIdle) this._drawCombatant(ctx, casterIdle, casterIdle, false, W, H, 0, 0);
        if (targetIdle) this._drawCombatant(ctx, targetIdle, targetIdle, true, W, H, 0, 0);
      }
      const mf = frames[i];
      if (mf && mf.res) {
        // MAGIC1/2 native y coords are authored in 360x200 space; remap cleanly into 360x144 canvas!
        const scaleY = H / 200;
        const mw = Math.round(mf.w * scaleY);
        const mh = Math.round(mf.h * scaleY);
        const mx = Math.max(0, Math.min(W - mw, mf.x));
        const my = Math.max(12, Math.min(H - mh - 4, Math.round(mf.y * scaleY)));
        ctx.drawImage(mf.res.img, mx, my, mw, mh);
      }
      await new Promise((r) => setTimeout(r, Math.max(16, Math.round(80 * this.speedMultiplier))));
    }
  }
}
