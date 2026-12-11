import { and, eq, inArray, notExists, sql } from 'drizzle-orm';
import type { Tx } from '../db/client';
import { payrollAccruals, payrollLines, payrollPeriods } from '../db/schema';

/** Keep work and crew membership so another worker's earned share cannot change on deletion. */
export function removeOpenStaffPay(staffId: number, tx: Tx): void {
	const openPeriods = tx
		.select({ id: payrollPeriods.id })
		.from(payrollPeriods)
		.where(eq(payrollPeriods.status, 'open'));
	tx.delete(payrollLines)
		.where(and(eq(payrollLines.staffId, staffId), inArray(payrollLines.periodId, openPeriods)))
		.run();

	const closedOnAccrualDate = tx.select({ id: payrollPeriods.id }).from(payrollPeriods).where(sql`
		${payrollPeriods.status} <> 'open'
		AND ${payrollAccruals.workDate} BETWEEN ${payrollPeriods.startsOn} AND ${payrollPeriods.endsOn}
	`);
	tx.delete(payrollAccruals)
		.where(and(eq(payrollAccruals.staffId, staffId), notExists(closedOnAccrualDate)))
		.run();
}
