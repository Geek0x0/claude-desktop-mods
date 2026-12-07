export type Details = {
  // Per linked key; null = the server did not return it, absent = not fetched yet.
  items: Record<string, { summary: string; status: string; category: string; url: string } | null>
  err: string | null
}

declare module 'claude-code' {
  interface PluginState {
    'jira-link': { tickets: string[]; details: Shaped<Details> }
  }
}
