<script lang="ts" module>
	import type { SelectOption } from './options';

	export interface FilterField {
		readonly key: string;
		readonly label: string;
		readonly type: 'text' | 'select' | 'date';
		readonly placeholder: string;
		readonly options?: readonly SelectOption[];
	}
</script>

<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
	import Button from '$lib/ui/base/button/button.svelte';
	import DatePicker from './DatePicker.svelte';
	import Input from './Input.svelte';
	import Select from './Select.svelte';

	/*
	 * Filters live in the URL so a registry view can be shared and reloaded. The state is pushed with
	 * replaceState: filtering is not a navigation step a user wants in their back button.
	 */
	const standardDefault = usesStandardUi();

	let {
		fields,
		filters = $bindable({}),
		syncToUrl = true,
		pageKey = 'page',
		searchKey,
		standard = standardDefault
	}: {
		fields: readonly FilterField[];
		filters?: Record<string, string>;
		syncToUrl?: boolean;
		/** Paging key of the registry the filters drive: a second table on a page has its own. */
		pageKey?: string;
		searchKey?: string;
		standard?: boolean;
	} = $props();

	function apply(): void {
		if (!syncToUrl) return;
		const url = new URL(page.url);
		for (const field of fields) {
			const value = filters[field.key] ?? '';
			if (value === '') url.searchParams.delete(field.key);
			else url.searchParams.set(field.key, value);
		}
		// A filter change resets paging: page 3 of the old result set means nothing for the new one.
		url.searchParams.delete(pageKey);
		// The target is this page's url with a rewritten query, so there is no route to resolve.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(url, { replaceState: true, keepFocus: true, noScroll: true });
	}

	function set(key: string, value: string): void {
		filters = { ...filters, [key]: value };
		apply();
	}

	// On a phone the fields wait behind one button, so the list starts on the first screen.
	let expanded = $state(false);
	const panelId = $props.id();
	const search = $derived(fields.find((field) => field.key === searchKey && field.type === 'text'));
	const mainFields = $derived(fields.filter((field) => field !== search));
	const active = $derived(mainFields.filter((field) => (filters[field.key] ?? '') !== '').length);

	function reset(): void {
		filters = {};
		apply();
	}
</script>

{#snippet filterToggle(className: string)}
	<Button
		{standard}
		variant={search ? 'outline' : 'secondary'}
		class={className}
		aria-expanded={expanded}
		aria-controls={panelId}
		onclick={() => (expanded = !expanded)}
	>
		<SlidersHorizontalIcon class="size-4" aria-hidden="true" />
		{active > 0 ? `Фильтры: ${active}` : 'Фильтры'}
	</Button>
{/snippet}

<div data-slot="filter-bar" class="flex flex-col gap-3">
	{#if search}
		{@const field = search}
		<div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
			<div class="max-w-2xl min-w-36 flex-1 [&_[data-slot=label]]:sr-only">
				<Input
					{standard}
					type="search"
					onkeydown={(event) => {
						if (event.key === 'Enter' && !event.isComposing) event.preventDefault();
					}}
					label={field.label}
					placeholder={field.placeholder}
					bind:value={() => filters[field.key] ?? '', (next) => set(field.key, next)}
				/>
			</div>
			{#if mainFields.length > 0}{@render filterToggle('shrink-0')}{/if}
		</div>
	{:else}
		{@render filterToggle('self-start sm:hidden')}
	{/if}

	{#if mainFields.length > 0}
		<div
			id={panelId}
			class={[
				'grid-cols-1 gap-3 sm:flex-wrap sm:items-end',
				!search || expanded ? 'sm:flex' : '',
				expanded ? 'grid' : 'hidden'
			]}
		>
			{#each mainFields as field (field.key)}
				<div class="min-w-0 sm:min-w-48">
					{#if field.type === 'select'}
						<Select
							{standard}
							label={field.label}
							placeholder={field.placeholder}
							options={field.options ?? []}
							bind:value={() => filters[field.key] ?? '', (next) => set(field.key, next)}
						/>
					{:else if field.type === 'date'}
						<DatePicker
							label={field.label}
							placeholder={field.placeholder}
							bind:value={() => filters[field.key] ?? '', (next) => set(field.key, next)}
						/>
					{:else}
						<Input
							{standard}
							label={field.label}
							placeholder={field.placeholder}
							bind:value={() => filters[field.key] ?? '', (next) => set(field.key, next)}
						/>
					{/if}
				</div>
			{/each}

			<Button {standard} variant="secondary" class="justify-self-start" onclick={reset}
				>Сбросить</Button
			>
		</div>
	{/if}
</div>
