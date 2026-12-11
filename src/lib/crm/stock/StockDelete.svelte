<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button, ConfirmDialog, withToast } from '$lib/ui';
	let {
		id,
		title,
		modelId,
		open = $bindable(false),
		showTrigger = true
	}: {
		id: number;
		title: string;
		modelId?: number | undefined;
		open?: boolean;
		showTrigger?: boolean;
	} = $props();
	let pending = $state(false);
	let form: HTMLFormElement | undefined = $state();
</script>

<form
	method="POST"
	action="?/delete"
	bind:this={form}
	use:enhance={withToast({ success: 'Позиция удалена', pending: (value) => (pending = value) })}
>
	<input type="hidden" name="stockItemId" value={id} />
	<input type="hidden" name="modelId" value={modelId ?? ''} />
	{#if showTrigger}
		<Button type="button" variant="danger" size="sm" loading={pending} onclick={() => (open = true)}
			>Удалить</Button
		>
	{/if}
</form>
<ConfirmDialog
	bind:open
	title={`Удалить «${title}»?`}
	description={modelId !== undefined
		? 'Изделие со всеми размерами исчезнет из склада и каталога. История сохранится.'
		: 'Позиция исчезнет из склада и связанных списков каталога. История сохранится.'}
	confirmLabel="Удалить"
	danger
	onConfirm={() => {
		open = false;
		form?.requestSubmit();
	}}
/>
