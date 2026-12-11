import { formAction, orHttpStatus } from '$lib/server/core/http';
import { payrollActor, routeDate } from '$lib/server/crm-payroll/route';
import { WorkDayService } from '$lib/server/crm-payroll/work-day.service';
import { WorkDayConfirmService } from '$lib/server/crm-payroll/work-day-confirm.service';
import { workDayFormSchema } from '$lib/validation/crm-payroll';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const date = routeDate(event.params.date);
	const service = new WorkDayService(payrollActor(event));
	return { day: orHttpStatus(() => service.get(date)) };
};

// The date comes from the address, never from the form: a day is saved where it is shown.
export const actions = {
	confirm: (event) => {
		const date = routeDate(event.params.date);
		const actor = payrollActor(event);
		const service = new WorkDayConfirmService(actor);
		return formAction(
			event.request,
			'confirm',
			workDayFormSchema,
			(input) => service.confirm(input.date, input, { useRecordedAttendance: true }),
			{ date, recordedStaffIds: new WorkDayService(actor).attendanceFormStaffIds(date) }
		);
	},
	save: (event) => {
		const date = routeDate(event.params.date);
		const service = new WorkDayService(payrollActor(event));
		return formAction(
			event.request,
			'save',
			workDayFormSchema,
			(input) => {
				service.save(input, undefined, { useRecordedAttendance: true });
			},
			{ date, recordedStaffIds: service.attendanceFormStaffIds(date) }
		);
	}
} satisfies Actions;
