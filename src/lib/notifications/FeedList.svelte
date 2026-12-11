<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { ResolvedPathname } from '$app/types';
	import { DataTable, type DataTableColumn } from '$lib/ui';
	import type { ListQuery } from '$lib/types/list';
	import type { NotificationFeedItemDto } from '$lib/types/notifications';
	import { formatDateTime } from '$lib/utils/format';
	import { EVENT_LABEL, feedSubject, type FeedHref } from './labels';
	import { markFeedRead } from './read-feed';

	let {
		rows,
		standard = false,
		total,
		query,
		onQueryChange,
		timeZone,
		hrefOf,
		readUrl
	}: {
		rows: readonly NotificationFeedItemDto[];
		standard?: boolean;
		total: number;
		query: ListQuery;
		onQueryChange: (next: ListQuery) => void;
		timeZone: string;
		hrefOf: FeedHref;
		readUrl: ResolvedPathname;
	} = $props();

	const columns: DataTableColumn[] = [
		{ key: 'event', label: 'Событие' },
		{ key: 'subject', label: 'О чём' },
		{ key: 'state', label: 'Прочитано' }
	];

	// Opening the list is the reading: the page marks what it shows, then reloads so the bell agrees.
	$effect(() => {
		const ids = rows.filter((row) => !row.isRead).map((row) => row.id);
		if (ids.length === 0) return;
		void markFeedRead(readUrl, ids).then((left) => {
			if (left !== null) void invalidateAll();
		});
	});
</script>

<DataTable
	{standard}
	search={standard ? { placeholder: 'Введите событие, номер заявки или название' } : undefined}
	{columns}
	{rows}
	{total}
	{query}
	{onQueryChange}
	emptyTitle="Уведомлений пока не было"
>
	{#snippet cell(row: NotificationFeedItemDto, column: DataTableColumn)}
		{#if column.key === 'event'}
			<div>{EVENT_LABEL[row.eventKey].title}</div>
			<div class="text-xs text-fg-faint">{formatDateTime(row.createdAt, timeZone)}</div>
		{:else if column.key === 'subject'}
			{@const href = hrefOf(row)}
			{#if href === null}
				{feedSubject(row)}
			{:else}
				<a class="underline" {href}>{feedSubject(row)}</a>
			{/if}
		{:else if column.key === 'state'}
			<span data-testid="feed-state" class="text-sm text-fg-muted">
				{row.isRead ? 'Прочитано' : 'Новое'}
			</span>
		{/if}
	{/snippet}
</DataTable>
