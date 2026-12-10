const previousParts = ['moment', 'learning', 'takeaway'] as const

export function previousTestimony(raw: string | null, program: string) {
  if (!raw) return ''
  try {
    const drafts = JSON.parse(raw)
    const story = drafts?.[program]
    if (!story || typeof story !== 'object') return ''
    return previousParts.map(part => typeof story[part] === 'string' ? story[part].trim() : '')
      .filter(Boolean).join('\n\n').slice(0, 4000)
  } catch {
    return ''
  }
}
