<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AccessCard from '$lib/crm/counterparties/AccessCard.svelte';
	import AddressesPanel from '$lib/crm/counterparties/AddressesPanel.svelte';
	import ContractsPanel from '$lib/crm/counterparties/ContractsPanel.svelte';
	import CounterpartyForms from '$lib/crm/counterparties/CounterpartyForms.svelte';
	import DebtIndicator from '$lib/crm/counterparties/DebtIndicator.svelte';
	import DebtPaymentForm from '$lib/crm/counterparties/DebtPaymentForm.svelte';
	import PaymentsTable from '$lib/crm/counterparties/PaymentsTable.svelte';
	import PricesPanel from '$lib/crm/counterparties/PricesPanel.svelte';
	import RequestHistory from '$lib/crm/counterparties/RequestHistory.svelte';
	import UsersPanel from '$lib/crm/counterparties/UsersPanel.svelte';
	import { Breadcrumbs, Button, Tabs } from '$lib/ui';
	import type { ListQuery } from '$lib/types/list';
	import { withListQuery } from '$lib/utils/list-url';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const card = $derived(data.card);
	let paymentOpen = $state(false);
	let paymentPending = $state(false);
	const params = page.url.searchParams;
	// A reload keeps the tab whose table owns the query string.
	let tab = $state(
		['pricePage', 'priceSearch', 'priceCategory'].some((key) => params.has(key))
			? 'prices'
			: params.has('reqPage') || params.has('payPage')
				? 'ledger'
				: 'card'
	);
	const pricesError = $derived(
		form &&
			'action' in form &&
			(form.action === 'prices' || form.action === 'refill' || form.action === 'priceImport') &&
			'formError' in form
			? form.formError
			: undefined
	);
	const attachmentError = $derived(
		form && 'action' in form && form.action === 'priceList' && 'formError' in form
			? form.formError
			: undefined
	);

	const paymentError = $derived(
		form && 'action' in form && form.action === 'pay' && 'formError' in form
			? form.formError
			: undefined
	);

	// Issued or resent access carries a temporary password: shown once, never reloaded.
	const access = $derived(
		form && 'result' in form && (form.action === 'adminIssue' || form.action === 'accessResend')
			? { dto: form.result, isResend: form.action === 'accessResend' }
			: undefined
	);

	function pageOf(prefix: 'req' | 'pay') {
		return (next: ListQuery): void => {
			// Same page with a rewritten query string, so there is no route pattern to resolve.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(withListQuery(page.url, next, prefix), { keepFocus: true, noScroll: true });
		};
	}
</script>

<svelte:head><title>{card.name}</title></svelte:head>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-6">
	<Breadcrumbs
		items={[{ label: 'Контрагенты', href: resolve('/crm/counterparties') }, { label: card.name }]}
	/>
	<div class="flex flex-wrap items-center gap-4">
		<h1 class="max-w-full text-3xl break-words" data-testid="counterparty-name">{card.name}</h1>
		<DebtIndicator debt={card.debt} />
		{#if card.debt && card.debt.debtMinor > 0}
			<Button
				loading={paymentPending}
				onclick={() => {
					form = null;
					tab = 'ledger';
					paymentOpen = true;
				}}>Записать оплату</Button
			>
		{/if}
	</div>

	{#if access && 'temporaryPassword' in access.dto}
		{#key access.dto.temporaryPassword}
			<AccessCard
				access={access.dto}
				title={access.isResend ? 'Пароль обновлён' : 'Администратор выдан'}
			/>
		{/key}
	{/if}

	<Tabs.Root bind:value={tab}>
		<!-- Five tabs do not fit a phone in one row: they wrap instead of widening the page. -->
		<Tabs.List>
			<Tabs.Trigger value="card">Карточка</Tabs.Trigger>
			<Tabs.Trigger value="contracts">Договоры и адреса</Tabs.Trigger>
			<Tabs.Trigger value="users">Пользователи</Tabs.Trigger>
			{#if data.prices}<Tabs.Trigger value="prices">Цены</Tabs.Trigger>{/if}
			<Tabs.Trigger value="ledger">Заявки и оплаты</Tabs.Trigger>
		</Tabs.List>
		<Tabs.Content value="card" class="pt-4">
			<CounterpartyForms {card} />
		</Tabs.Content>
		<Tabs.Content value="contracts" class="flex flex-col gap-6 pt-4">
			<ContractsPanel contracts={card.contracts} timeZone={data.timezone} />
			<AddressesPanel addresses={card.addresses} />
		</Tabs.Content>
		<Tabs.Content value="users" class="pt-4">
			<UsersPanel users={card.users} staffLimit={card.staffLimit} timeZone={data.timezone} />
		</Tabs.Content>
		{#if data.prices}
			<Tabs.Content value="prices" class="pt-4">
				<PricesPanel
					prices={data.prices.page}
					categories={data.prices.categories}
					regionPriceListId={card.regionPriceListId}
					priceLists={data.choices.priceLists}
					{attachmentError}
					formError={pricesError}
				/>
			</Tabs.Content>
		{/if}
		<Tabs.Content value="ledger" class="flex flex-col gap-6 pt-4">
			<section class="flex min-w-0 flex-col gap-4">
				<header class="grid gap-1">
					<h2 class="text-xl leading-tight font-semibold">История заявок</h2>
				</header>
				<RequestHistory
					rows={data.requests.rows}
					total={data.requests.total}
					query={{ page: data.requests.page, perPage: data.requests.perPage }}
					onQueryChange={pageOf('req')}
					timeZone={data.timezone}
				/>
			</section>
			{#if data.payments}
				<section class="flex min-w-0 flex-col gap-4">
					<header class="grid gap-1">
						<h2 class="text-xl leading-tight font-semibold">Отметки оплаты</h2>
						<p class="text-sm text-muted-foreground">Задолженность считается по этим отметкам.</p>
					</header>
					<PaymentsTable
						rows={data.payments.rows}
						total={data.payments.total}
						query={{ page: data.payments.page, perPage: data.payments.perPage }}
						onQueryChange={pageOf('pay')}
						timeZone={data.timezone}
					/>
				</section>
			{/if}
		</Tabs.Content>
	</Tabs.Root>
</div>

{#if paymentOpen && card.debt && card.debt.debtMinor > 0}
	<DebtPaymentForm
		debtMinor={card.debt.debtMinor}
		timeZone={data.timezone}
		formError={paymentError}
		onPendingChange={(pending) => (paymentPending = pending)}
		onClose={() => (paymentOpen = false)}
	/>
{/if}
