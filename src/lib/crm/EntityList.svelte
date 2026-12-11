<script lang="ts" generics="TRow extends { id: number | string }">
	import { DataTable, type DataTableColumn, type DataTableSearch } from '$lib/ui';
	import type { ListQuery } from '$lib/types/list';
	import type { Snippet } from 'svelte';

	let {
		rows,
		label,
		emptyTitle = 'Ничего не найдено',
		search,
		paging,
		item,
		actions
	}: {
		rows: readonly TRow[];
		label: string;
		emptyTitle?: string;
		search?: DataTableSearch<TRow> | undefined;
		paging?:
			{ total: number; query: ListQuery; onQueryChange: (next: ListQuery) => void } | undefined;
		item: Snippet<[TRow]>;
		actions?: Snippet<[TRow]> | undefined;
	} = $props();
	const columns = $derived<DataTableColumn[]>([
		{ key: 'name', label },
		...(actions ? [{ key: 'actions', label: 'Действия', align: 'end' as const }] : [])
	]);
</script>

<DataTable
	standard
	{label}
	{columns}
	{rows}
	{search}
	{emptyTitle}
	total={paging?.total ?? rows.length}
	query={paging?.query ?? { page: 1, perPage: Math.max(1, rows.length) }}
	onQueryChange={paging?.onQueryChange ?? (() => undefined)}
>
	{#snippet cell(row, column)}
		{#if column.key === 'name'}
			{@render item(row)}
		{:else if actions}
			{@render actions(row)}
		{/if}
	{/snippet}
</DataTable>
