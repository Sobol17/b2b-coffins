<script lang="ts" generics="TRow extends { id: number; isActive: boolean }">
	import RowActions from '$lib/crm/RowActions.svelte';
	import EntityList from '$lib/crm/EntityList.svelte';
	import { TONE_CLASS } from '$lib/ui';
	import type { Snippet } from 'svelte';

	/*
	 * The crew and the works are short lists with the same actions: edit, switch off, switch on.
	 * The page draws what a row says about itself; the status and the actions are drawn here.
	 */
	let {
		rows,
		label,
		searchText,
		canManage,
		emptyTitle,
		statusTitle,
		nameOf,
		onEdit,
		onArchive,
		own
	}: {
		rows: readonly TRow[];
		label: string;
		searchText?: (row: TRow) => string;
		canManage: boolean;
		emptyTitle: string;
		/** How the page words an active and a switched-off row. */
		statusTitle: { readonly on: string; readonly off: string };
		nameOf: (row: TRow) => string;
		onEdit: (row: TRow) => void;
		onArchive?: (row: TRow) => void;
		/** The second line of a row: the page's own facts about it. */
		own: Snippet<[TRow]>;
	} = $props();
</script>

<EntityList
	{label}
	{rows}
	search={searchText ? { placeholder: 'Введите название или имя', text: searchText } : undefined}
	{emptyTitle}
	actions={canManage ? actions : undefined}
>
	{#snippet item(row: TRow)}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<span class="font-medium" data-testid="directory-name">{nameOf(row)}</span>
			<span
				data-testid="directory-status"
				class={[
					'inline-flex rounded-pill px-2.5 py-0.5 text-xs',
					TONE_CLASS[row.isActive ? 'success' : 'neutral']
				]}
			>
				{row.isActive ? statusTitle.on : statusTitle.off}
			</span>
		</div>
		<div class="text-sm text-fg-muted">{@render own(row)}</div>
	{/snippet}
</EntityList>

{#snippet actions(row: TRow)}
	<RowActions
		name={nameOf(row)}
		items={[
			{ label: 'Изменить', run: () => onEdit(row) },
			{
				label: row.isActive ? 'Выключить' : 'Включить',
				destructive: row.isActive,
				action: row.isActive ? '?/disable' : '?/enable',
				fields: { id: row.id },
				toast: {
					success: (result) =>
						result?.action === 'disable' ? `Выключено: ${nameOf(row)}` : `Включено: ${nameOf(row)}`
				}
			},
			...(onArchive ? [{ label: 'Удалить', destructive: true, run: () => onArchive?.(row) }] : [])
		]}
	/>
{/snippet}
