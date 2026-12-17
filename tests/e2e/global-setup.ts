import { eq } from 'drizzle-orm';
import { hashPassword } from '../../src/lib/server/auth/password';
import { database } from '../../src/lib/server/db/client';
import { roles, userRoles, users } from '../../src/lib/server/db/schema';
import { TEMP_ACCOUNTS } from './fixtures';

// The server starts with the normal seed. Only password flows need extra accounts.
export default async function globalSetup(): Promise<void> {
	const role = database.select().from(roles).where(eq(roles.code, 'manager')).get();
	if (!role) throw new Error('role manager is missing');

	for (const { email, password } of Object.values(TEMP_ACCOUNTS)) {
		const created = database
			.insert(users)
			.values({
				email,
				passwordHash: await hashPassword(password),
				fullName: 'Временный доступ',
				scope: 'crm',
				counterpartyId: null,
				mustChangePassword: true
			})
			.returning({ id: users.id })
			.get();
		database.insert(userRoles).values({ userId: created.id, roleId: role.id }).run();
	}
}
