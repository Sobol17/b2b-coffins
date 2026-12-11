<script lang="ts">
	import { enhance } from '$app/forms';
	import RolePicker from './RolePicker.svelte';
	import { Button, Input, Modal, withToast } from '$lib/ui';
	import { PLACEHOLDER } from '$lib/utils/placeholders';

	type Field = 'fullName' | 'email' | 'phone' | 'roles';

	let {
		open = $bindable(false),
		errors,
		formError
	}: {
		open?: boolean;
		errors?: Partial<Record<Field, string[]>> | undefined;
		formError?: string | undefined;
	} = $props();

	const formId = $props.id();
	let pending = $state(false);
</script>

<Modal
	standard
	bind:open
	title="Новый пользователь"
	description="Временный пароль появится здесь один раз. Если указана почта, отправим его письмом."
>
	{#snippet body()}
		<form
			id={formId}
			method="POST"
			action="?/create"
			class="flex flex-col gap-4"
			use:enhance={withToast({
				pending: (value) => (pending = value),
				success: 'Пользователь создан',
				onSuccess: () => (open = false)
			})}
		>
			<Input
				standard
				name="fullName"
				label="Имя и фамилия"
				placeholder={PLACEHOLDER.fullName}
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
				autocomplete="off"
				error={errors?.email?.join(', ')}
			/>
			<Input
				standard
				name="phone"
				type="tel"
				label="Телефон"
				placeholder={PLACEHOLDER.phone}
				error={errors?.phone?.join(', ')}
				required
			/>
			<RolePicker error={errors?.roles?.join(', ')} />

			{#if formError}
				<p role="alert" data-testid="create-error" class="text-sm text-danger">{formError}</p>
			{/if}
		</form>
	{/snippet}
	{#snippet footer()}
		<Button standard variant="outline" disabled={pending} onclick={() => (open = false)}
			>Отмена</Button
		>
		<Button standard type="submit" form={formId} loading={pending}>Создать пользователя</Button>
	{/snippet}
</Modal>
