import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";

const WORD = `'[^']*'|"(?:[^"\\\\]|\\\\.)*"|[^\\s;&|<>()'"]+`;
const REDIRECT = new RegExp(
  [
    `'[^']*'`,
    `"(?:[^"\\\\]|\\\\.)*"`,
    `(?<![<>&\\d])(?:\\d|&)?>>?\\|?[ \\t]*(?!&)(${WORD})`,
    `(?<=(?:^|[|;&(])\\s*)tee((?:[ \\t]+(?:${WORD}))+)`,
    `(?<=(?:^|[;&(])\\s*)cd[ \\t]+(${WORD})`,
  ].join("|"),
  "g",
);
const NOT_A_FILE = /^(\/dev\/(null|stdout|stderr|tty)|&)/;

function unquote(word: string): string {
  return /^(['"]).*\1$/s.test(word) ? word.slice(1, -1) : word;
}

function within(dir: string | undefined, path: string): string {
  return dir === undefined || isAbsolute(path) ? path : join(dir, path);
}

export function redirectTargets(command: string): string[] {
  const targets: string[] = [];
  let dir: string | undefined;
  for (const match of command.matchAll(REDIRECT)) {
    const [, redirected, teeArgs, cd] = match;
    if (cd) {
      const target = unquote(cd).replace(/^~(?=\/|$)/, homedir());
      dir = within(dir, target);
      continue;
    }
    const words = redirected
      ? [redirected]
      : (teeArgs?.match(new RegExp(WORD, "g")) ?? []).filter((word) => !word.startsWith("-"));
    for (const word of words.map(unquote)) {
      if (NOT_A_FILE.test(word)) continue;
      const path = within(dir, word);
      if (!targets.includes(path)) targets.push(path);
    }
  }
  return targets;
}

const DELEGATED = [
  /^(docker|podman)\s+(run|exec|compose)\b/,
  /^(docker|podman)-compose\b/,
  /^ssh\b/,
  /^kubectl\s+exec\b/,
];

function segments(command: string): string[] {
  return command
    .split(/&&|\|\||[;|&\n(]/)
    .map((segment) => segment.trim().replace(/^(?:\w+=\S*\s+|sudo\s+|exec\s+|time\s+|nohup\s+)*/, ""));
}

export function isDelegated(command: string): boolean {
  return segments(command).some((segment) => DELEGATED.some((pattern) => pattern.test(segment)));
}
