<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Trash from '@lucide/svelte/icons/trash-2';
	import { enhance } from '$app/forms';
	import { Button, NumberInput, Combobox, withToast } from '$lib/ui';
	import { PAYROLL_QTY_MAX, type WorkDayDto } from '$lib/types/crm-payroll';
	import CrewChoices from './CrewChoices.svelte';
	import DaySummary from './DaySummary.svelte';
	import { draftsOf, previewOf, rateOf } from './day-draft';
	import { roubles, workTitle } from './labels';

	let { day }: { day: WorkDayDto } = $props();

	// The page re-creates the form when the day reloads, so the props seed the state once.
	// svelte-ignore state_referenced_locally
	let drafts = $state(draftsOf(day));
	// svelte-ignore state_referenced_locally
	let nextKey = day.entries.length;
	let pending = $state(false);
	// svelte-ignore state_referenced_locally
	let carpenters = $state([...(day.carpenterStaffIds ?? [])]);

	const awaiting = $derived(day.pendingCount ?? 0);
	const works = $derived(
		day.workTypes.map((work) => ({
			value: String(work.id),
			label: `${workTitle(work)}, ${roubles(rateOf(day, String(work.id)) ?? work.rateMinor)}`
		}))
	);
	const present = $derived(day.staff.filter((row) => row.present));
	const marked = $derived(present.filter((row) => row.selfMarked));
	const carpenterOptions = $derived(
		day.staff.filter(
			(row) =>
				(day.carpenterStaffIds ?? []).includes(row.id) ||
				(!day.carpenterLocked && (row.selfMarked || day.historicalCarpenterIds.includes(row.id)))
		)
	);

	function crewOptions(draft: (typeof drafts)[number]) {
		const saved = day.entries[draft.key];
		return present.filter(
			(row) =>
				row.selfMarked ||
				(saved?.workTypeId === Number(draft.workTypeId) && saved.staffIds.includes(row.id))
		);
	}

	const preview = $derived(
		previewOf(
			day,
			present.map((row) => row.id),
			drafts
		)
	);
	const named = $derived(
		preview.shares.flatMap((share) => {
			const worker = day.staff.find((row) => row.id === share.staffId);
			return worker?.archived ? [] : [{ ...share, fullName: worker?.fullName ?? '' }];
		})
	);

	function addEntry(): void {
		drafts.push({ key: nextKey++, workTypeId: '', qty: 1, crew: [] });
	}
</script>

<form
	id="payroll-day-form"
	method="POST"
	action="?/save"
	class="grid min-w-0 items-start gap-5 @3xl/main:grid-cols-[minmax(0,1fr)_20rem]"
	use:enhance={withToast({
		reset: false,
		pending: (value) => (pending = value),
		success: (result) =>
			result?.action === 'confirm' ? 'День сохранён, работы подтверждены' : 'День сохранён'
	})}
>
	<input type="hidden" name="carpenterCrewPresent" value="1" />

	<div class="flex min-w-0 flex-col gap-5">
		<section class="flex flex-col gap-3" data-testid="day-carpenters">
			<h2 class="text-lg">Столярная бригада</h2>
			{#if day.carpenterLocked}
				<p class="text-sm text-fg-muted">Состав зафиксирован при подтверждении работ.</p>
			{:else if carpenterOptions.length}
				<p class="text-sm text-fg-muted">
					Выберите, между кем поровну разделить оплату столярных работ.
				</p>
			{/if}
			{#if day.historicalCarpenterIds.length}
				<p class="text-sm text-fg-muted">
					В списке есть исполнители завершённых работ за этот день.
				</p>
			{/if}
			<CrewChoices
				people={carpenterOptions}
				prefix="carpenter"
				bind:selected={carpenters}
				locked={day.carpenterLocked ?? false}
			/>
		</section>

		<section class="min-w-0 border-t border-border pt-4">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-lg">Дополнительные работы</h2>
				{#if day.workTypes.length}
					<Button variant="outline" class="min-h-11" onclick={addEntry}
						><Plus aria-hidden="true" />Добавить работу</Button
					>
				{:else}
					<p class="text-fg-muted">Добавьте работы в разделе «Работы и стоимость».</p>
				{/if}
			</div>
			<div class="divide-y divide-border" data-testid="day-works">
				{#each drafts as draft, index (draft.key)}
					{@const rateMinor = rateOf(day, draft.workTypeId)}
					{@const eligible = crewOptions(draft)}
					<fieldset class="flex min-w-0 flex-col gap-2 py-4" data-testid="day-entry">
						<div
							class="grid min-w-0 grid-cols-1 gap-3 @2xl/main:grid-cols-[minmax(0,1fr)_7rem] [&_button]:min-h-11 [&_input]:min-h-11"
						>
							<Combobox
								name={`entry.${draft.key}.work`}
								label="Работа"
								placeholder="Выберите работу"
								options={works}
								bind:value={
									() => draft.workTypeId,
									(value) => {
										draft.workTypeId = value;
										const allowed = crewOptions(draft);
										draft.crew = draft.crew.filter((id) => allowed.some((row) => row.id === id));
									}
								}
							/>
							<NumberInput
								name={`entry.${draft.key}.qty`}
								label="Количество"
								placeholder="Введите количество"
								min={0}
								max={PAYROLL_QTY_MAX}
								bind:value={draft.qty}
							/>
						</div>

						<details open={day.entries[draft.key] === undefined}>
							<summary class="min-h-11 cursor-pointer py-3 text-sm wrap-anywhere">
								Исполнители · {draft.crew.length
									? eligible
											.filter((worker) => draft.crew.includes(worker.id))
											.map((worker) => worker.fullName)
											.join(', ')
									: 'Не выбраны'}
							</summary>
							<CrewChoices
								people={eligible}
								prefix={`entry.${draft.key}.staff`}
								bind:selected={draft.crew}
							/>
						</details>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span class="text-sm font-medium tabular-nums"
								>{#if rateMinor !== null}{draft.qty || 0} × {roubles(rateMinor)} = {roubles(
										(draft.qty || 0) * rateMinor
									)}{/if}</span
							>
							<Button
								variant="ghost"
								class="min-h-11 px-2 text-fg-muted"
								aria-label="Убрать работу"
								onclick={() => drafts.splice(index, 1)}><Trash aria-hidden="true" />Убрать</Button
							>
						</div>
					</fieldset>
				{/each}
			</div>
		</section>
	</div>

	<div class="flex min-w-0 flex-col gap-3">
		{#if awaiting}
			<div class="rounded-lg bg-tone-info-soft p-4 text-sm text-tone-info">
				<p>К подтверждению из цеха · {awaiting}</p>
				<p class="text-xl font-semibold tabular-nums">{roubles(day.pendingTotalMinor ?? 0)}</p>
				<p class="mt-1 text-xs">В сумму дня войдёт после подтверждения</p>
			</div>
		{/if}
		<DaySummary presentCount={marked.length} totalMinor={preview.totalMinor} shares={named} />
		{#if awaiting}
			<Button type="submit" formaction="?/confirm" loading={pending} class="min-h-11"
				>Сохранить и подтвердить</Button
			>
		{/if}
		<Button
			type="submit"
			variant={awaiting ? 'outline' : 'primary'}
			loading={pending}
			class="min-h-11"
		>
			{awaiting ? 'Сохранить без подтверждения' : 'Сохранить день'}
		</Button>
	</div>
</form>
