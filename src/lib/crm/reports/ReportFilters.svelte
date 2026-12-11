<script lang="ts">
	import { page } from '$app/state';
	import { presetRange } from '$lib/domain/report/period';
	import { REPORT_PRESETS, type ReportPreset } from '$lib/types/crm-reports';
	import { getButtonClasses, FilterBar, type FilterField } from '$lib/ui';

	/* The period and its presets share one bar across reports. */
	let {
		filters,
		today,
		extra = []
	}: {
		/** What the server read from the address: a preset link changes it under the pickers. */
		filters: Record<string, string>;
		today: string;
		extra?: readonly FilterField[];
	} = $props();

	const PRESET_TITLE: Readonly<Record<ReportPreset, string>> = {
		week: 'Неделя',
		month: 'Месяц',
		quarter: 'Квартал',
		year: 'Год'
	};
	const fields = $derived<FilterField[]>([
		{ key: 'from', label: 'Начало периода', type: 'date', placeholder: 'Выберите дату' },
		{ key: 'to', label: 'Конец периода', type: 'date', placeholder: 'Выберите дату' },
		...extra
	]);
	let current = $derived<Record<string, string>>({ ...filters });
	const presetHref = (preset: ReportPreset): string => {
		const url = new URL(page.url);
		const range = presetRange(preset, today);
		url.searchParams.set('from', range.from);
		url.searchParams.set('to', range.to);
		url.searchParams.delete('page');
		return url.search;
	};
</script>

<div class="flex flex-col gap-3">
	<FilterBar standard {fields} bind:filters={current} />
	<div class="flex flex-wrap items-center gap-2">
		<!-- Same page with a rewritten query string, so there is no route pattern to resolve. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		{#each REPORT_PRESETS as preset (preset)}
			<a
				href={presetHref(preset)}
				class={getButtonClasses({ standard: true, variant: 'ghost', size: 'sm' })}
				data-testid={`preset-${preset}`}
			>
				{PRESET_TITLE[preset]}
			</a>
		{/each}
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</div>
</div>
