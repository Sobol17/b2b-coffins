<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { resolve } from '$app/paths';
	import DayForm from '$lib/crm/payroll/DayForm.svelte';
	import DaySummary from '$lib/crm/payroll/DaySummary.svelte';
	import {
		PERIOD_STATUS_TITLE,
		PERIOD_STATUS_TONE,
		dayTitle,
		roubles,
		weekdayTitle
	} from '$lib/crm/payroll/labels';
	import { addDays } from '$lib/domain/payroll/calc';
	import { TONE_CLASS } from '$lib/ui';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const day = $derived(data.day);
	const title = $derived(`${dayTitle(day.date)}, ${weekdayTitle(day.date)}`);
	const nameOf = (staffId: number) => day.staff.find((row) => row.id === staffId)?.fullName ?? '';
	const shares = $derived(
		day.shares.map((share) => ({ ...share, fullName: nameOf(share.staffId) }))
	);
	const dayHref = (date: string) => resolve(`/crm/payroll/day/${date}`);
</script>

<svelte:head><title>Рабочий день {dayTitle(day.date)}</title></svelte:head>

<div class="crm-table-page">
	<div class="flex flex-col gap-2">
		<a
			class="self-start text-sm text-link hover:underline"
			href={resolve(`/crm/payroll?week=${day.weekStartsOn}`)}>← Ведомость недели</a
		>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
			<nav aria-label="Рабочий день" class="flex items-center gap-2">
				<a
					class="grid size-11 place-items-center rounded-md border border-border hover:bg-muted"
					aria-label="Предыдущий день"
					href={dayHref(addDays(day.date, -1))}><ChevronLeft size={18} /></a
				>
				<h1 class="text-xl tabular-nums sm:text-2xl" data-testid="day-title">{title}</h1>
				<a
					class="grid size-11 place-items-center rounded-md border border-border hover:bg-muted"
					aria-label="Следующий день"
					href={dayHref(addDays(day.date, 1))}><ChevronRight size={18} /></a
				>
			</nav>
			<span
				class={['rounded-pill px-2 py-1 text-xs', TONE_CLASS[PERIOD_STATUS_TONE[day.periodStatus]]]}
				data-testid="day-period-status"
			>
				Неделя {PERIOD_STATUS_TITLE[day.periodStatus].toLowerCase()}
			</span>
		</div>
	</div>
	{#if day.canEdit}
		{#key day}<DayForm {day} />{/key}
	{:else}
		<div class="grid items-start gap-5 @3xl/main:grid-cols-[minmax(0,1fr)_20rem]">
			<div class="flex min-w-0 flex-col gap-4">
				{#if day.periodStatus !== 'open'}
					<p class="text-fg-muted">
						Неделя закрыта. Чтобы изменить день, откройте неделю в сводной ведомости.
					</p>
				{/if}
				{#if day.pendingCount}
					<p>
						К подтверждению в цехе — {day.pendingCount} на сумму {roubles(
							day.pendingTotalMinor ?? 0
						)}
					</p>
				{/if}
				<h2 class="text-lg">Дополнительные работы</h2>
				<ul class="flex flex-col gap-2">
					{#each day.entries as entry, index (index)}
						<li class="tabular-nums">
							{entry.title} · {entry.qty} × {roubles(entry.rateMinor)} = {roubles(
								entry.amountMinor
							)}
							<p class="text-sm text-fg-muted">{entry.staffIds.map(nameOf).join(', ')}</p>
						</li>
					{:else}<li class="text-fg-muted">Работы не внесены.</li>{/each}
				</ul>
			</div>
			<DaySummary presentCount={day.presentCount} totalMinor={day.totalMinor} {shares} />
		</div>
	{/if}
	{#if day.autoEntries?.length}
		<details class="rounded-lg border border-border px-4">
			<summary class="cursor-pointer py-3 font-medium"
				>Подтверждённые работы из цеха ({day.autoEntries.length})</summary
			>
			<ul class="divide-y divide-border" data-testid="day-auto-entries">
				{#each day.autoEntries as entry (entry.shopUnitWorkId)}
					<li class="flex items-baseline justify-between gap-3 py-2 text-sm">
						<div class="min-w-0 wrap-anywhere">
							{entry.title}
							<p class="text-fg-muted">{entry.staffIds.map(nameOf).join(', ')}</p>
						</div>
						<span class="shrink-0 tabular-nums">{roubles(entry.amountMinor)}</span>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</div>
