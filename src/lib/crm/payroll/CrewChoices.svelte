<script lang="ts">
	import { Checkbox } from '$lib/ui';
	import type { WorkDayStaffDto } from '$lib/types/crm-payroll';

	let {
		people,
		prefix,
		selected = $bindable(),
		locked = false
	}: {
		people: readonly WorkDayStaffDto[];
		prefix: string;
		selected: number[];
		locked?: boolean;
	} = $props();

	function toggle(id: number, checked: boolean) {
		selected = checked ? [...new Set([...selected, id])] : selected.filter((item) => item !== id);
	}
</script>

<div class="people flex flex-wrap gap-2 text-sm">
	{#each people as worker (worker.id)}
		{@const name = prefix + '.' + worker.id}
		<Checkbox
			{name}
			value="on"
			label={worker.fullName}
			disabled={locked}
			bind:checked={() => selected.includes(worker.id), (checked) => toggle(worker.id, checked)}
		/>
		{#if locked && selected.includes(worker.id)}
			<input type="hidden" {name} value="on" />
		{/if}
	{:else}
		<p class="text-fg-muted">За этот день нет отметок из цеха.</p>
	{/each}
</div>

<style>
	.people :global([data-slot='checkbox-field']) {
		position: relative;
		min-height: var(--spacing-touch);
		max-width: 100%;
		padding-inline: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
	}
	.people :global([data-slot='checkbox-field']:has([aria-checked='true'])) {
		border-color: var(--color-primary);
		background: var(--color-muted);
	}
	.people :global(label) {
		cursor: pointer;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
	.people :global(label)::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.people :global([role='checkbox']) {
		z-index: 1;
	}
</style>
