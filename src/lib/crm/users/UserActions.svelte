<script lang="ts">
	import { enhance } from '$app/forms';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import type { CrmUserDto } from '$lib/types/crm';
	import { Button, Popover, withToast } from '$lib/ui';

	let {
		user,
		onDelete,
		onReset,
		onAccessChange
	}: {
		user: CrmUserDto;
		onDelete: (trigger: HTMLElement | null) => void;
		onReset: (trigger: HTMLElement | null) => void;
		onAccessChange: (trigger: HTMLElement | null) => void;
	} = $props();
	let trigger = $state<HTMLElement | null>(null);
	let open = $state(false);
	let pending = $state(false);
	const disabled = $derived(user.status === 'disabled');
</script>

<Popover.Root bind:open>
	<Popover.Trigger bind:ref={trigger}>
		{#snippet child({ props })}
			<Button
				{...props}
				standard
				variant="outline"
				aria-label={`Ещё: ${user.fullName}`}
				aria-busy={pending}
			>
				<EllipsisIcon aria-hidden="true" />
				Ещё
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="end" class="w-auto gap-1" aria-label={`Действия: ${user.fullName}`}>
		<form
			method="POST"
			action="?/reset"
			use:enhance={withToast({
				success: `Пароль сброшен: ${user.fullName}`,
				pending: (value) => (pending = value),
				onSuccess: () => {
					onReset(trigger);
					open = false;
				}
			})}
		>
			<input type="hidden" name="id" value={user.id} />
			<Button
				standard
				type="submit"
				variant="ghost"
				class="w-full justify-start"
				disabled={pending}
			>
				Сгенерировать пароль
			</Button>
		</form>
		<form
			method="POST"
			action={disabled ? '?/enable' : '?/disable'}
			use:enhance={withToast({
				success: disabled
					? `Доступ включён: ${user.fullName}`
					: `Доступ отключён: ${user.fullName}`,
				pending: (value) => (pending = value),
				onApplied: () => {
					open = false;
					onAccessChange(trigger);
				}
			})}
		>
			<input type="hidden" name="id" value={user.id} />
			<Button
				standard
				type="submit"
				variant="ghost"
				class="w-full justify-start"
				disabled={pending}
			>
				{disabled ? 'Включить' : 'Отключить'}
			</Button>
		</form>
		<Button
			standard
			variant="ghost"
			class="justify-start text-destructive"
			disabled={pending}
			onclick={() => {
				open = false;
				onDelete(trigger);
			}}
		>
			Удалить
		</Button>
	</Popover.Content>
</Popover.Root>
