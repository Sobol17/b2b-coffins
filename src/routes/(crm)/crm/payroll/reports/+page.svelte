<script lang="ts">
	import SectionTabs from '$lib/crm/SectionTabs.svelte';
	import { PAYROLL_TABS } from '$lib/crm/sections';
	import ReportTable from '$lib/crm/ReportTable.svelte';
	import { roubles } from '$lib/crm/payroll/labels';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { addDays } from '$lib/domain/payroll/calc';
	import { DateRangePicker, ErrorState, type DataTableColumn, type DateRangeValue } from '$lib/ui';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const week = $derived(data.defaultRange);
	const presets = $derived([
		{ label: 'Эта неделя', ...week },
		{ label: 'Прошлая неделя', from: addDays(week.from, -7), to: addDays(week.from, -1) },
		{ label: 'Этот месяц', from: week.to.slice(0, 8) + '01', to: week.to }
	]);
	const active = $derived(
		presets.find(({ from, to }) => from === data.range.from && to === data.range.to)
	);

	function pick({ start, end }: DateRangeValue) {
		if (!start || !end) return;
		void goto(resolve(`/crm/payroll/reports?from=${start}&to=${end}`), {
			noScroll: true
		});
	}

	const staffColumns: DataTableColumn[] = [
		{ key: 'fullName', label: 'Сотрудник' },
		{ key: 'daysWorked', label: 'Дней', align: 'end' },
		{ key: 'accrued', label: 'Начислено', align: 'end' }
	];
	const workColumns: DataTableColumn[] = [
		{ key: 'title', label: 'Работа' },
		{ key: 'qty', label: 'Количество', align: 'end' },
		{ key: 'amount', label: 'Сумма', align: 'end' }
	];
	const staffRows = $derived(
		(data.report?.staff ?? []).map((row) => ({ ...row, id: row.staffId }))
	);
	const workRows = $derived(
		(data.report?.works ?? []).map((row) => ({ ...row, id: row.workTypeId }))
	);
	const totalDays = $derived(staffRows.reduce((sum, row) => sum + row.daysWorked, 0));
	const totalQty = $derived(workRows.reduce((sum, row) => sum + row.qty, 0));
	type StaffRow = (typeof staffRows)[number];
	type WorkRow = (typeof workRows)[number];
</script>

<svelte:head><title>Отчёт по выплатам</title></svelte:head>

<div class="crm-table-page">
	<SectionTabs tabs={PAYROLL_TABS} label="Выплаты" />
	<div class="flex flex-col gap-3">
		<h1 class="text-3xl">Отчёт по выплатам</h1>
		<div class="flex flex-wrap items-center gap-3" data-testid="payroll-range">
			<nav aria-label="Период отчёта" class="flex flex-wrap gap-1">
				{#each presets as preset, i (preset.label)}
					<a
						href={resolve(
							i === 0
								? '/crm/payroll/reports'
								: `/crm/payroll/reports?from=${preset.from}&to=${preset.to}`
						)}
						aria-current={preset === active && !data.problem ? 'page' : undefined}
						class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
					>
						{preset.label}
					</a>
				{/each}
			</nav>
			<div class="w-full sm:w-auto [&_button]:min-h-11">
				<DateRangePicker
					bind:value={() => ({ start: data.range.from, end: data.range.to }), pick}
				/>
			</div>
		</div>
		<p class="text-sm text-fg-muted">Без доплат и удержаний. Они учтены в ведомости недели.</p>
	</div>

	{#if data.problem}
		<div data-testid="report-problem"><ErrorState title={data.problem} /></div>
	{:else if data.report}
		<div class="crm-table-section">
			<h2 class="text-2xl">По сотрудникам</h2>
			<ReportTable
				rows={staffRows}
				search={{ placeholder: 'Введите сотрудника', text: (row) => row.fullName }}
				columns={staffColumns}
				emptyTitle="За эти даты никто не работал"
			>
				{#snippet cell(row: StaffRow, column: DataTableColumn)}
					{#if column.key === 'fullName'}
						{row.fullName}
					{:else if column.key === 'daysWorked'}
						<span class="tabular-nums">{row.daysWorked}</span>
					{:else if column.key === 'accrued'}
						<span class="tabular-nums">{roubles(row.accruedMinor)}</span>
					{/if}
				{/snippet}
				{#snippet footer(column: DataTableColumn)}
					{#if column.key === 'fullName'}
						Итого
					{:else if column.key === 'daysWorked'}
						<span class="tabular-nums">{totalDays}</span>
					{:else if column.key === 'accrued'}
						<span class="tabular-nums" data-testid="report-accrued">
							{roubles(data.report.accruedTotalMinor)}
						</span>
					{/if}
				{/snippet}
			</ReportTable>
		</div>

		<div class="crm-table-section">
			<h2 class="text-2xl">По видам работ</h2>
			<ReportTable
				rows={workRows}
				search={{ placeholder: 'Введите работу', text: (row) => row.title }}
				columns={workColumns}
				emptyTitle="За эти даты работ нет"
			>
				{#snippet cell(row: WorkRow, column: DataTableColumn)}
					{#if column.key === 'title'}
						{row.title}
					{:else if column.key === 'qty'}
						<span class="tabular-nums">{row.qty}</span>
					{:else if column.key === 'amount'}
						<span class="tabular-nums">{roubles(row.amountMinor)}</span>
					{/if}
				{/snippet}
				{#snippet footer(column: DataTableColumn)}
					{#if column.key === 'title'}
						Итого
					{:else if column.key === 'qty'}
						<span class="tabular-nums" data-testid="report-qty">{totalQty}</span>
					{:else if column.key === 'amount'}
						<span class="tabular-nums" data-testid="report-works">
							{roubles(data.report.worksTotalMinor)}
						</span>
					{/if}
				{/snippet}
			</ReportTable>
			<p class="text-sm text-fg-muted">
				Начислено меньше суммы работ на остаток от деления: долю за день система округляет до рубля
				вниз.
			</p>
		</div>
	{/if}
</div>
