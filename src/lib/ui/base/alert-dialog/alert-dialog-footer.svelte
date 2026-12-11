<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { standardDialogFooter } from '../dialog/standard-styles';
	import { cn, type WithElementRef } from '$lib/utils/cn.js';
	import type { HTMLAttributes } from 'svelte/elements';

	const standardDefault = usesStandardUi();

	let {
		ref = $bindable(null),
		class: className,
		standard = standardDefault,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & { standard?: boolean } = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert-dialog-footer"
	class={cn(
		standard
			? standardDialogFooter
			: '-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
