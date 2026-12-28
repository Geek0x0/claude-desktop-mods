export type Incident = {
  id: string
  number: number
  status: string
  title: string
  service: string
  priority?: string
  createdAt: string
}

export type Shift = {
  name: string
  level: number
  start: string | null
  end: string | null
}

export type Data = {
  // Current and upcoming shifts; the live ones are picked against `at` when read.
  shifts: Shift[]
  incidents: Incident[]
  // Plugin clock at the last poll: the base for incident ages, time left and shift progress.
  at: number | null
  ocErr: string | null
  incErr: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'oncall': { data: Shaped<Data> }
  }
}
