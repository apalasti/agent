export type Config = {
  handoffSec: number;
  maxHandoffSec: number;
  waitSec: number;
  maxWaitSec: number;
  ceilingSec: number;
  maxNudges: number;
  outputDir: string;
};

function seconds(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value && Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    handoffSec: seconds(env.PI_BG_HANDOFF_SEC, 60),
    maxHandoffSec: 600,
    waitSec: seconds(env.PI_BG_WAIT_SEC, 60),
    maxWaitSec: 300,
    ceilingSec: seconds(env.PI_BG_CEILING_SEC, 1800),
    maxNudges: 3,
    outputDir: "/tmp/pi-background-bash",
  };
}
