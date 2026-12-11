<script lang="ts">
	import RowActions from '$lib/crm/RowActions.svelte';
	import { ROLE_TITLE, USER_STATUS_OPTIONS, USER_STATUS_TONE } from '$lib/crm/labels';
	import EntityList from '$lib/crm/EntityList.svelte';
	import { Button, Card, TONE_CLASS } from '$lib/ui';
	import type { StaffMemberDto } from '$lib/types/counterparty';
	import { formatDateTime } from '$lib/utils/format';
	import IssueAdminModal from './IssueAdminModal.svelte';

	/*
	 * People of the counterparty. The workshop issues administrators and resends access; disabling
	 * and demoting stay with the counterparty administrator in the portal (P2).
	 */
	let {
		users,
		staffLimit,
		timeZone
	}: { users: readonly StaffMemberDto[]; staffLimit: number; timeZone: string } = $props();

	let issueOpen = $state(false);
	const activeCount = $derived(users.filter((user) => user.status !== 'disabled').length);
	const statusLabel = (status: StaffMemberDto['status']) =>
		USER_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
</script>

<Card.Root>
	<Card.Header class="flex flex-row flex-wrap items-center gap-3">
		<div class="flex-1">
			<Card.Title>Пользователи портала</Card.Title>
			<Card.Description data-testid="staff-seats"
				>Активных {activeCount} из {staffLimit}</Card.Description
			>
		</div>
		<Button
			variant="secondary"
			onclick={() => (issueOpen = true)}
			disabled={activeCount >= staffLimit}
		>
			Выдать администратора
		</Button>
	</Card.Header>
	<Card.Content>
		<EntityList
			label="Пользователи портала"
			search={{
				placeholder: 'Введите имя, почту или телефон',
				text: (row) => [row.fullName, row.email, row.phone].join(' ')
			}}
			rows={users}
			emptyTitle="Пользователей нет"
		>
			{#snippet item(row: StaffMemberDto)}
				<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
					<span class="font-medium">{row.fullName}</span>
					<span
						class={[
							'inline-flex rounded-pill px-2.5 py-0.5 text-xs',
							TONE_CLASS[USER_STATUS_TONE[row.status]]
						]}
					>
						{statusLabel(row.status)}
					</span>
				</div>
				<div class="text-sm text-fg-muted">
					<span data-testid="member-role">{ROLE_TITLE[row.role]}</span>
				</div>
				<div class="text-xs text-fg-faint">
					{[row.email, row.phone].filter(Boolean).join(', ') || '—'}
				</div>
				<div class="text-xs text-fg-faint">
					{row.lastLoginAt
						? `Последний вход ${formatDateTime(row.lastLoginAt, timeZone)}`
						: 'Ещё не входил'}
				</div>
			{/snippet}
			{#snippet actions(row: StaffMemberDto)}
				{#if row.status !== 'disabled'}
					<RowActions
						name={row.fullName}
						items={[
							...(row.role !== 'cp_admin'
								? [
										{
											label: 'Сделать администратором',
											action: '?/adminPromote',
											fields: { id: row.id },
											toast: { success: `Администратор: ${row.fullName}` }
										}
									]
								: []),
							{
								label: 'Обновить пароль',
								action: '?/accessResend',
								fields: { id: row.id },
								toast: { success: `Пароль обновлён: ${row.fullName}` }
							}
						]}
					/>
				{/if}
			{/snippet}
		</EntityList>
	</Card.Content>
</Card.Root>

<IssueAdminModal bind:open={issueOpen} />
