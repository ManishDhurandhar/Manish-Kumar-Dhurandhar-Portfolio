import type http from "http";
import { WebSocketServer, WebSocket } from "ws";
import type {
  BallLogEntry,
  BallOutcome,
  ClientCricketMessage,
  CricketRole,
  DeliverySpec,
  DeliveryType,
  GameMode,
  MatchStateSnapshot,
  RoomPhase,
  ServerCricketMessage,
} from "../src/lib/cricketProtocol";

interface PlayerSlot {
  playerId: string;
  name: string;
  role: CricketRole;
  ws: WebSocket | null;
  connected: boolean;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.trim().replace(/\s+/g, " ").slice(0, 18);
  return cleaned || fallback;
}

interface InternalRoom {
  code: string;
  hostId: string;
  mode: GameMode;
  phase: RoomPhase;
  innings: 1 | 2;
  targetScore: number | null;
  winnerRole: CricketRole | "tie" | null;
  score: number;
  wickets: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  consecutiveSixes: number;
  consecutiveWickets: number;
  maxBalls: number;
  maxWickets: number;
  ballHistory: BallLogEntry[];
  seriesWins: Record<string, number>;
  seriesTies: number;
  seriesAwarded: boolean;
  players: PlayerSlot[];
  currentDelivery: DeliverySpec | null;
  deliveryReleasedAtMs: number;
  deliveryResolved: boolean;
  lastOutcome: BallOutcome | null;
  nextTimer: ReturnType<typeof setTimeout> | null;
  safetyTimer: ReturnType<typeof setTimeout> | null;
  updatedAt: number;
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const FIELDER_COORDS = [
  { x: -2.2, z: 0.56 },
  { x: 2.15, z: 0.52 },
  { x: -1.45, z: 0.84 },
  { x: 1.5, z: 0.86 },
  { x: 0.55, z: 0.94 },
];

function maxBallsForMode(m: GameMode): number {
  return m === "6" ? 6 : m === "12" ? 12 : 999;
}

function maxWicketsForMode(m: GameMode): number {
  return m === "survival" ? 3 : 5;
}

function generateRoomCode(existing: Map<string, InternalRoom>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `CR${Math.floor(1000 + Math.random() * 9000)}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function computeDeliveryPositionAtZ(d: DeliverySpec, z: number) {
  const preDuration = (1 - d.bounceZ) / d.speed;
  const xAtBounce = d.startX + d.curveX * 0.25 * preDuration;

  if (z >= d.bounceZ) {
    const dt = (1 - z) / d.speed;
    const x = d.startX + d.curveX * 0.25 * dt;
    const t = (1 - z) / Math.max(0.05, 1 - d.bounceZ);
    const y = Math.max(0, 0.42 * (1 - t * t));
    return { x, y };
  }

  const dtAfter = (d.bounceZ - z) / d.speed;
  const x = xAtBounce + d.curveX * 0.72 * dtAfter;
  const postT = (d.bounceZ - z) / Math.max(0.05, d.bounceZ);
  const y = Math.sin(Math.min(1, postT) * Math.PI * 0.78) * d.bounceHeight;
  return { x, y };
}

function buildDeliverySpec(
  deliveryType: DeliveryType,
  targetX: number,
  bounceZInput: number,
  curveInput: number,
  speedInput: number
): DeliverySpec {
  const clampedBounceZ = clamp(bounceZInput, 0.06, 0.54);
  let speed = clamp(speedInput, 0.54, 1.14);
  let bounceHeight = 0.22;
  let curveX = clamp(curveInput, -0.56, 0.56);

  if (deliveryType === "Fast") {
    speed = clamp(speedInput || 0.94, 0.8, 1.14);
    bounceHeight = 0.22;
  } else if (deliveryType === "Swing") {
    speed = clamp(speedInput || 0.84, 0.68, 1.04);
    bounceHeight = 0.21;
    if (Math.abs(curveX) < 0.12) curveX = curveX >= 0 ? 0.34 : -0.34;
  } else if (deliveryType === "Spin") {
    speed = clamp(speedInput || 0.62, 0.52, 0.78);
    bounceHeight = 0.29;
    if (Math.abs(curveX) < 0.15) curveX = curveX >= 0 ? 0.38 : -0.38;
  } else if (deliveryType === "Yorker") {
    speed = clamp(speedInput || 0.9, 0.76, 1.1);
    bounceHeight = 0.1;
  } else if (deliveryType === "Bouncer") {
    speed = clamp(speedInput || 0.88, 0.74, 1.08);
    bounceHeight = 0.45;
  }

  // Solve startX so the ball lands close to the bowler's chosen pitch targetX at bounceZ
  const preTime = (1 - clampedBounceZ) / speed;
  const rawStartX = clamp(targetX, -0.58, 0.58) - curveX * 0.25 * preTime;
  const startX = clamp(rawStartX, -0.55, 0.55);

  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type: deliveryType,
    startX,
    curveX,
    bounceZ:
      deliveryType === "Yorker"
        ? clamp(clampedBounceZ, 0.06, 0.16)
        : deliveryType === "Bouncer"
        ? clamp(clampedBounceZ, 0.38, 0.54)
        : clampedBounceZ,
    speed,
    bounceHeight,
    windupSec: 0.72,
  };
}

export function attachCricketWebSocket(server: http.Server) {
  const wss = new WebSocketServer({ server, path: "/ws/cricket" });
  const rooms = new Map<string, InternalRoom>();
  const socketMeta = new Map<WebSocket, { roomCode: string; playerId: string }>();

  const sendTo = (ws: WebSocket | null, payload: ServerCricketMessage) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify(payload));
  };

  const ALLOWED_EMOTES = new Set([
    "Nice Bowl!",
    "Boom!",
    "Sixer!",
    "Too Fast!",
    "Close!",
    "GG!",
  ]);
  const emoteCooldowns = new Map<string, number>();

  const toSnapshot = (room: InternalRoom, role: CricketRole): MatchStateSnapshot => ({
    code: room.code,
    hostId: room.hostId,
    mode: room.mode,
    phase: room.phase,
    innings: room.innings,
    targetScore: room.targetScore,
    winnerRole: room.winnerRole,
    score: room.score,
    wickets: room.wickets,
    ballsFaced: room.ballsFaced,
    fours: room.fours,
    sixes: room.sixes,
    consecutiveSixes: room.consecutiveSixes,
    consecutiveWickets: room.consecutiveWickets,
    maxBalls: room.maxBalls,
    maxWickets: room.maxWickets,
    ballHistory: room.ballHistory,
    seriesWins: room.seriesWins,
    seriesTies: room.seriesTies,
    players: room.players.map((p) => ({
      playerId: p.playerId,
      name: p.name,
      role: p.role,
      connected: p.connected,
    })),
    yourRole: role,
    currentDelivery: room.currentDelivery,
    lastOutcome: room.lastOutcome,
  });

  const broadcastState = (room: InternalRoom) => {
    room.updatedAt = Date.now();
    for (const p of room.players) {
      sendTo(p.ws, {
        type: "room:state",
        state: toSnapshot(room, p.role),
      });
    }
  };

  const clearRoomTimers = (room: InternalRoom) => {
    if (room.nextTimer) {
      clearTimeout(room.nextTimer);
      room.nextTimer = null;
    }
    if (room.safetyTimer) {
      clearTimeout(room.safetyTimer);
      room.safetyTimer = null;
    }
  };

  const recordSeriesOutcome = (room: InternalRoom) => {
    if (room.seriesAwarded || room.innings !== 2 || !room.winnerRole) return;
    room.seriesAwarded = true;
    if (room.winnerRole === "tie") {
      room.seriesTies += 1;
      return;
    }
    const winner = room.players.find((p) => p.role === room.winnerRole);
    if (winner) {
      room.seriesWins[winner.playerId] = (room.seriesWins[winner.playerId] ?? 0) + 1;
    }
  };

  const checkInningsComplete = (room: InternalRoom): boolean => {
    if (room.innings === 2 && room.targetScore !== null && room.score >= room.targetScore) {
      room.winnerRole = "batter";
      recordSeriesOutcome(room);
      return true;
    }
    if (room.ballsFaced >= room.maxBalls || room.wickets >= room.maxWickets) {
      if (room.innings === 2 && room.targetScore !== null) {
        if (room.score === room.targetScore - 1) {
          room.winnerRole = "tie";
        } else if (room.score >= room.targetScore) {
          room.winnerRole = "batter";
        } else {
          room.winnerRole = "bowler";
        }
        recordSeriesOutcome(room);
      }
      return true;
    }
    return false;
  };

  const finalizeBallOutcome = (room: InternalRoom, outcome: BallOutcome) => {
    if (room.deliveryResolved) return;
    room.deliveryResolved = true;
    if (room.safetyTimer) {
      clearTimeout(room.safetyTimer);
      room.safetyTimer = null;
    }

    const prevScore = room.score;
    room.ballsFaced += 1;
    room.score += outcome.runs;
    room.ballHistory.push({
      runs: outcome.runs,
      isWicket: outcome.isWicket,
      hit: outcome.hit,
      vx: outcome.vx,
      vz: outcome.vz,
      tone: outcome.tone,
    });
    if (outcome.isWicket) {
      room.wickets += 1;
      room.consecutiveWickets += 1;
    } else {
      room.consecutiveWickets = 0;
    }
    if (outcome.runs === 4) room.fours += 1;
    if (outcome.runs === 6) {
      room.sixes += 1;
      room.consecutiveSixes += 1;
    } else {
      room.consecutiveSixes = 0;
    }

    const reachedMilestone = ([50, 100, 150, 200] as const).find(
      (m) => prevScore < m && room.score >= m
    );

    if (room.consecutiveSixes >= 3) {
      outcome.celebration = {
        kind: "hattrick_six",
        text: "HAT-TRICK!",
        subtext: reachedMilestone
          ? `${room.consecutiveSixes} SIXES IN A ROW · ${reachedMilestone} RUNS!`
          : `${room.consecutiveSixes} CONSECUTIVE SIXES!`,
      };
    } else if (room.consecutiveWickets >= 3) {
      outcome.celebration = {
        kind: "hattrick_wicket",
        text: "HAT-TRICK!",
        subtext: `${room.consecutiveWickets} CONSECUTIVE WICKETS!`,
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
      outcome.celebration = {
        kind: "milestone",
        text: String(reachedMilestone),
        subtext: mLabel,
      };
    }

    room.lastOutcome = outcome;
    room.phase = "POST_BALL";
    room.updatedAt = Date.now();

    for (const p of room.players) {
      sendTo(p.ws, {
        type: "match:outcome",
        outcome,
        state: toSnapshot(room, p.role),
      });
    }

    const done = checkInningsComplete(room);
    const isSpecialCelebration =
      outcome.celebration?.kind === "hattrick_six" ||
      outcome.celebration?.kind === "hattrick_wicket" ||
      outcome.celebration?.kind === "milestone";
    const delayMs = isSpecialCelebration ? 2350 : outcome.runs === 6 || outcome.isWicket ? 1900 : 1450;

    if (room.nextTimer) clearTimeout(room.nextTimer);
    room.nextTimer = setTimeout(() => {
      room.nextTimer = null;
      if (!rooms.has(room.code)) return;
      if (done) {
        room.phase = "GAME_OVER";
        room.currentDelivery = null;
      } else {
        room.phase = "READY_TO_BOWL";
        room.currentDelivery = null;
      }
      broadcastState(room);
    }, delayMs);
  };

  const resolveMissedBall = (room: InternalRoom, delivery: DeliverySpec) => {
    if (room.deliveryResolved) return;
    const posAtStumps = computeDeliveryPositionAtZ(delivery, 0);
    const hitsStumps = Math.abs(posAtStumps.x) <= 0.24 && posAtStumps.y <= 0.36;

    if (hitsStumps) {
      finalizeBallOutcome(room, {
        deliveryId: delivery.id,
        hit: false,
        runs: 0,
        isWicket: true,
        wicketKind: "bowled",
        vx: 0,
        vy: 0,
        vz: 0,
        swipeHoriz: 0,
        lofted: false,
        label: "CLEAN BOWLED!",
        sublabel: "Right through the gate — Out!",
        tone: "out",
        celebration: {
          kind: "wicket",
          text: "OUT!",
          subtext: "CLEAN BOWLED",
        },
      });
    } else {
      finalizeBallOutcome(room, {
        deliveryId: delivery.id,
        hit: false,
        runs: 0,
        isWicket: false,
        vx: 0,
        vy: 0,
        vz: 0,
        swipeHoriz: 0,
        lofted: false,
        label: "PLAYED & MISSED",
        sublabel: "Dot ball — past the stumps",
        tone: "dot",
      });
    }
  };

  const detachSocket = (ws: WebSocket) => {
    const meta = socketMeta.get(ws);
    if (!meta) return;
    socketMeta.delete(ws);
    const room = rooms.get(meta.roomCode);
    if (!room) return;
    const slot = room.players.find((p) => p.playerId === meta.playerId && p.ws === ws);
    if (slot) {
      slot.ws = null;
      slot.connected = false;
      broadcastState(room);
    }
  };

  // Sweep abandoned rooms every 5 minutes
  const gcInterval = setInterval(() => {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const anyConnected = room.players.some((p) => p.connected);
      if (!anyConnected && room.updatedAt < cutoff) {
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 5 * 60 * 1000);

  wss.on("close", () => {
    clearInterval(gcInterval);
  });

  wss.on("connection", (ws) => {
    ws.on("close", () => detachSocket(ws));
    ws.on("error", () => detachSocket(ws));

    ws.on("message", (raw) => {
      let msg: ClientCricketMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientCricketMessage;
      } catch {
        sendTo(ws, { type: "room:error", message: "Invalid message format." });
        return;
      }

      if (msg.type === "room:create") {
        detachSocket(ws);
        const playerId = (msg.playerId || "").trim() || Math.random().toString(36).slice(2, 10);
        const preferredRole: CricketRole = msg.preferredRole === "batter" ? "batter" : "bowler";
        const mode: GameMode = msg.mode === "6" || msg.mode === "survival" ? msg.mode : "12";
        const code = generateRoomCode(rooms);
        const playerName = sanitizeName(msg.name, "Player 1");

        const room: InternalRoom = {
          code,
          hostId: playerId,
          mode,
          phase: "LOBBY",
          innings: 1,
          targetScore: null,
          winnerRole: null,
          score: 0,
          wickets: 0,
          ballsFaced: 0,
          fours: 0,
          sixes: 0,
          consecutiveSixes: 0,
          consecutiveWickets: 0,
          maxBalls: maxBallsForMode(mode),
          maxWickets: maxWicketsForMode(mode),
          ballHistory: [],
          seriesWins: { [playerId]: 0 },
          seriesTies: 0,
          seriesAwarded: false,
          players: [{ playerId, name: playerName, role: preferredRole, ws, connected: true }],
          currentDelivery: null,
          deliveryReleasedAtMs: 0,
          deliveryResolved: false,
          lastOutcome: null,
          nextTimer: null,
          safetyTimer: null,
          updatedAt: Date.now(),
        };

        rooms.set(code, room);
        socketMeta.set(ws, { roomCode: code, playerId });
        broadcastState(room);
        return;
      }

      if (msg.type === "room:join") {
        detachSocket(ws);
        const code = (msg.code || "").trim().toUpperCase();
        const playerId = (msg.playerId || "").trim() || Math.random().toString(36).slice(2, 10);
        const room = rooms.get(code);
        if (!room) {
          sendTo(ws, { type: "room:error", message: `Room "${code}" not found. Check the code or create a new match.` });
          return;
        }

        // Reconnect existing disconnected player (do not hijack an actively connected tab)
        const existingDisconnected = room.players.find(
          (p) => p.playerId === playerId && !p.connected
        );
        if (existingDisconnected) {
          if (msg.name && msg.name.trim()) {
            existingDisconnected.name = sanitizeName(msg.name, existingDisconnected.name);
          }
          existingDisconnected.ws = ws;
          existingDisconnected.connected = true;
          socketMeta.set(ws, { roomCode: code, playerId });
          broadcastState(room);
          return;
        }

        const effectivePlayerId = room.players.some((p) => p.playerId === playerId)
          ? `${playerId}_${Math.random().toString(36).slice(2, 6)}`
          : playerId;

        // Replace disconnected slot or take open second slot
        const disconnectedSlot = room.players.find((p) => !p.connected);
        if (room.players.length < 2) {
          const takenRole = room.players[0]?.role;
          const assignedRole: CricketRole = takenRole === "batter" ? "bowler" : "batter";
          const playerName = sanitizeName(msg.name, "Player 2");
          room.players.push({
            playerId: effectivePlayerId,
            name: playerName,
            role: assignedRole,
            ws,
            connected: true,
          });
          socketMeta.set(ws, { roomCode: code, playerId: effectivePlayerId });
          broadcastState(room);
          return;
        }

        if (disconnectedSlot) {
          disconnectedSlot.playerId = effectivePlayerId;
          disconnectedSlot.name = sanitizeName(msg.name, "Player 2");
          disconnectedSlot.ws = ws;
          disconnectedSlot.connected = true;
          socketMeta.set(ws, { roomCode: code, playerId: effectivePlayerId });
          broadcastState(room);
          return;
        }

        sendTo(ws, { type: "room:error", message: `Room "${code}" already has 2 players.` });
        return;
      }

      if (msg.type === "room:leave") {
        const meta = socketMeta.get(ws);
        if (!meta) return;
        const room = rooms.get(meta.roomCode);
        socketMeta.delete(ws);
        if (!room) return;
        room.players = room.players.filter((p) => p.playerId !== meta.playerId);
        if (room.players.length === 0) {
          clearRoomTimers(room);
          rooms.delete(room.code);
        } else {
          if (room.hostId === meta.playerId) {
            room.hostId = room.players[0].playerId;
          }
          clearRoomTimers(room);
          room.phase = "LOBBY";
          room.currentDelivery = null;
          broadcastState(room);
        }
        return;
      }

      const meta = socketMeta.get(ws);
      if (!meta) {
        sendTo(ws, { type: "room:error", message: "Not connected to a match room." });
        return;
      }
      const room = rooms.get(meta.roomCode);
      if (!room) {
        sendTo(ws, { type: "room:error", message: "Match room expired." });
        return;
      }
      const player = room.players.find((p) => p.playerId === meta.playerId);
      if (!player) return;

      if (msg.type === "room:set_name") {
        player.name = sanitizeName(msg.name, player.name);
        broadcastState(room);
        return;
      }

      if (msg.type === "room:set_mode") {
        if (room.phase !== "LOBBY" && room.phase !== "GAME_OVER") return;
        room.mode = msg.mode === "6" || msg.mode === "survival" ? msg.mode : "12";
        room.maxBalls = maxBallsForMode(room.mode);
        room.maxWickets = maxWicketsForMode(room.mode);
        broadcastState(room);
        return;
      }

      if (msg.type === "room:swap_roles") {
        if (room.phase !== "LOBBY" && room.phase !== "GAME_OVER") return;
        room.players.forEach((p) => {
          p.role = p.role === "batter" ? "bowler" : "batter";
        });
        broadcastState(room);
        return;
      }

      if (msg.type === "match:start") {
        const connectedCount = room.players.filter((p) => p.connected).length;
        if (connectedCount < 2) {
          sendTo(ws, { type: "room:error", message: "Waiting for your friend to join with the room code." });
          return;
        }
        clearRoomTimers(room);

        if (msg.chaseNextInnings && room.innings === 1) {
          room.targetScore = room.score + 1;
          room.innings = 2;
          room.players.forEach((p) => {
            p.role = p.role === "batter" ? "bowler" : "batter";
          });
        } else {
          room.innings = 1;
          room.targetScore = null;
        }

        room.winnerRole = null;
        room.score = 0;
        room.wickets = 0;
        room.ballsFaced = 0;
        room.fours = 0;
        room.sixes = 0;
        room.consecutiveSixes = 0;
        room.consecutiveWickets = 0;
        room.ballHistory = [];
        room.seriesAwarded = false;
        room.maxBalls = maxBallsForMode(room.mode);
        room.maxWickets = maxWicketsForMode(room.mode);
        room.currentDelivery = null;
        room.deliveryResolved = false;
        room.lastOutcome = null;
        room.phase = "READY_TO_BOWL";
        broadcastState(room);
        return;
      }

      if (msg.type === "match:bowl") {
        if (player.role !== "bowler" || room.phase !== "READY_TO_BOWL") return;
        clearRoomTimers(room);

        const delivery = buildDeliverySpec(
          msg.deliveryType,
          msg.targetX,
          msg.bounceZ,
          msg.curveX,
          msg.speed
        );

        room.currentDelivery = delivery;
        room.deliveryReleasedAtMs = Date.now() + delivery.windupSec * 1000;
        room.deliveryResolved = false;
        room.lastOutcome = null;
        room.phase = "BALL_IN_FLIGHT";
        room.updatedAt = Date.now();

        for (const p of room.players) {
          sendTo(p.ws, {
            type: "match:delivery",
            delivery,
            state: toSnapshot(room, p.role),
          });
        }

        // Safety fallback timeout so a dropped packet never freezes the match
        const flightMs = (1.15 / delivery.speed) * 1000;
        room.safetyTimer = setTimeout(() => {
          if (room.currentDelivery?.id === delivery.id && !room.deliveryResolved) {
            resolveMissedBall(room, delivery);
          }
        }, delivery.windupSec * 1000 + flightMs + 1400);
        return;
      }

      if (msg.type === "match:swing") {
        const d = room.currentDelivery;
        if (player.role !== "batter" || room.phase !== "BALL_IN_FLIGHT" || !d || d.id !== msg.deliveryId) {
          return;
        }
        if (room.deliveryResolved) return;

        const rawHoriz = clamp(msg.swipeHoriz, -1, 1);
        const rawFwd =
          typeof msg.swipeForward === "number"
            ? clamp(msg.swipeForward, -1, 1)
            : Math.sqrt(Math.max(0, 1 - rawHoriz * rawHoriz));
        const dirLen = Math.hypot(rawHoriz, rawFwd) || 1;
        const swipeHoriz = rawHoriz / dirLen;
        const swipeForward = rawFwd / dirLen;
        const lofted = Boolean(msg.lofted);
        const power = clamp(msg.power, 0.72, 1.38);

        // Broadcast visual swing to the bowler so they always see the batter's shot attempt
        for (const p of room.players) {
          if (p.role === "bowler") {
            sendTo(p.ws, {
              type: "match:batter_swung",
              deliveryId: d.id,
              swipeHoriz,
              swipeForward,
              lofted,
            });
          }
        }

        const elapsedSinceReleaseSec = (Date.now() - room.deliveryReleasedAtMs) / 1000;
        const expectedZ = 1.0 - d.speed * elapsedSinceReleaseSec;
        const z = clamp(msg.zAtSwing, -0.04, 0.35);

        // Sanity guard against bogus client timestamps while staying tolerant of normal latency
        if (Math.abs(z - expectedZ) > 0.45) {
          return;
        }

        if (z <= 0.26 && z >= -0.02) {
          const idealZ = 0.11;
          const timingError = Math.abs(z - idealZ);
          const posAtZ = computeDeliveryPositionAtZ(d, z);
          const lineDiff = Math.abs(posAtZ.x - swipeHoriz * 0.28);

          if (timingError <= 0.115 && lineDiff <= 0.92) {
            const quality =
              (1 - timingError / 0.12) * 0.65 +
              (1 - Math.min(1, lineDiff / 0.92)) * 0.35;

            let runs = 1;
            let label = "SINGLE";
            let sublabel = "+1 Run";
            let tone: BallOutcome["tone"] = "run";
            let celebration: BallOutcome["celebration"];

            if (quality >= 0.7 && power >= 0.92 && lofted) {
              runs = 6;
              label = "MAXIMUM SIX!";
              sublabel = "Sailed over the ropes (+6)";
              tone = "six";
              celebration = { kind: "six", text: "6", subtext: "MAXIMUM SIX!" };
            } else if (quality >= 0.54) {
              runs = 4;
              label = "CRACKING FOUR!";
              sublabel = "Raced to the boundary (+4)";
              tone = "four";
              celebration = { kind: "four", text: "4", subtext: "BOUNDARY FOUR!" };
            } else if (quality >= 0.34) {
              runs = 2;
              label = "SOLID COUPLE";
              sublabel = "Placed into the gap (+2)";
              tone = "run";
            }

            finalizeBallOutcome(room, {
              deliveryId: d.id,
              hit: true,
              runs,
              isWicket: false,
              vx: swipeHoriz * (1.45 + quality * 1.65) + (Math.random() - 0.5) * 0.18,
              vy: lofted ? 1.2 + quality * 0.95 : 0.45 + quality * 0.4,
              vz: swipeForward * (1.45 + quality * 1.55),
              swipeHoriz,
              swipeForward,
              lofted,
              label,
              sublabel,
              tone,
              celebration,
            });
            return;
          }

          if (timingError <= 0.15) {
            if (Math.random() < 0.45) {
              let nearestIdx = 0;
              let bestDist = Infinity;
              FIELDER_COORDS.forEach((f, idx) => {
                const dist = Math.hypot(f.x - posAtZ.x, f.z - 0.45);
                if (dist < bestDist) {
                  bestDist = dist;
                  nearestIdx = idx;
                }
              });
              const nearest = FIELDER_COORDS[nearestIdx];

              finalizeBallOutcome(room, {
                deliveryId: d.id,
                hit: true,
                runs: 0,
                isWicket: true,
                wicketKind: "caught",
                fielderIndex: nearestIdx,
                vx: (nearest.x - posAtZ.x) * 1.3,
                vy: 0.85,
                vz: (nearest.z - z) * 0.9,
                swipeHoriz,
                lofted,
                label: "EDGED & CAUGHT!",
                sublabel: "Sharp catch by the fielder — Out!",
                tone: "out",
                celebration: { kind: "wicket", text: "OUT!", subtext: "EDGED & CAUGHT" },
              });
            } else {
              finalizeBallOutcome(room, {
                deliveryId: d.id,
                hit: true,
                runs: 0,
                isWicket: false,
                vx: swipeHoriz * 0.45,
                vy: 0.22,
                vz: 0.45,
                swipeHoriz,
                lofted,
                label: "SOFT EDGE",
                sublabel: "No run — watch the line",
                tone: "dot",
              });
            }
          }
        }
        return;
      }

      if (msg.type === "match:ball_passed") {
        const d = room.currentDelivery;
        if (player.role !== "batter" || room.phase !== "BALL_IN_FLIGHT" || !d || d.id !== msg.deliveryId) {
          return;
        }
        resolveMissedBall(room, d);
        return;
      }

      if (msg.type === "match:emote") {
        const text = typeof msg.emote === "string" ? msg.emote.trim() : "";
        if (!ALLOWED_EMOTES.has(text)) return;
        const now = Date.now();
        const key = `${room.code}:${player.playerId}`;
        const prev = emoteCooldowns.get(key) ?? 0;
        if (now - prev < 450) return;
        emoteCooldowns.set(key, now);
        const emoteId = `${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        for (const p of room.players) {
          sendTo(p.ws, {
            type: "match:emote",
            id: emoteId,
            playerId: player.playerId,
            senderName: player.name,
            emote: text,
          });
        }
      }
    });
  });

  return wss;
}
