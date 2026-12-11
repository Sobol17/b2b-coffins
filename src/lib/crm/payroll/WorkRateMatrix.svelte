<script lang="ts">
	import RowActions from '$lib/crm/RowActions.svelte';
	import type { ListQuery } from '$lib/types/list';
	import { ROLE_TITLE } from '$lib/crm/labels';
	import { DataTable, type DataTableColumn } from '$lib/ui';
	import type { WorkTypeDto } from '$lib/types/crm-payroll';
	import { WORK_ROLES, type WorkRole } from '$lib/types/roles';
	import { roubles } from './labels';
	import type { WorkMatrixPosition } from './work-matrix';

	let {
		positions,
		canManage,
		onEdit,
		total,
		query,
		onQueryChange
	}: {
		positions: readonly WorkMatrixPosition[];
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		canManage: boolean;
		onEdit: (work: WorkTypeDto) => void;
	} = $props();

	const columns = $derived<DataTableColumn[]>([
		{ key: 'position', label: 'Позиция каталога' },
		...WORK_ROLES.map((role) => ({ key: role, label: ROLE_TITLE[role] })),
		...(canManage ? [{ key: 'actions', label: 'Действия', align: 'end' as const }] : [])
	]);
	function isWorkRole(key: string): key is WorkRole {
		return (WORK_ROLES as readonly string[]).includes(key);
	}
</script>

<DataTable
	standard
	{columns}
	rows={positions}
	{total}
	{query}
	{onQueryChange}
	emptyTitle="Позиции не найдены"
>
	{#snippet cell(row: WorkMatrixPosition, column: DataTableColumn)}
		{#if column.key === 'position'}
			<div class="min-w-40 whitespace-normal" data-testid="work-variant">{row.label}</div>
			{#if !row.available}
				<div class="mt-1 text-xs text-fg-faint">Недоступна для новых привязок</div>
			{/if}
		{:else if isWorkRole(column.key)}
			{@const work = row.rates[column.key]}
			<div class="flex min-w-20 items-center gap-1 max-sm:justify-end" data-testid="work-rate-cell">
				{#if work}
					<span class="font-medium tabular-nums" data-testid="work-rate"
						>{roubles(work.rateMinor)}</span
					>
					{#if !work.isActive}<span class="text-xs text-fg-faint" data-testid="directory-status"
							>Выключена</span
						>{/if}
				{:else}<span class="text-sm text-fg-faint" data-testid="work-rate-missing">Не задана</span
					>{/if}
			</div>
		{:else if column.key === 'actions' && canManage}
			<RowActions
				name={row.label}
				items={WORK_ROLES.flatMap((role) => {
					const work = row.rates[role];
					return work ? [{ label: `Изменить: ${ROLE_TITLE[role]}`, run: () => onEdit(work) }] : [];
				})}
			/>
		{/if}
	{/snippet}
</DataTable>
