<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import X from '@lucide/svelte/icons/x';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Sheet from '$lib/ui/base/sheet/index.js';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import JobRow from '$lib/crm/shop/JobRow.svelte';
	import { stationTitle } from '$lib/crm/shop/labels';
	import { PRIORITY_TITLE } from '$lib/crm/requests/labels';
	import { Button, Card, Checkbox, TONE_CLASS, withToast } from '$lib/ui';
	import { formatDateTime } from '$lib/utils/format';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let selected = $derived(data.carpenterCrew?.selected ?? []);
	const task = $derived(data.task);
	const open = $derived(task.completedAt === null);

	let fromBoard = false;
	afterNavigate(({ from, type }) => {
		fromBoard = type === 'link' && from?.url.pathname === resolve('/crm/shop');
	});

	async function closePanel() {
		if (fromBoard) {
			history.back();
			return;
		}
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.delete('panel');

		await goto(resolve(params.size ? `/crm/shop?${params}` : '/crm/shop'), {
			replaceState: true,
			noScroll: true
		});
	}
</script>

<svelte:head><title>{task.number} · {stationTitle(task.station)}</title></svelte:head>

{#if data.board}
	<Sheet.Root
		open
		onOpenChange={(show) => {
			if (!show) void closePanel();
		}}
	>
		<Sheet.Content
			side="right"
			showCloseButton={false}
			class="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
			data-testid="shop-panel"
		>
			<Sheet.Header class="border-b border-border pr-14">
				<Sheet.Title class="text-xl" data-testid="shop-task-number">{task.number}</Sheet.Title>
				<Sheet.Description>{stationTitle(task.station)}</Sheet.Description>
				<Sheet.Close
					class="absolute top-3 right-3 grid size-11 place-items-center rounded-lg hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
					aria-label="Закрыть"><X class="size-5" aria-hidden="true" /></Sheet.Close
				>
			</Sheet.Header>
			<div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 wrap-anywhere">
				{@render details()}
			</div>
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<a href={resolve('/crm/shop')} class="text-link hover:text-link-hover">← Цех</a>
		{@render details()}
	</div>
{/if}

{#snippet details()}
	<div class="flex flex-col gap-2 empty:hidden">
		<div class="flex flex-wrap items-center gap-2 empty:hidden">
			{#if !data.board}<h1 class="text-3xl" data-testid="shop-task-number">{task.number}</h1>{/if}
			{#if task.priority === 'urgent'}
				<span class={['rounded-pill px-3 py-0.5 text-xs', TONE_CLASS.warning]}>
					{PRIORITY_TITLE.urgent}
				</span>
			{/if}
			{#if task.isStockRequest}
				<span class="text-sm text-fg-muted">На склад</span>
			{/if}
		</div>
		<p class="text-fg-muted empty:hidden">
			{#if !data.board}{stationTitle(task.station)}{/if}
			{#if task.deliveryAt}
				Срок {formatDateTime(task.deliveryAt, data.timezone)}
			{/if}
		</p>
		{#if task.comment}
			<p class="text-sm">Комментарий: {task.comment}</p>
		{/if}
		{#if task.completedAt}
			<p class="text-sm" data-testid="shop-task-closed">
				Выполнено {formatDateTime(task.completedAt, data.timezone)}
			</p>
		{:else if task.takenAt}
			<p class="text-sm">В работе{task.takenByName ? `: ${task.takenByName}` : ''}</p>
		{/if}
	</div>

	{#if open && data.attendance.mayMark && !data.attendance.isPresent}
		<p class="text-sm text-fg-muted">
			{#if data.board}
				Чтобы взять изделие, закройте карточку и нажмите «Я на работе».
			{:else}
				Чтобы взять изделие, отметьтесь в разделе
				<a class="text-link underline" href={resolve('/crm/shop')}>«Цех»</a>.
			{/if}
		</p>
	{/if}
	{#if data.carpenterCrew}
		<Card.Root>
			<Card.Header><Card.Title>Кто работал над заявкой</Card.Title></Card.Header>
			<Card.Content>
				<form
					method="POST"
					action="?/crew"
					class="flex flex-col gap-3"
					use:enhance={withToast({ reset: false, success: 'Состав столяров сохранён' })}
				>
					{#each data.carpenterCrew.people as person (person.id)}
						<Checkbox
							label={person.active ? person.fullName : `${person.fullName} (неактивен)`}
							bind:checked={
								() => selected.includes(person.id),
								(checked) => {
									selected = checked
										? [...selected, person.id]
										: selected.filter((id) => id !== person.id);
								}
							}
						/>
					{/each}
					{#each selected as id (id)}<input type="hidden" name="userId" value={id} />{/each}
					<Button type="submit" variant="secondary" size="touch" class="self-start"
						>Сохранить состав</Button
					>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>Позиции</Card.Title>
		</Card.Header>
		<Card.Content>
			<ul class="flex flex-col gap-3">
				{#each task.jobs as job (job.id)}
					<JobRow {job} {open} canManual={data.canManual} />
				{:else}
					<p class="text-sm text-fg-muted">Позиции переданы дальше.</p>
				{/each}
			</ul>
		</Card.Content>
	</Card.Root>
{/snippet}
