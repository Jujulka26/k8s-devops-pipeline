-- Databases created before Flyway allowed one refresh token per user, so a second login failed.
-- The name is the one Hibernate generated. On a new database there is nothing to drop.
ALTER TABLE refresh_token DROP CONSTRAINT IF EXISTS ukf95ixxe7pa48ryn1awmh2evt7;
CREATE INDEX idx_refresh_token_user_id ON refresh_token (user_id);

-- Emails are now saved in lower case. Accounts that would clash are left as they are.
UPDATE users u
SET email = LOWER(TRIM(u.email))
WHERE u.email <> LOWER(TRIM(u.email))
  AND NOT EXISTS (
    SELECT 1 FROM users o
    WHERE o.id <> u.id AND LOWER(TRIM(o.email)) = LOWER(TRIM(u.email))
  );
