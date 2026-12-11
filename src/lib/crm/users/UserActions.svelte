<script lang="ts">
	import { enhance } from '$app/forms';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import type { CrmUserDto } from '$lib/types/crm';
	import { Button, DropdownMenu, withToast } from '$lib/ui';

	type RowAction = (trigger: HTMLElement | null) => void;
	let {
		user,
		onEdit,
		onDelete,
		onReset,
		onAccessChange
	}: {
		user: CrmUserDto;
		onEdit: RowAction;
		onDelete: RowAction;
		onReset: RowAction;
		onAccessChange: RowAction;
	} = $props();
	let trigger = $state<HTMLElement | null>(null);
	let resetForm = $state<HTMLFormElement | null>(null);
	let accessForm = $state<HTMLFormElement | null>(null);
	let pending = $state(false);
	let launchAfterClose: (() => void) | undefined;
	const disabled = $derived(user.status === 'disabled');
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger bind:ref={trigger}>
		{#snippet child({ props })}
			<Button
				{...props}
				standard
				variant="ghost"
				class="size-9 p-0 text-primary has-[>svg]:px-0"
				aria-label={`Действия: ${user.fullName}`}
				aria-busy={pending}
			>
				<EllipsisIcon aria-hidden="true" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content
		align="end"
		loop
		aria-label={`Действия: ${user.fullName}`}
		onCloseAutoFocus={(event) => {
			if (!launchAfterClose) return;
			event.preventDefault();
			const action = launchAfterClose;
			launchAfterClose = undefined;
			trigger?.focus();
			action();
		}}
	>
		<DropdownMenu.Item
			disabled={pending}
			onSelect={() => (launchAfterClose = () => onEdit(trigger))}
		>
			Изменить
		</DropdownMenu.Item>
		{#if !user.isSelf}
			<DropdownMenu.Item
				disabled={pending}
				onSelect={() => (launchAfterClose = () => resetForm?.requestSubmit())}
			>
				Сгенерировать пароль
			</DropdownMenu.Item>
			<DropdownMenu.Item
				disabled={pending}
				onSelect={() => (launchAfterClose = () => accessForm?.requestSubmit())}
			>
				{disabled ? 'Включить' : 'Отключить'}
			</DropdownMenu.Item>
			<DropdownMenu.Item
				variant="destructive"
				disabled={pending}
				onSelect={() => (launchAfterClose = () => onDelete(trigger))}
			>
				Удалить
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

{#if !user.isSelf}
	<form
		hidden
		bind:this={resetForm}
		method="POST"
		action="?/reset"
		use:enhance={withToast({
			success: `Пароль сброшен: ${user.fullName}`,
			pending: (value) => (pending = value),
			onSuccess: () => onReset(trigger)
		})}
	>
		<input type="hidden" name="id" value={user.id} />
	</form>
	<form
		hidden
		bind:this={accessForm}
		method="POST"
		action={disabled ? '?/enable' : '?/disable'}
		use:enhance={withToast({
			success: disabled ? `Доступ включён: ${user.fullName}` : `Доступ отключён: ${user.fullName}`,
			pending: (value) => (pending = value),
			onApplied: () => onAccessChange(trigger)
		})}
	>
		<input type="hidden" name="id" value={user.id} />
	</form>
{/if}
