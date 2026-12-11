<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import * as Dialog from '$lib/ui/base/dialog/index.js';
	import type { Snippet } from 'svelte';

	const standardDefault = usesStandardUi();

	let {
		open = $bindable(false),
		title,
		description,
		onClose,
		restoreFocus,
		body,
		standard = standardDefault,
		footer
	}: {
		open?: boolean;
		title: string;
		description?: string | undefined;
		onClose?: (() => void) | undefined;
		restoreFocus?: () => void;
		body: Snippet;
		standard?: boolean;
		footer?: Snippet | undefined;
	} = $props();
</script>

<Dialog.Root
	bind:open
	onOpenChange={(next) => {
		if (!next) onClose?.();
	}}
>
	<Dialog.Content
		data-testid="modal"
		{standard}
		onCloseAutoFocus={(event) => {
			if (!restoreFocus) return;
			event.preventDefault();
			restoreFocus();
		}}
	>
		<Dialog.Header class={standard ? 'pr-6' : ''}>
			<Dialog.Title class={standard ? 'text-lg font-semibold' : ''}>{title}</Dialog.Title>
			{#if description}
				<Dialog.Description>{description}</Dialog.Description>
			{/if}
		</Dialog.Header>
		{@render body()}
		{#if footer}
			<Dialog.Footer {standard}>{@render footer()}</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
