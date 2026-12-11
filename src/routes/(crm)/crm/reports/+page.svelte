<script lang="ts">
	import { resolve } from '$app/paths';
	import { roubles } from '$lib/crm/payroll/labels';
	import ReportFilters from '$lib/crm/reports/ReportFilters.svelte';
	import SalesTrend from '$lib/crm/reports/SalesTrend.svelte';
	import StatTile from '$lib/crm/reports/StatTile.svelte';
	import ReportTable from '$lib/crm/ReportTable.svelte';
	import { Card, ErrorState, REQUEST_STATUS_META, type DataTableColumn } from '$lib/ui';
	import type { DashboardDto } from '$lib/types/crm-reports';
	import { pluralRu } from '$lib/utils/format';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const query = $derived(`?from=${data.filters.from}&to=${data.filters.to}`);
	const columns: DataTableColumn[] = [
		{ key: 'title', label: 'Название' },
		{ key: 'qty', label: 'Штук', align: 'end' },
		{ key: 'total', label: 'Сумма', align: 'end' }
	];
	const counterparties = $derived(
		(data.report?.topCounterparties ?? []).map((row) => ({
			id: row.counterpartyId,
			title: row.title,
			qty: row.qty,
			total: row.totalMinor
		}))
	);
	const models = $derived(
		(data.report?.topModels ?? []).map((row) => ({
			id: row.modelId,
			title: row.title,
			qty: row.qty,
			total: row.linesTotalMinor
		}))
	);
	type Row = (typeof counterparties)[number];
	const statuses = (counts: DashboardDto['statusCounts']) =>
		Object.entries(counts) as [keyof DashboardDto['statusCounts'], number][];
	const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 0 });
</script>

<svelte:head><title>Аналитика</title></svelte:head>

<h1 class="text-3xl font-semibold tracking-tight">Аналитика</h1>
<Card.Root>
	<Card.Content><ReportFilters filters={data.filters} today={data.today} /></Card.Content>
</Card.Root>

{#if data.problem}
	<div data-testid="report-problem"><ErrorState title={data.problem} /></div>
{:else if data.report}
	{@const r = data.report}
	<div class="grid gap-4 sm:grid-cols-2" aria-label="Основные показатели">
		<StatTile
			featured
			testid="tile-sales"
			label="Продажи за период"
			value={roubles(r.sales.totalMinor)}
			hint={`${r.sales.requestCount} ${pluralRu(r.sales.requestCount, ['заявка', 'заявки', 'заявок'])} · ${r.sales.qty} шт.`}
			href={`${resolve('/crm/reports/sales')}${query}`}
		/>
		<StatTile
			featured
			testid="tile-paid"
			label="Оплачено"
			value={roubles(r.sales.paidMinor)}
			badge={r.sales.totalMinor > 0
				? `${percent.format(r.sales.paidMinor / r.sales.totalMinor)} от продаж`
				: undefined}
			hint="По доставленным заявкам за выбранный период"
		/>
		<StatTile
			featured
			testid="tile-debt"
			label="Долг контрагентов сейчас"
			value={roubles(r.debtMinor)}
			hint="Общий непогашенный долг"
			href={resolve('/crm/counterparties')}
		/>
		<StatTile
			featured
			testid="tile-payroll"
			label="Начислено бригаде"
			value={roubles(r.payrollAccruedMinor)}
			hint="За выбранный период"
			href={`${resolve('/crm/payroll/reports')}${query}`}
		/>
	</div>

	<SalesTrend trend={r.salesTrend} />

	<div class="grid gap-4 sm:grid-cols-3" aria-label="Фонд и склад">
		<StatTile
			testid="tile-charity"
			label="Начислено фонду за период"
			value={roubles(r.charityAccruedInRangeMinor)}
			href={`${resolve('/crm/reports/charity')}${query}`}
		/>
		<StatTile
			testid="tile-remainder"
			label="К перечислению фонду"
			value={roubles(r.charityRemainderMinor)}
		/>
		<StatTile
			testid="tile-threshold"
			label="Позиций ниже порога"
			value={String(r.belowThresholdCount)}
			href={`${resolve('/crm/stock')}?belowThreshold=true`}
		/>
	</div>

	<Card.Root>
		<Card.Content class="flex flex-col gap-3">
			<h2 class="text-2xl">Заявки сейчас</h2>
			<dl class="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="status-counts">
				{#each statuses(r.statusCounts) as [status, count] (status)}
					<div>
						<dt class="text-sm text-fg-muted">{REQUEST_STATUS_META[status].label}</dt>
						<dd class="text-xl tabular-nums">{count}</dd>
					</div>
				{/each}
			</dl>
		</Card.Content>
	</Card.Root>

	{#snippet cell(row: Row, column: DataTableColumn)}
		{#if column.key === 'title'}
			{row.title}
		{:else if column.key === 'qty'}
			<span class="tabular-nums">{row.qty}</span>
		{:else}
			<span class="tabular-nums">{roubles(row.total)}</span>
		{/if}
	{/snippet}
	<div class="grid gap-4 lg:grid-cols-2">
		<Card.Root>
			<Card.Content class="flex flex-col gap-3">
				<h2 class="text-2xl">Контрагенты</h2>
				<ReportTable
					rows={counterparties}
					search={{ placeholder: 'Введите контрагента', text: (row) => row.title }}
					{columns}
					emptyTitle="За эти даты продаж нет"
					{cell}
				/>
			</Card.Content>
		</Card.Root>
		<Card.Root>
			<Card.Content class="flex flex-col gap-3">
				<h2 class="text-2xl">Модели</h2>
				<ReportTable
					rows={models}
					search={{ placeholder: 'Введите модель', text: (row) => row.title }}
					{columns}
					emptyTitle="За эти даты продаж нет"
					{cell}
				/>
			</Card.Content>
		</Card.Root>
	</div>
{/if}
