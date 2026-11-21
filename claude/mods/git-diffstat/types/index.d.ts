export type DirNode = {
  kind: 'dir'
  name: string
  path: string
  added: number
  removed: number
  children: TreeNode[]
}

export type FileNode = {
  kind: 'file'
  name: string
  path: string
  added: number
  removed: number
  binary: boolean
}

export type TreeNode = DirNode | FileNode

export type DiffstatView =
  | { kind: 'closed' }
  | { kind: 'pick'; repo: string; current: string; branches: string[]; filter: string }
  | { kind: 'loading'; title: string }
  | { kind: 'tree'; title: string; root: DirNode; expanded: string[] }
  | { kind: 'error'; message: string }

declare module 'claude-code' {
  interface PluginState {
    'git-diffstat': { view: Shaped<DiffstatView> }
  }
}
