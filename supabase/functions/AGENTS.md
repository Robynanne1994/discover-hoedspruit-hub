# Server email rules

- Contact submission notifications use metadata-only jobs in the existing private email queue, with the row id as both message id and idempotency key. This keeps suggestion saves independent of delivery and avoids database access to secrets.
- Only this project's server can call contact-submission-email and send-transactional-email; recipients and reply-to are defined by the registered template, not by public callers. This prevents arbitrary email sends.
