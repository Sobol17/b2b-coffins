<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { CRM_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '$lib/crm/labels';
	import AccessCard from '$lib/crm/users/AccessCard.svelte';
	import CreateUserModal from '$lib/crm/users/CreateUserModal.svelte';
	import EditUserModal from '$lib/crm/users/EditUserModal.svelte';
	import DeleteUserModal from '$lib/crm/users/DeleteUserModal.svelte';
	import UsersTable from '$lib/crm/users/UsersTable.svelte';
	import { Button, Card, ErrorState, FilterBar, Modal, type FilterField } from '$lib/ui';
	import type { CrmUserDto } from '$lib/types/crm';
	import type { ListQuery } from '$lib/types/list';
	import { filtersOf, listQueryOf, withListQuery } from '$lib/utils/list-url';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const fields: FilterField[] = [
		{ key: 'search', label: 'Поиск', type: 'text', placeholder: 'Введите имя или почту' },
		{
			key: 'role',
			label: 'Роль',
			type: 'select',
			placeholder: 'Выберите роль',
			options: [{ value: '', label: 'Все роли' }, ...CRM_ROLE_OPTIONS]
		},
		{
			key: 'status',
			label: 'Статус',
			type: 'select',
			placeholder: 'Выберите статус',
			options: [{ value: '', label: 'Все статусы' }, ...USER_STATUS_OPTIONS]
		}
	];

	let createOpen = $state(false);
	let editing = $state<CrmUserDto | null>(null);
	let deleting = $state<CrmUserDto | null>(null);
	let addUserButton = $state<HTMLElement | null>(null);
	let actionTrigger: HTMLElement | null = null;
	let filters = $state(filtersOf(page.url, ['search', 'role', 'status']));

	const query = $derived({
		sort: 'fullName',
		dir: 'asc' as const,
		...listQueryOf(page.url, data.users)
	});

	function changeQuery(next: ListQuery): void {
		// Same page with a rewritten query string, so there is no route pattern to resolve.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(withListQuery(page.url, next), { keepFocus: true, noScroll: true });
	}

	function focusAction(trigger: HTMLElement | null): void {
		(trigger?.isConnected ? trigger : addUserButton)?.focus();
	}

	function restoreActionFocus(): void {
		focusAction(actionTrigger);
		actionTrigger = null;
	}

	const access = $derived(form && 'access' in form ? form : undefined);
	const errors = $derived(form && 'errors' in form ? form.errors : undefined);
	const failure = $derived(form && 'formError' in form ? form : undefined);
	const inModal = $derived(['create', 'update', 'delete'].includes(failure?.action ?? ''));
</script>

<svelte:head><title>Пользователи</title></svelte:head>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-6">
	<div class="flex flex-wrap items-end gap-4">
		<div>
			<h1 class="mb-2 text-3xl">Пользователи мастерской</h1>
			<p class="max-w-2xl text-fg-muted">Доступ контрагентов настраивается в их карточках.</p>
		</div>
		<Button
			standard
			bind:ref={addUserButton}
			class="sm:ml-auto"
			onclick={() => {
				form = null;
				createOpen = true;
			}}
		>
			<PlusIcon aria-hidden="true" />
			Добавить пользователя
		</Button>
	</div>

	{#if access?.access && access.action !== 'reset'}
		<AccessCard access={access.access} isReset={false} />
	{/if}

	{#if failure && !inModal}
		<div data-testid="users-error">
			<ErrorState title={failure.formError ?? 'Действие не выполнено'} />
		</div>
	{/if}

	<Card.Root>
		<Card.Content class="flex flex-col gap-4">
			<FilterBar standard searchKey="search" {fields} bind:filters />
			<UsersTable
				rows={data.users.rows}
				total={data.users.total}
				{query}
				onQueryChange={changeQuery}
				onEdit={(user, trigger) => {
					actionTrigger = trigger;
					form = null;
					editing = user;
				}}
				onReset={(trigger) => (actionTrigger = trigger)}
				onAccessChange={focusAction}
				onDelete={(user, trigger) => {
					actionTrigger = trigger;
					form = null;
					deleting = user;
				}}
				timeZone={data.timezone}
			/>
		</Card.Content>
	</Card.Root>
</div>

{#if access?.access && access.action === 'reset'}
	<Modal
		standard
		open
		title="Новый временный пароль"
		onClose={() => (form = null)}
		restoreFocus={restoreActionFocus}
	>
		{#snippet body()}
			<AccessCard access={access.access} isReset={true} />
		{/snippet}
		{#snippet footer()}
			<Button standard onclick={() => (form = null)}>Готово</Button>
		{/snippet}
	</Modal>
{/if}

<CreateUserModal
	bind:open={createOpen}
	errors={form?.action === 'create' ? errors : undefined}
	formError={failure?.action === 'create' ? failure.formError : undefined}
/>
<EditUserModal
	user={editing}
	errors={form?.action === 'update' ? errors : undefined}
	formError={failure?.action === 'update' ? failure.formError : undefined}
	onClose={() => (editing = null)}
	restoreFocus={restoreActionFocus}
/>
<DeleteUserModal
	user={deleting}
	formError={failure?.action === 'delete' ? failure.formError : undefined}
	onClose={() => (deleting = null)}
	restoreFocus={restoreActionFocus}
/>
