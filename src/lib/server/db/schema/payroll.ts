import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { STAFF_PAY_ROLES, PAYROLL_PERIOD_STATUSES } from '$lib/types/crm-payroll';
import { WORK_ROLES } from '$lib/types/roles';
import { bool, createdAt, money, pk, ts, updatedAt } from './_shared';
import { users } from './users';
import { productVariants } from './catalog';
import { shopTasks, shopUnits } from './shop';

export const staff = sqliteTable('staff', {
	id: pk(),
	payRole: text('pay_role', { enum: STAFF_PAY_ROLES }).notNull().default('piecework'),
	monthlySalaryMinor: integer('monthly_salary_minor').notNull().default(6000000),
	systemKey: text('system_key').unique(),
	fullName: text('full_name').notNull(),
	position: text('position'),
	userId: integer('user_id').references(() => users.id), // optional system account
	hiredAt: ts('hired_at'),
	firedAt: ts('fired_at'),
	isActive: bool('is_active').notNull().default(true),
	createdAt: createdAt()
});

export const workTypes = sqliteTable(
	'work_types',
	{
		id: pk(),
		title: text('title').notNull(),
		rateMinor: money('rate_minor'), // price of one unit of the work
		roleCode: text('role_code', { enum: WORK_ROLES }), // shop role of the work, null for a general one (v1.61)
		variantId: integer('variant_id').references(() => productVariants.id),
		isActive: bool('is_active').notNull().default(true),
		createdAt: createdAt()
	},
	(t) => [
		uniqueIndex('work_types_title_uq').on(t.title),
		uniqueIndex('work_types_variant_role_uq').on(t.variantId, t.roleCode)
	]
);

export const workDays = sqliteTable(
	'work_days',
	{
		id: pk(),
		workDate: ts('work_date').notNull(), // start of the calendar day in org.timezone
		totalMinor: money('total_minor'), // sum of the entries
		createdById: integer('created_by_id')
			.notNull()
			.references(() => users.id),
		createdAt: createdAt(),
		updatedAt: updatedAt()
	},
	(t) => [uniqueIndex('work_days_uq').on(t.workDate)]
);

export const workDayStaff = sqliteTable(
	'work_day_staff',
	{
		id: pk(),
		workDayId: integer('work_day_id')
			.notNull()
			.references(() => workDays.id, { onDelete: 'cascade' }),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id),
		isCarpenter: bool('is_carpenter').notNull().default(false),
		selfMarked: bool('self_marked').notNull().default(false)
	},
	(t) => [uniqueIndex('work_day_staff_uq').on(t.workDayId, t.staffId)]
);

/** Claim, frozen earnings and confirmation of one piece at one station. */
export const shopUnitWorks = sqliteTable(
	'shop_unit_works',
	{
		id: pk(),
		unitId: integer('unit_id')
			.notNull()
			.references(() => shopUnits.id),
		taskId: integer('task_id').references(() => shopTasks.id, { onDelete: 'set null' }),
		station: text('station', { enum: WORK_ROLES }).notNull(),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id),
		takenAt: ts('taken_at').notNull(),
		completedAt: ts('completed_at'),
		workDate: ts('work_date'),
		workTypeId: integer('work_type_id').references(() => workTypes.id),
		rateMinor: money('rate_minor'),
		confirmedAt: ts('confirmed_at'),
		confirmedById: integer('confirmed_by_id').references(() => users.id)
	},
	(t) => [uniqueIndex('shop_unit_works_unit_station_uq').on(t.unitId, t.station)]
);

export const workEntries = sqliteTable(
	'work_entries',
	{
		id: pk(),
		workDayId: integer('work_day_id')
			.notNull()
			.references(() => workDays.id, { onDelete: 'cascade' }),
		workTypeId: integer('work_type_id')
			.notNull()
			.references(() => workTypes.id),
		qty: integer('qty').notNull(),
		rateMinor: money('rate_minor'), // frozen price at entry time
		amountMinor: money('amount_minor'),
		shopUnitWorkId: integer('shop_unit_work_id').references(() => shopUnitWorks.id)
	},
	(t) => [uniqueIndex('work_entries_shop_unit_work_uq').on(t.shopUnitWorkId)]
	// One work may come in several entries, one per crew (v1.55): no unique index on the work.
);

/** Who did the entry: its amount is split among them only, each one present that day (v1.55). */
export const workEntryStaff = sqliteTable(
	'work_entry_staff',
	{
		id: pk(),
		workEntryId: integer('work_entry_id')
			.notNull()
			.references(() => workEntries.id, { onDelete: 'cascade' }),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id)
	},
	(t) => [uniqueIndex('work_entry_staff_uq').on(t.workEntryId, t.staffId)]
);

export const payrollPeriods = sqliteTable(
	'payroll_periods',
	{
		id: pk(),
		startsOn: ts('starts_on').notNull(),
		endsOn: ts('ends_on').notNull(),
		status: text('status', { enum: PAYROLL_PERIOD_STATUSES }).notNull().default('open'),
		closedById: integer('closed_by_id').references(() => users.id),
		closedAt: ts('closed_at'),
		createdAt: createdAt()
	},
	(t) => [uniqueIndex('payroll_periods_uq').on(t.startsOn)]
);

export const payrollLines = sqliteTable(
	'payroll_lines',
	{
		id: pk(),
		periodId: integer('period_id')
			.notNull()
			.references(() => payrollPeriods.id, { onDelete: 'cascade' }),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id),
		daysWorked: integer('days_worked').notNull().default(0),
		accruedMinor: money('accrued_minor'),
		adjustmentMinor: integer('adjustment_minor').notNull().default(0),
		adjustmentComment: text('adjustment_comment'),
		payoutMinor: money('payout_minor'),
		paidAt: ts('paid_at'),
		paidComment: text('paid_comment')
	},
	(t) => [uniqueIndex('payroll_lines_uq').on(t.periodId, t.staffId)]
);

export const payrollAccruals = sqliteTable(
	'payroll_accruals',
	{
		id: pk(),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id),
		source: text('source', { enum: ['production', 'delivery'] }).notNull(),
		sourceId: integer('source_id').notNull(),
		workDate: ts('work_date').notNull(),
		qty: integer('qty').notNull(),
		rateMinor: money('rate_minor')
	},
	(t) => [uniqueIndex('payroll_accrual_source_uq').on(t.source, t.sourceId, t.staffId)]
);

export const staffSalaryTerms = sqliteTable(
	'staff_salary_terms',
	{
		id: pk(),
		staffId: integer('staff_id')
			.notNull()
			.references(() => staff.id, { onDelete: 'cascade' }),
		effectiveOn: text('effective_on').notNull(),
		amountMinor: money('amount_minor')
	},
	(t) => [uniqueIndex('staff_salary_term_uq').on(t.staffId, t.effectiveOn)]
);
