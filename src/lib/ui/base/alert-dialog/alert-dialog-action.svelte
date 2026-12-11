<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import { usesStandardUi } from '$lib/ui/appearance';
	import {
		getButtonClasses,
		type ButtonVariant,
		type ButtonSize
	} from '$lib/ui/base/button/index.js';
	import { cn } from '$lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'primary',
		size = 'md',
		...restProps
	}: AlertDialogPrimitive.ActionProps & {
		variant?: ButtonVariant;
		size?: ButtonSize;
	} = $props();
	const standard = usesStandardUi();
</script>

<AlertDialogPrimitive.Action
	bind:ref
	data-slot="alert-dialog-action"
	class={cn(getButtonClasses({ variant, size, standard }), 'cn-alert-dialog-action', className)}
	{...restProps}
/>
