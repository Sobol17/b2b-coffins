ALTER TABLE `requests` ADD `carpenter_crew` text;--> statement-breakpoint
ALTER TABLE `users` ADD `is_service_admin` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `work_started_at` integer;
--> statement-breakpoint
INSERT INTO roles (code, title) VALUES ('lead_carpenter', 'Старший столяр')
ON CONFLICT (code) DO NOTHING;
--> statement-breakpoint
UPDATE staff
SET user_id = (
	SELECT u.id FROM users u
	WHERE u.scope = 'crm' AND u.is_active = 1 AND u.deleted_at IS NULL
		AND u.full_name = staff.full_name
)
WHERE user_id IS NULL AND is_active = 1 AND fired_at IS NULL AND pay_role <> 'laborer'
	AND (SELECT count(*) FROM staff s WHERE s.full_name = staff.full_name AND s.fired_at IS NULL AND s.pay_role <> 'laborer') = 1
	AND (SELECT count(*) FROM users u WHERE u.scope = 'crm' AND u.is_active = 1
		AND u.deleted_at IS NULL AND u.full_name = staff.full_name) = 1
	AND EXISTS (
		SELECT 1 FROM users u
		JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id
		WHERE u.scope = 'crm' AND u.is_active = 1 AND u.deleted_at IS NULL
			AND u.full_name = staff.full_name
			AND r.code IN ('carpenter', 'lead_carpenter', 'grinder', 'painter', 'upholsterer', 'driver')
			AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.user_id = u.id)
	);
--> statement-breakpoint
INSERT INTO staff (full_name, user_id, created_at)
SELECT u.full_name, u.id, unixepoch()
FROM users u
WHERE u.scope = 'crm' AND u.is_active = 1 AND u.deleted_at IS NULL
	AND EXISTS (
		SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
		WHERE ur.user_id = u.id
			AND r.code IN ('carpenter', 'lead_carpenter', 'grinder', 'painter', 'upholsterer', 'driver')
	)
	AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.user_id = u.id OR (s.full_name = u.full_name AND s.fired_at IS NULL AND s.pay_role <> 'laborer'));
--> statement-breakpoint
INSERT INTO notification_rules (event_key, role_code, channel, enabled)
VALUES ('request.submitted', 'owner', 'push', 1)
ON CONFLICT DO NOTHING;
