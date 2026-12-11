<script lang="ts">
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { cn } from '$lib/utils/cn.js';
	import { getButtonClasses } from '../button/index.js';

	let {
		ref = $bindable(null),
		standard = false,
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.NextButtonProps & { standard?: boolean } = $props();
</script>

{#snippet Fallback()}
	<span class="hidden sm:inline">Вперёд</span>
	<ChevronRightIcon class={cn('size-4', className)} />
{/snippet}

<PaginationPrimitive.NextButton
	bind:ref
	aria-label="Следующая страница"
	class={cn(getButtonClasses({ standard, variant: 'ghost' }), 'pr-1.5!', className)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</PaginationPrimitive.NextButton>
