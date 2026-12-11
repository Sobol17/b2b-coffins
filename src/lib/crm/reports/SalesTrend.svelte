<script lang="ts">
	import { roubles } from '$lib/crm/payroll/labels';
	import { SALES_BUCKET_TITLE } from '$lib/crm/reports/labels';
	import { Card } from '$lib/ui';
	import * as Table from '$lib/ui/base/table/index.js';
	import type { DashboardDto } from '$lib/types/crm-reports';
	import { formatDate } from '$lib/utils/format';

	let { trend }: { trend: DashboardDto['salesTrend'] } = $props();

	const date = (day: string) => formatDate(`${day}T00:00:00Z`);
	const period = (from: string, to: string) =>
		from === to ? date(from) : `${date(from)} – ${date(to)}`;
	const peak = $derived(Math.max(0, ...trend.rows.map((row) => row.totalMinor)));
	const hasSales = $derived(trend.rows.some((row) => row.requestCount > 0));
	const first = $derived(trend.rows[0]);
	const last = $derived(trend.rows.at(-1));
	const middle = $derived(Math.floor((trend.rows.length - 1) / 2));
	const middleRow = $derived(trend.rows[middle]);
	const points = $derived.by(() => {
		const height = Math.max(1, peak);
		if (trend.rows.length === 1) {
			const y = 100 - (trend.rows[0]!.totalMinor / height) * 100;
			return [
				{ x: 0, y },
				{ x: 100, y }
			];
		}
		return trend.rows.map((row, index) => ({
			x: (index / (trend.rows.length - 1)) * 100,
			y: 100 - (row.totalMinor / height) * 100
		}));
	});
	const top = $derived(points.map(({ x, y }) => `${x}% ${y}%`).join(', '));
	const bottom = $derived(
		[...points]
			.reverse()
			.map(({ x, y }) => `${x}% min(100%, calc(${y}% + 2px))`)
			.join(', ')
	);
</script>

<Card.Root>
	<Card.Header>
		<h2 class="text-lg font-semibold">Динамика продаж</h2>
		<Card.Description>Сумма доставленных заявок после скидок</Card.Description>
	</Card.Header>
	<Card.Content class="flex flex-col gap-4">
		{#if hasSales}
			<div
				aria-hidden="true"
				class="grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-x-3 gap-y-2 text-xs text-muted-foreground"
			>
				<div class="flex flex-col justify-between pb-px text-right tabular-nums">
					<span>{roubles(peak)}</span>
					<span>{roubles(Math.round(peak / 2))}</span>
					<span>0 ₽</span>
				</div>
				<div class="relative my-1 h-40 border-y border-border sm:h-56">
					<div class="absolute inset-x-0 top-1/2 border-t border-border"></div>
					<div
						class="absolute inset-0 bg-linear-to-t from-primary/5 to-primary/30"
						style:clip-path={`polygon(0% 100%, ${top}, 100% 100%)`}
					></div>
					<div
						class="absolute inset-0 bg-primary"
						style:clip-path={`polygon(${top}, ${bottom})`}
					></div>
				</div>
				<div class="relative col-start-2 flex justify-between gap-2 tabular-nums">
					{#if first}<span>{date(first.bucketFrom)}</span>{/if}
					{#if middle > 0 && middleRow}
						<span
							class="absolute hidden -translate-x-1/2 sm:block"
							style:left={`${(middle / (trend.rows.length - 1)) * 100}%`}
							>{date(middleRow.bucketFrom)}</span
						>
					{/if}
					{#if last && last !== first}<span>{date(last.bucketFrom)}</span>{/if}
				</div>
			</div>
			<details class="rounded-md border border-border px-3 py-2 text-sm">
				<summary
					class="rounded-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>Данные графика</summary
				>
				<Table.Root class="mt-2" aria-label="Продажи по периодам">
					<Table.Header>
						<Table.Row>
							<Table.Head>{SALES_BUCKET_TITLE[trend.bucket]}</Table.Head>
							<Table.Head class="text-right">Продажи</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each trend.rows as row (row.bucketFrom)}
							<Table.Row>
								<Table.Cell>{period(row.bucketFrom, row.bucketTo)}</Table.Cell>
								<Table.Cell class="text-right tabular-nums">{roubles(row.totalMinor)}</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</details>
		{:else}
			<p
				class="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground"
			>
				За этот период доставленных заявок нет.
			</p>
		{/if}
	</Card.Content>
</Card.Root>
