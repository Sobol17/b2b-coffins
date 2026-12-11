<script lang="ts">
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import { cn } from '$lib/utils/cn.js';
	import { getButtonClasses } from '../button/index.js';

	let {
		ref = $bindable(null),
		standard = false,
		class: className,
		children,
		...restProps
	}: PaginationPrimitive.PrevButtonProps & { standard?: boolean } = $props();
</script>

{#snippet Fallback()}
	<ChevronLeftIcon class={cn('size-4', className)} />
	<span class="hidden sm:inline">Назад</span>
{/snippet}

<PaginationPrimitive.PrevButton
	bind:ref
	aria-label="Предыдущая страница"
	class={cn(getButtonClasses({ standard, variant: 'ghost' }), 'pl-1.5!', className)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</PaginationPrimitive.PrevButton>
