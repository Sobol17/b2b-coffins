<script lang="ts">
	import { ROLE_TITLE, USER_STATUS_OPTIONS, USER_STATUS_TONE } from '$lib/crm/labels';
	import { Badge, DataTable, TONE_CLASS, type DataTableColumn } from '$lib/ui';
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
		onAccessChange,
		timeZone
	}: {
		rows: readonly CrmUserDto[];
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		onEdit: (user: CrmUserDto, trigger: HTMLElement | null) => void;
		onDelete: (user: CrmUserDto, trigger: HTMLElement | null) => void;
		onReset: (trigger: HTMLElement | null) => void;
		onAccessChange: (trigger: HTMLElement | null) => void;
		timeZone: string;
	} = $props();

	const columns: readonly DataTableColumn[] = [
		{ key: 'fullName', label: 'Пользователь', sortable: true },
		{ key: 'roles', label: 'Роли' },
		{ key: 'status', label: 'Статус' },
		{ key: 'lastLoginAt', label: 'Последний вход', sortable: true },
		{ key: 'actions', label: 'Действия', align: 'end' }
	];

	const statusLabel = (status: CrmUserDto['status']) =>
		USER_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
</script>

<DataTable
	standard
	label="Пользователи мастерской"
	{columns}
	{rows}
	{total}
	{query}
	{onQueryChange}
	emptyTitle="Пользователей не найдено"
>
	{#snippet cell(row, column)}
		{#if column.key === 'fullName'}
			<div class="flex flex-col gap-0.5">
				<span class="font-medium [overflow-wrap:anywhere]">{row.fullName}</span>
				{#if row.isServiceAdmin}
					<span class="text-xs text-muted-foreground">Служебная учётная запись</span>
				{/if}
				{#if row.email}<span class="text-xs [overflow-wrap:anywhere] text-muted-foreground"
						>{row.email}</span
					>{/if}
				{#if row.phone}<span class="text-xs text-muted-foreground">{row.phone}</span>{/if}
			</div>
		{:else if column.key === 'roles'}
			<span data-testid="user-roles" class="text-muted-foreground">
				{row.roles.map((role) => ROLE_TITLE[role]).join(', ')}
			</span>
		{:else if column.key === 'status'}
			<Badge
				variant="secondary"
				data-testid="user-status"
				class={TONE_CLASS[USER_STATUS_TONE[row.status]]}
			>
				{statusLabel(row.status)}
			</Badge>
		{:else if column.key === 'lastLoginAt'}
			<span class="text-muted-foreground">
				{row.lastLoginAt ? formatDateTime(row.lastLoginAt, timeZone) : 'Ещё не входил'}
			</span>
		{:else if column.key === 'actions' && !row.isServiceAdmin}
			<div class="flex justify-end">
				<UserActions
					user={row}
					{onReset}
					{onAccessChange}
					onEdit={(trigger) => onEdit(row, trigger)}
					onDelete={(trigger) => onDelete(row, trigger)}
				/>
			</div>
		{/if}
	{/snippet}
</DataTable>
