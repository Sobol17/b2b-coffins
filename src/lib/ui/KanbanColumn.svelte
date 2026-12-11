<script lang="ts">
	import {
		dragHandleZone,
		SHADOW_ITEM_MARKER_PROPERTY_NAME,
		type DndEvent
	} from 'svelte-dnd-action';
	import { flip } from 'svelte/animate';
	import { prefersReducedMotion } from 'svelte/motion';
	import { Badge } from './base/badge/index.js';
	import KanbanCard, { type KanbanItem } from './KanbanCard.svelte';
	import { REQUEST_STATUS_META } from './status';
	import type { RequestStatus } from '$lib/types/request';

	type DraggableItem = KanbanItem & { [SHADOW_ITEM_MARKER_PROPERTY_NAME]?: boolean };

	let {
		status,
		dragGroup,
		items,
		shown,
		total,
		disabled,
		onConsider,
		onFinalize,
		onMove,
		canMoveLeft,
		canMoveRight
	}: {
		status: RequestStatus;
		dragGroup: string;
		items: DraggableItem[];
		shown: number;
		total?: number | undefined;
		disabled: boolean;
		onConsider: (event: DndEvent<KanbanItem>) => void;
		onFinalize: (event: DndEvent<KanbanItem>) => void;
		onMove: (id: number, direction: -1 | 1) => void;
		canMoveLeft: boolean;
		canMoveRight: boolean;
	} = $props();

	const flipDurationMs = $derived(prefersReducedMotion.current ? 0 : 180);
</script>

<section
	data-slot="kanban-column"
	data-status={status}
	role="group"
	aria-label={REQUEST_STATUS_META[status].label}
	class="flex w-72 shrink-0 flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3 xl:w-80"
>
	<h3 class="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
		<span>{REQUEST_STATUS_META[status].label}</span>
		<Badge variant="outline" data-slot="kanban-count" class="bg-card tabular-nums">
			{#if total !== undefined && total > shown}
				{shown} из {total}
			{:else}
				{total ?? shown}
			{/if}
		</Badge>
	</h3>

	<div
		data-slot="kanban-dropzone"
		role="list"
		aria-label={REQUEST_STATUS_META[status].label}
		class="flex min-h-56 flex-1 flex-col gap-2 rounded-md"
		use:dragHandleZone={{
			type: dragGroup,
			items,
			flipDurationMs,
			dragDisabled: disabled,
			delayTouchStart: true,
			dropAnimationDisabled: prefersReducedMotion.current,
			useCursorForDetection: true,
			dropTargetClasses: ['bg-primary/5', 'ring-2', 'ring-primary/30']
		}}
		onconsider={(event) => onConsider(event.detail)}
		onfinalize={(event) => onFinalize(event.detail)}
	>
		{#each items as item (item.id)}
			<div
				role="listitem"
				animate:flip={{ duration: flipDurationMs }}
				data-is-dnd-shadow-item-hint={item[SHADOW_ITEM_MARKER_PROPERTY_NAME] || undefined}
			>
				<KanbanCard {item} {onMove} {disabled} {canMoveLeft} {canMoveRight} />
			</div>
		{/each}
	</div>
</section>
