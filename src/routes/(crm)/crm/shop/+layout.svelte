<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { afterNavigate } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import StationTasks from '$lib/crm/shop/StationTasks.svelte';
	import { stationTitle } from '$lib/crm/shop/labels';
	import { Button, Input, InstallPrompt, Modal, withToast } from '$lib/ui';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const board = $derived(data.board);
	let search = $derived(board?.search ?? '');
	let presenceOpen = $state(false);
	const filters = $derived(board ? [null, ...board.stations] : []);

	afterNavigate(({ from, to }) => {
		if (from?.url.searchParams.get('panel') === '1' && to?.url.pathname === resolve('/crm/shop')) {
			document.getElementById('visit-' + from.params?.id)?.focus({ preventScroll: true });
		}
	});

	function query(station: string | null, q: string, panel = false): '' | `?${string}` {
		const params = new SvelteURLSearchParams();
		if (panel) params.set('panel', '1');
		if (station) params.set('station', station);
		if (q) params.set('q', q);
		return params.size ? `?${params}` : '';
	}
</script>

{#if board}
	<div class="flex min-w-0 flex-col gap-4">
		<InstallPrompt />
		<div class="flex flex-wrap items-center gap-2">
			<h1 class="mr-auto text-3xl">Цех</h1>
			{#if board.attendance.mayMark}
				<form method="POST" action={resolve('/crm/shop?/attendance')} use:enhance={withToast()}>
					<input type="hidden" name="present" value={board.attendance.isPresent ? 'no' : 'yes'} />
					<Button
						type="submit"
						size="touch"
						variant={board.attendance.isPresent ? 'secondary' : 'primary'}
					>
						{board.attendance.isPresent ? 'Я закончил работу' : 'Я на работе'}
					</Button>
				</form>
			{/if}
			{#if board.attendance.present}
				<Button variant="secondary" size="touch" onclick={() => (presenceOpen = true)}>
					Кто на работе ({board.attendance.present.length})
				</Button>
			{/if}
		</div>

		<div class="flex flex-wrap items-center justify-between gap-3">
			{#if board.stations.length > 1}
				<nav aria-label="Станции" class="flex flex-wrap gap-1" data-testid="shop-stations">
					{#each filters as station (station)}
						<a
							class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
							href={resolve(`/crm/shop${query(station, board.search)}`)}
							aria-current={board.station === station ? 'page' : undefined}
						>
							{station ? stationTitle(station) : 'Все станции'}
						</a>
					{/each}
				</nav>
			{/if}
			<form
				method="GET"
				action={resolve('/crm/shop')}
				class="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto"
				data-testid="shop-search"
			>
				{#if board.station}<input type="hidden" name="station" value={board.station} />{/if}
				<div class="min-w-0 flex-1 sm:w-48">
					<label class="sr-only" for="shop-search">Номер заявки</label>
					<Input
						id="shop-search"
						type="search"
						name="q"
						maxlength={32}
						placeholder="Номер заявки"
						class="min-h-touch"
						bind:value={search}
					/>
				</div>
				<Button type="submit" variant="outline" size="touch">Найти</Button>
				{#if board.search}
					<a
						class="inline-flex min-h-11 items-center px-1 text-sm text-link hover:underline"
						href={resolve(`/crm/shop${query(board.station, '')}`)}>Сбросить</a
					>
				{/if}
			</form>
		</div>
		<div
			class={[
				'grid items-stretch gap-3',
				board.shop.stations.length > 1 && '@xl/main:grid-cols-2',
				board.shop.stations.length === 4 && '@[58rem]/main:grid-cols-4'
			]}
		>
			{#each board.shop.stations as station (station.station)}
				<StationTasks
					{station}
					timeZone={data.timezone}
					compact={board.shop.stations.length > 1}
					panelQuery={board.panelEnabled ? query(board.station, board.search, true) : ''}
				/>
			{/each}
		</div>
	</div>
	<Modal open={presenceOpen} title="Кто на работе" onClose={() => (presenceOpen = false)}>
		{#snippet body()}
			{#if board.attendance.present?.length}
				<ul class="flex flex-col gap-2">
					{#each board.attendance.present as employee (employee.id)}<li>
							{employee.fullName}
						</li>{/each}
				</ul>
			{:else}
				<p class="text-fg-muted">Пока никто не отметился.</p>
			{/if}
		{/snippet}
	</Modal>
{/if}

{@render children()}
