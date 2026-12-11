<script lang="ts" module>
	export type DataTableSearch<TRow> = { readonly placeholder: string } & (
		| { readonly prefix?: string; readonly text?: never }
		| { readonly text: (row: TRow) => string; readonly prefix?: never }
	);

	export interface DataTableColumn {
		readonly key: string;
		readonly label: string;
		readonly sortable?: boolean;
		readonly align?: 'start' | 'end';
	}
</script>

<script lang="ts" generics="TRow extends { id: number | string }">
	import { page } from '$app/state';
	import { filtersOf, listQueryKey } from '$lib/utils/list-url';
	import type { FilterField } from './FilterBar.svelte';
	import FilterBar from './FilterBar.svelte';
	import * as Table from '$lib/ui/base/table/index.js';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import { Button, getButtonClasses } from '$lib/ui/base/button/index.js';
	import EmptyState from './EmptyState.svelte';
	import Pagination from './Pagination.svelte';
	import Select from './Select.svelte';
	import type { ListQuery } from '$lib/types/list';
	import { flushSync, type Snippet } from 'svelte';
	import type { ResolvedPathname } from '$app/types';

	/*
	 * The one registry table of the app (tech.md 4.3). Paging and sorting are server side: the
	 * component reports a new ListQuery and never slices rows itself.
	 */
	let {
		columns,
		rows,
		total,
		query,
		onQueryChange,
		exportUrl,
		search,
		label,
		standard = false,
		rowHref,
		emptyTitle = 'Ничего не найдено',
		cell,
		footer
	}: {
		columns: readonly DataTableColumn[];
		rows: readonly TRow[];
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		label?: string;
		standard?: boolean;
		search?: DataTableSearch<TRow> | undefined;
		exportUrl?: string | undefined;
		rowHref?: ((row: TRow) => ResolvedPathname) | undefined;
		emptyTitle?: string;
		cell: Snippet<[TRow, DataTableColumn]>;
		footer?: Snippet<[DataTableColumn]> | undefined;
	} = $props();
	const tableId = $props.id();
	const linkedRowClass =
		'relative isolate cursor-pointer focus-within:bg-surface-muted [&_a:not([data-row-link])]:relative [&_a:not([data-row-link])]:z-10 [&_button]:relative [&_button]:z-10 [&_input]:relative [&_input]:z-10 [&_select]:relative [&_select]:z-10 [&_textarea]:relative [&_textarea]:z-10 [&_label]:relative [&_label]:z-10';

	const searchKeys = $derived(listQueryKey(search?.prefix ?? ''));
	const searchKey = $derived(searchKeys('search'));
	const searchFields = $derived<readonly FilterField[]>(
		search
			? [{ key: searchKey, label: 'Поиск', type: 'text', placeholder: search.placeholder }]
			: []
	);
	let searchValues = $derived<Record<string, string>>(
		search && !search.text ? filtersOf(page.url, [searchKey]) : {}
	);
	const term = $derived(
		search?.text ? (searchValues[searchKey] ?? '').trim().toLocaleLowerCase('ru') : ''
	);
	const matching = $derived.by(() => {
		const text = search?.text;
		if (!text || term === '') return null;
		return new Set(
			rows.filter((row) => text(row).toLocaleLowerCase('ru').includes(term)).map((row) => row.id)
		);
	});
	const noResults = $derived((matching?.size ?? rows.length) === 0);

	// Filtered editors stay mounted and submit their values with the rest of the sheet.
	function revealInvalidField(event: Event): void {
		if (matching && event.target instanceof HTMLElement && event.target.closest('tr[hidden]')) {
			flushSync(() => (searchValues = {}));
		}
	}

	const directions = [
		{ value: 'asc', label: 'по возрастанию' },
		{ value: 'desc', label: 'по убыванию' }
	] as const;
	const sortOptions = $derived(
		columns.flatMap((column) =>
			column.sortable
				? directions.map((direction) => ({
						value: `${column.key}:${direction.value}`,
						label: `${column.label}, ${direction.label}`,
						sort: column.key,
						dir: direction.value
					}))
				: []
		)
	);
	const sortValue = $derived(
		sortOptions.find((option) => option.sort === query.sort && option.dir === query.dir)?.value ??
			''
	);

	function selectSort(value: string): void {
		const option = sortOptions.find((candidate) => candidate.value === value);
		if (option) onQueryChange({ ...query, page: 1, sort: option.sort, dir: option.dir });
	}

	function toggleSort(column: DataTableColumn): void {
		if (column.sortable !== true) return;
		const sameColumn = query.sort === column.key;
		onQueryChange({
			...query,
			page: 1,
			sort: column.key,
			dir: sameColumn && query.dir === 'asc' ? 'desc' : 'asc'
		});
	}
</script>

<div
	data-slot="data-table"
	data-standard={standard ? '' : undefined}
	class={['flex flex-col gap-3', standard && '@container/registry']}
>
	{#if search}
		<FilterBar
			{standard}
			fields={searchFields}
			{searchKey}
			pageKey={searchKeys('page')}
			syncToUrl={!search.text}
			bind:filters={searchValues}
		/>
	{/if}
	{#if standard && sortOptions.length > 0}
		<div class="hidden registry-card:block">
			<Select
				standard
				label="Сортировка"
				placeholder="Выберите сортировку"
				options={sortOptions}
				bind:value={() => sortValue, selectSort}
			/>
		</div>
	{/if}
	{#if exportUrl}
		<div class="flex justify-end">
			<!-- The export link carries a query string, so it is a server-built url, not a route pattern. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<!-- A file, not a page: without these the client router would try to render the url. -->
			<a
				href={exportUrl}
				download
				data-sveltekit-reload
				class={getButtonClasses({ standard, variant: 'secondary' })}
				data-testid="data-table-export"
			>
				Выгрузить XLSX
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	{/if}

	<!--
		The mockup rows (.trow): no frame and no rules, a row shows itself only on hover. In a compact registry
		the same markup folds into cards: a clipped column on a phone hides a value without a hint,
		and a second copy of the rows would send every form field twice.
	-->
	<div
		class={['overflow-x-auto', standard && 'rounded-lg border border-border bg-popover']}
		oninvalidcapture={revealInvalidField}
	>
		<Table.Root
			aria-label={label}
			role={standard ? 'table' : undefined}
			class={[
				'registry-card:block registry-card:[&_tbody]:block',
				!standard && 'border-separate border-spacing-0 text-[14.5px]'
			]}
		>
			<Table.Header
				class={standard
					? 'bg-muted/50 registry-card:sr-only'
					: 'registry-card:hidden [&_tr]:border-0'}
			>
				<Table.Row class={['hover:bg-transparent', standard ? 'border-border' : 'border-0']}>
					{#each columns as column (column.key)}
						<Table.Head
							class={[
								standard
									? 'px-4 whitespace-normal'
									: 'h-auto px-2.5 pt-4 pb-2.5 text-xs font-normal tracking-[0.12em] text-fg-faint uppercase first:pl-2 last:pr-2',
								column.align === 'end' && 'text-right'
							]}
							scope="col"
							aria-sort={column.sortable && query.sort === column.key
								? query.dir === 'asc'
									? 'ascending'
									: 'descending'
								: undefined}
						>
							{#if standard && column.sortable}
								<Button
									standard
									variant="ghost"
									size="sm"
									class="-ml-3 registry-card:hidden"
									onclick={() => toggleSort(column)}
								>
									{column.label}
									{#if query.sort === column.key}
										<ChevronDown
											class={query.dir === 'asc' ? 'rotate-180' : ''}
											aria-hidden="true"
										/>
									{:else}
										<ChevronsUpDown aria-hidden="true" />
									{/if}
								</Button>
								<span class="hidden registry-card:inline">{column.label}</span>
							{:else if column.sortable}
								<button
									type="button"
									class="inline-flex items-center gap-1 uppercase"
									onclick={() => toggleSort(column)}
								>
									{column.label}
									{#if query.sort === column.key}
										<span aria-hidden="true">{query.dir === 'asc' ? '↑' : '↓'}</span>
									{/if}
								</button>
							{:else}
								{column.label}
							{/if}
						</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body role={standard ? 'rowgroup' : undefined}>
				{#each rows as row, rowIndex (row.id)}
					<Table.Row
						data-testid="data-table-row"
						hidden={matching !== null && !matching.has(row.id)}
						role={standard ? 'row' : undefined}
						class={[
							standard ? 'border-border' : 'border-0 hover:bg-surface-muted',
							'registry-card:flex registry-card:flex-col registry-card:gap-1 registry-card:border-b registry-card:border-border registry-card:py-3 registry-card:last:border-b-0 registry-card:hover:bg-transparent',
							standard && 'registry-card:px-3',
							rowHref && linkedRowClass
						]}
					>
						{#each columns as column, columnIndex (column.key)}
							<Table.Cell
								data-label={column.label}
								role={standard ? 'cell' : undefined}
								class={[
									standard
										? 'px-4 py-3 whitespace-normal'
										: 'px-2.5 py-4 first:rounded-l-[12px] first:pl-2 last:rounded-r-[12px] last:pr-2',
									column.align === 'end' && 'text-right',
									'registry-card:flex registry-card:items-center registry-card:justify-between registry-card:gap-4 registry-card:rounded-none registry-card:px-1 registry-card:py-0.5 registry-card:text-right registry-card:whitespace-normal registry-card:before:shrink-0 registry-card:before:text-left registry-card:before:text-xs registry-card:before:text-fg-faint registry-card:before:content-[attr(data-label)] registry-card:has-[>div:empty]:hidden registry-card:has-[>div>:only-child:empty]:hidden',
									// The first column names the row: on a card it is the title, without a label.
									'registry-card:first:block registry-card:first:pb-1 registry-card:first:text-left registry-card:first:text-base registry-card:first:before:hidden'
								]}
							>
								{#if rowHref && columnIndex === 0}
									<!-- The caller supplies a resolved path; keep native middle-click and keyboard behavior. -->
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
									<a
										data-row-link
										href={rowHref(row)}
										aria-labelledby={`${tableId}-${rowIndex}`}
										class="absolute inset-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
									></a>
								{/if}
								<!-- One box for the value: its parts stay together on a card. An empty one hides the line. -->
								<div
									id={columnIndex === 0 ? `${tableId}-${rowIndex}` : undefined}
									class="contents registry-card:block registry-card:min-w-0 registry-card:break-words"
								>
									{@render cell(row, column)}
								</div>
							</Table.Cell>
						{/each}
					</Table.Row>
				{/each}
				{#if standard && noResults}
					<Table.Row role="row" class="border-0 hover:bg-transparent registry-card:block">
						<Table.Cell
							role="cell"
							colspan={columns.length}
							class="h-24 px-4 text-center text-muted-foreground registry-card:grid registry-card:place-content-center"
						>
							{matching ? 'Ничего не найдено' : emptyTitle}
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>
			{#if footer}
				<Table.Footer class="bg-surface-muted registry-card:block">
					<Table.Row
						class="border-0 hover:bg-transparent registry-card:flex registry-card:flex-col registry-card:gap-1 registry-card:py-3"
					>
						{#each columns as column (column.key)}
							<Table.Cell
								data-label={column.label}
								class={[
									'border-t border-border px-2.5 py-4 first:pl-2 last:pr-2',
									column.align === 'end' && 'text-right',
									'registry-card:flex registry-card:items-center registry-card:justify-between registry-card:gap-4 registry-card:border-0 registry-card:px-1 registry-card:py-0.5 registry-card:text-right registry-card:whitespace-normal registry-card:before:shrink-0 registry-card:before:text-left registry-card:before:text-xs registry-card:before:font-normal registry-card:before:text-fg-faint registry-card:before:content-[attr(data-label)] registry-card:has-[>div:empty]:hidden',
									'registry-card:first:block registry-card:first:pb-1 registry-card:first:text-left registry-card:first:text-base registry-card:first:before:hidden'
								]}
							>
								<div
									class="contents registry-card:block registry-card:min-w-0 registry-card:break-words"
								>
									{@render footer(column)}
								</div>
							</Table.Cell>
						{/each}
					</Table.Row>
				</Table.Footer>
			{/if}
		</Table.Root>
	</div>

	{#if matching && footer}
		<p class="text-sm text-muted-foreground">Итоги по всем строкам</p>
	{/if}

	{#if !standard && rows.length === 0}
		<EmptyState title={emptyTitle} />
	{/if}

	<Pagination {standard} {total} {query} {onQueryChange} />
</div>
