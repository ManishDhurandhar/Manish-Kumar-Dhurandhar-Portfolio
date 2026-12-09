import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Trophy,
  Play,
  Pause,
  Users,
  User,
  Copy,
  Check,
  ArrowLeftRight,
  Link2,
} from "lucide-react";
import { cn } from "../../lib/utils";
import type {
  BallLogEntry,
  BallOutcome,
  ClientCricketMessage,
  CricketRole,
  DeliverySpec,
  DeliveryType,
  GameMode,
  MatchStateSnapshot,
  ServerCricketMessage,
} from "../../lib/cricketProtocol";

type PlayScope = "solo" | "online";
type GameState = "TITLE_MENU" | "PLAYING" | "GAME_OVER";

function CricketBatIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M17.8 2.8a1.2 1.2 0 0 1 1.7 0l1.7 1.7a1.2 1.2 0 0 1 0 1.7l-3.4 3.4-3.4-3.4 3.4-3.4Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M14.2 6.4 17.6 9.8l-1.5 2.4-6.9 6.9a2.2 2.2 0 0 1-3.1 0l-1.2-1.2a2.2 2.2 0 0 1 0-3.1l6.9-6.9 2.4-1.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.2"
      />
      <path
        d="M13.6 10.4 7.7 16.3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CricketBallIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M6.4 6.6c3.2 2.6 8.6 8 11.2 11.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="2.2 2"
      />
      <path
        d="M8.6 5.2c3.2 2.6 8 7.4 10.6 10.6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeDasharray="2 2.2"
      />
    </svg>
  );
}

const QUICK_EMOTES = ["Nice Bowl!", "Boom!", "Sixer!", "Too Fast!", "Close!", "GG!"] as const;

function WagonWheelChart({ balls }: { balls: BallLogEntry[] }) {
  const shots = balls.filter((b) => b.hit);
  const cx = 64;
  const cy = 74;
  return (
    <div className="glass-inner rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-2">
      <div className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-brand-muted">
        <span>Shot Wagon Wheel</span>
        <span className="font-mono tabular-nums">{shots.length} Hits</span>
      </div>
      <svg viewBox="0 0 128 128" className="w-28 h-28 sm:w-32 sm:h-32 overflow-visible" aria-label="Innings Wagon Wheel">
        <circle cx="64" cy="64" r="56" fill="#0b462b" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
        <circle cx="64" cy="64" r="33" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeDasharray="3 3" />
        <rect x="59" y="45" width="10" height="34" rx="1.5" fill="rgba(214,177,126,0.55)" />
        {shots.map((b, idx) => {
          const mag = Math.hypot(b.vx, b.vz) || 1;
          const nx = b.vx / mag;
          const nz = b.vz / mag;
          const len =
            b.runs === 6 ? 54 : b.runs === 4 ? 48 : b.runs === 2 ? 32 : b.runs === 1 ? 22 : 13;
          const x2 = cx + nx * len;
          const y2 = cy - nz * len;
          const stroke =
            b.tone === "six"
              ? "#f97316"
              : b.tone === "four"
              ? "#10b981"
              : b.tone === "out"
              ? "#ef4444"
              : b.tone === "run"
              ? "#38bdf8"
              : "#94a3b8";
          return (
            <g key={idx}>
              <line
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke={stroke}
                strokeWidth={b.runs >= 4 ? 2.1 : 1.4}
                strokeLinecap="round"
                opacity={b.tone === "dot" ? 0.65 : 0.92}
              />
              <circle cx={x2} cy={y2} r={b.runs >= 4 || b.isWicket ? 2.3 : 1.5} fill={stroke} />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="2.6" fill="#fde68a" />
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-[10px] font-mono text-brand-muted">
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#f97316]" />6s</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#10b981]" />4s</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#38bdf8]" />Runs</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ef4444]" />Wkt</span>
      </div>
    </div>
  );
}

interface Delivery {
  id?: string;
  type: DeliveryType;
  startX: number;
  curveX: number;
  bounceZ: number;
  speed: number;
  bounceHeight: number;
  windupSec?: number;
  x: number;
  y: number;
  z: number;
  bounced: boolean;
  hit: boolean;
  resolved: boolean;
  vx: number;
  vy: number;
  vz: number;
  ballTrail: Array<{ x: number; y: number; z: number }>;
}

interface Fielder {
  baseX: number;
  baseZ: number;
  x: number;
  z: number;
  jerseyColor: string;
  diveProgress: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface BatSwing {
  active: boolean;
  progress: number;
  angle: number;
  power: number;
  dirX: number;
  dirY?: number;
  lofted: boolean;
}

interface ShotFeedback {
  label: string;
  sublabel: string;
  tone: "six" | "four" | "run" | "dot" | "out";
  ttl: number;
}

interface CelebrationOverlay {
  kind: "six" | "four" | "wicket" | "hattrick_six" | "hattrick_wicket" | "milestone";
  text: string;
  subtext: string;
}

const HIGH_SCORE_KEY = "manish_gully_cricket_best_v1";
const PLAYER_ID_KEY = "manish_cricket_player_id_v1";
const PLAYER_NAME_KEY = "manish_cricket_player_name_v1";

function getOrCreatePlayerId(): string {
  if (typeof window === "undefined") return "srv";
  try {
    const existing = window.sessionStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const next = `p_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(PLAYER_ID_KEY, next);
    return next;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function playSound(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  kind: "bounce" | "bat" | "boundary" | "six" | "wicket" | "hattrick" | "milestone"
) {
  if (muted || typeof window === "undefined") return;
  try {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    if (kind === "bounce") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (kind === "bat") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "boundary" || kind === "six") {
      const notes = kind === "six" ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    } else if (kind === "hattrick" || kind === "milestone") {
      const notes =
        kind === "hattrick"
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
          : [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    } else if (kind === "wicket") {
      [290, 215, 145].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(70, t + 0.13);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
  } catch {
    // Ignore audio errors on restricted autoplay contexts
  }
}

function createFielders(): Fielder[] {
  return [
    { baseX: -2.2, baseZ: 0.56, x: -2.2, z: 0.56, jerseyColor: "#1d4ed8", diveProgress: 0 },
    { baseX: 2.15, baseZ: 0.52, x: 2.15, z: 0.52, jerseyColor: "#1d4ed8", diveProgress: 0 },
    { baseX: -1.45, baseZ: 0.84, x: -1.45, z: 0.84, jerseyColor: "#1d4ed8", diveProgress: 0 },
    { baseX: 1.5, baseZ: 0.86, x: 1.5, z: 0.86, jerseyColor: "#1d4ed8", diveProgress: 0 },
    { baseX: 0.55, baseZ: 0.94, x: 0.55, z: 0.94, jerseyColor: "#1d4ed8", diveProgress: 0 },
  ];
}

// Smooth anatomically tapered limb segment (wider at joint r1, tapering to r2)
function drawTaperedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  fill: string | CanvasGradient
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;
  const nx = -dy / len;
  const ny = dx / len;
  const angle = Math.atan2(dy, dx);

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
  ctx.arc(x2, y2, r2, angle + Math.PI / 2, angle - Math.PI / 2, true);
  ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
  ctx.arc(x1, y1, r1, angle - Math.PI / 2, angle + Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
}

function drawJointedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  jx: number,
  jy: number,
  x2: number,
  y2: number,
  r1: number,
  rJoint: number,
  r2: number,
  fill: string | CanvasGradient
) {
  drawTaperedLimb(ctx, x1, y1, jx, jy, r1, rJoint, fill);
  drawTaperedLimb(ctx, jx, jy, x2, y2, rJoint * 0.96, r2, fill);
}

function drawSpikedShoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  dir: number,
  accent: string
) {
  ctx.save();
  ctx.translate(x, y);
  // Upper shoe
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(dir * 1.5 * s, -1.6 * s, 5.2 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Accent side stripe
  ctx.fillStyle = accent;
  ctx.fillRect(-2 * s, -2.5 * s, 5 * s, 1.4 * s);
  // Dark outsole
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-3.8 * s, -0.3 * s, 9.2 * s, 1.4 * s);
  ctx.restore();
}

function drawRealisticCapHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  capColor: string,
  brimDir: number
) {
  // Neck
  drawTaperedLimb(ctx, x, y + 7 * s, x, y + 1 * s, 2.4 * s, 2.2 * s, "#b4692e");
  // Head with warm skin radial shading
  const headGrad = ctx.createRadialGradient(x - 1.5 * s, y - 2 * s, 1 * s, x, y, 6.2 * s);
  headGrad.addColorStop(0, "#e5a36b");
  headGrad.addColorStop(0.7, "#c77d42");
  headGrad.addColorStop(1, "#8c4f21");
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(x, y, 5.4 * s, 6.1 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle hair / jawline contour
  ctx.fillStyle = "#1e1b18";
  ctx.beginPath();
  ctx.arc(x - brimDir * 1.5 * s, y + 1.2 * s, 4.4 * s, Math.PI * 0.35, Math.PI * 1.1);
  ctx.fill();

  // Cap crown
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.arc(x, y - 1.8 * s, 5.7 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  // Cap brim
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(x + brimDir * 4.2 * s, y - 1.8 * s, 5.2 * s, 1.5 * s, brimDir * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

// Realistic multi-jointed Bowler
function drawBowler(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: "WINDUP" | "FLIGHT" | "POST_BALL",
  windupProgress: number
) {
  const s = Math.max(0.46, scale * 1.38);
  ctx.save();
  ctx.translate(x, y);

  // Soft ground shadow
  ctx.fillStyle = "rgba(0,0,0,0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const stride =
    phase === "WINDUP"
      ? Math.sin(windupProgress * Math.PI * 6)
      : phase === "FLIGHT"
      ? 0.45
      : 0;
  const gatherT =
    phase === "WINDUP" && windupProgress > 0.68
      ? (windupProgress - 0.68) / 0.32
      : 0;
  const jumpY = gatherT > 0 ? -Math.sin(gatherT * Math.PI) * 11 * s : 0;
  const torsoLean = phase === "FLIGHT" ? 0.16 : gatherT > 0 ? -0.08 : stride * 0.05;

  ctx.translate(0, jumpY);

  const hipY = -21 * s;
  const shoulderY = -40 * s;

  // Two-jointed legs (hip -> knee -> ankle) with athletic bend
  const leftFootX = (-5.5 - stride * 8.5) * s;
  const leftFootY = (stride > 0 ? -stride * 4.5 : 0) * s;
  const leftKneeX = (-5.5 - stride * 4) * s;
  const leftKneeY = (hipY + leftFootY) * 0.52 - Math.max(0, stride) * 2.5 * s;

  const rightFootX = (5.5 + stride * 8.5) * s;
  const rightFootY = (stride < 0 ? stride * 4.5 : 0) * s;
  const rightKneeX = (5.5 + stride * 4) * s;
  const rightKneeY = (hipY + rightFootY) * 0.52 - Math.max(0, -stride) * 2.5 * s;

  drawJointedLimb(ctx, -4 * s, hipY, leftKneeX, leftKneeY, leftFootX, leftFootY, 3.6 * s, 2.9 * s, 2.2 * s, "#e2e8f0");
  drawJointedLimb(ctx, 4 * s, hipY, rightKneeX, rightKneeY, rightFootX, rightFootY, 3.6 * s, 2.9 * s, 2.2 * s, "#cbd5e1");

  drawSpikedShoe(ctx, leftFootX, leftFootY, s * 0.72, -1, "#f97316");
  drawSpikedShoe(ctx, rightFootX, rightFootY, s * 0.72, 1, "#f97316");

  // Tapered athletic torso
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);
  const torsoH = shoulderY - hipY; // negative

  const jerseyGrad = ctx.createLinearGradient(-10 * s, torsoH, 10 * s, 0);
  jerseyGrad.addColorStop(0, "#2563eb");
  jerseyGrad.addColorStop(0.55, "#1d4ed8");
  jerseyGrad.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = jerseyGrad;
  ctx.beginPath();
  ctx.moveTo(-9.5 * s, torsoH + 1 * s);
  ctx.quadraticCurveTo(0, torsoH - 2 * s, 9.5 * s, torsoH + 1 * s);
  ctx.lineTo(6.8 * s, 1 * s);
  ctx.quadraticCurveTo(0, 3 * s, -6.8 * s, 1 * s);
  ctx.closePath();
  ctx.fill();

  // Jersey collar & shoulder stripes
  ctx.fillStyle = "#f97316";
  ctx.fillRect(-8.8 * s, torsoH + 1.5 * s, 17.6 * s, 2.2 * s);
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(-3 * s, torsoH);
  ctx.lineTo(0, torsoH + 4 * s);
  ctx.lineTo(3 * s, torsoH);
  ctx.closePath();
  ctx.fill();

  // Non-bowling arm (shoulder -> elbow -> hand) pulls down dynamically at release
  const nonBowlLift =
    phase === "WINDUP"
      ? gatherT > 0
        ? -0.9 + gatherT * 1.9
        : -0.65 + Math.sin(windupProgress * Math.PI * 4) * 0.35
      : 0.75;
  const lShX = -8.8 * s;
  const lShY = torsoH + 3 * s;
  const lElbX = lShX - Math.cos(nonBowlLift) * 6.5 * s;
  const lElbY = lShY + Math.sin(nonBowlLift) * 6.5 * s;
  const lHndX = lElbX - Math.cos(nonBowlLift - 0.5) * 6.5 * s;
  const lHndY = lElbY + Math.sin(nonBowlLift - 0.5) * 6.5 * s;
  drawTaperedLimb(ctx, lShX, lShY, lElbX, lElbY, 2.8 * s, 2.3 * s, "#1d4ed8");
  drawTaperedLimb(ctx, lElbX, lElbY, lHndX, lHndY, 2.1 * s, 1.5 * s, "#d98a4e");

  // Bowling arm (360-degree windmill action with bent elbow on approach)
  let armAngle = 0.85;
  let elbowBend = 0.28;
  if (phase === "WINDUP") {
    if (windupProgress < 0.65) {
      armAngle = 0.85 + Math.sin(windupProgress * 12) * 0.4;
      elbowBend = 0.55;
    } else {
      const rot = (windupProgress - 0.65) / 0.35;
      armAngle = Math.PI * 0.5 - rot * Math.PI * 2;
      elbowBend = 0.12;
    }
  } else if (phase === "FLIGHT") {
    armAngle = 1.25;
    elbowBend = 0.25;
  }
  const rShX = 8.8 * s;
  const rShY = torsoH + 3 * s;
  const rElbX = rShX + Math.cos(armAngle) * 7.2 * s;
  const rElbY = rShY + Math.sin(armAngle) * 7.2 * s;
  const rHndX = rElbX + Math.cos(armAngle - elbowBend) * 7.2 * s;
  const rHndY = rElbY + Math.sin(armAngle - elbowBend) * 7.2 * s;

  drawTaperedLimb(ctx, rShX, rShY, rElbX, rElbY, 2.8 * s, 2.3 * s, "#2563eb");
  drawTaperedLimb(ctx, rElbX, rElbY, rHndX, rHndY, 2.1 * s, 1.5 * s, "#d98a4e");

  // Leather cricket ball in bowler's hand before release
  if (phase === "WINDUP" && windupProgress < 0.96) {
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(rHndX, rHndY, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath();
    ctx.arc(rHndX, rHndY, 2.1 * s, -0.4, 1.2);
    ctx.stroke();
  }

  // Head + Cap
  drawRealisticCapHead(ctx, 0, torsoH - 7.5 * s, s, "#1e3a8a", 1);

  ctx.restore();
  ctx.restore();
}

// Realistic Distant Batter (rendered at the far crease when playing from Bowler POV)
function drawDistantBatter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  swing: BatSwing,
  timeSec: number
) {
  const s = Math.max(0.58, scale * 1.48);
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "rgba(0,0,0,0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 17 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = swing.active ? 0 : Math.sin(timeSec * 3.2) * 1.4 * s;
  const swingT = swing.active ? Math.sin(swing.progress * Math.PI) : 0;
  const hipY = -21 * s + bob;
  const shoulderY = -40 * s + bob;

  // Bent-knee pads
  const lFootX = -7 * s;
  const rFootX = (7 + swingT * 6.5) * s;
  drawJointedLimb(ctx, -4.5 * s, hipY, -6.5 * s, hipY * 0.5, lFootX, 0, 3.8 * s, 3.4 * s, 2.9 * s, "#f8fafc");
  drawJointedLimb(ctx, 4.5 * s, hipY, (6.5 + swingT * 4) * s, hipY * 0.5, rFootX, 0, 3.8 * s, 3.4 * s, 2.9 * s, "#e2e8f0");
  drawSpikedShoe(ctx, lFootX, 0, s * 0.72, -1, "#1e293b");
  drawSpikedShoe(ctx, rFootX, 0, s * 0.72, 1, "#1e293b");

  // Tapered Jersey
  const jGrad = ctx.createLinearGradient(-9 * s, shoulderY, 9 * s, hipY);
  jGrad.addColorStop(0, "#2563eb");
  jGrad.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = jGrad;
  ctx.beginPath();
  ctx.moveTo(-9.5 * s, shoulderY);
  ctx.lineTo(9.5 * s, shoulderY);
  ctx.lineTo(7 * s, hipY + 1 * s);
  ctx.lineTo(-7 * s, hipY + 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.fillRect(-8.5 * s, shoulderY + 1.5 * s, 17 * s, 2.5 * s);

  // Helmet + face grille
  ctx.fillStyle = "#d98a4e";
  ctx.beginPath();
  ctx.arc(0, shoulderY - 5.5 * s, 5.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(0, shoulderY - 6.8 * s, 6.6 * s, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1.1 * s;
  ctx.beginPath();
  ctx.moveTo(-4 * s, shoulderY - 5.2 * s);
  ctx.lineTo(4 * s, shoulderY - 5.2 * s);
  ctx.moveTo(-3.5 * s, shoulderY - 3.6 * s);
  ctx.lineTo(3.5 * s, shoulderY - 3.6 * s);
  ctx.stroke();

  // Jointed arms + bat swing
  const batRot = swing.active
    ? -0.95 + swing.progress * 2.3 * (swing.dirX >= 0 ? -1 : 1)
    : -0.25 + Math.sin(timeSec * 3.2) * 0.05;
  const handX = (swing.active ? swingT * swing.dirX * 10.5 : -6.5) * s;
  const handY = shoulderY + (13 - (swing.active && swing.lofted ? swingT * 9 : 0)) * s;

  drawJointedLimb(ctx, -8 * s, shoulderY + 3 * s, -10 * s, shoulderY + 9 * s, handX - 1 * s, handY, 2.7 * s, 2.2 * s, 1.8 * s, "#2563eb");
  drawJointedLimb(ctx, 8 * s, shoulderY + 3 * s, 9 * s, shoulderY + 9 * s, handX + 1.5 * s, handY, 2.7 * s, 2.2 * s, 1.8 * s, "#2563eb");

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(batRot);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-1.5 * s, -1 * s, 3 * s, 8 * s);
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.roundRect(-3.6 * s, 7 * s, 7.2 * s, 21 * s, 2 * s);
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.fillRect(-1.5 * s, 11 * s, 3 * s, 8 * s);
  ctx.restore();

  ctx.restore();
}

// Realistic multi-jointed Fielder (crouched ready, sprinting chase, and diving catch)
function drawFielder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fielder: Fielder,
  timeSec: number,
  isChasing: boolean
) {
  const s = Math.max(0.44, scale * 1.18);
  ctx.save();
  ctx.translate(x, y);

  const crouch = isChasing
    ? Math.sin(timeSec * 16) * 2.5 * s
    : 2 * s + Math.sin(timeSec * 3.5 + fielder.baseX) * 1.2 * s;
  const diveTilt =
    fielder.diveProgress > 0
      ? Math.sin(fielder.diveProgress * Math.PI) * 1.05 * (fielder.x >= 0 ? 1 : -1)
      : 0;

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 0, (fielder.diveProgress > 0 ? 16 : 11) * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(diveTilt);
  ctx.translate(0, crouch);

  const hipY = -16 * s;
  const shoulderY = -32 * s;
  const runStride = isChasing ? Math.sin(timeSec * 18) * 7 * s : 0;

  // Two-jointed athletic legs
  drawJointedLimb(
    ctx,
    -3.5 * s,
    hipY,
    (-5.5 - runStride * 0.45) * s,
    hipY * 0.48,
    (-5 - runStride) * s,
    0,
    3 * s,
    2.4 * s,
    1.8 * s,
    "#e2e8f0"
  );
  drawJointedLimb(
    ctx,
    3.5 * s,
    hipY,
    (5.5 + runStride * 0.45) * s,
    hipY * 0.48,
    (5 + runStride) * s,
    0,
    3 * s,
    2.4 * s,
    1.8 * s,
    "#cbd5e1"
  );
  drawSpikedShoe(ctx, (-5 - runStride) * s, 0, s * 0.62, -1, "#38bdf8");
  drawSpikedShoe(ctx, (5 + runStride) * s, 0, s * 0.62, 1, "#38bdf8");

  // Tapered athletic jersey
  ctx.fillStyle = fielder.jerseyColor;
  ctx.beginPath();
  ctx.moveTo(-7.5 * s, shoulderY);
  ctx.lineTo(7.5 * s, shoulderY);
  ctx.lineTo(5.5 * s, hipY + 1 * s);
  ctx.lineTo(-5.5 * s, hipY + 1 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.fillRect(-6.5 * s, shoulderY + 1 * s, 13 * s, 2 * s);

  // Arms (ready crouch near knees, pumping while sprinting, or outstretched diving)
  if (fielder.diveProgress > 0) {
    drawJointedLimb(ctx, -7 * s, shoulderY + 2 * s, -10 * s, shoulderY - 7 * s, -6 * s, shoulderY - 15 * s, 2.2 * s, 1.8 * s, 1.4 * s, "#d98a4e");
    drawJointedLimb(ctx, 7 * s, shoulderY + 2 * s, 10 * s, shoulderY - 7 * s, 6 * s, shoulderY - 15 * s, 2.2 * s, 1.8 * s, 1.4 * s, "#d98a4e");
  } else {
    const pump = isChasing ? Math.sin(timeSec * 18) * 5 * s : 0;
    drawJointedLimb(ctx, -7 * s, shoulderY + 2 * s, -10 * s, shoulderY + 8 * s, -8.5 * s, shoulderY + 14 * s + pump, 2.2 * s, 1.8 * s, 1.4 * s, "#d98a4e");
    drawJointedLimb(ctx, 7 * s, shoulderY + 2 * s, 10 * s, shoulderY + 8 * s, 8.5 * s, shoulderY + 14 * s - pump, 2.2 * s, 1.8 * s, 1.4 * s, "#d98a4e");
  }

  drawRealisticCapHead(ctx, 0, shoulderY - 5.8 * s, s * 0.85, "#0f172a", -1);
  ctx.restore();
}

// Realistic foreground Batter (anatomical joints, sculpted pads, helmet + grille, padded gloves, and English willow bat)
function drawBatter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  swing: BatSwing,
  timeSec: number
) {
  const baseX = w * 0.33;
  const baseY = h * 0.96;
  const s = Math.min(1.18, Math.max(0.78, w / 520));

  ctx.save();
  ctx.translate(baseX, baseY);

  // Soft realistic crease shadow
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(9 * s, -2 * s, 36 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const idleBob = swing.active ? 0 : Math.sin(timeSec * 3.2) * 2.2 * s;
  const swingT = swing.active ? Math.sin(swing.progress * Math.PI) : 0;
  const strideX = swing.active ? swingT * (swing.dirX * 15 + 14) * s : 0;
  const torsoLean = swing.active ? swingT * 0.17 * (swing.dirX >= 0 ? 1 : -0.65) : 0.07;

  const backHipX = -10 * s;
  const frontHipX = 8 * s;
  const hipY = -58 * s + idleBob;

  const backFootX = -18 * s;
  const backKneeX = -14 * s;
  const backKneeY = -31 * s + idleBob * 0.5;

  const frontFootX = 20 * s + strideX;
  const frontKneeX = 16 * s + strideX * 0.65;
  const frontKneeY = -30 * s + idleBob * 0.5;

  // Back leg & sculpted white pad
  drawJointedLimb(ctx, backHipX, hipY, backKneeX, backKneeY, backFootX, -4 * s, 8.5 * s, 7.6 * s, 6.2 * s, "#e2e8f0");
  // Vertical cane rib shading on back pad
  ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(backKneeX - 1 * s, backKneeY - 4 * s);
  ctx.lineTo(backFootX - 1 * s, -7 * s);
  ctx.stroke();

  // Front leg & sculpted white pad with thigh wing
  drawJointedLimb(ctx, frontHipX, hipY, frontKneeX, frontKneeY, frontFootX, -4 * s, 8.8 * s, 8 * s, 6.5 * s, "#f8fafc");
  // Pad cane ribs + knee roll + straps
  ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(frontKneeX + 2 * s, frontKneeY + 2 * s);
  ctx.lineTo(frontFootX + 2 * s, -7 * s);
  ctx.moveTo(frontKneeX - 2.5 * s, frontKneeY + 2 * s);
  ctx.lineTo(frontFootX - 2.5 * s, -7 * s);
  ctx.stroke();

  // Sculpted knee roll + Velcro straps on front pad
  ctx.fillStyle = "#f1f5f9";
  ctx.beginPath();
  ctx.roundRect(frontKneeX - 7.5 * s, frontKneeY - 5 * s, 15 * s, 9 * s, 3 * s);
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.fillRect(frontKneeX - 7 * s, frontKneeY + 5 * s, 13 * s, 3 * s);
  ctx.fillRect(frontFootX - 6 * s, -15 * s, 12 * s, 2.8 * s);

  // Cricket spikes
  drawSpikedShoe(ctx, backFootX, -1 * s, s * 1.45, 1, "#f97316");
  drawSpikedShoe(ctx, frontFootX + 2 * s, -1 * s, s * 1.5, 1, "#f97316");

  // Upper body & torso rotation during shot
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  // Tapered athletic torso silhouette (broad shoulders -> athletic waist)
  const jerseyGrad = ctx.createLinearGradient(-21 * s, -54 * s, 20 * s, 2 * s);
  jerseyGrad.addColorStop(0, "#2563eb");
  jerseyGrad.addColorStop(0.55, "#1d4ed8");
  jerseyGrad.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = jerseyGrad;
  ctx.beginPath();
  ctx.moveTo(-20 * s, -48 * s);
  ctx.quadraticCurveTo(0, -56 * s, 20 * s, -48 * s);
  ctx.lineTo(15.5 * s, 1 * s);
  ctx.quadraticCurveTo(0, 5 * s, -15.5 * s, 1 * s);
  ctx.closePath();
  ctx.fill();

  // Collar + Orange shoulder piping + chest crease
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.moveTo(-19 * s, -48 * s);
  ctx.quadraticCurveTo(0, -53 * s, 19 * s, -48 * s);
  ctx.lineTo(17.5 * s, -43 * s);
  ctx.quadraticCurveTo(0, -47.5 * s, -17.5 * s, -43 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(-6 * s, -52 * s);
  ctx.lineTo(2 * s, -42 * s);
  ctx.lineTo(8 * s, -52 * s);
  ctx.closePath();
  ctx.fill();

  // Neck + Shaded Face behind Helmet Grille
  drawTaperedLimb(ctx, 1 * s, -50 * s, 2 * s, -58 * s, 6.2 * s, 5.4 * s, "#c77d42");
  const faceGrad = ctx.createRadialGradient(5 * s, -67 * s, 2 * s, 2 * s, -66 * s, 14 * s);
  faceGrad.addColorStop(0, "#e5a36b");
  faceGrad.addColorStop(1, "#9a5624");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(2.5 * s, -66 * s, 12.5 * s, 13.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle focused eyes looking down pitch
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(9 * s, -68 * s, 1.5 * s, 0, Math.PI * 2);
  ctx.arc(13.5 * s, -67.5 * s, 1.4 * s, 0, Math.PI * 2);
  ctx.fill();

  // Matte Navy Cricket Helmet Shell + Ear Guard + Visor Peak
  const helmetGrad = ctx.createRadialGradient(-2 * s, -74 * s, 2 * s, 1 * s, -69 * s, 17 * s);
  helmetGrad.addColorStop(0, "#334155");
  helmetGrad.addColorStop(0.5, "#0f172a");
  helmetGrad.addColorStop(1, "#020617");
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(1.5 * s, -68 * s, 15.2 * s, Math.PI * 0.72, Math.PI * 2.04);
  ctx.lineTo(18.5 * s, -70.5 * s); // visor peak
  ctx.lineTo(9 * s, -71 * s);
  ctx.lineTo(-4 * s, -61 * s); // ear/cheek guard
  ctx.lineTo(-10 * s, -57 * s);
  ctx.closePath();
  ctx.fill();

  // Specular helmet rim highlight
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.arc(1.5 * s, -68 * s, 13.5 * s, Math.PI * 1.15, Math.PI * 1.78);
  ctx.stroke();

  // Titanium Face Grille (horizontal + vertical protective bars)
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(8 * s, -67.5 * s);
  ctx.lineTo(18.5 * s, -66 * s);
  ctx.moveTo(7.5 * s, -63.5 * s);
  ctx.lineTo(18 * s, -62.5 * s);
  ctx.moveTo(6.5 * s, -59.5 * s);
  ctx.lineTo(16.5 * s, -59 * s);
  ctx.moveTo(13.5 * s, -69 * s);
  ctx.lineTo(12.5 * s, -58.5 * s);
  ctx.stroke();

  // Bat & Two-Jointed Arms Swing Mechanics
  const shoulderBackX = -15 * s;
  const shoulderFrontX = 14 * s;
  const shoulderY = -44 * s;

  let batRot = -0.35 + Math.sin(timeSec * 3.2) * 0.04;
  let handOffsetX = 15 * s;
  let handOffsetY = -16 * s;

  if (swing.active) {
    const p = swing.progress;
    const isBackward = (swing.dirY ?? 1) < -0.25;
    const sweepStart = isBackward
      ? -1.55
      : swing.dirX < -0.25
      ? -1.45
      : swing.dirX > 0.25
      ? -0.9
      : -1.1;
    const sweepEnd = isBackward
      ? 1.78
      : swing.dirX < -0.25
      ? 1.6
      : swing.dirX > 0.25
      ? 1.25
      : 1.48;
    batRot = sweepStart + (sweepEnd - sweepStart) * Math.min(1, p * 1.15);
    handOffsetX = (15 + swingT * (28 + swing.dirX * 24)) * s;
    handOffsetY = (-16 - swingT * (swing.lofted ? 24 : isBackward ? 16 : 8)) * s;
  }

  // Natural elbow joints for back (top) and front (bottom) arms
  const backElbowX = -17 * s + swingT * 10 * s;
  const backElbowY = -27 * s - swingT * 6 * s;
  const frontElbowX = 21 * s + swingT * 8 * s;
  const frontElbowY = -28 * s - swingT * 7 * s;

  // Jersey sleeves -> forearm skin -> wristbands
  drawTaperedLimb(ctx, shoulderBackX, shoulderY, backElbowX, backElbowY, 5.2 * s, 4.4 * s, "#2563eb");
  drawTaperedLimb(ctx, backElbowX, backElbowY, handOffsetX - 3 * s, handOffsetY, 4.1 * s, 3.2 * s, "#c77d42");

  drawTaperedLimb(ctx, shoulderFrontX, shoulderY, frontElbowX, frontElbowY, 5.2 * s, 4.4 * s, "#1d4ed8");
  drawTaperedLimb(ctx, frontElbowX, frontElbowY, handOffsetX + 1 * s, handOffsetY + 2 * s, 4.1 * s, 3.2 * s, "#d98a4e");

  // Padded Batting Gloves + Wrist Sweatbands
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.roundRect(handOffsetX - 6.5 * s, handOffsetY - 5.5 * s, 13 * s, 11 * s, 4.5 * s);
  ctx.fill();
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.roundRect(handOffsetX - 4 * s, handOffsetY - 3 * s, 8 * s, 6 * s, 2.5 * s);
  ctx.fill();

  // English Willow Cricket Bat (spiral handle + beveled wood grain + spine ridge)
  ctx.save();
  ctx.translate(handOffsetX, handOffsetY);
  ctx.rotate(batRot);

  // Spiral Rubber Handle
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(-3.2 * s, -4 * s, 6.4 * s, 23 * s, 2 * s);
  ctx.fill();
  ctx.strokeStyle = "rgba(249, 115, 22, 0.7)";
  ctx.lineWidth = 1.2 * s;
  for (let gy = 0; gy <= 14; gy += 4.5) {
    ctx.beginPath();
    ctx.moveTo(-2.8 * s, gy * s);
    ctx.lineTo(2.8 * s, (gy + 2) * s);
    ctx.stroke();
  }

  // Bat Blade with Willow Wood Gradient & Edge Bevel
  const willowGrad = ctx.createLinearGradient(-9.5 * s, 18 * s, 9.5 * s, 76 * s);
  willowGrad.addColorStop(0, "#fef3c7");
  willowGrad.addColorStop(0.55, "#f59e0b");
  willowGrad.addColorStop(1, "#b45309");
  ctx.fillStyle = willowGrad;
  ctx.beginPath();
  ctx.moveTo(-3.2 * s, 17 * s);
  ctx.lineTo(-9 * s, 23 * s);
  ctx.lineTo(-9 * s, 72 * s);
  ctx.quadraticCurveTo(0, 77 * s, 9 * s, 72 * s);
  ctx.lineTo(9 * s, 23 * s);
  ctx.lineTo(3.2 * s, 17 * s);
  ctx.closePath();
  ctx.fill();

  // Edge shadow & center spine highlight
  ctx.strokeStyle = "rgba(120, 53, 15, 0.45)";
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.fillRect(-1.2 * s, 21 * s, 2.4 * s, 48 * s);

  // Sponsor-style bat sticker
  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.roundRect(-4.2 * s, 32 * s, 8.4 * s, 21 * s, 2 * s);
  ctx.fill();
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-3.2 * s, 38 * s, 6.4 * s, 4 * s);

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

function getLengthLabel(bounceZ: number): string {
  if (bounceZ <= 0.14) return "Yorker";
  if (bounceZ <= 0.25) return "Full";
  if (bounceZ <= 0.37) return "Good Length";
  return "Short / Bouncer";
}

interface CricketGameProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoomCode?: string | null;
  requestedScope?: PlayScope;
}

export function CricketGame({
  isOpen,
  onClose,
  initialRoomCode,
  requestedScope,
}: CricketGameProps) {
  const [playScope, setPlayScope] = useState<PlayScope>(
    initialRoomCode ? "online" : requestedScope || "solo"
  );
  const [gameState, setGameState] = useState<GameState>("TITLE_MENU");
  const [mode, setMode] = useState<GameMode>("12");
  const [muted, setMuted] = useState(false);

  // Solo / Live Scoreboard State
  const [score, setScore] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [ballsFaced, setBallsFaced] = useState(0);
  const [fours, setFours] = useState(0);
  const [sixes, setSixes] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [isNewBest, setIsNewBest] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<ShotFeedback | null>(null);
  const [celebration, setCelebration] = useState<CelebrationOverlay | null>(null);
  const [ballHistory, setBallHistory] = useState<BallLogEntry[]>([]);
  const [activeEmote, setActiveEmote] = useState<{ id: string; senderName: string; emote: string } | null>(null);
  const [releaseBadge, setReleaseBadge] = useState<{ text: string; tone: "perfect" | "good" | "wayward" } | null>(null);

  // Online 2P State
  const [playerId] = useState<string>(() => getOrCreatePlayerId());
  const [playerName, setPlayerName] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(PLAYER_NAME_KEY) || "";
    } catch {
      return "";
    }
  });
  const [soloRole, setSoloRole] = useState<CricketRole>("batter");
  const [soloBowlReady, setSoloBowlReady] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [preferredRole, setPreferredRole] = useState<CricketRole>("bowler");
  const [joinCodeInput, setJoinCodeInput] = useState(initialRoomCode ? initialRoomCode.toUpperCase() : "");
  const [onlineState, setOnlineState] = useState<MatchStateSnapshot | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] = useState<"idle" | "connecting" | "open">("idle");
  const [copiedKind, setCopiedKind] = useState<"code" | "link" | null>(null);

  // Bowler Controls (used when bowling in Solo vs AI or 2P Online)
  const [bowlType, setBowlType] = useState<DeliveryType>("Fast");
  const [bowlCurve, setBowlCurve] = useState<-1 | 0 | 1>(0);
  const [bowlPace, setBowlPace] = useState<"normal" | "express">("normal");
  const [bowlTarget, setBowlTarget] = useState<{ x: number; bounceZ: number }>({
    x: 0.04,
    bounceZ: 0.27,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const meterNeedleRef = useRef<HTMLDivElement | null>(null);
  const meterPhaseRef = useRef<number>(0.5);
  const meterValueRef = useRef<number>(0.5);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const onlineRoomCodeRef = useRef<string | null>(null);
  const playerNameRef = useRef<string>(playerName);
  const pendingJoinCodeRef = useRef<string | null>(initialRoomCode ? initialRoomCode.toUpperCase() : null);
  const emoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reconnectTick, setReconnectTick] = useState(0);

  const pointerRef = useRef<{ active: boolean; x: number; y: number; time: number }>({
    active: false,
    x: 0,
    y: 0,
    time: 0,
  });

  const simRef = useRef({
    playScope: "solo" as PlayScope,
    soloRole: "batter" as CricketRole,
    soloBowlingPhase: "READY_TO_BOWL" as "READY_TO_BOWL" | "WINDUP" | "FLIGHT" | "POST_BALL",
    aiSwingDone: false,
    paused: false,
    onlineRole: "batter" as CricketRole,
    onlinePhase: "LOBBY" as MatchStateSnapshot["phase"],
    score: 0,
    wickets: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    consecutiveSixes: 0,
    consecutiveWickets: 0,
    shockwaveTtl: 0,
    shockwaveColor: "#fbbf24",
    maxBalls: 12,
    maxWickets: 3,
    mode: "12" as GameMode,
    muted: false,
    phase: "WINDUP" as "WINDUP" | "FLIGHT" | "POST_BALL",
    timer: 0.85,
    windupDuration: 0.85,
    delivery: null as Delivery | null,
    fielders: createFielders(),
    particles: [] as Particle[],
    swing: {
      active: false,
      progress: 0,
      angle: 0,
      power: 1,
      dirX: 0,
      dirY: 1,
      lofted: false,
    } as BatSwing,
    stumpsBroken: 0,
    screenShake: 0,
    boundaryFlash: 0,
    boundaryColor: "#10b981",
    celebrationTtl: 0,
    feedback: null as ShotFeedback | null,
    trail: [] as Array<{ x: number; y: number; alpha: number }>,
    swingCooldown: 0,
    elapsedTime: 0,
    bowlTarget: { x: 0.04, bounceZ: 0.27 },
  });

  useEffect(() => {
    simRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    simRef.current.bowlTarget = bowlTarget;
  }, [bowlTarget]);

  useEffect(() => {
    onlineRoomCodeRef.current = onlineState?.code ?? null;
  }, [onlineState?.code]);

  useEffect(() => {
    playerNameRef.current = playerName;
    try {
      window.localStorage.setItem(PLAYER_NAME_KEY, playerName);
    } catch {
      // Ignore storage error
    }
  }, [playerName]);

  useEffect(() => {
    if (!requestedScope || onlineRoomCodeRef.current) return;
    setPlayScope(requestedScope);
    simRef.current.playScope = requestedScope;
  }, [requestedScope]);

  const maxBallsForMode = (m: GameMode) => (m === "6" ? 6 : m === "12" ? 12 : 999);
  const maxWicketsForMode = (m: GameMode) => (m === "survival" ? 3 : 5);

  const spawnBurst = useCallback(
    (x: number, y: number, colors: string[], count: number, speed = 220, gravity = 320) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.35 + Math.random() * 0.85) * speed;
        const maxLife = 0.55 + Math.random() * 0.55;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 45,
          life: maxLife,
          maxLife,
          size: 2.2 + Math.random() * 3.4,
          color: colors[Math.floor(Math.random() * colors.length)],
          gravity,
        });
      }
    },
    []
  );

  const sendWs = useCallback((msg: ClientCricketMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const applyOnlineSnapshotToSim = useCallback((snap: MatchStateSnapshot) => {
    const sim = simRef.current;
    sim.playScope = "online";
    sim.onlineRole = snap.yourRole;
    sim.onlinePhase = snap.phase;
    sim.score = snap.score;
    sim.wickets = snap.wickets;
    sim.ballsFaced = snap.ballsFaced;
    sim.fours = snap.fours;
    sim.sixes = snap.sixes;
    sim.maxBalls = snap.maxBalls;
    sim.maxWickets = snap.maxWickets;
    sim.mode = snap.mode;

    setScore(snap.score);
    setWickets(snap.wickets);
    setBallsFaced(snap.ballsFaced);
    setFours(snap.fours);
    setSixes(snap.sixes);
    setMode(snap.mode);
    setBallHistory(snap.ballHistory || []);

    if (snap.phase === "READY_TO_BOWL") {
      sim.delivery = null;
      sim.phase = "WINDUP";
      sim.timer = 0.72;
      sim.fielders.forEach((f) => {
        f.diveProgress = 0;
      });
    } else if (snap.phase === "LOBBY") {
      sim.delivery = null;
      setCelebration(null);
      setLastFeedback(null);
      setGameState("TITLE_MENU");
    } else if (snap.phase === "GAME_OVER") {
      setCelebration(null);
      setGameState("GAME_OVER");
    } else {
      setGameState("PLAYING");
    }
  }, []);

  const applyServerDelivery = useCallback(
    (spec: DeliverySpec, snap: MatchStateSnapshot) => {
      applyOnlineSnapshotToSim(snap);
      const sim = simRef.current;
      sim.windupDuration = spec.windupSec;
      sim.timer = spec.windupSec;
      sim.phase = "WINDUP";
      sim.delivery = {
        id: spec.id,
        type: spec.type,
        startX: spec.startX,
        curveX: spec.curveX,
        bounceZ: spec.bounceZ,
        speed: spec.speed,
        bounceHeight: spec.bounceHeight,
        windupSec: spec.windupSec,
        x: spec.startX,
        y: 0.42,
        z: 1.0,
        bounced: false,
        hit: false,
        resolved: false,
        vx: 0,
        vy: 0,
        vz: 0,
        ballTrail: [],
      };
    },
    [applyOnlineSnapshotToSim]
  );

  const applyServerOutcome = useCallback(
    (outcome: BallOutcome, snap: MatchStateSnapshot) => {
      applyOnlineSnapshotToSim(snap);
      const sim = simRef.current;
      const canvas = canvasRef.current;
      const cw = canvas ? canvas.clientWidth : 520;
      const ch = canvas ? canvas.clientHeight : 360;

      if (sim.delivery) {
        sim.delivery.hit = outcome.hit;
        sim.delivery.resolved = true;
        sim.delivery.vx = outcome.vx;
        sim.delivery.vy = outcome.vy;
        sim.delivery.vz = outcome.vz;
      }

      if (outcome.hit) {
        playSound(audioCtxRef, sim.muted, "bat");
        if (!sim.swing.active) {
          sim.swing = {
            active: true,
            progress: 0.15,
            angle: 0,
            power: 1,
            dirX: outcome.swipeHoriz,
            lofted: outcome.lofted,
          };
        }
      }

      if (outcome.runs === 6) {
        sim.screenShake = 0.32;
        sim.boundaryFlash = 1.0;
        sim.boundaryColor = "#f97316";
        spawnBurst(cw * 0.5, ch * 0.58, ["#f97316", "#fde047", "#ffffff"], 22, 250, 250);
        spawnBurst(cw * 0.25, ch * 0.22, ["#f97316", "#fde047", "#fb923c", "#ffffff"], 26, 200, 120);
        spawnBurst(cw * 0.75, ch * 0.2, ["#f97316", "#fde047", "#38bdf8", "#ffffff"], 26, 200, 120);
        playSound(audioCtxRef, sim.muted, "six");
      } else if (outcome.runs === 4) {
        sim.screenShake = 0.16;
        sim.boundaryFlash = 1.0;
        sim.boundaryColor = "#10b981";
        spawnBurst(cw * 0.5, ch * 0.65, ["#10b981", "#a7f3d0", "#ffffff"], 18, 220, 240);
        playSound(audioCtxRef, sim.muted, "boundary");
      } else if (outcome.isWicket) {
        sim.screenShake = 0.32;
        playSound(audioCtxRef, sim.muted, "wicket");
        if (outcome.wicketKind === "bowled") {
          sim.stumpsBroken = 1.25;
          const stumpBurstY = sim.onlineRole === "bowler" ? ch * 0.36 : ch * 0.84;
          spawnBurst(cw * 0.5, stumpBurstY, ["#fde68a", "#ef4444", "#ffffff"], 20, 210, 300);
        } else if (typeof outcome.fielderIndex === "number" && sim.fielders[outcome.fielderIndex]) {
          sim.fielders[outcome.fielderIndex].diveProgress = 1.0;
          spawnBurst(cw * 0.5, ch * 0.5, ["#ef4444", "#fca5a5", "#ffffff"], 18, 180, 220);
        }
      } else if (outcome.hit) {
        spawnBurst(cw * 0.5, ch * 0.65, ["#ffffff", "#cbd5e1"], 8, 120, 220);
      }

      if (outcome.celebration) {
        const cKind = outcome.celebration.kind;
        if (cKind === "hattrick_six" || cKind === "hattrick_wicket" || cKind === "milestone") {
          sim.screenShake = 0.42;
          sim.shockwaveTtl = 1.25;
          sim.shockwaveColor = cKind === "hattrick_wicket" ? "#ef4444" : "#fbbf24";
          const burstColors =
            cKind === "hattrick_wicket"
              ? ["#ef4444", "#fde047", "#ffffff", "#fb923c"]
              : ["#fbbf24", "#f97316", "#fde047", "#ffffff", "#38bdf8"];
          spawnBurst(cw * 0.2, ch * 0.24, burstColors, 28, 230, 140);
          spawnBurst(cw * 0.5, ch * 0.18, burstColors, 34, 260, 130);
          spawnBurst(cw * 0.8, ch * 0.24, burstColors, 28, 230, 140);
          playSound(audioCtxRef, sim.muted, cKind === "milestone" ? "milestone" : "hattrick");
          sim.celebrationTtl = 2.15;
          sim.timer = 2.1;
        } else {
          sim.celebrationTtl = 1.25;
          sim.timer = 1.4;
        }
        setCelebration(outcome.celebration);
      } else {
        sim.timer = 1.4;
      }

      const fb: ShotFeedback = {
        label: outcome.label,
        sublabel: outcome.sublabel,
        tone: outcome.tone,
        ttl: 1.35,
      };
      sim.feedback = fb;
      setLastFeedback(fb);
      sim.phase = "POST_BALL";
    },
    [applyOnlineSnapshotToSim, spawnBurst]
  );

  // Maintain WebSocket connection whenever CricketGame is open in Online mode
  useEffect(() => {
    if (!isOpen || playScope !== "online") {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setSocketStatus("idle");
      return;
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (cancelled) return;
      setSocketStatus("connecting");
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/cricket`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        setSocketStatus("open");
        setOnlineError(null);
        if (pendingJoinCodeRef.current) {
          const codeToJoin = pendingJoinCodeRef.current;
          pendingJoinCodeRef.current = null;
          ws.send(
            JSON.stringify({
              type: "room:join",
              playerId,
              name: playerNameRef.current,
              code: codeToJoin,
            })
          );
        }
      };

      ws.onmessage = (evt) => {
        let data: ServerCricketMessage;
        try {
          data = JSON.parse(evt.data as string) as ServerCricketMessage;
        } catch {
          return;
        }
        if (data.type === "room:error") {
          setOnlineError(data.message);
          return;
        }
        setOnlineError(null);

        if (data.type === "room:state") {
          setOnlineState(data.state);
          applyOnlineSnapshotToSim(data.state);
        } else if (data.type === "match:delivery") {
          setOnlineState(data.state);
          applyServerDelivery(data.delivery, data.state);
        } else if (data.type === "match:batter_swung") {
          if (simRef.current.onlineRole === "bowler" && !simRef.current.swing.active) {
            simRef.current.swing = {
              active: true,
              progress: 0,
              angle: 0,
              power: 1,
              dirX: data.swipeHoriz,
              dirY: data.swipeForward ?? 1,
              lofted: data.lofted,
            };
          }
        } else if (data.type === "match:outcome") {
          setOnlineState(data.state);
          applyServerOutcome(data.outcome, data.state);
        } else if (data.type === "match:emote") {
          setActiveEmote({ id: data.id, senderName: data.senderName, emote: data.emote });
          if (emoteTimerRef.current) clearTimeout(emoteTimerRef.current);
          emoteTimerRef.current = setTimeout(() => setActiveEmote(null), 2400);
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setSocketStatus("idle");
        if (wsRef.current === ws) wsRef.current = null;
        if (onlineRoomCodeRef.current) {
          pendingJoinCodeRef.current = onlineRoomCodeRef.current;
          reconnectTimer = setTimeout(connect, 1200);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [isOpen, playScope, playerId, reconnectTick, applyOnlineSnapshotToSim, applyServerDelivery, applyServerOutcome]);

  const spawnSoloDelivery = useCallback((): Delivery => {
    const types: DeliveryType[] = ["Fast", "Swing", "Spin", "Yorker", "Bouncer"];
    const type = types[Math.floor(Math.random() * types.length)];
    const startX = (Math.random() - 0.5) * 0.62;
    let speed = 0.72 + Math.random() * 0.16;
    let bounceZ = 0.24 + Math.random() * 0.22;
    let curveX = 0;
    let bounceHeight = 0.22;

    if (type === "Fast") {
      speed = 0.9 + Math.random() * 0.14;
      bounceZ = 0.25 + Math.random() * 0.15;
      curveX = (Math.random() - 0.5) * 0.1;
    } else if (type === "Swing") {
      speed = 0.8 + Math.random() * 0.12;
      curveX = (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.16);
    } else if (type === "Spin") {
      speed = 0.58 + Math.random() * 0.1;
      bounceZ = 0.22 + Math.random() * 0.12;
      curveX = (Math.random() > 0.5 ? 1 : -1) * (0.34 + Math.random() * 0.16);
      bounceHeight = 0.28;
    } else if (type === "Yorker") {
      speed = 0.86 + Math.random() * 0.12;
      bounceZ = 0.08 + Math.random() * 0.06;
      bounceHeight = 0.1;
    } else if (type === "Bouncer") {
      speed = 0.84 + Math.random() * 0.12;
      bounceZ = 0.44 + Math.random() * 0.12;
      bounceHeight = 0.45;
    }

    return {
      type,
      startX,
      curveX,
      bounceZ,
      speed,
      bounceHeight,
      x: startX,
      y: 0.42,
      z: 1.0,
      bounced: false,
      hit: false,
      resolved: false,
      vx: 0,
      vy: 0,
      vz: 0,
      ballTrail: [],
    };
  }, []);

  const finishSoloInnings = useCallback(() => {
    const finalScore = simRef.current.score;
    if (simRef.current.soloRole === "batter") {
      setBestScore((prev) => {
        if (finalScore > prev) {
          setIsNewBest(true);
          try {
            localStorage.setItem(HIGH_SCORE_KEY, String(finalScore));
          } catch {
            // Ignore storage error
          }
          return finalScore;
        }
        setIsNewBest(false);
        return prev;
      });
    } else {
      setIsNewBest(false);
    }
    simRef.current.paused = false;
    setIsPaused(false);
    setCelebration(null);
    setGameState("GAME_OVER");
  }, []);

  const toggleSoloPause = useCallback(() => {
    if (simRef.current.playScope !== "solo" || gameState !== "PLAYING") return;
    setIsPaused((prev) => {
      const next = !prev;
      simRef.current.paused = next;
      return next;
    });
  }, [gameState]);

  const startSoloInnings = useCallback(
    (selectedMode: GameMode = mode, selectedRole: CricketRole = soloRole) => {
      const mBalls = maxBallsForMode(selectedMode);
      const mWickets = maxWicketsForMode(selectedMode);

      simRef.current = {
        ...simRef.current,
        playScope: "solo",
        soloRole: selectedRole,
        soloBowlingPhase: "READY_TO_BOWL",
        aiSwingDone: false,
        paused: false,
        onlineRole: "batter",
        onlinePhase: "LOBBY",
        score: 0,
        wickets: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        consecutiveSixes: 0,
        consecutiveWickets: 0,
        shockwaveTtl: 0,
        shockwaveColor: "#fbbf24",
        maxBalls: mBalls,
        maxWickets: mWickets,
        mode: selectedMode,
        muted,
        phase: "WINDUP",
        timer: selectedRole === "bowler" ? 0.72 : 0.85,
        windupDuration: selectedRole === "bowler" ? 0.72 : 0.85,
        delivery: null,
        fielders: createFielders(),
        particles: [],
        swing: {
          active: false,
          progress: 0,
          angle: 0,
          power: 1,
          dirX: 0,
          dirY: 1,
          lofted: false,
        },
        stumpsBroken: 0,
        screenShake: 0,
        boundaryFlash: 0,
        boundaryColor: "#10b981",
        celebrationTtl: 0,
        feedback: null,
        trail: [],
        swingCooldown: 0,
        elapsedTime: 0,
      };

      setIsPaused(false);
      setSoloBowlReady(true);
      setScore(0);
      setWickets(0);
      setBallsFaced(0);
      setFours(0);
      setSixes(0);
      setBallHistory([]);
      setReleaseBadge(null);
      setIsNewBest(false);
      setLastFeedback(null);
      setCelebration(null);
      setGameState("PLAYING");
    },
    [mode, soloRole, muted]
  );

  const handleBowlDelivery = useCallback(() => {
    const sim = simRef.current;
    if (sim.paused) return;

    const meterVal = meterValueRef.current;
    const distFromCenter = Math.abs(meterVal - 0.5);
    const isSweetSpot = distFromCenter <= 0.12;
    const isWayward = distFromCenter >= 0.3;

    const baseSpeed =
      bowlType === "Fast"
        ? 0.94
        : bowlType === "Swing"
        ? 0.84
        : bowlType === "Spin"
        ? 0.62
        : bowlType === "Yorker"
        ? 0.9
        : 0.88;
    const meterSpeedDelta = isSweetSpot ? 0.08 : isWayward ? -0.05 : 0;
    const speed = baseSpeed + (bowlPace === "express" ? 0.08 : 0) + meterSpeedDelta;
    const curveMag = bowlType === "Spin" ? 0.38 : bowlType === "Swing" ? 0.34 : 0.12;
    const curveX = bowlCurve * curveMag * (isSweetSpot ? 1.2 : 1);
    const targetDrift = isWayward ? (meterVal < 0.5 ? -0.1 : 0.1) : 0;
    const effectiveTargetX = Math.max(-0.56, Math.min(0.56, bowlTarget.x + targetDrift));

    if (releaseTimerRef.current) clearTimeout(releaseTimerRef.current);
    setReleaseBadge(
      isSweetSpot
        ? { text: "PERFECT RELEASE! (+Pace & Movement)", tone: "perfect" }
        : isWayward
        ? { text: "WAYWARD RELEASE", tone: "wayward" }
        : { text: "GOOD RELEASE", tone: "good" }
    );
    releaseTimerRef.current = setTimeout(() => setReleaseBadge(null), 1350);

    if (sim.playScope === "online") {
      if (sim.onlineRole !== "bowler" || sim.onlinePhase !== "READY_TO_BOWL") return;
      sendWs({
        type: "match:bowl",
        deliveryType: bowlType,
        targetX: effectiveTargetX,
        bounceZ: bowlTarget.bounceZ,
        curveX,
        speed,
      });
      return;
    }

    if (sim.soloRole !== "bowler" || sim.soloBowlingPhase !== "READY_TO_BOWL") return;

    const clampVal = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    const rawBounce = clampVal(bowlTarget.bounceZ, 0.06, 0.54);
    const bounceZ =
      bowlType === "Yorker"
        ? clampVal(rawBounce, 0.06, 0.16)
        : bowlType === "Bouncer"
        ? clampVal(rawBounce, 0.38, 0.54)
        : rawBounce;
    const bounceHeight =
      bowlType === "Yorker" ? 0.1 : bowlType === "Bouncer" ? 0.45 : bowlType === "Spin" ? 0.29 : 0.22;
    const preTime = (1 - bounceZ) / speed;
    const startX = clampVal(effectiveTargetX - curveX * 0.25 * preTime, -0.55, 0.55);

    sim.windupDuration = 0.72;
    sim.timer = 0.72;
    sim.phase = "WINDUP";
    sim.soloBowlingPhase = "WINDUP";
    sim.aiSwingDone = false;
    sim.stumpsBroken = 0;
    sim.delivery = {
      type: bowlType,
      startX,
      curveX,
      bounceZ,
      speed,
      bounceHeight,
      windupSec: 0.72,
      x: startX,
      y: 0.42,
      z: 1.0,
      bounced: false,
      hit: false,
      resolved: false,
      vx: 0,
      vy: 0,
      vz: 0,
      ballTrail: [],
    };
    setSoloBowlReady(false);
  }, [bowlType, bowlPace, bowlCurve, bowlTarget, sendWs]);

  const selectBowlType = useCallback((nextType: DeliveryType) => {
    setBowlType(nextType);
    if (nextType === "Yorker") {
      setBowlTarget((prev) => ({ ...prev, bounceZ: 0.1 }));
    } else if (nextType === "Bouncer") {
      setBowlTarget((prev) => ({ ...prev, bounceZ: 0.46 }));
    } else if (nextType === "Spin") {
      setBowlTarget((prev) => ({ ...prev, bounceZ: 0.25 }));
      setBowlCurve((prev) => (prev === 0 ? 1 : prev));
    } else if (nextType === "Swing") {
      setBowlTarget((prev) => ({ ...prev, bounceZ: 0.26 }));
      setBowlCurve((prev) => (prev === 0 ? -1 : prev));
    } else {
      setBowlTarget((prev) => ({ ...prev, bounceZ: 0.28 }));
    }
  }, []);

  const checkSoloSpecialCelebration = useCallback(
    (
      prevScore: number,
      runsScored: number,
      isWicketBall: boolean,
      cw: number,
      ch: number
    ): number => {
      const sim = simRef.current;
      if (runsScored === 6) {
        sim.consecutiveSixes += 1;
      } else {
        sim.consecutiveSixes = 0;
      }
      if (isWicketBall) {
        sim.consecutiveWickets += 1;
      } else {
        sim.consecutiveWickets = 0;
      }

      const newScore = prevScore + runsScored;
      const reachedMilestone = ([50, 100, 150, 200] as const).find(
        (m) => prevScore < m && newScore >= m
      );

      let special: CelebrationOverlay | null = null;
      if (sim.consecutiveSixes >= 3) {
        special = {
          kind: "hattrick_six",
          text: "HAT-TRICK!",
          subtext: reachedMilestone
            ? `${sim.consecutiveSixes} SIXES IN A ROW · ${reachedMilestone} RUNS!`
            : `${sim.consecutiveSixes} CONSECUTIVE SIXES!`,
        };
      } else if (sim.consecutiveWickets >= 3) {
        special = {
          kind: "hattrick_wicket",
          text: "HAT-TRICK!",
          subtext: `${sim.consecutiveWickets} CONSECUTIVE WICKETS!`,
        };
      } else if (reachedMilestone) {
        const mLabel =
          reachedMilestone === 50
            ? "HALF CENTURY!"
            : reachedMilestone === 100
            ? "SENSATIONAL CENTURY!"
            : reachedMilestone === 150
            ? "150 RUNS UP!"
            : "DOUBLE CENTURY!";
        special = {
          kind: "milestone",
          text: String(reachedMilestone),
          subtext: mLabel,
        };
      }

      if (!special) return 0;

      sim.screenShake = 0.42;
      sim.shockwaveTtl = 1.25;
      sim.shockwaveColor = special.kind === "hattrick_wicket" ? "#ef4444" : "#fbbf24";
      const burstColors =
        special.kind === "hattrick_wicket"
          ? ["#ef4444", "#fde047", "#ffffff", "#fb923c"]
          : ["#fbbf24", "#f97316", "#fde047", "#ffffff", "#38bdf8"];
      spawnBurst(cw * 0.2, ch * 0.24, burstColors, 28, 230, 140);
      spawnBurst(cw * 0.5, ch * 0.18, burstColors, 34, 260, 130);
      spawnBurst(cw * 0.8, ch * 0.24, burstColors, 28, 230, 140);
      playSound(audioCtxRef, sim.muted, special.kind === "milestone" ? "milestone" : "hattrick");
      sim.celebrationTtl = 2.15;
      setCelebration(special);
      return 2.25;
    },
    [spawnBurst]
  );

  const triggerSwing = useCallback(
    (dx: number, dy: number, speedPx: number) => {
      const sim = simRef.current;
      if (sim.paused) return;
      if (sim.playScope === "online" && sim.onlineRole !== "batter") return;
      if (sim.playScope === "solo" && sim.soloRole === "bowler") return;
      if (sim.swingCooldown > 0 || sim.swing.active) return;

      const angle = Math.atan2(dy, dx);
      const len = Math.hypot(dx, dy) || 1;
      const swipeHoriz = dx / len;
      const swipeForward = -dy / len; // +1 down the ground, 0 square, -1 behind stumps
      const power = Math.min(1.38, Math.max(0.75, speedPx / 410));
      const lofted =
        dy < -20 ||
        (speedPx >= 430 && (Math.abs(swipeHoriz) > 0.48 || swipeForward < -0.25));

      sim.swing = {
        active: true,
        progress: 0,
        angle,
        power,
        dirX: swipeHoriz,
        dirY: swipeForward,
        lofted,
      };
      sim.swingCooldown = 0.24;

      const d = sim.delivery;
      if (sim.playScope === "online") {
        if (sim.phase === "FLIGHT" && d && !d.resolved && d.id) {
          sendWs({
            type: "match:swing",
            deliveryId: d.id,
            zAtSwing: d.z,
            swipeHoriz,
            swipeForward,
            lofted,
            power,
          });
        }
        return;
      }

      // Solo local resolution (360-degree shots)
      const canvas = canvasRef.current;
      const cw = canvas ? canvas.clientWidth : 520;
      const ch = canvas ? canvas.clientHeight : 360;

      if (sim.phase === "FLIGHT" && d && !d.hit && !d.resolved) {
        if (d.z <= 0.26 && d.z >= -0.02) {
          const idealZ = 0.11;
          const timingError = Math.abs(d.z - idealZ);
          const lineDiff = Math.abs(d.x - swipeHoriz * 0.28);

          if (timingError <= 0.115 && lineDiff <= 0.92) {
            d.hit = true;
            d.resolved = true;
            playSound(audioCtxRef, sim.muted, "bat");

            const quality =
              (1 - timingError / 0.12) * 0.65 + (1 - Math.min(1, lineDiff / 0.92)) * 0.35;

            let runs = 1;
            let label = "SINGLE";
            let sublabel = "+1 Run";
            let tone: ShotFeedback["tone"] = "run";

            if (quality >= 0.7 && power >= 0.92 && lofted) {
              runs = 6;
              label = "MAXIMUM SIX!";
              sublabel = "Sailed over the ropes (+6)";
              tone = "six";
              sim.sixes += 1;
              setSixes(sim.sixes);
              sim.screenShake = 0.32;
              sim.boundaryFlash = 1.0;
              sim.boundaryColor = "#f97316";
              spawnBurst(cw * 0.5, ch * 0.78, ["#f97316", "#fde047", "#ffffff"], 22, 260, 260);
              spawnBurst(cw * 0.25, ch * 0.22, ["#f97316", "#fde047", "#fb923c", "#ffffff"], 26, 200, 120);
              spawnBurst(cw * 0.75, ch * 0.2, ["#f97316", "#fde047", "#38bdf8", "#ffffff"], 26, 200, 120);
              sim.celebrationTtl = 1.25;
              setCelebration({ kind: "six", text: "6", subtext: "MAXIMUM SIX!" });
              playSound(audioCtxRef, sim.muted, "six");
            } else if (quality >= 0.54) {
              runs = 4;
              label = "CRACKING FOUR!";
              sublabel = "Raced to the boundary (+4)";
              tone = "four";
              sim.fours += 1;
              setFours(sim.fours);
              sim.screenShake = 0.16;
              sim.boundaryFlash = 1.0;
              sim.boundaryColor = "#10b981";
              spawnBurst(cw * 0.5, ch * 0.78, ["#10b981", "#a7f3d0", "#ffffff"], 18, 220, 240);
              sim.celebrationTtl = 1.15;
              setCelebration({ kind: "four", text: "4", subtext: "BOUNDARY FOUR!" });
              playSound(audioCtxRef, sim.muted, "boundary");
            } else if (quality >= 0.34) {
              runs = 2;
              label = "SOLID COUPLE";
              sublabel = "Placed into the gap (+2)";
              tone = "run";
              spawnBurst(cw * 0.5, ch * 0.78, ["#ffffff", "#cbd5e1"], 8, 120, 220);
            } else {
              spawnBurst(cw * 0.5, ch * 0.78, ["#ffffff", "#cbd5e1"], 6, 100, 220);
            }

            const prevScore = sim.score;
            sim.score += runs;
            sim.ballsFaced += 1;
            setScore(sim.score);
            setBallsFaced(sim.ballsFaced);

            const specialDelay = checkSoloSpecialCelebration(prevScore, runs, false, cw, ch);

            d.vx = swipeHoriz * (1.5 + quality * 1.65) + (Math.random() - 0.5) * 0.16;
            d.vy = lofted ? 1.2 + quality * 0.95 : 0.45 + quality * 0.4;
            d.vz = swipeForward * (1.5 + quality * 1.55);

            setBallHistory((prev) => [
              ...prev,
              { runs, isWicket: false, hit: true, vx: d.vx, vz: d.vz, tone },
            ]);

            const fb: ShotFeedback = { label, sublabel, tone, ttl: 1.35 };
            sim.feedback = fb;
            setLastFeedback(fb);
            sim.phase = "POST_BALL";
            sim.timer = Math.max(1.25, specialDelay);
          } else if (timingError <= 0.15) {
            d.hit = true;
            d.resolved = true;
            playSound(audioCtxRef, sim.muted, "bat");

            if (Math.random() < 0.45) {
              const prevScore = sim.score;
              sim.wickets += 1;
              sim.ballsFaced += 1;
              setWickets(sim.wickets);
              setBallsFaced(sim.ballsFaced);
              sim.screenShake = 0.28;
              playSound(audioCtxRef, sim.muted, "wicket");

              let nearest = sim.fielders[0];
              let bestDist = Infinity;
              sim.fielders.forEach((f) => {
                const dist = Math.hypot(f.x - d.x, f.z - 0.45);
                if (dist < bestDist) {
                  bestDist = dist;
                  nearest = f;
                }
              });
              nearest.diveProgress = 1.0;

              d.vx = (nearest.x - d.x) * 1.3;
              d.vy = 0.85;
              d.vz = (nearest.z - d.z) * 0.9;

              setBallHistory((prev) => [
                ...prev,
                { runs: 0, isWicket: true, hit: true, vx: d.vx, vz: d.vz, tone: "out" },
              ]);

              spawnBurst(cw * 0.5, ch * 0.5, ["#ef4444", "#fca5a5", "#ffffff"], 18, 180, 220);
              sim.celebrationTtl = 1.3;
              setCelebration({ kind: "wicket", text: "OUT!", subtext: "EDGED & CAUGHT" });

              const specialDelay = checkSoloSpecialCelebration(prevScore, 0, true, cw, ch);
              sim.timer = Math.max(1.25, specialDelay);

              const fb: ShotFeedback = {
                label: "EDGED & CAUGHT!",
                sublabel: "Sharp catch by the fielder — Out!",
                tone: "out",
                ttl: 1.4,
              };
              sim.feedback = fb;
              setLastFeedback(fb);
            } else {
              const prevScore = sim.score;
              sim.ballsFaced += 1;
              setBallsFaced(sim.ballsFaced);
              checkSoloSpecialCelebration(prevScore, 0, false, cw, ch);
              d.vx = swipeHoriz * 0.55;
              d.vy = 0.22;
              d.vz = swipeForward * 0.45;
              setBallHistory((prev) => [
                ...prev,
                { runs: 0, isWicket: false, hit: true, vx: d.vx, vz: d.vz, tone: "dot" },
              ]);
              const fb: ShotFeedback = {
                label: "SOFT EDGE",
                sublabel: "No run — watch the line",
                tone: "dot",
                ttl: 1.1,
              };
              sim.feedback = fb;
              setLastFeedback(fb);
              sim.timer = 1.25;
            }
            sim.phase = "POST_BALL";
          }
        }
      }
    },
    [spawnBurst, sendWs, checkSoloSpecialCelebration]
  );

  // Keyboard support (Batter 360° swings, Bowler releases ball, or Solo Pause)
  useEffect(() => {
    if (!isOpen || gameState !== "PLAYING") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (sim.playScope === "solo" && (e.key === "p" || e.key === "P" || e.key === "Escape")) {
        e.preventDefault();
        toggleSoloPause();
        return;
      }
      if (sim.paused) return;

      const isBowlerActive =
        (sim.playScope === "online" && sim.onlineRole === "bowler") ||
        (sim.playScope === "solo" && sim.soloRole === "bowler");

      if (isBowlerActive) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          handleBowlDelivery();
        }
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        triggerSwing(-145, -20, 490);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        triggerSwing(145, -20, 490);
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        e.preventDefault();
        triggerSwing(0, -145, 520);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        const dX = sim.delivery?.x ?? 0;
        triggerSwing(dX < 0 ? -55 : 55, 140, 490);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, gameState, triggerSwing, handleBowlDelivery, toggleSoloPause]);

  // Main Canvas Loop (supports both Batter POV and Online Bowler POV)
  useEffect(() => {
    if (!isOpen || gameState !== "PLAYING") {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener("resize", resize);

    const project = (x: number, y: number, z: number, w: number, h: number, isBowlerCam: boolean) => {
      const horizonY = h * 0.32;
      const creaseY = h * 0.87;
      const viewZ = isBowlerCam ? Math.max(-0.24, 1 - z) : z;
      const viewX = isBowlerCam ? -x : x;
      const depth = 1 / Math.max(0.28, 1 + viewZ * 2.4);
      const normY = 1 - (depth - 0.294) / (1 - 0.294);
      const screenY = creaseY - normY * (creaseY - horizonY) - y * depth * (h * 0.34);
      const halfPitchAtZ = w * 0.22 * depth;
      const screenX = w * 0.5 + viewX * halfPitchAtZ;
      return { x: screenX, y: screenY, scale: depth };
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const sim = simRef.current;
      const isOnline = sim.playScope === "online";
      const isBowlerCam = isOnline
        ? sim.onlineRole === "bowler"
        : sim.soloRole === "bowler";

      if (!sim.paused) {
        sim.elapsedTime += dt;
        if (sim.swingCooldown > 0) sim.swingCooldown = Math.max(0, sim.swingCooldown - dt);
        if (sim.stumpsBroken > 0) sim.stumpsBroken = Math.max(0, sim.stumpsBroken - dt);
        if (sim.screenShake > 0) sim.screenShake = Math.max(0, sim.screenShake - dt);
        if (sim.boundaryFlash > 0) sim.boundaryFlash = Math.max(0, sim.boundaryFlash - dt * 1.15);
        if (sim.shockwaveTtl > 0) sim.shockwaveTtl = Math.max(0, sim.shockwaveTtl - dt);

        if (isBowlerCam && (isOnline ? sim.onlinePhase === "READY_TO_BOWL" : sim.soloBowlingPhase === "READY_TO_BOWL")) {
          meterPhaseRef.current = (meterPhaseRef.current + dt * 2.1) % 2;
          const cyc = meterPhaseRef.current;
          const mVal = cyc <= 1 ? cyc : 2 - cyc;
          meterValueRef.current = mVal;
          if (meterNeedleRef.current) {
            meterNeedleRef.current.style.left = `${(mVal * 100).toFixed(1)}%`;
          }
        }

        if (sim.feedback) {
          sim.feedback.ttl -= dt;
          if (sim.feedback.ttl <= 0) sim.feedback = null;
        }

        if (sim.swing.active) {
          sim.swing.progress += dt * 4.8;
          if (sim.swing.progress >= 1) {
            sim.swing.active = false;
            sim.swing.progress = 0;
          }
        }

        sim.trail = sim.trail
          .map((pt) => ({ ...pt, alpha: pt.alpha - dt * 3.5 }))
          .filter((pt) => pt.alpha > 0.02);

        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            sim.particles.splice(i, 1);
            continue;
          }
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        if (sim.celebrationTtl > 0) {
          sim.celebrationTtl = Math.max(0, sim.celebrationTtl - dt);
          if (sim.celebrationTtl === 0) {
            setCelebration(null);
          }
        }

        sim.fielders.forEach((f) => {
          if (f.diveProgress > 0) {
            f.diveProgress = Math.max(0, f.diveProgress - dt * 1.4);
          }
          if (sim.phase === "POST_BALL" && sim.delivery && sim.delivery.hit) {
            const tx = Math.max(-3.1, Math.min(3.1, sim.delivery.x));
            const tz = Math.max(0.05, Math.min(1.15, sim.delivery.z));
            const dist = Math.hypot(tx - f.x, tz - f.z);
            if (dist < 2.2) {
              f.x += (tx - f.x) * Math.min(1, dt * 3.2);
              f.z += (tz - f.z) * Math.min(1, dt * 2.2);
            }
          } else {
            f.x += (f.baseX - f.x) * Math.min(1, dt * 3.5);
            f.z += (f.baseZ - f.z) * Math.min(1, dt * 3.5);
          }
        });

        // Simulation update
        if (isOnline) {
          if (sim.onlinePhase === "BALL_IN_FLIGHT" && sim.delivery) {
            if (sim.phase === "WINDUP") {
              sim.timer -= dt;
              if (sim.timer <= 0) {
                sim.phase = "FLIGHT";
              }
            } else if (sim.phase === "FLIGHT") {
              const d = sim.delivery;
              d.z -= d.speed * dt;
              d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
              if (d.ballTrail.length > 8) d.ballTrail.shift();

              if (!d.bounced) {
                d.x += d.curveX * 0.25 * dt;
                const t = (1 - d.z) / Math.max(0.05, 1 - d.bounceZ);
                d.y = Math.max(0, 0.42 * (1 - t * t));
                if (d.z <= d.bounceZ) {
                  d.bounced = true;
                  d.y = 0;
                  playSound(audioCtxRef, sim.muted, "bounce");
                }
              } else {
                d.x += d.curveX * 0.72 * dt;
                const postT = (d.bounceZ - d.z) / Math.max(0.05, d.bounceZ);
                d.y = Math.sin(Math.min(1, postT) * Math.PI * 0.78) * d.bounceHeight;
              }

              if (d.z <= 0 && !d.resolved) {
                d.resolved = true;
                if (sim.onlineRole === "batter" && d.id) {
                  sendWs({ type: "match:ball_passed", deliveryId: d.id });
                }
              }
            }
          } else if (sim.phase === "POST_BALL" && sim.delivery && sim.delivery.hit) {
            const d = sim.delivery;
            d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
            if (d.ballTrail.length > 14) d.ballTrail.shift();
            d.x += d.vx * dt;
            d.z += d.vz * dt;
            d.vy -= 2.4 * dt;
            d.y = Math.max(0, d.y + d.vy * dt);
            if (d.y === 0 && d.vy < 0) d.vy = -d.vy * 0.45;
          }
        } else if (sim.soloRole === "bowler") {
          // Solo Bowling vs AI Batter
          if (sim.soloBowlingPhase === "WINDUP" && sim.delivery) {
            sim.timer -= dt;
            if (sim.timer <= 0) {
              sim.soloBowlingPhase = "FLIGHT";
              sim.phase = "FLIGHT";
            }
          } else if (sim.soloBowlingPhase === "FLIGHT" && sim.delivery) {
            const d = sim.delivery;
            d.z -= d.speed * dt;
            d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
            if (d.ballTrail.length > 8) d.ballTrail.shift();

            if (!d.bounced) {
              d.x += d.curveX * 0.25 * dt;
              const t = (1 - d.z) / Math.max(0.05, 1 - d.bounceZ);
              d.y = Math.max(0, 0.42 * (1 - t * t));
              if (d.z <= d.bounceZ) {
                d.bounced = true;
                d.y = 0;
                playSound(audioCtxRef, sim.muted, "bounce");
              }
            } else {
              d.x += d.curveX * 0.72 * dt;
              const postT = (d.bounceZ - d.z) / Math.max(0.05, d.bounceZ);
              d.y = Math.sin(Math.min(1, postT) * Math.PI * 0.78) * d.bounceHeight;
            }

            // AI Batter Decision & Timing in the hitting zone
            if (!sim.aiSwingDone && d.z <= 0.14 && d.z >= 0.04 && !d.resolved) {
              sim.aiSwingDone = true;
              const shotDir = Math.max(-1, Math.min(1, -d.x * 1.15 + (Math.random() - 0.5) * 0.65));
              const lofted = Math.random() < 0.34;
              sim.swing = {
                active: true,
                progress: 0,
                angle: 0,
                power: 1,
                dirX: shotDir,
                lofted,
              };

              // Harder deliveries (yorkers, fast swing/spin, tight stump line) increase miss/edge chance
              const difficulty =
                (d.type === "Yorker" ? 0.22 : d.type === "Bouncer" ? 0.16 : 0.08) +
                Math.min(0.22, Math.abs(d.curveX) * 0.52) +
                (d.speed >= 0.96 ? 0.12 : 0.03) +
                (Math.abs(d.x) <= 0.22 ? 0.08 : 0);

              const roll = Math.random();
              const missThreshold = Math.min(0.46, 0.16 + difficulty * 0.55);
              const edgeThreshold = Math.min(0.68, missThreshold + 0.19);

              if (roll < missThreshold) {
                // Beaten! Let the ball travel on to the stumps
              } else if (roll < edgeThreshold) {
                // Edge! Either caught by fielder or soft dot
                d.hit = true;
                d.resolved = true;
                playSound(audioCtxRef, sim.muted, "bat");
                sim.ballsFaced += 1;
                setBallsFaced(sim.ballsFaced);

                if (Math.random() < 0.55) {
                  sim.wickets += 1;
                  setWickets(sim.wickets);
                  sim.screenShake = 0.28;
                  playSound(audioCtxRef, sim.muted, "wicket");

                  let nearest = sim.fielders[0];
                  let bestDist = Infinity;
                  sim.fielders.forEach((f) => {
                    const dist = Math.hypot(f.x - d.x, f.z - 0.45);
                    if (dist < bestDist) {
                      bestDist = dist;
                      nearest = f;
                    }
                  });
                  nearest.diveProgress = 1.0;

                  d.vx = (nearest.x - d.x) * 1.3;
                  d.vy = 0.85;
                  d.vz = (nearest.z - d.z) * 0.9;
                  setBallHistory((prev) => [
                    ...prev,
                    { runs: 0, isWicket: true, hit: true, vx: d.vx, vz: d.vz, tone: "out" },
                  ]);

                  spawnBurst(w * 0.5, h * 0.42, ["#10b981", "#fde68a", "#ffffff"], 18, 180, 220);
                  sim.celebrationTtl = 1.3;
                  setCelebration({ kind: "wicket", text: "OUT!", subtext: "EDGED & CAUGHT" });
                  const specialDelay = checkSoloSpecialCelebration(sim.score, 0, true, w, h);
                  sim.timer = Math.max(1.3, specialDelay);
                  const fb: ShotFeedback = {
                    label: "WICKET! CAUGHT!",
                    sublabel: "Sharp edge taken in the ring!",
                    tone: "out",
                    ttl: 1.35,
                  };
                  sim.feedback = fb;
                  setLastFeedback(fb);
                } else {
                  checkSoloSpecialCelebration(sim.score, 0, false, w, h);
                  d.vx = shotDir * 0.45;
                  d.vy = 0.22;
                  d.vz = 0.45;
                  setBallHistory((prev) => [
                    ...prev,
                    { runs: 0, isWicket: false, hit: true, vx: d.vx, vz: d.vz, tone: "dot" },
                  ]);
                  const fb: ShotFeedback = {
                    label: "BEATEN / EDGE",
                    sublabel: "Dot ball — great pressure!",
                    tone: "dot",
                    ttl: 1.1,
                  };
                  sim.feedback = fb;
                  setLastFeedback(fb);
                  sim.timer = 1.3;
                }
                sim.soloBowlingPhase = "POST_BALL";
                sim.phase = "POST_BALL";
              } else {
                // AI Batter connects (360-degree shots)!
                d.hit = true;
                d.resolved = true;
                playSound(audioCtxRef, sim.muted, "bat");

                const quality = Math.max(0.2, Math.min(0.95, 0.72 - difficulty * 0.75 + Math.random() * 0.35));
                let runs = 1;
                let label = "AI SINGLE";
                let sublabel = "+1 Run to AI";
                let tone: ShotFeedback["tone"] = "run";

                if (quality >= 0.76 && lofted) {
                  runs = 6;
                  label = "AI SIX!";
                  sublabel = "Dispatched over the rope (+6)";
                  tone = "six";
                  sim.sixes += 1;
                  setSixes(sim.sixes);
                  sim.screenShake = 0.26;
                  sim.boundaryFlash = 1.0;
                  sim.boundaryColor = "#f97316";
                  spawnBurst(w * 0.5, h * 0.36, ["#f97316", "#fde047", "#ffffff"], 18, 220, 220);
                  sim.celebrationTtl = 1.2;
                  setCelebration({ kind: "six", text: "6", subtext: "AI MAXIMUM" });
                  playSound(audioCtxRef, sim.muted, "six");
                } else if (quality >= 0.6) {
                  runs = 4;
                  label = "AI FOUR";
                  sublabel = "Driven through the gap (+4)";
                  tone = "four";
                  sim.fours += 1;
                  setFours(sim.fours);
                  sim.screenShake = 0.14;
                  sim.boundaryFlash = 1.0;
                  sim.boundaryColor = "#10b981";
                  spawnBurst(w * 0.5, h * 0.38, ["#10b981", "#a7f3d0", "#ffffff"], 14, 190, 220);
                  sim.celebrationTtl = 1.1;
                  setCelebration({ kind: "four", text: "4", subtext: "AI BOUNDARY" });
                  playSound(audioCtxRef, sim.muted, "boundary");
                } else if (quality >= 0.42) {
                  runs = 2;
                  label = "AI COUPLE";
                  sublabel = "Two runs pushed (+2)";
                }

                const prevScore = sim.score;
                sim.score += runs;
                sim.ballsFaced += 1;
                setScore(sim.score);
                setBallsFaced(sim.ballsFaced);

                const specialDelay = checkSoloSpecialCelebration(prevScore, runs, false, w, h);

                const aiFwd = Math.random() < 0.18 ? -0.45 : 0.45 + Math.random() * 0.55;
                d.vx = shotDir * (1.35 + quality * 1.45);
                d.vy = lofted ? 1.1 + quality * 0.85 : 0.42 + quality * 0.38;
                d.vz = aiFwd * (1.35 + quality * 1.3);

                setBallHistory((prev) => [
                  ...prev,
                  { runs, isWicket: false, hit: true, vx: d.vx, vz: d.vz, tone },
                ]);

                const fb: ShotFeedback = { label, sublabel, tone, ttl: 1.25 };
                sim.feedback = fb;
                setLastFeedback(fb);
                sim.soloBowlingPhase = "POST_BALL";
                sim.phase = "POST_BALL";
                sim.timer = Math.max(1.3, specialDelay);
              }
            }

            if (d.z <= 0 && !d.resolved) {
              d.resolved = true;
              const hitsStumps = Math.abs(d.x) <= 0.24 && d.y <= 0.36;
              sim.ballsFaced += 1;
              setBallsFaced(sim.ballsFaced);

              if (hitsStumps) {
                sim.wickets += 1;
                setWickets(sim.wickets);
                sim.stumpsBroken = 1.25;
                sim.screenShake = 0.34;
                playSound(audioCtxRef, sim.muted, "wicket");

                setBallHistory((prev) => [
                  ...prev,
                  { runs: 0, isWicket: true, hit: false, vx: 0, vz: 0, tone: "out" },
                ]);

                spawnBurst(w * 0.5, h * 0.36, ["#fde68a", "#ef4444", "#ffffff"], 22, 210, 300);
                sim.celebrationTtl = 1.3;
                setCelebration({ kind: "wicket", text: "OUT!", subtext: "CLEAN BOWLED!" });
                const specialDelay = checkSoloSpecialCelebration(sim.score, 0, true, w, h);
                sim.timer = Math.max(1.25, specialDelay);

                const fb: ShotFeedback = {
                  label: "CLEAN BOWLED!",
                  sublabel: "Shattered the AI stumps!",
                  tone: "out",
                  ttl: 1.4,
                };
                sim.feedback = fb;
                setLastFeedback(fb);
              } else {
                checkSoloSpecialCelebration(sim.score, 0, false, w, h);
                setBallHistory((prev) => [
                  ...prev,
                  { runs: 0, isWicket: false, hit: false, vx: 0, vz: 0, tone: "dot" },
                ]);
                const fb: ShotFeedback = {
                  label: "DOT BALL!",
                  sublabel: "AI batter beaten completely",
                  tone: "dot",
                  ttl: 1.05,
                };
                sim.feedback = fb;
                setLastFeedback(fb);
                sim.timer = 1.25;
              }
              sim.soloBowlingPhase = "POST_BALL";
              sim.phase = "POST_BALL";
            }
          } else if (sim.soloBowlingPhase === "POST_BALL") {
            if (sim.delivery && sim.delivery.hit) {
              const d = sim.delivery;
              d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
              if (d.ballTrail.length > 14) d.ballTrail.shift();
              d.x += d.vx * dt;
              d.z += d.vz * dt;
              d.vy -= 2.4 * dt;
              d.y = Math.max(0, d.y + d.vy * dt);
              if (d.y === 0 && d.vy < 0) d.vy = -d.vy * 0.45;
            }
            sim.timer -= dt;
            if (sim.timer <= 0) {
              const overLimit = sim.ballsFaced >= sim.maxBalls || sim.wickets >= sim.maxWickets;
              if (overLimit) {
                finishSoloInnings();
                return;
              }
              sim.delivery = null;
              sim.soloBowlingPhase = "READY_TO_BOWL";
              sim.phase = "WINDUP";
              setSoloBowlReady(true);
            }
          }
        } else {
          // Solo Batting local simulation
          if (sim.phase === "WINDUP") {
            sim.timer -= dt;
            if (sim.timer <= 0) {
              sim.delivery = spawnSoloDelivery();
              sim.phase = "FLIGHT";
            }
          } else if (sim.phase === "FLIGHT" && sim.delivery) {
            const d = sim.delivery;
            d.z -= d.speed * dt;
            d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
            if (d.ballTrail.length > 8) d.ballTrail.shift();

            if (!d.bounced) {
              d.x += d.curveX * 0.25 * dt;
              const t = (1 - d.z) / Math.max(0.05, 1 - d.bounceZ);
              d.y = Math.max(0, 0.42 * (1 - t * t));
              if (d.z <= d.bounceZ) {
                d.bounced = true;
                d.y = 0;
                playSound(audioCtxRef, sim.muted, "bounce");
              }
            } else {
              d.x += d.curveX * 0.72 * dt;
              const postT = (d.bounceZ - d.z) / Math.max(0.05, d.bounceZ);
              d.y = Math.sin(Math.min(1, postT) * Math.PI * 0.78) * d.bounceHeight;
            }

            if (d.z <= 0 && !d.resolved) {
              d.resolved = true;
              const hitsStumps = Math.abs(d.x) <= 0.24 && d.y <= 0.36;
              sim.ballsFaced += 1;
              setBallsFaced(sim.ballsFaced);

              if (hitsStumps) {
                sim.wickets += 1;
                setWickets(sim.wickets);
                sim.stumpsBroken = 1.25;
                sim.screenShake = 0.34;
                playSound(audioCtxRef, sim.muted, "wicket");

                setBallHistory((prev) => [
                  ...prev,
                  { runs: 0, isWicket: true, hit: false, vx: 0, vz: 0, tone: "out" },
                ]);

                spawnBurst(w * 0.5, h * 0.84, ["#fde68a", "#ef4444", "#ffffff"], 20, 210, 320);
                sim.celebrationTtl = 1.3;
                setCelebration({ kind: "wicket", text: "OUT!", subtext: "CLEAN BOWLED" });
                const specialDelay = checkSoloSpecialCelebration(sim.score, 0, true, w, h);
                sim.timer = Math.max(1.2, specialDelay);

                const fb: ShotFeedback = {
                  label: "CLEAN BOWLED!",
                  sublabel: "Right through the gate — Out!",
                  tone: "out",
                  ttl: 1.4,
                };
                sim.feedback = fb;
                setLastFeedback(fb);
              } else {
                checkSoloSpecialCelebration(sim.score, 0, false, w, h);
                setBallHistory((prev) => [
                  ...prev,
                  { runs: 0, isWicket: false, hit: false, vx: 0, vz: 0, tone: "dot" },
                ]);
                const fb: ShotFeedback = {
                  label: "PLAYED & MISSED",
                  sublabel: "Dot ball — kept past the stumps",
                  tone: "dot",
                  ttl: 1.05,
                };
                sim.feedback = fb;
                setLastFeedback(fb);
                sim.timer = 1.2;
              }
              sim.phase = "POST_BALL";
            }
          } else if (sim.phase === "POST_BALL") {
            if (sim.delivery && sim.delivery.hit) {
              const d = sim.delivery;
              d.ballTrail.push({ x: d.x, y: d.y, z: d.z });
              if (d.ballTrail.length > 14) d.ballTrail.shift();
              d.x += d.vx * dt;
              d.z += d.vz * dt;
              d.vy -= 2.4 * dt;
              d.y = Math.max(0, d.y + d.vy * dt);
              if (d.y === 0 && d.vy < 0) d.vy = -d.vy * 0.45;
            }
            sim.timer -= dt;
            if (sim.timer <= 0) {
              const overLimit = sim.ballsFaced >= sim.maxBalls || sim.wickets >= sim.maxWickets;
              if (overLimit) {
                finishSoloInnings();
                return;
              }
              sim.delivery = null;
              sim.phase = "WINDUP";
              sim.timer = sim.windupDuration;
            }
          }
        }
      }

      // --- RENDER SCENE ---
      ctx.save();
      if (sim.screenShake > 0) {
        const mag = sim.screenShake * 16;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      ctx.clearRect(-20, -20, w + 40, h + 40);

      // 1. Night Stadium Sky, Stands & Floodlights
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.44);
      skyGrad.addColorStop(0, "#070c18");
      skyGrad.addColorStop(0.65, "#101e34");
      skyGrad.addColorStop(1, "#162a47");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.46);

      [w * 0.16, w * 0.84].forEach((lx) => {
        const glow = ctx.createRadialGradient(lx, h * 0.09, 2, lx, h * 0.09, 86);
        glow.addColorStop(0, "rgba(255, 248, 220, 0.62)");
        glow.addColorStop(1, "rgba(255, 248, 220, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, h * 0.09, 86, 0, Math.PI * 2);
        ctx.fill();
      });

      // Curved stadium seating bowl behind boundary
      const bStartY = h * 0.43;
      const bCtrlY = h * 0.18; // quadratic midpoint at t=0.5 is 0.305 * h
      const bPeakY = 0.25 * bStartY + 0.5 * bCtrlY + 0.25 * bStartY;

      ctx.fillStyle = "#0e1726";
      ctx.beginPath();
      ctx.moveTo(0, bStartY - h * 0.07);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY - h * 0.085, w, bStartY - h * 0.07);
      ctx.lineTo(w, bStartY);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY, 0, bStartY);
      ctx.closePath();
      ctx.fill();

      // Subtle crowd & tiered seating lights along the bowl
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1.5;
      [0.024, 0.048].forEach((tierOffset) => {
        ctx.beginPath();
        ctx.moveTo(0, bStartY - h * tierOffset);
        ctx.quadraticCurveTo(w * 0.5, bCtrlY - h * tierOffset, w, bStartY - h * tierOffset);
        ctx.stroke();
      });

      // Sightscreen at straight boundary center
      ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
      ctx.fillRect(w * 0.5 - w * 0.08, bPeakY - h * 0.055, w * 0.16, h * 0.048);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.strokeRect(w * 0.5 - w * 0.08, bPeakY - h * 0.055, w * 0.16, h * 0.048);

      // 2. Curved Outfield Turf Bowl
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, bStartY);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY, w, bStartY);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.clip();

      const turfGrad = ctx.createLinearGradient(0, bPeakY, 0, h);
      turfGrad.addColorStop(0, "#0b462b");
      turfGrad.addColorStop(0.45, "#115e3b");
      turfGrad.addColorStop(1, "#0a3822");
      ctx.fillStyle = turfGrad;
      ctx.fillRect(0, bPeakY - 4, w, h - bPeakY + 8);

      // Subtle mowed outfield grass bands
      for (let band = 0; band < 7; band++) {
        if (band % 2 === 1) continue;
        const yTop = bPeakY + band * ((h - bPeakY) / 7);
        const yBand = (h - bPeakY) / 7;
        ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
        ctx.fillRect(0, yTop, w, yBand);
      }

      // 30-yard Inner Fielding Circle (dashed elliptical ring)
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.17)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.62, w * 0.36, h * 0.23, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // Stadium Boundary Cushions / Padded Perimeter Skirt along curved arc
      const cushionSegs = 18;
      const flashActive = sim.boundaryFlash > 0;
      for (let seg = 0; seg < cushionSegs; seg++) {
        const t0 = seg / cushionSegs;
        const t1 = (seg + 1) / cushionSegs;
        const qx = (t: number) => (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * (w * 0.5) + t * t * w;
        const qy = (t: number) => (1 - t) * (1 - t) * bStartY + 2 * (1 - t) * t * bCtrlY + t * t * bStartY;
        const x0 = qx(t0);
        const y0 = qy(t0);
        const x1 = qx(t1);
        const y1 = qy(t1);
        const padH = 9;

        const isAlt = seg % 2 === 0;
        ctx.fillStyle = flashActive
          ? sim.boundaryColor === "#f97316"
            ? isAlt
              ? `rgba(249, 115, 22, ${0.45 + sim.boundaryFlash * 0.45})`
              : "#1e293b"
            : isAlt
            ? `rgba(16, 185, 129, ${0.45 + sim.boundaryFlash * 0.45})`
            : "#1e293b"
          : isAlt
          ? "#172554"
          : "#0f172a";

        ctx.beginPath();
        ctx.moveTo(x0, y0 - padH);
        ctx.lineTo(x1, y1 - padH);
        ctx.lineTo(x1, y1 + 1);
        ctx.lineTo(x0, y0 + 1);
        ctx.closePath();
        ctx.fill();

        // Top bevel highlight on each cushion block
        ctx.strokeStyle = isAlt ? "rgba(249, 115, 22, 0.55)" : "rgba(255, 255, 255, 0.24)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0 - padH);
        ctx.lineTo(x1, y1 - padH);
        ctx.stroke();
      }

      // Boundary Rope (curved rope resting just inside the cushions)
      const ropeOffset = 6;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, bStartY + ropeOffset + 1.5);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY + ropeOffset + 1.5, w, bStartY + ropeOffset + 1.5);
      ctx.stroke();

      ctx.strokeStyle = flashActive
        ? sim.boundaryColor
        : "rgba(248, 250, 252, 0.78)";
      ctx.lineWidth = flashActive ? 4.2 : 2.8;
      ctx.beginPath();
      ctx.moveTo(0, bStartY + ropeOffset);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY + ropeOffset, w, bStartY + ropeOffset);
      ctx.stroke();

      // Rope twist texture dashes
      ctx.save();
      ctx.strokeStyle = flashActive ? "rgba(255, 255, 255, 0.75)" : "rgba(15, 23, 42, 0.26)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(0, bStartY + ropeOffset);
      ctx.quadraticCurveTo(w * 0.5, bCtrlY + ropeOffset, w, bStartY + ropeOffset);
      ctx.stroke();
      ctx.restore();

      // Boundary distance markers on flanks (e.g. 68m / 72m)
      ctx.save();
      ctx.font = "700 9px ui-monospace, SFMono-Regular, monospace";
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.textAlign = "center";
      ctx.fillText("68m", w * 0.14, bStartY - h * 0.056);
      ctx.fillText("74m", w * 0.5, bPeakY - h * 0.015);
      ctx.fillText("68m", w * 0.86, bStartY - h * 0.056);
      ctx.restore();

      if (flashActive) {
        ctx.save();
        ctx.strokeStyle =
          sim.boundaryColor === "#f97316"
            ? `rgba(249, 115, 22, ${sim.boundaryFlash * 0.5})`
            : `rgba(16, 185, 129, ${sim.boundaryFlash * 0.5})`;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(0, bStartY + ropeOffset);
        ctx.quadraticCurveTo(w * 0.5, bCtrlY + ropeOffset, w, bStartY + ropeOffset);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Perspective Clay Pitch
      const farLeft = project(-1.05, 0, isBowlerCam ? 0 : 1, w, h, isBowlerCam);
      const farRight = project(1.05, 0, isBowlerCam ? 0 : 1, w, h, isBowlerCam);
      const nearLeft = project(-1.12, 0, isBowlerCam ? 1 : 0, w, h, isBowlerCam);
      const nearRight = project(1.12, 0, isBowlerCam ? 1 : 0, w, h, isBowlerCam);

      const pitchGrad = ctx.createLinearGradient(0, farLeft.y, 0, nearLeft.y);
      pitchGrad.addColorStop(0, "#a6855c");
      pitchGrad.addColorStop(1, "#cfa979");
      ctx.fillStyle = pitchGrad;
      ctx.beginPath();
      ctx.moveTo(farLeft.x, farLeft.y);
      ctx.lineTo(farRight.x, farRight.y);
      ctx.lineTo(nearRight.x, nearRight.y);
      ctx.lineTo(nearLeft.x, nearLeft.y);
      ctx.closePath();
      ctx.fill();

      // Popping Crease & Timing Zone (at Batter's end z = 0.09)
      const creaseL = project(-1.2, 0, 0.09, w, h, isBowlerCam);
      const creaseR = project(1.2, 0, 0.09, w, h, isBowlerCam);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(creaseL.x, creaseL.y);
      ctx.lineTo(creaseR.x, creaseR.y);
      ctx.stroke();

      const waitingBowlerAim = isBowlerCam && (isOnline ? sim.onlinePhase === "READY_TO_BOWL" : sim.soloBowlingPhase === "READY_TO_BOWL");

      if (!isBowlerCam) {
        const sweetFarL = project(-0.9, 0, 0.18, w, h, false);
        const sweetFarR = project(0.9, 0, 0.18, w, h, false);
        const sweetNearL = project(-0.95, 0, 0.04, w, h, false);
        const sweetNearR = project(0.95, 0, 0.04, w, h, false);
        ctx.fillStyle = "rgba(249, 115, 22, 0.12)";
        ctx.beginPath();
        ctx.moveTo(sweetFarL.x, sweetFarL.y);
        ctx.lineTo(sweetFarR.x, sweetFarR.y);
        ctx.lineTo(sweetNearR.x, sweetNearR.y);
        ctx.lineTo(sweetNearL.x, sweetNearL.y);
        ctx.closePath();
        ctx.fill();
      } else if (waitingBowlerAim) {
        // Subtle length zone lines so Bowler can easily place Yorker / Full / Good / Short balls
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = 1;
        [0.14, 0.25, 0.37].forEach((zoneZ) => {
          const zl = project(-1.02, 0, zoneZ, w, h, true);
          const zr = project(1.02, 0, zoneZ, w, h, true);
          ctx.beginPath();
          ctx.moveTo(zl.x, zl.y);
          ctx.lineTo(zr.x, zr.y);
          ctx.stroke();
        });
        ctx.restore();

        // Bowler Pitch Aim Reticle (interactive spot)
        const targetPt = project(sim.bowlTarget.x, 0, sim.bowlTarget.bounceZ, w, h, true);
        const pulse = 1 + Math.sin(sim.elapsedTime * 5) * 0.14;
        ctx.strokeStyle = "rgba(249, 115, 22, 0.92)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          targetPt.x,
          targetPt.y,
          16 * targetPt.scale * pulse,
          7 * targetPt.scale * pulse,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        ctx.fillStyle = "rgba(249, 115, 22, 0.45)";
        ctx.beginPath();
        ctx.ellipse(targetPt.x, targetPt.y, 6 * targetPt.scale, 2.8 * targetPt.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Fielders in the Outfield
      const isBallInOutfield = sim.phase === "POST_BALL" && Boolean(sim.delivery?.hit);
      sim.fielders.forEach((f) => {
        const pt = project(f.x, 0, f.z, w, h, isBowlerCam);
        drawFielder(ctx, pt.x, pt.y, pt.scale, f, sim.elapsedTime, isBallInOutfield);
      });

      if (isBowlerCam) {
        // BOWLER POV: Distant Batter & Batter's Stumps at far end (z = 0)
        const farStumps = project(0, 0, 0, w, h, true);
        [-7, 0, 7].forEach((ox, idx) => {
          ctx.save();
          ctx.translate(farStumps.x + ox, farStumps.y);
          if (sim.stumpsBroken > 0) {
            const prog = 1.25 - sim.stumpsBroken;
            const tilt = (idx - 1) * 0.55 * Math.min(1, prog * 3.5);
            const flyY = -Math.sin(Math.min(1, prog * 2) * Math.PI) * 10;
            ctx.translate((idx - 1) * prog * 10, flyY);
            ctx.rotate(tilt);
          }
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(-1.5, -24, 3, 24);
          ctx.restore();
        });

        const farBatterPt = project(0.32, 0, 0.04, w, h, true);
        drawDistantBatter(ctx, farBatterPt.x, farBatterPt.y, farBatterPt.scale, sim.swing, sim.elapsedTime);

        // Near Bowler (side of foreground crease)
        const deliveryRunning = isOnline
          ? sim.onlinePhase === "BALL_IN_FLIGHT"
          : sim.soloBowlingPhase === "WINDUP" || sim.soloBowlingPhase === "FLIGHT";
        const windupProgress = waitingBowlerAim
          ? 0
          : sim.phase === "WINDUP"
          ? 1 - Math.max(0, sim.timer) / sim.windupDuration
          : 1;
        const bowlerZ = sim.phase === "WINDUP" && deliveryRunning ? 1.12 - windupProgress * 0.14 : 1.02;
        const bowlerStartX = sim.delivery ? sim.delivery.startX : 0.42;
        const nearBowlerPt = project(bowlerStartX, 0, bowlerZ, w, h, true);
        drawBowler(
          ctx,
          nearBowlerPt.x,
          nearBowlerPt.y,
          nearBowlerPt.scale * 0.9,
          waitingBowlerAim ? "POST_BALL" : sim.phase,
          windupProgress
        );
      } else {
        // BATTER POV: Far bowler stumps & articulated bowler
        const bowlerEndStumps = project(0, 0, 1, w, h, false);
        ctx.fillStyle = "#e2e8f0";
        [-5, 0, 5].forEach((offset) => {
          ctx.fillRect(bowlerEndStumps.x + offset - 1, bowlerEndStumps.y - 16, 2, 16);
        });

        const waitingForBowler = isOnline && sim.onlinePhase === "READY_TO_BOWL";
        const windupProgress = waitingForBowler
          ? 0
          : sim.phase === "WINDUP"
          ? 1 - Math.max(0, sim.timer) / sim.windupDuration
          : 1;
        const bowlerZ = sim.phase === "WINDUP" && !waitingForBowler ? 1.24 - windupProgress * 0.24 : 1.0;
        const bowlerStartX = sim.delivery ? sim.delivery.startX : -0.25;
        const bowlerPt = project(bowlerStartX, 0, bowlerZ, w, h, false);
        drawBowler(
          ctx,
          bowlerPt.x,
          bowlerPt.y,
          bowlerPt.scale,
          waitingForBowler ? "POST_BALL" : sim.phase,
          windupProgress
        );
      }

      // 6. Pitch Bounce Marker during Flight
      if (sim.phase === "FLIGHT" && sim.delivery && !sim.delivery.bounced) {
        const d = sim.delivery;
        const target = project(d.x + d.curveX * 0.12, 0, d.bounceZ, w, h, isBowlerCam);
        ctx.strokeStyle = "rgba(249, 115, 22, 0.58)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(target.x, target.y, 12 * target.scale, 5 * target.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 7. Ball Comet Trail & Cricket Ball (visible across full 360-degree ground)
      if (
        sim.delivery &&
        !waitingBowlerAim &&
        !(isOnline && sim.onlinePhase === "READY_TO_BOWL") &&
        sim.delivery.z > -0.35 &&
        sim.delivery.z <= 2.5
      ) {
        const d = sim.delivery;
        if (d.hit && d.ballTrail.length > 1) {
          ctx.lineCap = "round";
          for (let i = 1; i < d.ballTrail.length; i++) {
            const p0 = project(d.ballTrail[i - 1].x, d.ballTrail[i - 1].y, d.ballTrail[i - 1].z, w, h, isBowlerCam);
            const p1 = project(d.ballTrail[i].x, d.ballTrail[i].y, d.ballTrail[i].z, w, h, isBowlerCam);
            const alpha = i / d.ballTrail.length;
            ctx.strokeStyle =
              sim.boundaryColor === "#f97316" && sim.boundaryFlash > 0
                ? `rgba(249, 115, 22, ${alpha * 0.75})`
                : `rgba(255, 255, 255, ${alpha * 0.55})`;
            ctx.lineWidth = Math.max(1.5, 6 * alpha * p1.scale);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        const groundPt = project(d.x, 0, d.z, w, h, isBowlerCam);
        const ballPt = project(d.x, d.y, d.z, w, h, isBowlerCam);
        const radius = Math.max(3, Math.min(18, 13 * ballPt.scale));

        ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
        ctx.beginPath();
        ctx.ellipse(groundPt.x, groundPt.y, radius * 0.95, radius * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        const ballGrad = ctx.createRadialGradient(
          ballPt.x - radius * 0.3,
          ballPt.y - radius * 0.3,
          radius * 0.1,
          ballPt.x,
          ballPt.y,
          radius
        );
        ballGrad.addColorStop(0, "#f87171");
        ballGrad.addColorStop(0.55, "#dc2626");
        ballGrad.addColorStop(1, "#7f1d1d");
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(ballPt.x, ballPt.y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(255,255,255,0.68)";
        ctx.lineWidth = Math.max(1, radius * 0.14);
        ctx.beginPath();
        ctx.arc(ballPt.x, ballPt.y, radius * 0.68, -0.5, 1.3);
        ctx.stroke();
      }

      // 8 & 9. Foreground Stumps & Batter (Batter POV only)
      if (!isBowlerCam) {
        const stumpY = h * 0.96;
        const stumpTop = h * 0.8;
        const stumpOffsets = [-22, 0, 22];
        stumpOffsets.forEach((ox, idx) => {
          ctx.save();
          ctx.translate(w * 0.5 + ox, stumpY);
          if (sim.stumpsBroken > 0) {
            const prog = 1.25 - sim.stumpsBroken;
            const tilt = (idx - 1) * 0.52 * Math.min(1, prog * 3.5);
            const flyY = -Math.sin(Math.min(1, prog * 2) * Math.PI) * 14;
            ctx.translate((idx - 1) * prog * 18, flyY);
            ctx.rotate(tilt);
          }
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(-3.5, -(stumpY - stumpTop), 7, stumpY - stumpTop);
          ctx.restore();
        });

        if (sim.stumpsBroken <= 0) {
          ctx.fillStyle = "#fef3c7";
          ctx.fillRect(w * 0.5 - 22, stumpTop - 3, 20, 3);
          ctx.fillRect(w * 0.5 + 2, stumpTop - 3, 20, 3);
        } else {
          const prog = 1.25 - sim.stumpsBroken;
          [-12, 12].forEach((bx, idx) => {
            ctx.save();
            ctx.translate(
              w * 0.5 + bx + (idx === 0 ? -1 : 1) * prog * 45,
              stumpTop - prog * 95 + prog * prog * 65
            );
            ctx.rotate(prog * (idx === 0 ? -9 : 11));
            ctx.fillStyle = "#fef3c7";
            ctx.fillRect(-9, -2, 18, 3.5);
            ctx.restore();
          });
        }

        drawBatter(ctx, w, h, sim.swing, sim.elapsedTime);
      }

      // 10. Pointer Swipe Trail (Batter)
      if (!isBowlerCam && sim.trail.length > 1) {
        ctx.lineCap = "round";
        for (let i = 1; i < sim.trail.length; i++) {
          const p0 = sim.trail[i - 1];
          const p1 = sim.trail[i];
          ctx.strokeStyle = `rgba(249, 115, 22, ${p1.alpha * 0.85})`;
          ctx.lineWidth = 6 * p1.alpha;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // 11. Particles & Shockwave Rings for Hat-Trick / Milestones
      sim.particles.forEach((p) => {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (sim.shockwaveTtl > 0) {
        const prog = 1 - sim.shockwaveTtl / 1.25;
        ctx.save();
        [0, 0.18].forEach((offset) => {
          const rp = Math.max(0, Math.min(1, prog - offset));
          if (rp <= 0) return;
          ctx.strokeStyle = sim.shockwaveColor;
          ctx.globalAlpha = (1 - rp) * 0.72;
          ctx.lineWidth = Math.max(1.5, 7 * (1 - rp));
          ctx.beginPath();
          ctx.ellipse(w * 0.5, h * 0.42, rp * w * 0.55, rp * h * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 12. Top-left Status Badge
      ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
      ctx.beginPath();
      if (waitingBowlerAim || (isOnline && sim.onlinePhase === "READY_TO_BOWL")) {
        const label = isBowlerCam
          ? `Tap pitch to aim · ${getLengthLabel(sim.bowlTarget.bounceZ)}`
          : "Bowler's turn — Get ready at crease";
        ctx.roundRect(12, 12, isBowlerCam ? 198 : 226, 24, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText(label, 22, 28);
      } else if (sim.phase === "FLIGHT" && sim.delivery) {
        ctx.roundRect(12, 12, 116, 24, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
        ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText(`Ball: ${sim.delivery.type}`, 22, 28);
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [isOpen, gameState, spawnSoloDelivery, spawnBurst, finishSoloInnings, sendWs, checkSoloSpecialCelebration]);

  // Inverse pitch projection for Bowler target placement
  const aimFromPointer = (clientX: number, clientY: number, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const horizonY = h * 0.32;
    const creaseY = h * 0.87;
    if (py < horizonY || py > creaseY) return;

    const normY = (creaseY - py) / (creaseY - horizonY);
    const depth = 0.294 + (1 - normY) * (1 - 0.294);
    const viewZ = Math.max(0.05, Math.min(0.95, (1 / depth - 1) / 2.4));
    const bounceZ = Math.max(0.06, Math.min(0.54, 1 - viewZ));
    const halfPitchAtZ = w * 0.22 * depth;
    const viewX = (px - w * 0.5) / Math.max(12, halfPitchAtZ);
    const targetX = Math.max(-0.56, Math.min(0.56, -viewX));
    setBowlTarget({ x: targetX, bounceZ });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== "PLAYING" || isPaused) return;
    const isBowlerActive =
      (playScope === "online" && onlineState?.yourRole === "bowler") ||
      (playScope === "solo" && soloRole === "bowler");
    const canAim =
      playScope === "online" ? onlineState?.phase === "READY_TO_BOWL" : soloBowlReady;

    if (isBowlerActive) {
      if (canAim) {
        aimFromPointer(e.clientX, e.clientY, e.currentTarget);
      }
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current = { active: true, x, y, time: performance.now() };
    simRef.current.trail = [{ x, y, alpha: 1 }];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== "PLAYING" || isPaused) return;
    const isBowlerActive =
      (playScope === "online" && onlineState?.yourRole === "bowler") ||
      (playScope === "solo" && soloRole === "bowler");
    const canAim =
      playScope === "online" ? onlineState?.phase === "READY_TO_BOWL" : soloBowlReady;

    if (isBowlerActive) {
      if (e.buttons === 1 && canAim) {
        aimFromPointer(e.clientX, e.clientY, e.currentTarget);
      }
      return;
    }
    if (!pointerRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    simRef.current.trail.push({ x, y, alpha: 1 });

    const dx = x - pointerRef.current.x;
    const dy = y - pointerRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist >= 34) {
      const elapsedSec = Math.max(0.03, (performance.now() - pointerRef.current.time) / 1000);
      triggerSwing(dx, dy, dist / elapsedSec);
      pointerRef.current.active = false;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== "PLAYING" || isPaused) return;
    const isBowlerActive =
      (playScope === "online" && onlineState?.yourRole === "bowler") ||
      (playScope === "solo" && soloRole === "bowler");
    if (isBowlerActive) return;
    if (!pointerRef.current.active) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - pointerRef.current.x;
    const dy = y - pointerRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 34) {
      triggerSwing(dx || 0, dy || -80, 400);
    } else {
      const elapsedSec = Math.max(0.03, (performance.now() - pointerRef.current.time) / 1000);
      triggerSwing(dx, dy, dist / elapsedSec);
    }
    pointerRef.current.active = false;
  };

  const copyShare = (kind: "code" | "link") => {
    if (!onlineState?.code) return;
    const text =
      kind === "code"
        ? onlineState.code
        : `${window.location.origin}/?cricket=${onlineState.code}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKind(kind);
    setTimeout(() => setCopiedKind(null), 1800);
  };

  const handleCreateRoom = () => {
    setOnlineError(null);
    sendWs({
      type: "room:create",
      playerId,
      name: playerName,
      preferredRole,
      mode,
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) {
      setOnlineError("Enter the 6-character room code.");
      return;
    }
    setOnlineError(null);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      sendWs({ type: "room:join", playerId, name: playerName, code: cleaned });
    } else {
      pendingJoinCodeRef.current = cleaned;
    }
  };

  const handleLeaveRoom = () => {
    sendWs({ type: "room:leave" });
    setOnlineState(null);
    setOnlineError(null);
    setGameState("TITLE_MENU");
  };

  const switchScope = (nextScope: PlayScope) => {
    if (nextScope === playScope) return;
    if (nextScope === "solo") {
      if (onlineState) sendWs({ type: "room:leave" });
      setOnlineState(null);
      simRef.current.playScope = "solo";
      setGameState("TITLE_MENU");
    } else {
      simRef.current.playScope = "online";
      setGameState("TITLE_MENU");
    }
    setOnlineError(null);
    setPlayScope(nextScope);
  };

  const oversText = `${Math.floor(ballsFaced / 6)}.${ballsFaced % 6}`;
  const strikeRate = ballsFaced > 0 ? Math.round((score / ballsFaced) * 100) : 0;
  const economyRate = ballsFaced > 0 ? ((score / ballsFaced) * 6).toFixed(1) : "0.0";
  const connectedPlayers = onlineState?.players.filter((p) => p.connected) ?? [];
  const opponentConnected = connectedPlayers.length >= 2;
  const isBowlerOnline = playScope === "online" && onlineState?.yourRole === "bowler";
  const isSoloBowler = playScope === "solo" && soloRole === "bowler";
  const isBowlerView = isBowlerOnline || isSoloBowler;
  const youInfo = onlineState?.players.find((p) => p.role === onlineState.yourRole);
  const friendInfo = onlineState?.players.find((p) => p.role !== onlineState.yourRole);
  const youLabel = youInfo?.name || playerName.trim() || "You";
  const friendLabel = friendInfo?.name || "Friend";
  const youSeriesWins =
    youInfo && onlineState?.seriesWins ? (onlineState.seriesWins[youInfo.playerId] ?? 0) : 0;
  const friendSeriesWins =
    friendInfo && onlineState?.seriesWins ? (onlineState.seriesWins[friendInfo.playerId] ?? 0) : 0;
  const seriesTies = onlineState?.seriesTies ?? 0;
  const hasSeriesPlayed = youSeriesWins + friendSeriesWins + seriesTies > 0;

  const overCount = ballHistory.length;
  const overSliceStart =
    overCount > 0 && overCount % 6 === 0
      ? overCount - 6
      : Math.floor(overCount / 6) * 6;
  const currentOverBalls = ballHistory.slice(overSliceStart, overSliceStart + 6);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="cricket-game"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-3xl mx-auto mb-12"
        >
          <div className="glass rounded-[28px] sm:rounded-[32px] p-3.5 sm:p-7 relative overflow-hidden">
            {/* Header Bar */}
            <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl glass-inner flex items-center justify-center text-accent shrink-0">
                  <div className="flex items-center -space-x-1">
                    <CricketBatIcon size={16} />
                    <CricketBallIcon size={13} className="text-foreground/85" />
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-xl font-black tracking-tight text-foreground truncate">
                    Gully Cricket Arena
                  </h3>
                  <p className="text-[11px] sm:text-xs text-brand-muted truncate">
                    {playScope === "online"
                      ? onlineState
                        ? `Room ${onlineState.code} · Inn ${onlineState.innings}/2 · ${youLabel} (${onlineState.yourRole === "batter" ? "Batting" : "Bowling"}) vs ${friendInfo ? friendLabel : "Waiting"}`
                        : "2-Player Online · Bowl first in Innings 1, then bat to chase"
                      : soloRole === "bowler"
                      ? "Bowler POV · Aim on pitch and bowl out the AI batter"
                      : "Batter POV · Swipe or use arrow keys to time your shot"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {gameState === "PLAYING" && playScope === "solo" && (
                  <button
                    type="button"
                    onClick={toggleSoloPause}
                    className="px-2.5 sm:px-3 py-2 rounded-xl glass-inner text-xs font-bold text-foreground/90 hover:text-foreground transition-colors duration-150 min-h-[36px] sm:min-h-[40px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    aria-label={isPaused ? "Resume game" : "Pause game"}
                  >
                    {isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} />}
                    <span className="hidden sm:inline">{isPaused ? "Resume" : "Pause"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="p-2 sm:p-2.5 rounded-xl glass-inner text-foreground/80 hover:text-foreground transition-colors duration-150 min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                  aria-label={muted ? "Unmute sound" : "Mute sound"}
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 sm:p-2.5 rounded-xl glass-inner text-foreground/80 hover:text-foreground transition-colors duration-150 min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center"
                  aria-label="Close cricket game"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {gameState === "TITLE_MENU" && (
              <div className="py-2 sm:py-4 px-0 sm:px-6 text-center">
                <div className="max-w-lg mx-auto space-y-4 sm:space-y-5">
                  {/* Solo vs 2P Online Switch with Bat & Ball icons */}
                  {!onlineState && (
                    <div className="flex flex-col items-center gap-2 max-w-full">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-inner text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-brand-muted">
                        <CricketBatIcon size={13} className="text-accent" />
                        <span>Select Mode</span>
                        <CricketBallIcon size={12} className="text-accent" />
                      </div>
                      <div className="inline-flex items-center justify-center gap-1.5 max-w-full">
                        <span className="p-2 rounded-xl glass-inner text-accent hidden sm:inline-flex items-center justify-center" aria-hidden="true">
                          <CricketBatIcon size={16} />
                        </span>
                        <div className="inline-flex flex-wrap justify-center items-center gap-1 p-1 rounded-xl glass-inner max-w-full">
                          <button
                            type="button"
                            onClick={() => switchScope("solo")}
                            className={cn(
                              "px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0",
                              playScope === "solo"
                                ? "bg-foreground text-background shadow-sm"
                                : "text-brand-muted hover:text-foreground"
                            )}
                          >
                            <User size={12} /> Solo vs AI
                          </button>
                          <button
                            type="button"
                            onClick={() => switchScope("online")}
                            className={cn(
                              "px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0",
                              playScope === "online"
                                ? "bg-accent text-white shadow-sm"
                                : "text-brand-muted hover:text-foreground"
                            )}
                          >
                            <Users size={12} /> 2P Online
                          </button>
                        </div>
                        <span className="p-2 rounded-xl glass-inner text-accent hidden sm:inline-flex items-center justify-center" aria-hidden="true">
                          <CricketBallIcon size={15} />
                        </span>
                      </div>
                    </div>
                  )}

                  {playScope === "solo" && (
                    <div className="space-y-4 sm:space-y-5">
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-mono tabular-nums text-brand-muted">
                        <span>Best Batting: {bestScore}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          {soloRole === "bowler" ? (
                            <>
                              <CricketBallIcon size={13} className="text-accent" /> Bowler POV
                            </>
                          ) : (
                            <>
                              <CricketBatIcon size={13} className="text-accent" /> Batter POV
                            </>
                          )}
                        </span>
                      </div>

                      {/* Solo Role Selector: Bat or Bowl */}
                      <div className="inline-flex flex-wrap justify-center items-center gap-1 p-1 rounded-xl glass-inner max-w-full">
                        {(["batter", "bowler"] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setSoloRole(r)}
                            className={cn(
                              "px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0",
                              soloRole === r
                                ? "bg-foreground text-background shadow-sm"
                                : "text-brand-muted hover:text-foreground"
                            )}
                          >
                            {r === "batter" ? (
                              <>
                                <CricketBatIcon size={13} /> I'll Bat
                              </>
                            ) : (
                              <>
                                <CricketBallIcon size={12} /> I'll Bowl
                              </>
                            )}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-center gap-1.5 sm:gap-2 w-full max-w-full">
                        <CricketBatIcon size={14} className="text-accent shrink-0 hidden sm:block" />
                        <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl glass-inner max-w-full">
                          {(
                            [
                              { id: "6", label: "1 Over (6)" },
                              { id: "12", label: "2 Overs (12)" },
                              { id: "survival", label: "Survival (3W)" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setMode(opt.id)}
                              className={cn(
                                "px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-colors duration-150 whitespace-nowrap",
                                mode === opt.id
                                  ? "bg-accent text-white shadow-sm"
                                  : "text-brand-muted hover:text-foreground"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <CricketBallIcon size={13} className="text-accent shrink-0 hidden sm:block" />
                      </div>

                      <p className="text-xs sm:text-sm text-brand-muted leading-relaxed px-1">
                        {soloRole === "bowler"
                          ? "Take the ball from the bowler's end against the AI batter. Pick Fast, Swing, Spin, Yorker, or Bouncer, tap the clay pitch to aim, and shatter the stumps!"
                          : "Face a live bowler and full fielding ring from the batter's crease. Swipe in any 360° direction—cover, straight, pull, cut, or scoop behind—to time your shot and launch a six!"}
                      </p>

                      <button
                        type="button"
                        onClick={() => startSoloInnings(mode, soloRole)}
                        className="px-6 sm:px-8 py-2.5 sm:py-3.5 bg-foreground text-background font-black rounded-full inline-flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform duration-150 text-xs sm:text-sm whitespace-nowrap shrink-0"
                      >
                        <Play size={15} fill="currentColor" /> Start Innings
                      </button>
                    </div>
                  )}

                  {playScope === "online" && !onlineState && (
                    <div className="space-y-5">
                      {socketStatus === "idle" && (
                        <div className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-300 flex items-center justify-between gap-3">
                          <span>Multiplayer socket disconnected.</span>
                          <button
                            type="button"
                            onClick={() => setReconnectTick((t) => t + 1)}
                            className="underline font-bold hover:text-amber-200"
                          >
                            Reconnect
                          </button>
                        </div>
                      )}
                      {onlineError && (
                        <div className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs font-semibold text-red-400">
                          {onlineError}
                        </div>
                      )}

                      {/* Player Name Input */}
                      <div className="glass-inner rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-left">
                        <label
                          htmlFor="cricket-player-name"
                          className="text-[11px] font-bold uppercase tracking-widest text-brand-muted shrink-0"
                        >
                          Your Name
                        </label>
                        <input
                          id="cricket-player-name"
                          type="text"
                          maxLength={18}
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          placeholder="Enter display name"
                          className="w-full bg-transparent text-right text-sm font-bold text-foreground placeholder:text-brand-muted/50 outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                        {/* Create Room Card */}
                        <div className="glass-inner rounded-2xl p-4 space-y-3.5">
                          <div>
                            <h4 className="text-sm font-black text-foreground">Create Room</h4>
                            <p className="text-[11px] text-brand-muted">
                              Bowl first in Innings 1, then swap & bat to chase
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-foreground/5">
                            {(["bowler", "batter"] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setPreferredRole(r)}
                                className={cn(
                                  "py-1.5 text-xs font-bold rounded-lg capitalize transition-colors inline-flex items-center justify-center gap-1.5",
                                  preferredRole === r
                                    ? "bg-foreground text-background"
                                    : "text-brand-muted hover:text-foreground"
                                )}
                              >
                                {r === "batter" ? (
                                  <>
                                    <CricketBatIcon size={14} /> I'll Bat
                                  </>
                                ) : (
                                  <>
                                    <CricketBallIcon size={13} /> I'll Bowl
                                  </>
                                )}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: "6", label: "6 Balls" },
                                { id: "12", label: "12 Balls" },
                                { id: "survival", label: "3 Wkts" },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setMode(opt.id)}
                                className={cn(
                                  "py-1.5 text-[11px] font-bold rounded-lg transition-colors",
                                  mode === opt.id
                                    ? "bg-accent text-white"
                                    : "bg-foreground/5 text-brand-muted hover:text-foreground"
                                )}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            disabled={socketStatus !== "open"}
                            onClick={handleCreateRoom}
                            className="w-full py-2.5 bg-foreground text-background font-black rounded-xl text-xs hover:scale-[1.01] active:scale-[0.98] transition-transform disabled:opacity-50"
                          >
                            {socketStatus === "open" ? "Create Room Code" : "Connecting..."}
                          </button>
                        </div>

                        {/* Join Room Card */}
                        <form onSubmit={handleJoinRoom} className="glass-inner rounded-2xl p-4 flex flex-col justify-between space-y-3.5">
                          <div>
                            <h4 className="text-sm font-black text-foreground">Join with Code</h4>
                            <p className="text-[11px] text-brand-muted">
                              Enter the 6-letter code from your friend
                            </p>
                          </div>

                          <input
                            type="text"
                            maxLength={8}
                            value={joinCodeInput}
                            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                            placeholder="e.g. K7M9P2"
                            className="w-full px-4 py-2.5 rounded-xl bg-foreground/5 border border-foreground/15 text-center font-mono text-base font-black tracking-[0.25em] uppercase text-foreground outline-none focus:border-accent"
                          />

                          <button
                            type="submit"
                            disabled={socketStatus !== "open"}
                            className="w-full py-2.5 bg-accent text-white font-black rounded-xl text-xs hover:scale-[1.01] active:scale-[0.98] transition-transform disabled:opacity-50"
                          >
                            {socketStatus === "open" ? "Join Match" : "Connecting..."}
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {/* Online Room Lobby */}
                  {playScope === "online" && onlineState && (
                    <div className="space-y-5">
                      {onlineError && (
                        <div className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs font-semibold text-red-400">
                          {onlineError}
                        </div>
                      )}

                      <div className="glass-inner rounded-2xl p-5 space-y-4">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-brand-muted">
                          Share Room Code or Invite Link
                        </p>
                        <div className="text-3xl sm:text-4xl font-black font-mono tracking-[0.28em] text-foreground">
                          {onlineState.code}
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyShare("code")}
                            className="px-4 py-2 rounded-xl bg-foreground/10 hover:bg-foreground/15 text-xs font-bold text-foreground inline-flex items-center gap-1.5 transition-colors"
                          >
                            {copiedKind === "code" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                            {copiedKind === "code" ? "Code Copied" : "Copy Code"}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyShare("link")}
                            className="px-4 py-2 rounded-xl bg-accent/15 hover:bg-accent/25 text-xs font-bold text-accent inline-flex items-center gap-1.5 transition-colors"
                          >
                            {copiedKind === "link" ? <Check size={14} /> : <Link2 size={14} />}
                            {copiedKind === "link" ? "Invite Link Copied" : "Copy Invite Link"}
                          </button>
                        </div>
                      </div>

                      {/* Players & Roles */}
                      <div className="grid grid-cols-2 gap-3 text-left">
                        {(["batter", "bowler"] as const).map((roleSlot) => {
                          const playerInSlot = onlineState.players.find((p) => p.role === roleSlot);
                          const isYou = onlineState.yourRole === roleSlot;
                          return (
                            <div
                              key={roleSlot}
                              className={cn(
                                "glass-inner rounded-2xl p-3.5 border",
                                isYou ? "border-accent/50" : "border-transparent"
                              )}
                            >
                              <p className="text-[10px] font-bold uppercase tracking-widest text-brand-muted inline-flex items-center gap-1">
                                {roleSlot === "batter" ? (
                                  <>
                                    <CricketBatIcon size={12} className="text-accent" /> Batter
                                  </>
                                ) : (
                                  <>
                                    <CricketBallIcon size={12} className="text-accent" /> Bowler
                                  </>
                                )}
                              </p>
                              <p className="text-sm font-black text-foreground mt-0.5 truncate">
                                {isYou
                                  ? `${playerInSlot?.name || "You"} (You)`
                                  : playerInSlot?.connected
                                  ? playerInSlot.name
                                  : playerInSlot
                                  ? `${playerInSlot.name} (Reconnecting)`
                                  : "Waiting..."}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {hasSeriesPlayed && (
                        <div className="glass-inner rounded-xl px-4 py-2 flex items-center justify-center gap-2 text-xs font-mono tabular-nums text-brand-muted">
                          <span className="uppercase tracking-wider text-[10px] font-bold">Series</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-foreground">
                            {youLabel} {youSeriesWins} – {friendSeriesWins} {friendLabel}
                          </span>
                          {seriesTies > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{seriesTies} Tie</span>
                            </>
                          )}
                        </div>
                      )}

                      {/* Inline Lobby Name Update */}
                      <div className="glass-inner rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 text-left max-w-xs mx-auto">
                        <label
                          htmlFor="cricket-lobby-name"
                          className="text-[10px] font-bold uppercase tracking-widest text-brand-muted shrink-0"
                        >
                          Name
                        </label>
                        <input
                          id="cricket-lobby-name"
                          type="text"
                          maxLength={18}
                          value={playerName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPlayerName(val);
                            sendWs({ type: "room:set_name", name: val });
                          }}
                          placeholder="Your name"
                          className="w-full bg-transparent text-right text-xs font-bold text-foreground outline-none"
                        />
                      </div>

                      {/* Match Settings & Actions */}
                      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                        {(
                          [
                            { id: "6", label: "1 Over (6)" },
                            { id: "12", label: "2 Overs (12)" },
                            { id: "survival", label: "Survival (3W)" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => sendWs({ type: "room:set_mode", mode: opt.id })}
                            className={cn(
                              "px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-colors whitespace-nowrap",
                              onlineState.mode === opt.id
                                ? "bg-accent text-white"
                                : "glass-inner text-brand-muted hover:text-foreground"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => sendWs({ type: "room:swap_roles" })}
                          className="px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold rounded-lg glass-inner text-foreground inline-flex items-center gap-1.5 hover:bg-foreground/10 transition-colors"
                        >
                          <ArrowLeftRight size={12} /> Swap Roles
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={!opponentConnected}
                          onClick={() => sendWs({ type: "match:start" })}
                          className="px-8 py-3.5 bg-foreground text-background font-black rounded-full inline-flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform duration-150 text-sm disabled:opacity-40 disabled:hover:scale-100 whitespace-nowrap shrink-0"
                        >
                          <Play size={16} fill="currentColor" />
                          {opponentConnected ? "Start Online Match" : "Waiting for Friend..."}
                        </button>
                        <button
                          type="button"
                          onClick={handleLeaveRoom}
                          className="px-5 py-3 glass-inner text-xs font-bold rounded-full text-brand-muted hover:text-foreground transition-colors"
                        >
                          Leave Room
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {gameState === "PLAYING" && (
              <div className="space-y-3">
                {/* Unobtrusive Top HUD */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl glass-inner text-xs font-mono tabular-nums">
                  <div className="flex items-center gap-3">
                    <span className="text-accent shrink-0" title={isBowlerView ? "Bowling" : "Batting"}>
                      {isBowlerView ? <CricketBallIcon size={16} /> : <CricketBatIcon size={17} />}
                    </span>
                    <span className="text-base font-black text-foreground">
                      {isSoloBowler ? `AI ${score}/${wickets}` : `${score}/${wickets}`}
                    </span>
                    <span aria-hidden="true" className="text-foreground/30">·</span>
                    <span className="text-brand-muted">Overs {oversText}</span>
                    {onlineState?.innings === 2 && onlineState.targetScore !== null ? (
                      <>
                        <span aria-hidden="true" className="text-foreground/30">·</span>
                        <span className="text-accent font-bold">
                          Need {Math.max(0, onlineState.targetScore - score)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true" className="text-foreground/30">·</span>
                        <span className="text-brand-muted">
                          {mode === "survival"
                            ? `${3 - wickets} Wkts left`
                            : `${Number(mode) - ballsFaced} Balls left`}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-brand-muted">
                    <span>4s: {fours}</span>
                    <span aria-hidden="true">·</span>
                    <span>6s: {sixes}</span>
                    {playScope === "online" && onlineState ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={cn("font-bold", opponentConnected ? "text-emerald-400" : "text-amber-400")}>
                          {opponentConnected ? `${youLabel} vs ${friendLabel}` : "Reconnecting..."}
                        </span>
                        {hasSeriesPlayed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-foreground font-bold">
                              Series {youSeriesWins}-{friendSeriesWins}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={toggleSoloPause}
                          className="px-2.5 py-1 rounded-lg bg-foreground/10 hover:bg-foreground/15 text-foreground font-sans font-bold text-[11px] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                        >
                          {isPaused ? <Play size={11} fill="currentColor" /> : <Pause size={11} />}
                          {isPaused ? "Resume" : "Pause"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Compact Live Ball-by-Ball Over Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl glass-inner text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-brand-muted text-[10px]">
                    This Over
                  </span>
                  <div className="flex items-center gap-1.5 font-mono tabular-nums">
                    {Array.from({ length: 6 }).map((_, idx) => {
                      const entry = currentOverBalls[idx];
                      if (!entry) {
                        return (
                          <span
                            key={idx}
                            className="w-6 h-6 rounded-md border border-dashed border-foreground/20 flex items-center justify-center text-[10px] text-foreground/30"
                          >
                            ·
                          </span>
                        );
                      }
                      const label = entry.isWicket
                        ? "W"
                        : entry.runs === 0
                        ? "•"
                        : String(entry.runs);
                      return (
                        <span
                          key={idx}
                          className={cn(
                            "w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-black",
                            entry.isWicket && "bg-red-600/85 text-white",
                            !entry.isWicket && entry.runs === 6 && "bg-accent text-white",
                            !entry.isWicket && entry.runs === 4 && "bg-emerald-600/85 text-white",
                            !entry.isWicket &&
                              entry.runs > 0 &&
                              entry.runs < 4 &&
                              "bg-foreground/15 text-foreground",
                            !entry.isWicket && entry.runs === 0 && "bg-foreground/5 text-brand-muted"
                          )}
                        >
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Perspective Pitch Canvas */}
                <div className="relative rounded-2xl overflow-hidden border border-foreground/15 bg-[#090f1d]">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => {
                      pointerRef.current.active = false;
                    }}
                    className="w-full h-[340px] sm:h-[400px] block cursor-crosshair select-none touch-none"
                  />

                  {/* Live Emote & Release Quality Badges */}
                  <AnimatePresence>
                    {activeEmote && (
                      <motion.div
                        key={activeEmote.id}
                        initial={{ opacity: 0, y: 8, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-slate-900/85 backdrop-blur-md border border-white/20 text-white text-xs font-bold shadow-lg"
                      >
                        <span className="text-accent mr-1.5">{activeEmote.senderName}:</span>
                        <span>{activeEmote.emote}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {releaseBadge && (
                      <motion.div
                        key={releaseBadge.text}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className={cn(
                          "pointer-events-none absolute top-11 left-3 px-2.5 py-1 rounded-lg backdrop-blur-md border text-[10px] font-black tracking-wide uppercase",
                          releaseBadge.tone === "perfect" && "bg-emerald-600/85 border-emerald-200/50 text-white",
                          releaseBadge.tone === "good" && "bg-slate-900/75 border-white/20 text-slate-100",
                          releaseBadge.tone === "wayward" && "bg-amber-600/85 border-amber-200/40 text-white"
                        )}
                      >
                        {releaseBadge.text}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Solo Pause Overlay */}
                  <AnimatePresence>
                    {playScope === "solo" && isPaused && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className="absolute inset-0 bg-slate-950/65 backdrop-blur-md flex items-center justify-center p-4 z-10"
                      >
                        <div className="glass rounded-3xl p-6 max-w-xs w-full text-center space-y-4">
                          <div>
                            <h4 className="text-xl font-black tracking-tight text-foreground">
                              Match Paused
                            </h4>
                            <p className="text-xs text-brand-muted mt-1 font-mono tabular-nums">
                              {isSoloBowler ? `AI ${score}/${wickets}` : `${score}/${wickets}`} · Overs {oversText}
                            </p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={toggleSoloPause}
                              className="w-full py-2.5 bg-foreground text-background font-black rounded-xl text-xs inline-flex items-center justify-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] transition-transform"
                            >
                              <Play size={14} fill="currentColor" /> Resume Match
                            </button>
                            <button
                              type="button"
                              onClick={() => startSoloInnings(mode, soloRole)}
                              className="w-full py-2.5 glass-inner text-foreground font-bold rounded-xl text-xs inline-flex items-center justify-center gap-1.5 hover:bg-foreground/10 transition-colors"
                            >
                              <RotateCcw size={13} /> Restart Innings
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                simRef.current.paused = false;
                                setIsPaused(false);
                                setGameState("TITLE_MENU");
                              }}
                              className="w-full py-2 text-brand-muted hover:text-foreground font-bold text-xs transition-colors"
                            >
                              Back to Menu
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Big Celebratory Overlay on 4 / 6 / Wicket / Hat-Trick / Milestones */}
                  <AnimatePresence>
                    {celebration && (
                      <motion.div
                        key={`${ballsFaced}-${celebration.kind}-${celebration.text}`}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.15 }}
                        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                        className="pointer-events-none absolute inset-x-0 top-10 flex flex-col items-center justify-center text-center"
                      >
                        <div
                          className={cn(
                            "px-7 py-3 rounded-2xl backdrop-blur-md border shadow-2xl",
                            celebration.kind === "six" && "bg-accent/90 border-yellow-300/60 text-white",
                            celebration.kind === "four" && "bg-emerald-600/90 border-emerald-200/50 text-white",
                            celebration.kind === "wicket" && "bg-red-600/90 border-red-200/50 text-white",
                            celebration.kind === "hattrick_six" &&
                              "bg-gradient-to-br from-amber-500/95 via-orange-600/95 to-rose-600/95 border-yellow-200/80 text-white ring-4 ring-amber-300/35",
                            celebration.kind === "hattrick_wicket" &&
                              "bg-gradient-to-br from-red-600/95 via-rose-700/95 to-amber-600/95 border-amber-200/80 text-white ring-4 ring-red-400/35",
                            celebration.kind === "milestone" &&
                              "bg-gradient-to-br from-amber-400/95 via-amber-500/95 to-orange-600/95 border-yellow-100/90 text-slate-950 ring-4 ring-yellow-300/40"
                          )}
                        >
                          <p className="text-3xl sm:text-5xl font-black tracking-tighter leading-none">
                            {celebration.text}
                          </p>
                          <p className="text-[11px] font-black tracking-[0.22em] uppercase mt-1.5 opacity-95">
                            {celebration.subtext}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Non-blocking Shot Result Toast */}
                  <AnimatePresence>
                    {lastFeedback && !celebration && (
                      <motion.div
                        key={`${ballsFaced}-${lastFeedback.label}`}
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className={cn(
                          "pointer-events-none absolute top-3 right-3 px-3.5 py-2 rounded-xl backdrop-blur-md border text-right",
                          lastFeedback.tone === "six" && "bg-accent/90 border-white/30 text-white",
                          lastFeedback.tone === "four" && "bg-emerald-600/90 border-white/30 text-white",
                          lastFeedback.tone === "run" && "bg-slate-900/80 border-white/20 text-white",
                          lastFeedback.tone === "dot" && "bg-slate-900/75 border-white/15 text-slate-200",
                          lastFeedback.tone === "out" && "bg-red-600/90 border-white/30 text-white"
                        )}
                      >
                        <p className="text-xs font-black tracking-tight">{lastFeedback.label}</p>
                        <p className="text-[10px] opacity-90">{lastFeedback.sublabel}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Bowler Delivery Panel when bowling in Solo vs AI or 2P Online */}
                {((isBowlerOnline && onlineState) || isSoloBowler) && (
                  <div className="glass-inner rounded-2xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(["Fast", "Swing", "Spin", "Yorker", "Bouncer"] as const).map((dt) => (
                          <button
                            key={dt}
                            type="button"
                            onClick={() => selectBowlType(dt)}
                            className={cn(
                              "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors",
                              bowlType === dt
                                ? "bg-accent text-white"
                                : "bg-foreground/5 text-brand-muted hover:text-foreground"
                            )}
                          >
                            {dt}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { v: -1, label: "In" },
                            { v: 0, label: "Straight" },
                            { v: 1, label: "Out" },
                          ] as const
                        ).map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            onClick={() => setBowlCurve(c.v)}
                            className={cn(
                              "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors",
                              bowlCurve === c.v
                                ? "bg-foreground text-background"
                                : "bg-foreground/5 text-brand-muted hover:text-foreground"
                            )}
                          >
                            {c.label}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setBowlPace((p) => (p === "normal" ? "express" : "normal"))}
                          className={cn(
                            "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors",
                            bowlPace === "express"
                              ? "bg-amber-500 text-slate-950"
                              : "bg-foreground/5 text-brand-muted hover:text-foreground"
                          )}
                        >
                          {bowlPace === "express" ? "Express" : "Normal"}
                        </button>
                      </div>
                    </div>

                    {/* Smooth 60fps Bowling Release Timing Meter */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                        <span>Release Timing Meter</span>
                        <span className="text-emerald-400">Hit Green for +Pace &amp; Swing</span>
                      </div>
                      <div className="relative h-3 rounded-full bg-foreground/10 overflow-hidden border border-foreground/10">
                        <div className="absolute inset-y-0 left-[22%] w-[56%] bg-amber-500/20" />
                        <div className="absolute inset-y-0 left-[38%] w-[24%] bg-emerald-500/55 border-x border-emerald-300/60" />
                        <div
                          ref={meterNeedleRef}
                          style={{ left: "50%" }}
                          className="absolute top-0 bottom-0 w-1.5 -ml-[3px] rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                      <p className="text-[11px] text-brand-muted">
                        Tap pitch to aim ({getLengthLabel(bowlTarget.bounceZ)}) · Space or button to bowl
                      </p>
                      <button
                        type="button"
                        disabled={
                          isPaused ||
                          (playScope === "online"
                            ? onlineState?.phase !== "READY_TO_BOWL"
                            : !soloBowlReady)
                        }
                        onClick={handleBowlDelivery}
                        className="px-5 py-2 bg-foreground text-background font-black rounded-xl text-xs hover:scale-[1.02] active:scale-[0.98] transition-transform disabled:opacity-40 whitespace-nowrap shrink-0"
                      >
                        {(playScope === "online"
                          ? onlineState?.phase === "READY_TO_BOWL"
                          : soloBowlReady)
                          ? "Bowl Ball"
                          : "Delivery Live..."}
                      </button>
                    </div>
                  </div>
                )}

                {/* 2P Quick Tap Reactions */}
                {playScope === "online" && onlineState && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 px-1">
                    {QUICK_EMOTES.map((emote) => (
                      <button
                        key={emote}
                        type="button"
                        onClick={() => sendWs({ type: "match:emote", emote })}
                        className="px-2.5 py-1 rounded-lg glass-inner text-[11px] font-bold text-foreground/85 hover:text-foreground hover:bg-foreground/10 transition-colors"
                      >
                        {emote}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-[11px] text-brand-muted px-1">
                  <span>
                    {isBowlerView
                      ? isSoloBowler
                        ? "Aim on the clay pitch above and bowl to dismiss the AI · Press P to pause"
                        : "Aim on the clay pitch above and bowl to dismiss your friend"
                      : "Swipe across the pitch to hit · Arrow keys / Space to swing · P to pause"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (playScope === "online") {
                        handleLeaveRoom();
                      } else {
                        simRef.current.paused = false;
                        setIsPaused(false);
                        setGameState("TITLE_MENU");
                      }
                    }}
                    className="font-bold text-foreground/70 hover:text-foreground transition-colors whitespace-nowrap shrink-0"
                  >
                    {playScope === "online" ? "Leave Match" : "End Innings"}
                  </button>
                </div>
              </div>
            )}

            {gameState === "GAME_OVER" && (
              <div className="py-6 px-2 sm:px-6 text-center">
                <div className="max-w-md mx-auto space-y-5">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-accent/15 text-accent">
                    <Trophy size={22} />
                  </div>
                  <div>
                    <h4 className="text-2xl font-black tracking-tight text-foreground">
                      {playScope === "online" && onlineState?.innings === 2
                        ? onlineState.winnerRole === "tie"
                          ? "Match Tied!"
                          : onlineState.winnerRole === onlineState.yourRole
                          ? `${youLabel} Won the Match!`
                          : `${friendLabel} Won the Match!`
                        : isSoloBowler
                        ? "Bowling Spell Complete"
                        : "Innings Complete"}
                    </h4>
                    <p className="text-xs text-brand-muted mt-1">
                      {playScope === "online" && onlineState
                        ? onlineState.innings === 1
                          ? `Target set: ${score + 1} runs`
                          : onlineState.winnerRole === "batter"
                          ? "Target chased successfully!"
                          : onlineState.winnerRole === "bowler"
                          ? `Defended target of ${onlineState.targetScore}`
                          : "Scores level at the end of 2 innings"
                        : isSoloBowler
                        ? `Restricted AI to ${score}/${wickets} in ${oversText} overs`
                        : isNewBest
                        ? "New Personal Best!"
                        : `Best Score: ${bestScore}`}
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-3 p-4 rounded-2xl glass-inner font-mono tabular-nums">
                    <div>
                      <p className="text-[10px] text-brand-muted uppercase">
                        {isSoloBowler ? "AI Runs" : "Runs"}
                      </p>
                      <p className="text-lg font-black text-foreground">{score}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-brand-muted uppercase">
                        {isSoloBowler ? "Wickets" : "Balls"}
                      </p>
                      <p className="text-lg font-black text-foreground">
                        {isSoloBowler ? wickets : ballsFaced}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-brand-muted uppercase">
                        {isSoloBowler ? "Balls" : "4s / 6s"}
                      </p>
                      <p className="text-lg font-black text-foreground">
                        {isSoloBowler ? ballsFaced : `${fours}/${sixes}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-brand-muted uppercase">
                        {isSoloBowler ? "Econ" : "SR"}
                      </p>
                      <p className="text-lg font-black text-foreground">
                        {isSoloBowler ? economyRate : strikeRate}
                      </p>
                    </div>
                  </div>

                  {playScope === "online" && onlineState && hasSeriesPlayed && (
                    <div className="glass-inner rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-mono tabular-nums">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-brand-muted">
                        Series Score
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-black text-foreground">
                        {youLabel} {youSeriesWins} – {friendSeriesWins} {friendLabel}
                      </span>
                      {seriesTies > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-brand-muted">{seriesTies} Tie</span>
                        </>
                      )}
                    </div>
                  )}

                  {ballHistory.some((b) => b.hit) && <WagonWheelChart balls={ballHistory} />}

                  {playScope === "online" && onlineState && (
                    <div className="space-y-2">
                      {activeEmote && (
                        <p className="text-xs font-bold text-accent">
                          {activeEmote.senderName}: "{activeEmote.emote}"
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {QUICK_EMOTES.map((emote) => (
                          <button
                            key={emote}
                            type="button"
                            onClick={() => sendWs({ type: "match:emote", emote })}
                            className="px-2.5 py-1 rounded-lg glass-inner text-[11px] font-bold text-foreground/85 hover:text-foreground hover:bg-foreground/10 transition-colors"
                          >
                            {emote}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {playScope === "online" && onlineState ? (
                      <>
                        {onlineState.innings === 1 && (
                          <button
                            type="button"
                            disabled={!opponentConnected}
                            onClick={() => sendWs({ type: "match:start", chaseNextInnings: true })}
                            className="px-7 py-3 bg-accent text-white font-black rounded-full inline-flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform duration-150 text-xs sm:text-sm whitespace-nowrap shrink-0 disabled:opacity-40"
                          >
                            <ArrowLeftRight size={15} />{" "}
                            {onlineState.yourRole === "bowler"
                              ? `Innings 2: Bat & Chase ${score + 1}`
                              : `Innings 2: Bowl & Defend ${score + 1}`}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!opponentConnected}
                          onClick={() => sendWs({ type: "match:start", chaseNextInnings: false })}
                          className="px-7 py-3 bg-foreground text-background font-black rounded-full inline-flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform duration-150 text-xs sm:text-sm whitespace-nowrap shrink-0 disabled:opacity-40"
                        >
                          <RotateCcw size={15} /> New Match
                        </button>
                        <button
                          type="button"
                          onClick={handleLeaveRoom}
                          className="px-6 py-3 glass-inner font-bold rounded-full text-xs sm:text-sm text-foreground hover:bg-foreground/10 transition-colors whitespace-nowrap shrink-0"
                        >
                          Leave Room
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startSoloInnings(mode, soloRole)}
                          className="px-7 py-3 bg-foreground text-background font-black rounded-full inline-flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform duration-150 text-xs sm:text-sm whitespace-nowrap shrink-0"
                        >
                          <RotateCcw size={15} /> Play Again
                        </button>
                        <button
                          type="button"
                          onClick={() => setGameState("TITLE_MENU")}
                          className="px-6 py-3 glass-inner font-bold rounded-full text-xs sm:text-sm text-foreground hover:bg-foreground/10 transition-colors whitespace-nowrap shrink-0"
                        >
                          Change Mode
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
