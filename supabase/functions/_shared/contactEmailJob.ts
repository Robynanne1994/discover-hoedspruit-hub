/** Only server-created metadata jobs take this path. No content or recipients are accepted from a caller. */
export async function dispatchQueuedSuggestion(payload: Record<string, unknown>,
  send: (id: string) => Promise<{ ok: boolean; body: { success?: boolean; reason?: string } | null }>) {
  const id = payload.submission_id
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    || payload.message_id !== id) throw new Error('Invalid suggestion notification job')
  const response = await send(id)
  if (!response.ok || (!response.body?.success && response.body?.reason !== 'email_suppressed')) {
    throw new Error('Suggestion notification job could not be dispatched')
  }
}
