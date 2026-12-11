<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import { AlertDialog, Button, withToast } from '$lib/ui';
	import type { CrmUserDto } from '$lib/types/crm';

	let {
		user,
		formError,
		restoreFocus,
		onClose
	}: {
		user: CrmUserDto | null;
		formError?: string | undefined;
		restoreFocus: () => void;
		onClose: () => void;
	} = $props();

	const formId = $props.id();
	let cancelButton = $state<HTMLButtonElement | null>(null);
	let pending = $state(false);
</script>

<AlertDialog.Root
	open={user !== null}
	onOpenChange={(open) => {
		if (!open) onClose();
	}}
>
	<AlertDialog.Content
		standard
		class="sm:max-w-md"
		data-testid="modal"
		onOpenAutoFocus={(event) => {
			event.preventDefault();
			void tick().then(() => cancelButton?.focus());
		}}
		onCloseAutoFocus={(event) => {
			event.preventDefault();
			restoreFocus();
		}}
	>
		<AlertDialog.Header class="place-items-start text-left">
			<AlertDialog.Title class="text-lg font-semibold">Удалить пользователя?</AlertDialog.Title>
			<AlertDialog.Description>
				Учётная запись исчезнет из списка, доступ на всех устройствах будет закрыт. Работы, выплаты
				и журнал сохранятся.
			</AlertDialog.Description>
		</AlertDialog.Header>
		{#if user}
			<form
				id={formId}
				method="POST"
				action="?/delete"
				class="flex flex-col gap-4"
				use:enhance={withToast({
					pending: (value) => (pending = value),
					success: 'Пользователь удалён',
					onApplied: onClose
				})}
			>
				<input type="hidden" name="id" value={user.id} />
				<p class="font-medium">{user.fullName}</p>
				{#if formError}
					<p role="alert" data-testid="delete-user-error" class="text-sm text-danger">
						{formError}
					</p>
				{/if}
			</form>
			<AlertDialog.Footer standard>
				<AlertDialog.Cancel standard type="button" bind:ref={cancelButton} disabled={pending}
					>Отмена</AlertDialog.Cancel
				>
				<Button standard type="submit" form={formId} variant="danger" loading={pending}
					>Удалить пользователя</Button
				>
			</AlertDialog.Footer>
		{/if}
	</AlertDialog.Content>
</AlertDialog.Root>
