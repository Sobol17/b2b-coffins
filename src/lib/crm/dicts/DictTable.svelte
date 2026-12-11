<script lang="ts">
	import RowActions from '$lib/crm/RowActions.svelte';
	import EntityList from '$lib/crm/EntityList.svelte';
	import { TONE_CLASS } from '$lib/ui';
	import type { DictItemDto } from '$lib/types/crm';
	import type { ListQuery } from '$lib/types/list';

	let {
		rows,
		total,
		query,
		onQueryChange,
		onEdit
	}: {
		rows: readonly DictItemDto[];
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		onEdit: (item: DictItemDto) => void;
	} = $props();
</script>

<EntityList
	label="Справочник"
	{rows}
	paging={{ total, query, onQueryChange }}
	emptyTitle="Записей нет"
>
	{#snippet item(row: DictItemDto)}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<span class="font-medium">{row.title}</span>
			<span
				data-testid="dict-status"
				class={[
					'inline-flex rounded-pill px-2.5 py-0.5 text-xs',
					TONE_CLASS[row.isActive ? 'success' : 'neutral']
				]}
			>
				{row.isActive ? 'Используется' : 'Выключена'}
			</span>
		</div>
		<div class="text-xs text-fg-faint">
			Код <code class="font-mono">{row.code}</code> · порядок {row.sortOrder}
		</div>
	{/snippet}
	{#snippet actions(row: DictItemDto)}
		<RowActions
			name={row.title}
			items={[
				{ label: 'Изменить', run: () => onEdit(row) },
				{
					label: row.isActive ? 'Выключить' : 'Включить',
					destructive: row.isActive,
					action: row.isActive ? '?/disable' : '?/enable',
					fields: { id: row.id },
					toast: { success: row.isActive ? `Выключена: ${row.title}` : `Включена: ${row.title}` }
				}
			]}
		/>
	{/snippet}
</EntityList>
