export type Row =
  | { kind: 'ticket'; key: string; number: number; type: string; title: string; claimed: boolean; prompt: string }
  | { kind: 'research'; key: string; numbers: number[]; prompt: string }
  | { kind: 'handoff'; key: string; prompt: string }
  | { kind: 'blocked'; number: number; type: string; title: string; blockers: number[] }

export type Group = {
  slug: string
  open: number
  blocked: number
  rows: Row[]
}

export type WayfinderView = { groups: Group[]; chart: string }

declare module 'claude-code' {
  interface PluginState {
    wayfinder: { view: Shaped<WayfinderView | null> }
  }
}
