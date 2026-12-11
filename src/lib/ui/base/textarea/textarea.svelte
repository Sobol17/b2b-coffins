<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils/cn.js';
	import type { HTMLTextareaAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		value = $bindable(),
		class: className,
		'data-slot': dataSlot = 'textarea',
		...restProps
	}: WithoutChildren<WithElementRef<HTMLTextareaAttributes>> = $props();
	const standard = usesStandardUi();
</script>

<textarea
	bind:this={ref}
	data-slot={dataSlot}
	class={cn(
		standard
			? 'flex field-sizing-content min-h-20 w-full rounded-md border border-input bg-popover px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm'
			: 'flex field-sizing-content min-h-24 w-full rounded-inset border border-transparent bg-surface-muted px-4 py-3 text-base transition-colors outline-none placeholder:text-muted-foreground hover:bg-chip focus-visible:border-ring focus-visible:bg-surface-raised focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
		className
	)}
	bind:value
	{...restProps}></textarea>
