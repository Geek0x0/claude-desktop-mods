export type Pr = {
  key: string
  owner: string
  repo: string
  number: number
  url: string
  title?: string
  state?: string
  mergeable?: string
  mergeState?: string
  review?: string
  head?: string
  adds?: number
  dels?: number
  success?: number
  skipped?: number
  running?: number
  pending?: number
  failing?: number
  error?: string
}

declare module 'claude-code' {
  interface PluginState {
    'pr-status': {
      prs: Shaped<Pr[]>
      at: Shaped<number | null>
      hidden: Shaped<string[]>
      expanded: Shaped<boolean>
    }
  }
}
