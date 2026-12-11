<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import { Pagination as PaginationPrimitive } from 'bits-ui';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { getButtonClasses } from '$lib/ui/base/button/index.js';
	import { cn } from '$lib/utils/cn.js';

	const standard = usesStandardUi();

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: PaginationPrimitive.NextButtonProps = $props();
</script>

<PaginationPrimitive.NextButton
	bind:ref
	aria-label="Следующая страница"
	class={cn(getButtonClasses({ variant: 'ghost', size: 'md', standard }), 'pr-1.5!', className)}
	{...restProps}
>
	<span class="cn-pagination-next-text hidden sm:block">Вперёд</span>
	<ChevronRightIcon data-icon="inline-end" />
</PaginationPrimitive.NextButton>
