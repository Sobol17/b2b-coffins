<script lang="ts">
	import { enhance } from '$app/forms';
	import RowActions from '$lib/crm/RowActions.svelte';
	import { ConfirmDialog, withToast } from '$lib/ui';
	import type { CrmPriceListDto } from '$lib/types/crm-catalog';

	let { list, onEdit }: { list: CrmPriceListDto; onEdit: () => void } = $props();
	let deleteOpen = $state(false);
	let deleteForm: HTMLFormElement;
</script>

<RowActions
	name={list.title}
	items={[
		{ label: 'Изменить', run: onEdit },
		{ label: 'Удалить', destructive: true, run: () => (deleteOpen = true) }
	]}
/>

<form
	class="hidden"
	bind:this={deleteForm}
	method="POST"
	action="?/deleteList"
	use:enhance={withToast({ success: 'Прайс-лист удалён' })}
>
	<input type="hidden" name="id" value={list.id} />
</form>
<ConfirmDialog
	bind:open={deleteOpen}
	title="Удалить прайс-лист?"
	description={list.title}
	confirmLabel="Удалить"
	danger
	onConfirm={() => deleteForm.requestSubmit()}
/>
