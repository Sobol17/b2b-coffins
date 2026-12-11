<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import BellIcon from '@lucide/svelte/icons/bell';
	import { getButtonClasses, Popover } from '$lib/ui';
	import * as Dialog from '$lib/ui/base/dialog/index.js';
	import { cn } from '$lib/utils/cn.js';
	import type { NotificationBellDto, NotificationFeedItemDto } from '$lib/types/notifications';
	import { formatDateTime } from '$lib/utils/format';
	import { EVENT_LABEL, feedSubject, type FeedHref } from './labels';
	import { markFeedRead } from './read-feed';

	/*
	 * The bell of tech.md 18.5, shared by both contours since v1.49. The counter arrives with the
	 * layout data and is recounted on every navigation; opening the panel marks the rows it shows
	 * and keeps the answer until the next load. Routes come from the contour that draws it.
	 */
	let {
		bell,
		timeZone,
		hrefOf,
		allHref,
		readUrl,
		fullscreen = false
	}: {
		bell: NotificationBellDto;
		timeZone: string;
		hrefOf: FeedHref;
		allHref: ResolvedPathname;
		readUrl: ResolvedPathname;
		fullscreen?: boolean;
	} = $props();

	let open = $state(false);
	/** The answer of the last mark, tied to the counter it corrected: fresh data wins over it. */
	let marked = $state<{ from: number; unread: number; ids: number[] } | null>(null);

	const fresh = $derived(marked?.from === bell.unread ? marked : null);
	const unread = $derived(fresh?.unread ?? bell.unread);
	const items = $derived(
		bell.items.map((item) => ({
			...item,
			isRead: item.isRead || (fresh?.ids.includes(item.id) ?? false)
		}))
	);

	async function onOpenChange(next: boolean): Promise<void> {
		open = next;
		if (!next) return;
		const ids = bell.items.filter((item) => !item.isRead).map((item) => item.id);
		if (ids.length === 0) return;
		const left = await markFeedRead(readUrl, ids);
		if (left !== null) marked = { from: bell.unread, unread: left, ids };
	}
</script>

{#if fullscreen}
	<Dialog.Root bind:open {onOpenChange}>
		<Dialog.Trigger>
			{#snippet child({ props })}{@render trigger(props)}{/snippet}
		</Dialog.Trigger>
		<Dialog.Content
			standard
			class="top-0 left-0 h-dvh max-h-none max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)] content-start gap-0 rounded-none bg-background p-0 sm:max-w-none"
		>
			<Dialog.Title class="border-b border-border px-6 py-4 text-xl">Уведомления</Dialog.Title>
			<Dialog.Description class="sr-only">Последние уведомления CRM</Dialog.Description>
			<div class="mx-auto w-full max-w-3xl overflow-y-auto py-3">
				{@render feed()}
			</div>
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<Popover.Root bind:open {onOpenChange}>
		<Popover.Trigger>
			{#snippet child({ props })}{@render trigger(props)}{/snippet}
		</Popover.Trigger>
		<Popover.Content align="end" class="w-80 gap-0 p-0">
			<h2 class="px-4 py-3 font-heading text-base">Уведомления</h2>
			{@render feed()}
		</Popover.Content>
	</Popover.Root>
{/if}

{#snippet trigger(props: import('svelte/elements').HTMLButtonAttributes)}
	<button
		type="button"
		{...props}
		data-testid="bell-button"
		class={cn(
			getButtonClasses({ variant: 'secondary', size: 'sm', standard: fullscreen }),
			'relative w-9.5 px-0 has-[>svg]:px-0'
		)}
		aria-label="Уведомления, непрочитанных: {unread}"
	>
		<BellIcon />
		{#if unread > 0}
			<span
				data-testid="bell-count"
				class="absolute -top-1 -right-1 min-w-5 rounded-pill bg-brand px-1 text-xs text-brand-fg tabular-nums"
			>
				{unread}
			</span>
		{/if}
	</button>
{/snippet}

{#snippet feed()}
	{#if items.length === 0}
		<p class="px-4 pb-4 text-fg-muted">Пока ничего не произошло.</p>
	{:else}
		<ul class="flex flex-col border-t border-border">
			{#each items as item (item.id)}
				{@const href = hrefOf(item)}
				<li>
					{#if href === null}
						<div data-testid="bell-item" class="flex flex-col gap-0.5 px-4 py-2.5">
							{@render line(item)}
						</div>
					{:else}
						<a
							{href}
							data-testid="bell-item"
							class="flex flex-col gap-0.5 px-4 py-2.5 hover:bg-surface-muted"
							onclick={() => (open = false)}
						>
							{@render line(item)}
						</a>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	<a
		href={allHref}
		data-testid="bell-all"
		class="border-t border-border px-4 py-3 text-link hover:underline"
		onclick={() => (open = false)}
	>
		Все уведомления
	</a>
{/snippet}

{#snippet line(item: NotificationFeedItemDto)}
	<span class={item.isRead ? 'text-fg-muted' : 'text-fg'}>{EVENT_LABEL[item.eventKey].title}</span>
	<span class="text-xs text-fg-faint">
		{feedSubject(item)} · {formatDateTime(item.createdAt, timeZone)}
	</span>
{/snippet}
