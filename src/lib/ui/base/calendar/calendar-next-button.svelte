<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { Calendar as CalendarPrimitive } from 'bits-ui';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { getButtonClasses, type ButtonVariant } from '$lib/ui/base/button/index.js';
	import { cn } from '$lib/utils/cn.js';

	const standard = usesStandardUi();

	let {
		ref = $bindable(null),
		class: className,
		children,
		variant = 'ghost',
		...restProps
	}: CalendarPrimitive.NextButtonProps & {
		variant?: ButtonVariant;
	} = $props();
</script>

{#snippet Fallback()}
	<ChevronRightIcon class={cn('size-4', className)} />
{/snippet}

<CalendarPrimitive.NextButton
	bind:ref
	class={cn(
		getButtonClasses({ variant, standard }),
		'size-(--cell-size) bg-transparent p-0 select-none disabled:opacity-50 rtl:rotate-180',
		className
	)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</CalendarPrimitive.NextButton>
