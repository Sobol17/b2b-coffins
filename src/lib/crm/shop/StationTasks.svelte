<script lang="ts">
	import { resolve } from '$app/paths';
	import Clock from '@lucide/svelte/icons/clock-3';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { PRIORITY_TITLE } from '$lib/crm/requests/labels';
	import { stationTitle } from './labels';
	import { TONE_CLASS } from '$lib/ui';
	import type { ShopStationDto } from '$lib/types/crm-shop';
	import { formatDateTime } from '$lib/utils/format';

	let {
		station,
		timeZone,
		compact,
		panelQuery
	}: {
		station: ShopStationDto;
		timeZone: string;
		compact: boolean;
		panelQuery: string;
	} = $props();
	// The server has already ordered ties within each queue by acceptance date.
	const tasks = $derived(
		[...station.fresh, ...station.taken].sort(
			(a, b) =>
				Number(b.priority === 'urgent') - Number(a.priority === 'urgent') ||
				(a.deliveryAt ? Date.parse(a.deliveryAt) : Infinity) -
					(b.deliveryAt ? Date.parse(b.deliveryAt) : Infinity)
		)
	);
</script>

<section class="min-w-0 rounded-xl bg-muted/70 p-3" data-testid="shop-station">
	<div class="mb-3 flex items-center justify-between gap-2 px-1">
		<h2 class="text-base font-semibold">{stationTitle(station.station)}</h2>
		<span class="rounded-md bg-card px-2 py-0.5 text-sm font-medium tabular-nums"
			>{station.total}</span
		>
	</div>
	<ul class={['grid gap-2', !compact && '@xl/main:grid-cols-2 @4xl/main:grid-cols-3']}>
		{#each tasks as task (task.id)}
			{@const started = task.takenAt !== null || task.doneCount > 0}
			<li class="min-w-0">
				<a
					href={resolve(`/crm/shop/${task.id}${panelQuery}`)}
					id={'visit-' + task.id}
					data-sveltekit-noscroll={panelQuery ? true : undefined}
					class="flex h-full flex-col gap-2.5 rounded-lg border border-border bg-card p-3 shadow-xs transition-colors hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
					data-testid="shop-task"
				>
					<div class="flex items-center justify-between gap-1">
						<span class="text-base font-semibold wrap-anywhere tabular-nums">{task.number}</span>
						<ChevronRight class="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
					</div>
					<div class="flex flex-wrap items-center gap-1.5 text-xs">
						<span class={['rounded-md px-2 py-1', started ? TONE_CLASS.info : TONE_CLASS.neutral]}
							>{started ? 'В работе' : 'Новая'}</span
						>
						{#if task.priority === 'urgent'}<span
								class={['rounded-md px-2 py-1', TONE_CLASS.warning]}>{PRIORITY_TITLE.urgent}</span
							>{/if}
						{#if task.isStockRequest}<span class="text-fg-muted">На склад</span>{/if}
					</div>
					{#if task.deliveryAt}
						<span class="flex items-center gap-1.5 text-xs text-fg-muted"
							><Clock class="size-3.5" aria-hidden="true" />{formatDateTime(
								task.deliveryAt,
								timeZone
							)}</span
						>
					{/if}
					<div class="mt-auto flex flex-col gap-1.5">
						<span class="text-sm tabular-nums">Сделано {task.doneCount} из {task.unitCount}</span>
						<div class="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
							<div
								class="h-full rounded-full bg-primary"
								style:width={(100 * task.doneCount) / Math.max(1, task.unitCount) + '%'}
							></div>
						</div>
					</div>
				</a>
			</li>
		{:else}
			<li
				class="col-span-full rounded-lg border border-dashed border-border py-5 text-center text-sm text-fg-muted"
			>
				Нет заявок
			</li>
		{/each}
	</ul>
	{#if station.total > tasks.length}<p class="mt-2 text-sm text-fg-muted">
			Показано {tasks.length} из {station.total}. Уточните номер заявки.
		</p>{/if}
</section>
