<script lang="ts">
	import { ROLE_TITLE, USER_STATUS_OPTIONS, USER_STATUS_TONE } from '$lib/crm/labels';
	import EntityList from '$lib/crm/EntityList.svelte';
	import { Button, TONE_CLASS } from '$lib/ui';
	import UserActions from './UserActions.svelte';
	import type { CrmUserDto } from '$lib/types/crm';
	import type { ListQuery } from '$lib/types/list';
	import { formatDateTime } from '$lib/utils/format';

	let {
		rows,
		total,
		query,
		onQueryChange,
		onEdit,
		onDelete,
		onReset,
		timeZone
	}: {
		rows: readonly CrmUserDto[];
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		onEdit: (user: CrmUserDto) => void;
		onDelete: (user: CrmUserDto, trigger: HTMLElement | null) => void;
		onReset: (trigger: HTMLElement | null) => void;
		timeZone: string;
	} = $props();

	const statusLabel = (status: CrmUserDto['status']) =>
		USER_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
</script>

<EntityList
	standard
	{rows}
	paging={{ total, query, onQueryChange }}
	emptyTitle="Пользователей не найдено"
>
	{#snippet item(row: CrmUserDto)}
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<span class="font-medium break-words">{row.fullName}</span>
			<span
				data-testid="user-status"
				class={[
					'inline-flex rounded-pill px-2.5 py-0.5 text-xs',
					TONE_CLASS[USER_STATUS_TONE[row.status]]
				]}
			>
				{statusLabel(row.status)}
			</span>
		</div>
		<div class="text-sm text-fg-muted">
			<span data-testid="user-roles">{row.roles.map((role) => ROLE_TITLE[role]).join(', ')}</span>
		</div>
		<div class="text-xs break-words text-fg-muted">
			{[row.email, row.phone].filter(Boolean).join(' · ') || '—'}
		</div>
		<div class="text-xs break-words text-fg-muted">
			{row.lastLoginAt
				? `Последний вход ${formatDateTime(row.lastLoginAt, timeZone)}`
				: 'Ещё не входил'}
		</div>
	{/snippet}
	{#snippet actions(row: CrmUserDto)}
		<Button standard variant="outline" onclick={() => onEdit(row)}>Изменить</Button>
		{#if !row.isSelf}
			<UserActions user={row} {onReset} onDelete={(trigger) => onDelete(row, trigger)} />
		{/if}
	{/snippet}
</EntityList>
