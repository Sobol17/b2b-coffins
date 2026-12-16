<script lang="ts">
	import { resolve } from '$app/paths';
	import PushBanner from '$lib/notifications/PushBanner.svelte';
	import NotificationBell from '$lib/notifications/NotificationBell.svelte';
	import { leaveOnLogout, pushStateFor } from '$lib/notifications/push-state.svelte';
	import { portalFeedHref } from '$lib/portal/feed-href';
	import HeaderSearch from '$lib/portal/search/HeaderSearch.svelte';
	import { LEGAL_DOCS } from '$lib/legal/docs';
	import ContourShell from '$lib/ui/ContourShell.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const push = $derived(pushStateFor(data.push.publicKey));

	// On every app open: a subscription iOS re-issued after a pause is sent again without a tap.
	$effect(() => {
		// A failed sync leaves the toggle off; the person can still enable push by hand.
		push.sync().catch(() => undefined);
	});

	// Only routes that exist: Заявки arrive with P6 (tech.md 18.5).
	const links = [
		{ href: resolve('/portal'), label: 'Главная' },
		{ href: resolve('/portal/catalog'), label: 'Каталог' }
	];

	const footerCaption = $derived.by(() => {
		const manager = data.counterparty.manager;
		if (!manager) return `${data.counterparty.name}: портал контрагента`;
		return [`Администратор мастерской ${manager.fullName}`, manager.phone, manager.email]
			.filter((part) => part !== null)
			.join(' · ');
	});
</script>

<svelte:document onsubmit={(event) => void leaveOnLogout(event, push)} />

<ContourShell
	variant="portal"
	title="портал контрагента"
	userName={data.user.fullName}
	roles={data.user.roles}
	{links}
	accountHref={resolve('/portal/profile')}
	cart={{ href: resolve('/portal/cart'), count: data.cartUnits }}
	{footerCaption}
	footerLinks={LEGAL_DOCS}
>
	{#snippet search()}
		<HeaderSearch rights={{ staff: data.canManageStaff, prices: data.canManagePrices }} />
	{/snippet}
	{#snippet bell()}
		<NotificationBell
			bell={data.bell}
			timeZone={data.timezone}
			hrefOf={portalFeedHref}
			allHref={resolve('/portal/profile/notifications')}
			readUrl={resolve('/portal/notifications/read')}
		/>
	{/snippet}
	<PushBanner publicKey={data.push.publicKey} settings={resolve('/portal/profile/notifications')} />
	{@render children()}
</ContourShell>
