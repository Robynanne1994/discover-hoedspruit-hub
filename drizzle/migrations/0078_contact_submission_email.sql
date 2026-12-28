-- Server-only notifications for NEW suggestions; no backfill or front-end changes.
CREATE OR REPLACE FUNCTION public.notify_contact_submission_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    INSERT INTO public.email_send_log (message_id, template_name, recipient_email, status, metadata)
    VALUES (NEW.id::text, 'suggest-edit-notification', 'admin@hellohoedspruit.co', 'pending',
      jsonb_build_object('submission_id', NEW.id));
    -- Use the existing private email queue and its existing wake/retry machinery.
    -- No credentials or suggestion content are copied into the job.
    PERFORM public.enqueue_email('transactional_emails', jsonb_build_object(
      'job_type', 'contact_submission',
      'submission_id', NEW.id,
      'message_id', NEW.id::text,
      'label', 'suggest-edit-notification',
      'to', 'admin@hellohoedspruit.co',
      'queued_at', now()
    ));
  EXCEPTION WHEN OTHERS THEN
    BEGIN
      INSERT INTO public.email_send_log (message_id, template_name, recipient_email, status, error_message, metadata)
      VALUES (NEW.id::text, 'suggest-edit-notification', 'admin@hellohoedspruit.co', 'failed',
        'Could not dispatch suggestion email (' || SQLSTATE || ')', jsonb_build_object('submission_id', NEW.id));
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Could not log suggestion email dispatch failure for %', NEW.id;
    END;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_contact_submission_email() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER contact_submission_email_after_insert
AFTER INSERT ON public.contact_submissions
FOR EACH ROW EXECUTE FUNCTION public.notify_contact_submission_email();

-- Only the server can enqueue, inspect or remove emails. Existing server grants remain.
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb),
  public.read_email_batch(text, integer, integer),
  public.delete_email(text, bigint),
  public.move_to_dlq(text, text, bigint, jsonb)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb),
  public.read_email_batch(text, integer, integer),
  public.delete_email(text, bigint),
  public.move_to_dlq(text, text, bigint, jsonb)
TO service_role;
