export type AuroraIntensity = "quiet" | "balanced" | "vivid";
export type SnowMode = "still" | "flurry";

export const AURORA_PRESET_STRENGTH: Record<AuroraIntensity, number> = {
  quiet: 20,
  balanced: 60,
  vivid: 100,
};

export function getAuroraPreset(strength: number): AuroraIntensity {
  if (strength <= 33) return "quiet";
  if (strength <= 72) return "balanced";
  return "vivid";
}
