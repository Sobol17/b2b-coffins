export const STAFF_PAY_ROLES = [
	'piecework',
	'director',
	'administrator',
	'driver',
	'laborer'
] as const;
export type StaffPayRole = (typeof STAFF_PAY_ROLES)[number];

import type { WorkRole } from './roles';
// Staff, work prices, day sheets and the weekly payroll (C10, tech.md v1.48, crews v1.55). Read by payroll.read only.
export const PAYROLL_PERIOD_STATUSES = ['open', 'calculated', 'paid'] as const;
export type PayrollPeriodStatus = (typeof PAYROLL_PERIOD_STATUSES)[number];
/** Units of one work in a day. */
export const PAYROLL_QTY_MAX = 10_000;
/** 1 000 000 roubles per unit. */
export const PAYROLL_RATE_MAX_MINOR = 100_000_000;
export const PAYROLL_ADJUSTMENT_MAX_MINOR = 100_000_000;
/** A worker's pay for a day is whole roubles, rounded down. */
export const PAYROLL_SHARE_STEP_MINOR = 100;
export const PAYROLL_REPORT_MAX_DAYS = 366;

export interface StaffDto {
	payRole: StaffPayRole;
	monthlySalaryMinor: number;
	id: number;
	fullName: string;
	position: string | null;
	isActive: boolean;
	hasAccount: boolean;
	userId?: number | null;
}

export interface WorkTypeDto {
	id: number;
	title: string;
	rateMinor: number;
	/** Shop role the work belongs to, null for a general one (v1.61). */
	roleCode: WorkRole | null;
	variantId?: number | null;
	variantLabel?: string | null;
	isActive: boolean;
}

export interface WorkEntryDto {
	workTypeId: number;
	title: string;
	qty: number;
	rateMinor: number;
	amountMinor: number;
	/** Who did it: the amount is split among them only. */
	staffIds: number[];
	shopUnitWorkId?: number | null;
}

export interface WorkDayStaffDto {
	id: number;
	archived?: boolean;
	fullName: string;
	position: string | null;
	present: boolean;
	selfMarked: boolean;
}

export interface WorkDayDto {
	/** 'YYYY-MM-DD' in org.timezone. */
	date: string;
	weekStartsOn: string;
	periodStatus: PayrollPeriodStatus;
	/** The period is open and the actor holds payroll.manage. */
	canEdit: boolean;
	/** Nobody is marked yet and an earlier marked day exists. */
	canCopyPrevious: boolean;
	/** Active staff plus whoever is already on the day. */
	staff: WorkDayStaffDto[];
	/** Active ones plus those already on the day. */
	workTypes: WorkTypeDto[];
	entries: WorkEntryDto[];
	presentCount: number;
	totalMinor: number;
	/** One per present worker, 0 for one who is in no crew. */
	shares: { staffId: number; shareMinor: number }[];
	carpenterStaffIds?: number[];
	historicalCarpenterIds: number[];
	carpenterLocked?: boolean;
	autoEntries?: WorkEntryDto[];
	pendingCount?: number;
	pendingTotalMinor?: number;
}

export interface OwnPayrollWorkDto {
	unitId: number;
	productTitle: string;
	station: WorkRole;
	workDate: string;
	completedAt: string;
	/** Null until a positive carpenter rate can be shared with the marked crew. */
	shareMinor: number | null;
	status: 'awaiting_crew' | 'awaiting_confirmation' | 'confirmed' | 'paid';
}

export interface OwnPayrollDto {
	week: { startsOn: string; endsOn: string; status: PayrollPeriodStatus };
	line: PayrollLineDto | null;
	pendingMinor: number;
	works: OwnPayrollWorkDto[];
	pending: {
		unitId: number;
		productTitle: string;
		station: WorkRole;
		completedAt: string;
		shareMinor: number;
	}[];
}

export interface PayrollDayCellDto {
	date: string;
	presentCount: number;
	totalMinor: number;
	pendingCount: number;
	pendingTotalMinor: number;
}

export interface PayrollLineDto {
	/** Null until the line is stored. */
	id: number | null;
	staffId: number;
	fullName: string;
	position: string | null;
	daysWorked: number;
	accruedMinor: number;
	adjustmentMinor: number;
	adjustmentComment: string | null;
	/** accruedMinor + adjustmentMinor, never below zero. */
	payoutMinor: number;
	paidAt: string | null;
	paidComment: string | null;
}

export interface PayrollWeekDto {
	/** Null until the first day or adjustment of the week. */
	periodId: number | null;
	/** 'YYYY-MM-DD', both inside the week. */
	startsOn: string;
	endsOn: string;
	status: PayrollPeriodStatus;
	closedAt: string | null;
	closedByName: string | null;
	/** Seven cells, a day nobody marked has zeros. */
	days: PayrollDayCellDto[];
	/** Open: active staff plus anyone with a day or an adjustment; closed: the frozen lines. */
	lines: PayrollLineDto[];
	totalPayoutMinor: number;
	/** Amount retained for closure outside the operational list of active CRM users. */
	retainedPayoutMinor?: number;
	canManage: boolean;
}

export interface PayrollReportDto {
	from: string;
	to: string;
	staff: { staffId: number; fullName: string; daysWorked: number; accruedMinor: number }[];
	works: { workTypeId: number; title: string; qty: number; amountMinor: number }[];
	/** The two totals differ by the rounding remainder. */
	worksTotalMinor: number;
	accruedTotalMinor: number;
}
