import { describe, expect, it, vi } from 'vitest';
import { CONTACT_EMAIL_RECIPIENT, CONTACT_EMAIL_TEMPLATE, isServerToken, safeReplyTo,
  submissionDateTime, submissionTemplateData, suggestionSubject } from '../../supabase/functions/_shared/contactSubmissionEmail';
import { dispatchContactEmail, failureLog, type ContactEmailDependencies } from '../../supabase/functions/contact-submission-email/handler';

const row = { id: 'adc1a0ad-022e-47aa-b1ed-5dc774fa3234', name: 'Example Sender', email: 'sender@example.com',
  message: '[Suggest an edit]\nListing: Example Business\n\nDetails:\nLine one\nLine two', created_at: '2026-12-28T22:08:00Z' };
const dependencies = (): ContactEmailDependencies => ({ verify: vi.fn().mockResolvedValue(true),
  read: vi.fn().mockResolvedValue(row), sent: vi.fn().mockResolvedValue(false),
  send: vi.fn().mockResolvedValue({ success: true, queued: true }), logFailure: vi.fn().mockResolvedValue(undefined) });

describe('suggestion notification content', () => {
  it('names a listing', () => expect(suggestionSubject(row.message)).toBe('Suggest an Edit: Example Business'));
  it('names a fuel station, including CRLF', () => expect(suggestionSubject('[Suggest an edit]\r\nFuel station: Example Fuel\r\nDetails:')).toBe('Suggest an Edit: Example Fuel'));
  it('uses the fallback for a blank or missing name', () => {
    expect(suggestionSubject('Listing: \nDetails: please check')).toBe('New Suggest an Edit');
    expect(suggestionSubject('Please check the hours')).toBe('New Suggest an Edit');
  });
  it('does not read a label in the middle of a line', () => expect(suggestionSubject('Details: Listing: not the title')).toBe('New Suggest an Edit'));
  it('formats Johannesburg midnight in 24-hour time', () => expect(submissionDateTime(row.created_at)).toBe('29 Dec 2026, 00:08'));
  it('has a safe date fallback', () => expect(submissionDateTime('invalid')).toBe('Date unavailable'));
  it('preserves the full message and sender details', () => expect(submissionTemplateData(row)).toEqual({
    submissionId: row.id, name: row.name, email: row.email, message: row.message, dateTime: '29 Dec 2026, 00:08',
  }));
  it('uses the fixed recipient, never the sender', () => {
    expect(CONTACT_EMAIL_RECIPIENT).toBe('admin@hellohoedspruit.co');
    expect(CONTACT_EMAIL_TEMPLATE).toBe('suggest-edit-notification');
  });
  it('validates reply-to without permitting header injection', () => {
    expect(safeReplyTo(' sender@example.com ')).toBe('sender@example.com');
    for (const value of ['invalid', 'a@example.com\r\nBcc: b@example.com', 'a@example.com,b@example.com', null]) expect(safeReplyTo(value)).toBeUndefined();
  });
});
describe('server-only authentication', () => {
  it('accepts the exact server key only', () => {
    expect(isServerToken('Bearer server-key', 'server-key')).toBe(true);
    for (const token of [null, 'Bearer public-key', 'Bearer server-key extra', 'Basic server-key']) expect(isServerToken(token, 'server-key')).toBe(false);
    expect(isServerToken('Bearer ', '')).toBe(false);
  });
});
describe('server-side dispatch', () => {
  it('refuses unauthenticated callers before reading a row or sending', async () => {
    const deps = dependencies(); vi.mocked(deps.verify).mockResolvedValue(false);
    expect((await dispatchContactEmail(row.id, 'wrong-secret', deps)).status).toBe(401);
    expect(deps.read).not.toHaveBeenCalled(); expect(deps.send).not.toHaveBeenCalled();
  });
  it('uses the row id for idempotency and reads the message on the server', async () => {
    const deps = dependencies();
    expect((await dispatchContactEmail(row.id, 'secret', deps)).body).toEqual({ success: true, queued: true });
    expect(deps.send).toHaveBeenCalledExactlyOnceWith(row.id, submissionTemplateData(row));
  });
  it('does not send an already sent notification again', async () => {
    const deps = dependencies(); vi.mocked(deps.sent).mockResolvedValue(true);
    expect((await dispatchContactEmail(row.id, 'secret', deps)).status).toBe(200);
    expect(deps.send).not.toHaveBeenCalled();
  });
  it('repeated dispatches use the same key, never create another email identity', async () => {
    const deps = dependencies();
    await dispatchContactEmail(row.id, 'secret', deps); await dispatchContactEmail(row.id, 'secret', deps);
    expect(vi.mocked(deps.send).mock.calls.map(([key]) => key)).toEqual([row.id, row.id]);
  });
  it('logs a failure for the existing saved suggestion', async () => {
    const deps = dependencies(); vi.mocked(deps.send).mockRejectedValue(new Error('Email sender returned 500'));
    expect((await dispatchContactEmail(row.id, 'secret', deps)).status).toBe(500);
    expect(deps.logFailure).toHaveBeenCalledWith(row.id, 'Email sender returned 500');
    expect(failureLog(row.id, 'Email sender returned 500')).toMatchObject({ message_id: row.id,
      recipient_email: 'admin@hellohoedspruit.co', status: 'failed', template_name: 'suggest-edit-notification' });
  });
  it('also logs failure when the sender reports unsuccessful queuing', async () => {
    const deps = dependencies(); vi.mocked(deps.send).mockResolvedValue({ success: false });
    expect((await dispatchContactEmail(row.id, 'secret', deps)).status).toBe(500);
    expect(deps.logFailure).toHaveBeenCalledWith(row.id, 'Notification could not be queued');
  });
  it('honours suppression rather than bypassing it', async () => {
    const deps = dependencies(); vi.mocked(deps.send).mockResolvedValue({ success: false, reason: 'email_suppressed' });
    expect((await dispatchContactEmail(row.id, 'secret', deps)).status).toBe(200);
    expect(deps.logFailure).not.toHaveBeenCalled();
  });
  it('does not send for an unknown row', async () => {
    const deps = dependencies(); vi.mocked(deps.read).mockResolvedValue(null);
    expect((await dispatchContactEmail(row.id, 'secret', deps)).status).toBe(404);
    expect(deps.send).not.toHaveBeenCalled();
  });
});

describe('private queue hand-off', () => {
  it('passes only the stored row id to the notification function', async () => {
    const { dispatchQueuedSuggestion } = await import('../../supabase/functions/_shared/contactEmailJob');
    const send = vi.fn().mockResolvedValue({ ok: true, body: { success: true } });
    await dispatchQueuedSuggestion({ submission_id: row.id, message_id: row.id }, send);
    expect(send).toHaveBeenCalledExactlyOnceWith(row.id);
  });
  it('keeps failed jobs retryable instead of treating them as sent', async () => {
    const { dispatchQueuedSuggestion } = await import('../../supabase/functions/_shared/contactEmailJob');
    await expect(dispatchQueuedSuggestion({ submission_id: row.id, message_id: row.id },
      vi.fn().mockResolvedValue({ ok: false, body: null }))).rejects.toThrow('could not be dispatched');
  });
  it('completes suppressed jobs without bypassing suppression', async () => {
    const { dispatchQueuedSuggestion } = await import('../../supabase/functions/_shared/contactEmailJob');
    await expect(dispatchQueuedSuggestion({ submission_id: row.id, message_id: row.id },
      vi.fn().mockResolvedValue({ ok: true, body: { success: false, reason: 'email_suppressed' } }))).resolves.toBeUndefined();
  });
  it('refuses mismatched or invalid ids before calling the sender', async () => {
    const { dispatchQueuedSuggestion } = await import('../../supabase/functions/_shared/contactEmailJob');
    const send = vi.fn();
    for (const payload of [{ submission_id: 'invalid', message_id: 'invalid' }, { submission_id: row.id, message_id: 'other' }]) {
      await expect(dispatchQueuedSuggestion(payload, send)).rejects.toThrow('Invalid suggestion');
    }
    expect(send).not.toHaveBeenCalled();
  });
});
