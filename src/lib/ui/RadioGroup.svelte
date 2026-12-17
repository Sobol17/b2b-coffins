<script lang="ts">
	import { RadioGroup as Radio } from 'bits-ui';
	import * as BaseRadioGroup from '$lib/ui/base/radio-group/index.js';
	import { definedProps } from '$lib/utils/props';
	import Field from './Field.svelte';
	import type { SelectOption } from './options';

	let {
		options,
		label,
		hint,
		error,
		required = false,
		value = $bindable(''),
		id,
		name,
		disabled = false
	}: {
		options: readonly SelectOption[];
		label?: string | undefined;
		hint?: string | undefined;
		error?: string | undefined;
		required?: boolean;
		value?: string;
		id?: string | undefined;
		name?: string | undefined;
		disabled?: boolean;
	} = $props();

	const generatedId = $props.id();
	const fieldId = $derived(id ?? generatedId);
</script>

<Field id={fieldId} {label} {hint} {error} {required}>
	{#snippet control()}
		<BaseRadioGroup.Root
			id={fieldId}
			bind:value
			{disabled}
			orientation="horizontal"
			aria-label={label}
			{required}
			class="flex w-full gap-1 rounded-lg bg-muted p-1"
			{...definedProps({ name })}
		>
			{#each options as option (option.value)}
				<Radio.Item
					value={option.value}
					id="{fieldId}-{option.value}"
					class="min-h-11 min-w-0 flex-1 basis-auto cursor-pointer rounded-md px-2 py-2 text-sm font-medium text-fg-muted transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-card data-[state=checked]:text-primary data-[state=checked]:shadow-sm motion-reduce:transition-none"
				>
					{option.label}
				</Radio.Item>
			{/each}
		</BaseRadioGroup.Root>
	{/snippet}
</Field>
