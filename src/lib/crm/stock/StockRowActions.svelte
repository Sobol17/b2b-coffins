<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Button, DropdownMenu } from '$lib/ui';
	import type { StockRegistryRowDto } from '$lib/types/crm-stock';
	import StockDelete from './StockDelete.svelte';

	type Member = StockRegistryRowDto['members'][number];
	let {
		row,
		canManage,
		onEdit
	}: {
		row: StockRegistryRowDto;
		canManage: boolean;
		onEdit?: ((member: Member) => void) | undefined;
	} = $props();

	let deleting = $state(false);
	let nextAction: (() => void) | undefined;

	function memberLabel(member: Member): string {
		const labels = new Set(
			member.variantLabels.map((label) => label.replace(/^на (?:60|65) · /u, ''))
		);
		return [...labels].join(', ') || member.code;
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				standard
				variant="ghost"
				class="size-11 p-0 text-primary has-[>svg]:px-0 sm:size-9"
				aria-label={`Действия: ${row.title}`}
			>
				<EllipsisIcon aria-hidden="true" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content
		align="end"
		loop
		onCloseAutoFocus={() => {
			const action = nextAction;
			nextAction = undefined;
			if (action) queueMicrotask(action);
		}}
	>
		{#each row.members as member (member.id)}
			<DropdownMenu.Item
				onSelect={() => (nextAction = () => void goto(resolve(`/crm/stock/${member.id}`)))}
			>
				{row.members.length === 1 ? 'Открыть' : `Открыть: ${memberLabel(member)}`}
			</DropdownMenu.Item>
			{#if canManage}
				<DropdownMenu.Item onSelect={() => (nextAction = () => onEdit?.(member))}>
					{row.members.length === 1 ? 'Изменить' : `Изменить: ${memberLabel(member)}`}
				</DropdownMenu.Item>
			{/if}
		{/each}
		{#if canManage}
			<DropdownMenu.Item
				variant="destructive"
				onSelect={() =>
					(nextAction = () => {
						deleting = true;
					})}
			>
				Удалить
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
{#if canManage}
	<StockDelete
		id={row.id}
		title={row.title}
		modelId={row.modelId ?? undefined}
		showTrigger={false}
		bind:open={deleting}
	/>
{/if}
