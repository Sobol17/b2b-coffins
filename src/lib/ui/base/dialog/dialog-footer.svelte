<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { standardDialogFooter } from './standard-styles';
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { Button } from '$lib/ui/base/button/index.js';
	import { cn, type WithElementRef } from '$lib/utils/cn.js';
	import type { HTMLAttributes } from 'svelte/elements';

	const standardDefault = usesStandardUi();

	let {
		ref = $bindable(null),
		class: className,
		standard = standardDefault,
		children,
		showCloseButton = false,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		showCloseButton?: boolean;
		standard?: boolean;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="dialog-footer"
	class={cn(
		standard
			? standardDialogFooter
			: '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end',
		className
	)}
	{...restProps}
>
	{@render children?.()}
	{#if showCloseButton}
		<DialogPrimitive.Close>
			{#snippet child({ props })}
				<Button {standard} variant="secondary" {...props}>Закрыть</Button>
			{/snippet}
		</DialogPrimitive.Close>
	{/if}
</div>
