export type CricketRole = "batter" | "bowler";
export type GameMode = "6" | "12" | "survival";
export type DeliveryType = "Fast" | "Swing" | "Spin" | "Yorker" | "Bouncer";
export type RoomPhase =
  | "LOBBY"
  | "READY_TO_BOWL"
  | "BALL_IN_FLIGHT"
  | "POST_BALL"
  | "GAME_OVER";

export interface RoomPlayerInfo {
  playerId: string;
  name: string;
  role: CricketRole;
  connected: boolean;
}

export interface DeliverySpec {
  id: string;
  type: DeliveryType;
  startX: number;
  curveX: number;
  bounceZ: number;
  speed: number;
  bounceHeight: number;
  windupSec: number;
}

export interface BallLogEntry {
  runs: number;
  isWicket: boolean;
  hit: boolean;
  vx: number;
  vz: number;
  tone: "six" | "four" | "run" | "dot" | "out";
}

export interface BallOutcome {
  deliveryId: string;
  hit: boolean;
  runs: number;
  isWicket: boolean;
  wicketKind?: "bowled" | "caught";
  fielderIndex?: number;
  vx: number;
  vy: number;
  vz: number;
  swipeHoriz: number;
  swipeForward?: number;
  lofted: boolean;
  label: string;
  sublabel: string;
  tone: "six" | "four" | "run" | "dot" | "out";
  celebration?: {
    kind: "six" | "four" | "wicket" | "hattrick_six" | "hattrick_wicket" | "milestone";
    text: string;
    subtext: string;
  };
}

export interface MatchStateSnapshot {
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
  players: RoomPlayerInfo[];
  yourRole: CricketRole;
  currentDelivery: DeliverySpec | null;
  lastOutcome: BallOutcome | null;
}

export type ClientCricketMessage =
  | {
      type: "room:create";
      playerId: string;
      name?: string;
      preferredRole: CricketRole;
      mode: GameMode;
    }
  | {
      type: "room:join";
      playerId: string;
      name?: string;
      code: string;
    }
  | {
      type: "room:set_name";
      name: string;
    }
  | {
      type: "room:leave";
    }
  | {
      type: "room:set_mode";
      mode: GameMode;
    }
  | {
      type: "room:swap_roles";
    }
  | {
      type: "match:start";
      chaseNextInnings?: boolean;
    }
  | {
      type: "match:bowl";
      deliveryType: DeliveryType;
      targetX: number;
      bounceZ: number;
      curveX: number;
      speed: number;
    }
  | {
      type: "match:swing";
      deliveryId: string;
      zAtSwing: number;
      swipeHoriz: number;
      swipeForward?: number;
      lofted: boolean;
      power: number;
    }
  | {
      type: "match:ball_passed";
      deliveryId: string;
    }
  | {
      type: "match:emote";
      emote: string;
    };

export type ServerCricketMessage =
  | {
      type: "room:state";
      state: MatchStateSnapshot;
    }
  | {
      type: "room:error";
      message: string;
    }
  | {
      type: "match:delivery";
      delivery: DeliverySpec;
      state: MatchStateSnapshot;
    }
  | {
      type: "match:batter_swung";
      deliveryId: string;
      swipeHoriz: number;
      swipeForward?: number;
      lofted: boolean;
    }
  | {
      type: "match:outcome";
      outcome: BallOutcome;
      state: MatchStateSnapshot;
    }
  | {
      type: "match:emote";
      id: string;
      playerId: string;
      senderName: string;
      emote: string;
    };
