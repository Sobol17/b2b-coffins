<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import { getButtonClasses } from '$lib/ui/base/button/index.js';
	import { cn } from '$lib/utils/cn.js';

	const standard = usesStandardUi();

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: PaginationPrimitive.PrevButtonProps = $props();
</script>

<PaginationPrimitive.PrevButton
	bind:ref
	aria-label="Предыдущая страница"
	class={cn(getButtonClasses({ variant: 'ghost', size: 'md', standard }), 'pl-1.5!', className)}
	{...restProps}
>
	<ChevronLeftIcon data-icon="inline-start" />
	<span class="cn-pagination-previous-text hidden sm:block">Назад</span>
</PaginationPrimitive.PrevButton>
