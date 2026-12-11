<script lang="ts">
	import { usesStandardUi } from '$lib/ui/appearance';
	import * as BaseSelect from '$lib/ui/base/select/index.js';
	import { definedProps } from '$lib/utils/props';
	import Field from './Field.svelte';
	import type { SelectOption } from './options';

	const standardDefault = usesStandardUi();

	let {
		options,
		label,
		hint,
		error,
		required = false,
		value = $bindable(''),
		id,
		name,
		placeholder,
		standard = standardDefault,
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
		/** Required: a generic «choose a value» tells nothing about the field. */
		placeholder: string;
		disabled?: boolean;
		standard?: boolean;
	} = $props();

	const generatedId = $props.id();
	const fieldId = $derived(id ?? generatedId);
	const selected = $derived(options.find((option) => option.value === value));
</script>

<Field id={fieldId} {label} {hint} {error} {required}>
	{#snippet control()}
		<BaseSelect.Root type="single" bind:value {disabled} {required} {...definedProps({ name })}>
			<BaseSelect.Trigger
				{standard}
				id={fieldId}
				class="w-full"
				aria-invalid={error ? 'true' : undefined}
			>
				{selected?.label ?? placeholder}
			</BaseSelect.Trigger>
			<BaseSelect.Content>
				{#each options as option (option.value)}
					<BaseSelect.Item value={option.value} label={option.label} />
				{/each}
			</BaseSelect.Content>
		</BaseSelect.Root>
	{/snippet}
</Field>
