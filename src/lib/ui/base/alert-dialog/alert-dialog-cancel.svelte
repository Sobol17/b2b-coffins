<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import {
		getButtonClasses,
		type ButtonVariant,
		type ButtonSize
	} from '$lib/ui/base/button/index.js';
	import { cn } from '$lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'secondary',
		size = 'md',
		standard = false,
		...restProps
	}: AlertDialogPrimitive.CancelProps & {
		variant?: ButtonVariant;
		size?: ButtonSize;
		standard?: boolean;
	} = $props();
</script>

<AlertDialogPrimitive.Cancel
	bind:ref
	data-slot="alert-dialog-cancel"
	class={cn(
		getButtonClasses({ variant: standard ? 'outline' : variant, size, standard }),
		'cn-alert-dialog-cancel',
		className
	)}
	{...restProps}
/>
