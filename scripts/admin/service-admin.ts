import { and, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { AuditService } from '../../src/lib/server/audit/audit.service';
import { hashPassword } from '../../src/lib/server/auth/password';
import { PayrollStaffService } from '../../src/lib/server/crm-payroll/payroll-staff.service';
import { CrmUserService } from '../../src/lib/server/crm-user/crm-user.service';
import { FakeMailDriver } from '../../src/lib/server/notifications/drivers/mail/fake';
import type { Db } from '../../src/lib/server/db/client';
import { roles, staff, userRoles, users } from '../../src/lib/server/db/schema';
import { accountEmailSchema, accountPhoneSchema } from '../../src/lib/validation/contact';
import { readOptions, STRING_OPTION } from './args';

export async function provisionServiceAdmin(db: Db, argv: readonly string[]): Promise<void> {
	const input = readOptions(
		argv,
		{ phone: STRING_OPTION, email: STRING_OPTION },
		z.object({ phone: accountPhoneSchema, email: accountEmailSchema })
	);
	const password = process.env['SERVICE_ADMIN_PASSWORD'];
	if (!password || password.length < 12)
		throw new Error('Задайте временный пароль в SERVICE_ADMIN_PASSWORD (от 12 символов)');
	const passwordHash = await hashPassword(password);
	const id = db.transaction((tx) => {
		const existing = tx
			.select()
			.from(users)
			.where(and(eq(users.phone, input.phone), isNull(users.deletedAt)))
			.get();
		if (existing) {
			if (existing.isServiceAdmin && existing.isActive && existing.email === input.email)
				return existing.id;
			throw new Error('Телефон уже занят. Для нового суперадминистратора нужен свободный номер.');
		}
		const owner = tx.select({ id: roles.id }).from(roles).where(eq(roles.code, 'owner')).get();
		if (!owner) throw new Error('Не найдена роль руководителя');
		const account = tx
			.insert(users)
			.values({
				phone: input.phone,
				email: input.email,
				fullName: 'Суперадминистратор',
				passwordHash,
				scope: 'crm',
				isServiceAdmin: true
			})
			.returning({ id: users.id })
			.get();
		tx.insert(userRoles).values({ userId: account.id, roleId: owner.id }).run();
		AuditService.record(
			{
				actorId: null,
				action: 'crm_user.service_provision',
				entity: 'users',
				entityId: account.id
			},
			tx
		);
		return account.id;
	});
	console.log(JSON.stringify({ id }));
}

export function retireLegacyAdmin(db: Db, argv: readonly string[]): void {
	const input = readOptions(
		argv,
		{ id: STRING_OPTION, replacement: STRING_OPTION },
		z.object({
			id: z.coerce.number().int().positive(),
			replacement: z.coerce.number().int().positive()
		})
	);
	db.transaction((tx) => {
		const old = tx.select().from(users).where(eq(users.id, input.id)).get();
		if (!old || old.scope !== 'crm' || old.isServiceAdmin)
			throw new Error('Укажите обычную учётную запись CRM');
		if (old.deletedAt !== null) return;
		const replacement = tx
			.select()
			.from(users)
			.where(
				and(
					eq(users.id, input.replacement),
					eq(users.scope, 'crm'),
					eq(users.isActive, true),
					eq(users.isServiceAdmin, true),
					isNull(users.deletedAt)
				)
			)
			.get();
		if (!replacement || replacement.lastLoginAt === null || replacement.mustChangePassword)
			throw new Error(
				'Сначала войдите в CRM под новым суперадминистратором и смените временный пароль'
			);
		const hasOwner = tx
			.select({ id: roles.id })
			.from(userRoles)
			.innerJoin(roles, eq(roles.id, userRoles.roleId))
			.where(and(eq(userRoles.userId, replacement.id), eq(roles.code, 'owner')))
			.get();
		if (!hasOwner) throw new Error('У замещающей учётной записи нет роли руководителя');

		const actor = {
			userId: replacement.id,
			roles: ['owner'] as const,
			scope: 'crm' as const,
			counterpartyId: null,
			canSeePrices: true,
			canSeeCost: true,
			isServiceAdmin: true,
			requestId: 'cli:service-admin-retire'
		};
		const employees = tx
			.select({ id: staff.id })
			.from(staff)
			.where(and(eq(staff.userId, old.id), isNull(staff.firedAt)))
			.all();
		for (const { id } of employees) new PayrollStaffService(actor).archive(id, tx);
		new CrmUserService(actor, new FakeMailDriver()).delete(old.id, tx);
	});
	console.log(JSON.stringify({ id: input.id, replacement: input.replacement }));
}
