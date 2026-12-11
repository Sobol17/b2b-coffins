<script lang="ts">
	import { SOURCES, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import KanbanColumn from './KanbanColumn.svelte';
	import type { KanbanItem } from './KanbanCard.svelte';
	import type { RequestStatus } from '$lib/types/request';

	/*
	 * The board only reports a move. Whether the transition is allowed is decided by the state
	 * machine on the server, so a card dropped into a forbidden column comes back (tech.md 6.2).
	 */
	let {
		columns,
		items,
		totals,
		onDrop,
		disabled = false
	}: {
		columns: readonly RequestStatus[];
		items: readonly KanbanItem[];
		/** Cards in a column when the page shows only part of them (v1.40). */
		totals?: Partial<Record<RequestStatus, number>> | undefined;
		onDrop: (id: number, status: RequestStatus) => void;
		disabled?: boolean;
	} = $props();

	const dragGroup = $props.id();
	let keyboardDropConfirmed = false;
	let preview = $state<Partial<Record<RequestStatus, KanbanItem[]>>>({});
	const byStatus = $derived(
		Object.fromEntries(
			columns.map((status) => [status, items.filter((item) => item.status === status)])
		)
	);

	$effect(() => {
		if (!disabled) preview = {};
	});

	function captureKeyboardDrop(event: KeyboardEvent): void {
		keyboardDropConfirmed = event.key === 'Enter' || event.key === ' ';
		if (keyboardDropConfirmed) setTimeout(() => (keyboardDropConfirmed = false), 0);
	}

	function update(
		status: RequestStatus,
		{ items: next, info }: DndEvent<KanbanItem>,
		finalized: boolean
	): void {
		preview = { ...preview, [status]: next };
		const pointerDrop = finalized && info.source === SOURCES.POINTER;
		if (!pointerDrop && info.trigger !== TRIGGERS.DRAG_STOPPED) return;

		if (
			info.trigger === TRIGGERS.DROPPED_INTO_ZONE ||
			(info.trigger === TRIGGERS.DRAG_STOPPED && keyboardDropConfirmed)
		) {
			const id = Number(info.id);
			const original = items.find((item) => item.id === id);
			if (
				!disabled &&
				original &&
				original.status !== status &&
				next.some((item) => item.id === id)
			)
				onDrop(id, status);
		}
		keyboardDropConfirmed = false;
		// Retain the drop preview during submission. The server result restores the settled board.
		queueMicrotask(() => {
			if (!disabled) preview = {};
		});
	}

	function move(id: number, direction: -1 | 1): void {
		if (disabled) return;
		const item = items.find((candidate) => candidate.id === id);
		if (item === undefined) return;
		const target = columns[columns.indexOf(item.status) + direction];
		if (target !== undefined) onDrop(id, target);
	}
</script>

<div
	role="group"
	aria-label="Доска заявок"
	onkeydowncapture={captureKeyboardDrop}
	data-slot="kanban-board"
	class="flex w-full min-w-0 items-stretch gap-4 overflow-x-auto pb-3"
>
	{#each columns as status (status)}
		<KanbanColumn
			{status}
			{dragGroup}
			items={[...(preview[status] ?? byStatus[status] ?? [])]}
			shown={byStatus[status]?.length ?? 0}
			total={totals?.[status]}
			{disabled}
			onConsider={(event) => update(status, event, false)}
			onFinalize={(event) => update(status, event, true)}
			onMove={move}
			canMoveLeft={columns[0] !== status}
			canMoveRight={columns.at(-1) !== status}
		/>
	{/each}
</div>
