<script lang="ts" module>
	import type { ResolvedPathname } from '$app/types';
	import type { RequestStatus } from '$lib/types/request';

	export interface KanbanItem {
		readonly id: number;
		readonly status: RequestStatus;
		readonly title: string;
		readonly subtitle?: string;
		/** The card opens its object; the move stays on drag and on the arrow keys (v1.40). */
		readonly href?: ResolvedPathname;
		/** Short marks under the title: urgency, attention flags. */
		readonly tags?: readonly string[];
	}
</script>

<script lang="ts">
	import GripVerticalIcon from '@lucide/svelte/icons/grip-vertical';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { dragHandle } from 'svelte-dnd-action';
	import { Button } from './base/button/index.js';
	import * as DropdownMenu from './base/dropdown-menu/index.js';
	import { Badge } from './base/badge/index.js';
	import * as Card from './base/card/index.js';
	import { TONE_CLASS } from './status';

	let {
		item,
		onMove,
		disabled = false,
		canMoveLeft = false,
		canMoveRight = false
	}: {
		item: KanbanItem;
		disabled?: boolean;
		canMoveLeft?: boolean;
		canMoveRight?: boolean;
		onMove?: ((id: number, direction: -1 | 1) => void) | undefined;
	} = $props();

	// Dragging is a mouse gesture; the arrow keys give the same move to a keyboard (tech.md 16).
	function onKeyDown(event: KeyboardEvent): void {
		if (disabled || onMove === undefined) return;
		if (event.key === 'ArrowLeft') onMove(item.id, -1);
		else if (event.key === 'ArrowRight') onMove(item.id, 1);
		else return;
		event.preventDefault();
	}

	const focusRing =
		'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none rounded-sm';
</script>

{#snippet body()}
	<span class="block text-sm font-medium">{item.title}</span>
	{#if item.subtitle}
		<span class="block text-xs text-fg-muted">{item.subtitle}</span>
	{/if}
{/snippet}

<Card.Root
	size="sm"
	data-slot="kanban-card"
	data-card-id={item.id}
	data-status={item.status}
	role="group"
	aria-label={item.title}
	class="w-full gap-0 border border-border p-3 text-left"
>
	<div class="flex items-start gap-1">
		{#if onMove}
			<!-- The drag action gives the handle its button semantics and tabindex. -->
			<div
				use:dragHandle
				class="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary/50 active:cursor-grabbing sm:size-8"
				aria-label={`Перетащить заявку ${item.title}`}
				aria-disabled={disabled}
			>
				<GripVerticalIcon class="size-4" aria-hidden="true" />
			</div>
		{/if}
		{#if item.href}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- The caller supplies a resolved route. -->
			<a
				href={item.href}
				draggable="false"
				class={['min-w-0 flex-1 py-1', focusRing]}
				onkeydown={onKeyDown}>{@render body()}</a
			>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{:else}
			<button
				type="button"
				class={['min-w-0 flex-1 py-1 text-left', focusRing]}
				onkeydown={onKeyDown}>{@render body()}</button
			>
		{/if}
		{#if onMove && (canMoveLeft || canMoveRight)}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							standard
							variant="ghost"
							size="sm"
							class="size-11 p-0 has-[>svg]:px-0 sm:size-8"
							aria-label={`Переместить заявку ${item.title}`}
							{disabled}
						>
							<EllipsisIcon aria-hidden="true" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end">
					{#if canMoveLeft}
						<DropdownMenu.Item onSelect={() => onMove?.(item.id, -1)}
							>В предыдущий столбец</DropdownMenu.Item
						>
					{/if}
					{#if canMoveRight}
						<DropdownMenu.Item onSelect={() => onMove?.(item.id, 1)}
							>В следующий столбец</DropdownMenu.Item
						>
					{/if}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}
	</div>
	{#if item.tags && item.tags.length > 0}
		<span class="mt-2 flex flex-wrap gap-1">
			{#each item.tags as tag (tag)}
				<Badge
					variant="outline"
					data-slot="kanban-tag"
					class={['border-transparent px-2', TONE_CLASS.warning]}
				>
					{tag}
				</Badge>
			{/each}
		</span>
	{/if}
</Card.Root>
