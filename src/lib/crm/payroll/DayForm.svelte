<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, Checkbox, NumberInput, Select, withToast } from '$lib/ui';
	import { PAYROLL_QTY_MAX, type WorkDayDto } from '$lib/types/crm-payroll';
	import DaySummary from './DaySummary.svelte';
	import { draftsOf, previewOf, rateOf, setCrewMember } from './day-draft';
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

	const works = $derived(
		day.workTypes.map((work) => ({
			value: String(work.id),
			label: `${workTitle(work)}, ${roubles(work.rateMinor)}`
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
	class="flex flex-col gap-6"
	use:enhance={withToast({
		reset: false,
		pending: (value) => (pending = value),
		success: (result) =>
			result?.action === 'confirm' ? 'День сохранён, работы подтверждены' : 'День сохранён'
	})}
>
	<input type="hidden" name="carpenterCrewPresent" value="1" />
	<section class="flex flex-col gap-3" data-testid="day-carpenters">
		<h2 class="text-2xl">Столярная бригада</h2>
		<p class="text-sm text-fg-muted">
			Столярную сумму дня система делит поровну между отмеченными здесь сотрудниками.
		</p>
		{#if day.historicalCarpenterIds.length > 0}
			<p class="text-sm text-fg-muted">Для этой даты доступны исполнители уже завершённых работ.</p>
		{/if}
		{#if day.carpenterLocked}<p class="text-sm text-fg-muted">
				Состав зафиксирован при подтверждении работ.
			</p>{/if}
		<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
			{#each carpenterOptions as worker (worker.id)}
				<Checkbox
					name={`carpenter.${worker.id}`}
					value="on"
					label={worker.fullName}
					disabled={day.carpenterLocked ?? false}
					bind:checked={
						() => carpenters.includes(worker.id),
						(checked) =>
							(carpenters = checked
								? [...carpenters, worker.id]
								: carpenters.filter((id) => id !== worker.id))
					}
				/>
				{#if day.carpenterLocked && carpenters.includes(worker.id)}<input
						type="hidden"
						name={`carpenter.${worker.id}`}
						value="on"
					/>{/if}
			{:else}<p class="text-sm text-fg-muted">За этот день нет отметок из цеха.</p>{/each}
		</div>
	</section>

	<section class="flex flex-col gap-3">
		<h2 class="text-2xl">Что сделали</h2>
		{#if day.workTypes.length === 0}
			<p class="text-fg-muted">Работ нет. Добавьте их в разделе «Работы и стоимость».</p>
		{/if}
		<div class="flex flex-col gap-3" data-testid="day-works">
			{#each drafts as draft, index (draft.key)}
				{@const rateMinor = rateOf(day, draft.workTypeId)}
				<fieldset
					class="flex flex-col gap-3 rounded-lg border border-border p-4"
					data-testid="day-entry"
				>
					<div class="grid gap-3 sm:grid-cols-[2fr_1fr]">
						<Select
							name={`entry.${draft.key}.work`}
							label="Работа"
							placeholder="Выберите работу"
							options={works}
							hint={rateMinor === null ? undefined : `${roubles(rateMinor)} за единицу`}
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
					<div class="flex flex-col gap-2">
						<span class="text-sm text-fg-muted">Кто сделал</span>
						<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
							{#each crewOptions(draft) as worker (worker.id)}
								<Checkbox
									name={`entry.${draft.key}.staff.${worker.id}`}
									value="on"
									label={worker.fullName}
									bind:checked={
										() => draft.crew.includes(worker.id),
										(ticked) => setCrewMember(draft, worker.id, ticked)
									}
								/>
							{:else}<p class="text-fg-muted">За этот день нет отметок из цеха.</p>{/each}
						</div>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class="self-start"
						onclick={() => drafts.splice(index, 1)}
					>
						Убрать работу
					</Button>
				</fieldset>
			{/each}
		</div>
		{#if day.workTypes.length > 0}
			<Button type="button" variant="secondary" class="self-start" onclick={addEntry}>
				Добавить работу
			</Button>
		{/if}
	</section>

	<DaySummary presentCount={marked.length} totalMinor={preview.totalMinor} shares={named} />
	<div class="flex flex-wrap gap-3">
		{#if (day.pendingCount ?? 0) > 0}
			<Button type="submit" formaction="?/confirm" loading={pending}
				>Сохранить день и подтвердить работы</Button
			>
		{/if}
		<Button
			type="submit"
			variant={(day.pendingCount ?? 0) > 0 ? 'secondary' : 'primary'}
			loading={pending}>Сохранить день</Button
		>
	</div>
</form>
