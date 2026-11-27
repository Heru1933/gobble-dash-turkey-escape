// Gobble Dash — every pixel the player sees. All art is drawn with canvas
// primitives (no image files, no network): the turkey, the farmer, the farmyard,
// the oven's flames and the HUD are vector shapes, so the game loads offline
// from its own files and every screenshot is a render of this code.
import { FIELD, GROUND_Y, RUN, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(str, x, y, size, color, align = 'left', weight = 'bold', font = 'Arial') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // ---- scenery ---------------------------------------------------------
  function drawSky(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#2b1d4e');
    g.addColorStop(0.42, '#b8452f');
    g.addColorStop(0.62, '#e8833a');
    g.addColorStop(0.78, '#f7c873');
    g.addColorStop(1, '#7a4a21');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low Thanksgiving sun.
    const sx = 1010;
    const sy = 250;
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 180);
    sg.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    sg.addColorStop(0.35, 'rgba(255, 196, 90, 0.55)');
    sg.addColorStop(1, 'rgba(255, 196, 90, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 190, sy - 190, 380, 380);
    ellipse(sx, sy, 62, 62, '#ffdf8a');
    // Clouds drift with time.
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + time * (6 + i * 2)) % 1500) - 120;
      const cy = 90 + i * 42;
      ctx.fillStyle = 'rgba(255, 214, 170, 0.5)';
      ellipse(cx, cy, 70, 20, 'rgba(255, 214, 170, 0.5)');
      ellipse(cx + 44, cy + 8, 52, 16, 'rgba(255, 214, 170, 0.4)');
    }
    // Distant hills.
    ctx.fillStyle = '#5d2f45';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, 560 - 46 * Math.sin((x + 200) * 0.004) - 18 * Math.sin(x * 0.011));
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#472138';
    ctx.beginPath();
    ctx.moveTo(0, 610);
    for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, 610 - 26 * Math.sin(x * 0.006 + 2));
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawFarm(distance) {
    // The barn scrolls by slowly: the farm is being left behind.
    const off = (distance * RUN.pxPerMetre * 0.25) % 2200;
    const bx = 900 - off;
    if (bx > -420 && bx < FIELD.width + 100) {
      // Barn.
      ctx.fillStyle = '#8e2f23';
      ctx.fillRect(bx, 430, 300, 180);
      ctx.fillStyle = '#6d2118';
      ctx.beginPath();
      ctx.moveTo(bx - 16, 432);
      ctx.lineTo(bx + 150, 330);
      ctx.lineTo(bx + 316, 432);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f7e8c8';
      ctx.lineWidth = 5;
      ctx.strokeRect(bx + 110, 500, 80, 110);
      ctx.beginPath();
      ctx.moveTo(bx + 110, 500);
      ctx.lineTo(bx + 190, 610);
      ctx.moveTo(bx + 190, 500);
      ctx.lineTo(bx + 110, 610);
      ctx.stroke();
      // Silo.
      ctx.fillStyle = '#c8ccd2';
      ctx.fillRect(bx + 330, 400, 70, 210);
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath();
      ctx.ellipse(bx + 365, 400, 35, 22, 0, Math.PI, 0);
      ctx.fill();
    }
    // Fence posts march past at ground level.
    ctx.fillStyle = '#6b4423';
    const postGap = 150;
    const start = -((distance * RUN.pxPerMetre) % postGap);
    for (let x = start; x < FIELD.width + postGap; x += postGap) {
      ctx.fillRect(x, GROUND_Y - 46, 10, 46);
    }
    ctx.fillStyle = '#7d5230';
    ctx.fillRect(0, GROUND_Y - 34, FIELD.width, 6);
    ctx.fillRect(0, GROUND_Y - 18, FIELD.width, 6);
    // Trees at the far right: the forest gate the turkey is running to.
    for (let i = 0; i < 3; i += 1) {
      const tx = 1180 + i * 60 - ((distance * RUN.pxPerMetre * 0.1) % 400);
      ctx.fillStyle = '#3d4a1e';
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y - 190);
      ctx.lineTo(tx - 42, GROUND_Y - 60);
      ctx.lineTo(tx + 42, GROUND_Y - 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(tx - 7, GROUND_Y - 62, 14, 62);
    }
  }

  function drawGround(distance) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
    ctx.fillStyle = '#8f5c2a';
    ctx.fillRect(0, GROUND_Y, FIELD.width, 10);
    ctx.fillStyle = '#5d9c3a';
    ctx.fillRect(0, GROUND_Y - 6, FIELD.width, 8);
    // Dirt speckles and grass tufts, fixed to the scrolling world.
    const scroll = distance * RUN.pxPerMetre;
    for (let i = 0; i < 90; i += 1) {
      const wx = i * 137 + hash(i) * 90;
      const x = ((wx - scroll) % 1500 + 1500) % 1500 - 110;
      const y = GROUND_Y + 18 + hash(i + 50) * 100;
      ctx.fillStyle = hash(i + 9) > 0.5 ? '#6b3f1c' : '#9c6a33';
      ellipse(x, y, 5 + hash(i) * 7, 3, ctx.fillStyle);
    }
    for (let i = 0; i < 40; i += 1) {
      const wx = i * 211 + hash(i + 20) * 120;
      const x = ((wx - scroll) % 1500 + 1500) % 1500 - 110;
      ctx.strokeStyle = '#4e8a2f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x - 4, GROUND_Y - 12);
      ctx.moveTo(x + 4, GROUND_Y);
      ctx.lineTo(x + 8, GROUND_Y - 10);
      ctx.stroke();
    }
  }

  // ---- actors ----------------------------------------------------------
  function drawTurkey(t, time, sliding) {
    const x = t.x;
    const y = t.y;
    const w = TURKEY.width;
    const h = TURKEY.height;
    const bob = t.onGround ? Math.sin(t.runPhase) * 3 : 0;
    const blink = Math.sin(t.runPhase * 0.5);
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2 + bob * 0.4);
    if (t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    const squash = sliding ? 0.62 : 1;
    ctx.scale(1, squash);
    // Fanned tail.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.34 - 0.5);
      ctx.fillStyle = i % 2 === 0 ? '#a06a2c' : '#7c4f1d';
      ctx.beginPath();
      ctx.ellipse(-w * 0.42, -h * 0.18, 13, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.ellipse(-w * 0.42, -h * 0.42, 7, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ellipse(0, 2, w * 0.42, h * 0.42, '#8a5a2b');
    ellipse(4, 10, w * 0.3, h * 0.26, '#b07a3e');
    // Wing, flapping while airborne.
    const flap = t.onGround ? Math.sin(t.runPhase * 2) * 4 : -14;
    ctx.save();
    ctx.rotate(-0.25 + flap * 0.02);
    ellipse(-6, -2, w * 0.22, h * 0.2, '#6e451f');
    ctx.restore();
    // Head.
    ellipse(w * 0.34, -h * 0.36, 17, 15, '#7c4f1d');
    // Beak.
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, -h * 0.4);
    ctx.lineTo(w * 0.62, -h * 0.32);
    ctx.lineTo(w * 0.44, -h * 0.26);
    ctx.closePath();
    ctx.fill();
    // Wattle + snood.
    ctx.fillStyle = '#d9382b';
    ellipse(w * 0.4, -h * 0.2, 6, 10, '#d9382b');
    ctx.fillRect(w * 0.42, -h * 0.52, 4, 12);
    // Eye.
    ellipse(w * 0.36, -h * 0.42, 4.5, 4.5, '#ffffff');
    ellipse(w * 0.37, -h * 0.42, 2.2, 2.2, '#1a1a1a');
    // Legs.
    ctx.strokeStyle = '#f39c12';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legSwing = t.onGround ? Math.sin(t.runPhase) * 14 : 8;
    if (sliding) {
      ctx.beginPath();
      ctx.moveTo(-6, h * 0.36);
      ctx.lineTo(22, h * 0.44);
      ctx.moveTo(6, h * 0.36);
      ctx.lineTo(30, h * 0.44);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, h * 0.34);
      ctx.lineTo(-8 + legSwing, h * 0.48);
      ctx.moveTo(8, h * 0.34);
      ctx.lineTo(8 - legSwing, h * 0.48);
      ctx.stroke();
    }
    ctx.restore();
    void blink;
  }

  function drawFarmer(gap, time, runPhase) {
    // The farmer runs behind the turkey; a small gap puts him right on its tail.
    const fx = 150 - (100 - gap) * 1.1;
    if (fx < -140) return;
    const fy = GROUND_Y;
    const legSwing = Math.sin(runPhase * 1.15) * 16;
    ctx.save();
    ctx.translate(fx, fy);
    // Legs (overalls).
    ctx.strokeStyle = '#2f4d8f';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -58);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -58);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Body: red checked shirt.
    ctx.fillStyle = '#b83226';
    rr(-24, -118, 52, 64, 10);
    ctx.fill();
    ctx.strokeStyle = '#7d1f16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -96);
    ctx.lineTo(28, -96);
    ctx.moveTo(-24, -76);
    ctx.lineTo(28, -76);
    ctx.stroke();
    // Head + straw hat.
    ellipse(4, -138, 16, 15, '#f0c08a');
    ctx.fillStyle = '#e8c95a';
    ellipse(4, -150, 30, 8, '#e8c95a');
    ctx.fillRect(-14, -172, 36, 24);
    // Angry eye + moustache.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(8, -142, 6, 3);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(-2, -128, 16, 4);
    // Pitchfork, raised.
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(26, -110);
    ctx.lineTo(52, -178);
    ctx.stroke();
    ctx.strokeStyle = '#c8ccd2';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(52 + i * 7, -178);
      ctx.lineTo(52 + i * 7, -196);
      ctx.stroke();
    }
    ctx.restore();
    // Warning when he is close.
    if (gap < 34) {
      text('THE FARMER IS CLOSE!', FIELD.width / 2, 96, 26, '#ff5a3c', 'center');
    }
  }

  function drawObstacle(o, time) {
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x, o.y, 8, o.h);
      ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
      ctx.fillStyle = '#a06a35';
      ctx.fillRect(o.x - 4, o.y + 8, o.w + 8, 10);
      ctx.fillRect(o.x - 4, o.y + 34, o.w + 8, 10);
    } else if (o.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h, o.w / 2, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#a87c22';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2 + i * 12, o.y + 6);
        ctx.lineTo(o.x + o.w / 2 + i * 16, o.y + o.h - 4);
        ctx.stroke();
      }
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#7d3b2e';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#5d2a20';
      ctx.fillRect(o.x, o.y, o.w, 12);
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(o.x + 18, o.y + 30, o.w - 36, 34);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(o.x + o.w - 22, o.y - 34, 16, 34);
      if (o.flame > 0) {
        const f = 0.7 + 0.3 * Math.sin(time * 18 + o.x);
        ctx.fillStyle = '#ff7b1c';
        ctx.beginPath();
        ctx.moveTo(o.x + 22, o.y + 30);
        ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 70 * f, o.x + o.w - 22, o.y + 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.moveTo(o.x + 32, o.y + 30);
        ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 42 * f, o.x + o.w - 32, o.y + 30);
        ctx.closePath();
        ctx.fill();
        text('HOT!', o.x + o.w / 2, o.y - 84, 20, '#ff9d2e', 'center');
      } else {
        // Oven door and dial, no flame right now.
        ctx.fillStyle = '#3a3a3a';
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, o.y + 47, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath();
        ctx.arc(o.x + o.w / 2, o.y + 47, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.kind === 'knife') {
      if (o.telegraph > 0) {
        // Telegraph: a dashed target on the ground where it will land.
        ctx.strokeStyle = 'rgba(255, 80, 60, 0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(o.x - 6, GROUND_Y - 8, o.w + 12, 10);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 80, 60, 0.9)';
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2, GROUND_Y - 34);
        ctx.lineTo(o.x + o.w / 2 - 10, GROUND_Y - 16);
        ctx.lineTo(o.x + o.w / 2 + 10, GROUND_Y - 16);
        ctx.closePath();
        ctx.fill();
        // The knife glints above, about to drop.
        ctx.fillStyle = '#dfe6ee';
        ctx.fillRect(o.x + 4, -40, o.w - 8, 60);
      } else {
        const by = o.y;
        ctx.fillStyle = '#dfe6ee';
        ctx.beginPath();
        ctx.moveTo(o.x + 2, by);
        ctx.lineTo(o.x + o.w - 2, by);
        ctx.lineTo(o.x + o.w / 2 + 4, by + o.h - 22);
        ctx.lineTo(o.x + o.w / 2 - 4, by + o.h - 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5a3a1e';
        ctx.fillRect(o.x + o.w / 2 - 5, by + o.h - 24, 10, 26);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(o.x + 6, by + 8, 4, o.h - 40);
      }
    } else if (o.kind === 'mud') {
      ctx.fillStyle = '#5d3a1a';
      ellipse(o.x + o.w / 2, o.y + 8, o.w / 2, 10, '#5d3a1a');
      ctx.fillStyle = '#7a4a21';
      ellipse(o.x + o.w / 2 - 18, o.y + 6, 16, 5, '#7a4a21');
      ellipse(o.x + o.w / 2 + 24, o.y + 8, 12, 4, '#7a4a21');
      text('MUD — SLOW!', o.x + o.w / 2, o.y - 18, 15, '#c98f4e', 'center');
    }
  }

  function drawPickup(p, time) {
    const bobY = Math.sin(time * 4 + p.x * 0.05) * 4;
    if (p.kind === 'corn') {
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2 + bobY);
      ctx.fillStyle = '#3f7a26';
      ctx.beginPath();
      ctx.ellipse(-8, 12, 7, 14, 0.5, 0, Math.PI * 2);
      ctx.ellipse(8, 12, 7, 14, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2c230';
      ellipse(0, 0, 13, 19, '#f2c230');
      ctx.fillStyle = '#d9a41f';
      for (let r = -1; r <= 1; r += 1) {
        ctx.beginPath();
        ctx.arc(0, r * 10, 12, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2 + bobY);
      ctx.fillStyle = '#e8721c';
      ellipse(0, 0, 22, 18, '#e8721c');
      ellipse(-10, 0, 10, 16, '#d95f10');
      ellipse(10, 0, 10, 16, '#f08a3c');
      ctx.fillStyle = '#3f7a26';
      ctx.fillRect(-2, -24, 5, 10);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2 + bobY);
      ctx.rotate(0.5 + Math.sin(time * 3) * 0.15);
      ctx.fillStyle = '#f7ead0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9c49a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- HUD and screens ---------------------------------------------------
  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
    rr(16, 14, FIELD.width - 32, 64, 12);
    ctx.fill();
    text(`SCORE ${Math.floor(state.score)}`, 36, 46, 26, '#ffe9b0');
    // Distance to the forest gate.
    const barX = 330;
    const barW = 560;
    const frac = Math.min(1, state.distance / RUN.escapeMetres);
    text('FREEDOM', barX - 12, 34, 14, '#ffb37a', 'right');
    ctx.fillStyle = '#3a2a1a';
    rr(barX, 36, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    rr(barX, 36, Math.max(14, barW * frac), 14, 7);
    ctx.fill();
    // The turkey marker on the bar.
    ellipse(barX + barW * frac, 43, 9, 7, '#8a5a2b');
    const left = Math.max(0, Math.ceil(RUN.escapeMetres - state.distance));
    text(`${left}m to the forest`, barX + barW / 2, 66, 14, '#ffe9b0', 'center');
    // Lives as hearts.
    for (let i = 0; i < RUN.maxLives; i += 1) {
      const hx = FIELD.width - 150 + i * 34;
      const hy = 46;
      ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 12, hx, hy - 4);
      ctx.bezierCurveTo(hx + 6, hy - 12, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    text(`SPEED ${state.speed.toFixed(1)} m/s`, FIELD.width - 36, 70, 13, '#ffd9a0', 'right');
    if (best > 0) text(`BEST ${Math.floor(best)}`, 36, 70, 13, '#ffd9a0');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(24, 10, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('GOBBLE DASH', FIELD.width / 2, 150, 96, '#ffe9b0', 'center', 'bold', 'Georgia');
    text('— THE GREAT TURKEY ESCAPE —', FIELD.width / 2, 216, 30, '#ffb37a', 'center', 'bold', 'Georgia');
    text('Thanksgiving is coming. The farmer is behind you.', FIELD.width / 2, 268, 24, '#ffffff', 'center');
    text('Run 1000m to the forest. Dodge the oven and the carving knives.', FIELD.width / 2, 300, 24, '#ffffff', 'center');
    // Hero turkey, big and centre-stage: scale around its centre so it lands
    // exactly where the title leaves room for it.
    const hero = { x: FIELD.width / 2 - 44, y: 420, vy: 0, jumps: 0, sliding: 0, invulnerable: 0, onGround: true, inMud: false, runPhase: state.time * 6 };
    ctx.save();
    ctx.translate(FIELD.width / 2, 470);
    ctx.scale(1.9, 1.9);
    ctx.translate(-FIELD.width / 2, -470);
    drawTurkey(hero, state.time, false);
    ctx.restore();
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 640, 30, '#ffe9b0', 'center');
    ctx.globalAlpha = 1;
    text('← → move  •  SPACE / ↑ jump (twice for a double jump)  •  ↓ slide  •  P pause  •  M mute', FIELD.width / 2, 688, 18, '#ffd9a0', 'center');
    if (best > 0) text(`BEST SCORE ${best}`, FIELD.width / 2, 726, 18, '#ffffff', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.65)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20, 64, '#ffe9b0', 'center', 'bold', 'Georgia');
    text('Press P or SPACE to keep running', FIELD.width / 2, FIELD.height / 2 + 40, 22, '#ffffff', 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(30, 8, 4, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('CAUGHT!', FIELD.width / 2, 170, 92, '#ff6a4d', 'center', 'bold', 'Georgia');
    text('The farmer got you — dinner is served.', FIELD.width / 2, 240, 26, '#ffffff', 'center');
    // The farmer, triumphant, turkey in hand.
    drawFarmer(100, state.time, state.turkey.runPhase);
    const t = { ...state.turkey, x: 235, y: GROUND_Y - TURKEY.height - 30, invulnerable: 0 };
    drawTurkey(t, state.time, false);
    const shownBest = Math.floor(Math.max(best, Math.floor(state.score)));
    text(`SCORE ${Math.floor(state.score)}    DISTANCE ${Math.floor(state.distance)}m    BEST ${shownBest}`, FIELD.width / 2, 600, 24, '#ffe9b0', 'center');
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO TRY AGAIN', FIELD.width / 2, 660, 26, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }

  function drawEscaped(state, best) {
    ctx.fillStyle = 'rgba(10, 30, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Confetti, deterministic from the clock.
    for (let i = 0; i < 90; i += 1) {
      const cx = hash(i) * FIELD.width;
      const cy = ((hash(i + 100) * 300 + state.time * (40 + hash(i + 200) * 80)) % 760) + 20;
      ctx.fillStyle = ['#ffd23e', '#ff6a4d', '#7ec850', '#6ec6ff', '#ff9de2'][i % 5];
      ctx.fillRect(cx, cy, 9, 6);
    }
    text('ESCAPED!', FIELD.width / 2, 170, 92, '#7ec850', 'center', 'bold', 'Georgia');
    text('You made it to the forest. No Thanksgiving dinner for you!', FIELD.width / 2, 240, 26, '#ffffff', 'center');
    const t = { ...state.turkey, x: FIELD.width / 2 - 44, y: 380, invulnerable: 0, runPhase: state.time * 6 };
    ctx.save();
    ctx.scale(1.7, 1.7);
    ctx.translate(-FIELD.width / 2 + 44, -380);
    drawTurkey(t, state.time, false);
    ctx.restore();
    text(`SCORE ${Math.floor(state.score)}    DISTANCE ${Math.floor(state.distance)}m    BEST ${Math.floor(Math.max(best, Math.floor(state.score)))}`, FIELD.width / 2, 600, 24, '#ffe9b0', 'center');
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    text('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 660, 26, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    drawSky(state.time);
    drawFarm(state.distance);
    drawGround(state.distance);
    // The end screens clear the field: no stray knife hangs in the sky.
    const showField = screen !== SCREEN_OVER && screen !== SCREEN_ESCAPED;
    if (showField) {
      for (const p of state.pickups) {
        if (!p.taken) drawPickup(p, state.time);
      }
      for (const o of state.obstacles) drawObstacle(o, state.time);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawFarmer(state.farmerGap, state.time, state.turkey.runPhase);
    }
    if (screen !== SCREEN_OVER && screen !== SCREEN_ESCAPED) {
      drawTurkey(state.turkey, state.time, state.turkey.sliding > 0);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
  }

  return { draw };
}
