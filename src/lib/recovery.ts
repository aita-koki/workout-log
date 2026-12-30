export type MuscleGroup =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "thighs"
  | "calves"
  | "abs";

export type RecoveryHours = 24 | 48 | 72;

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: "胸",
  back: "背中",
  shoulders: "肩",
  biceps: "二頭筋",
  triceps: "三頭筋",
  thighs: "脚",
  calves: "ふくらはぎ",
  abs: "腹筋",
};

export const RECOVERY_HOURS: Record<MuscleGroup, RecoveryHours> = {
  calves: 24,
  abs: 24,
  shoulders: 48,
  biceps: 48,
  triceps: 48,
  chest: 72,
  back: 72,
  thighs: 72,
};

export const RECOVERY_COLORS: Record<RecoveryHours, string> = {
  72: "#3F612F",
  48: "#50863A",
  24: "#86C542",
};

export const RECOVERED_COLOR = "#2D2F2C";

export const MUSCLE_GROUPS = Object.keys(RECOVERY_HOURS) as MuscleGroup[];

/** 記録保存前の見本。1日前に脚・胸・背中・肩・二頭筋を実施。null は未実施。 */
export const SAMPLE_LAST_TRAINED_HOURS_AGO: Record<MuscleGroup, number | null> = {
  chest: 24,
  back: 24,
  shoulders: 24,
  biceps: 24,
  triceps: null,
  thighs: 24,
  calves: null,
  abs: null,
};

export function isRecovering(group: MuscleGroup, hoursAgo: number | null) {
  if (hoursAgo === null) {
    return false;
  }

  return hoursAgo < RECOVERY_HOURS[group];
}

export function muscleFill(group: MuscleGroup, hoursAgo: number | null) {
  if (!isRecovering(group, hoursAgo)) {
    return RECOVERED_COLOR;
  }

  return RECOVERY_COLORS[RECOVERY_HOURS[group]];
}
