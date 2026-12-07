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
  end: string | null
}

export type Data = {
  shift: Shift | null
  incidents: Incident[]
  // Fetch time of the last incident poll, the base for incident ages.
  at: number | null
  ocErr: string | null
  incErr: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'oncall-band': { data: Shaped<Data> }
  }
}
