<script lang="ts">
	import { enhance } from '$app/forms';
	import RolePicker from './RolePicker.svelte';
	import { Button, Input, Modal, withToast } from '$lib/ui';
	import type { CrmUserDto } from '$lib/types/crm';
	import { PLACEHOLDER } from '$lib/utils/placeholders';

	type Field = 'fullName' | 'email' | 'phone' | 'roles';

	let {
		user,
		errors,
		formError,
		restoreFocus,
		onClose
	}: {
		user: CrmUserDto | null;
		errors?: Partial<Record<Field, string[]>> | undefined;
		formError?: string | undefined;
		onClose: () => void;
		restoreFocus: () => void;
	} = $props();

	const formId = $props.id();
	let pending = $state(false);
</script>

<Modal standard open={user !== null} title="Изменить пользователя" {onClose} {restoreFocus}>
	{#snippet body()}
		{#if user}
			<form
				id={formId}
				method="POST"
				action="?/update"
				class="flex flex-col gap-4"
				use:enhance={withToast({
					pending: (value) => (pending = value),
					success: 'Пользователь изменён',
					onApplied: onClose
				})}
			>
				<input type="hidden" name="id" value={user.id} />
				{#if formError}
					<p role="alert" data-testid="edit-user-error" class="text-sm text-danger">
						{formError}
					</p>
				{/if}
				<Input
					standard
					name="fullName"
					label="Имя и фамилия"
					placeholder={PLACEHOLDER.fullName}
					value={user.fullName}
					required
					autocomplete="off"
					error={errors?.fullName?.join(', ')}
				/>
				<Input
					standard
					name="email"
					type="email"
					label="Электронная почта"
					placeholder={PLACEHOLDER.email}
					value={user.email ?? ''}
					autocomplete="off"
					error={errors?.email?.join(', ')}
				/>
				<Input
					standard
					name="phone"
					type="tel"
					label="Телефон"
					placeholder={PLACEHOLDER.phone}
					value={user.phone ?? ''}
					error={errors?.phone?.join(', ')}
					required
				/>
				{#key user.id}
					<RolePicker initialRoles={user.roles} error={errors?.roles?.join(', ')} />
				{/key}
				{#if user.isSelf}
					<p class="text-sm text-fg-muted">Снять с себя роль руководителя нельзя.</p>
				{/if}
			</form>
		{/if}
	{/snippet}
	{#snippet footer()}
		{#if user}
			<Button standard variant="outline" disabled={pending} onclick={onClose}>Отмена</Button>
			<Button standard type="submit" form={formId} loading={pending}>Сохранить изменения</Button>
		{/if}
	{/snippet}
</Modal>
