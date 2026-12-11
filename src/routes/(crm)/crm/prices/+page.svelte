<script lang="ts">
	import { resolve } from '$app/paths';
	import RowActions from '$lib/crm/RowActions.svelte';
	import DiscountRuleForm from '$lib/crm/catalog/DiscountRuleForm.svelte';
	import PriceListForm from '$lib/crm/catalog/PriceListForm.svelte';
	import PriceListActions from '$lib/crm/catalog/PriceListActions.svelte';
	import { Button, Card, DataTable, Modal, type DataTableColumn } from '$lib/ui';
	import type { CrmDiscountRuleDto, CrmPriceListDto } from '$lib/types/crm-catalog';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// null: closed; 'new': a new record; a record: the edit of that one.
	let editingList = $state<CrmPriceListDto | 'new' | null>(null);
	let editingRule = $state<CrmDiscountRuleDto | 'new' | null>(null);
	const currentList = $derived(editingList === 'new' ? null : editingList);
	const currentRule = $derived(editingRule === 'new' ? null : editingRule);
	const caption = (from: string | null, to: string | null) =>
		`${from ?? 'без начала'} — ${to ?? 'без конца'}`;
	const listColumns: DataTableColumn[] = [
		{ key: 'title', label: 'Прайс-лист' },
		{ key: 'period', label: 'Срок действия' },
		{ key: 'count', label: 'Позиций', align: 'end' },
		{ key: 'actions', label: 'Действия', align: 'end' }
	];
	const ruleColumns: DataTableColumn[] = [
		{ key: 'percent', label: 'Скидка' },
		{ key: 'scope', label: 'Контрагент и категория' },
		{ key: 'period', label: 'Срок действия' },
		{ key: 'actions', label: 'Действия', align: 'end' }
	];
	const scopeOf = (rule: CrmDiscountRuleDto): string =>
		[
			data.choices.counterparties.find((row) => row.id === rule.counterpartyId)?.name ??
				'Все контрагенты',
			data.categories.find((row) => row.id === rule.categoryId)?.title ?? 'Все категории'
		].join(' · ');
</script>

<svelte:head><title>Прайсы и скидки CRM</title></svelte:head>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-6">
	<div>
		<h1 class="mb-2 text-3xl">Прайсы и скидки</h1>
		<p class="max-w-2xl text-fg-muted">
			Прайс-лист задаёт цены моделей, правило скидки уменьшает их для контрагента или категории.
		</p>
	</div>
	<Card.Root
		><Card.Content class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<h2 class="flex-1 text-2xl">Прайс-листы</h2>
				<Button variant="secondary" onclick={() => (editingList = 'new')}
					>Добавить прайс-лист</Button
				>
			</div>
			<DataTable
				standard
				label="Прайс-листы"
				columns={listColumns}
				rows={data.lists}
				total={data.lists.length}
				query={{ page: 1, perPage: Math.max(1, data.lists.length) }}
				onQueryChange={() => undefined}
				rowHref={(list) => resolve(`/crm/prices/${list.id}`)}
				search={{ placeholder: 'Введите название прайса', text: (list) => list.title }}
				emptyTitle="Прайс-листов пока нет"
			>
				{#snippet cell(list, column)}
					{#if column.key === 'title'}
						<div class="font-medium">{list.title}</div>
						<p class="text-sm text-fg-muted">{list.isBase ? 'Базовый' : 'Персональный'}</p>
					{:else if column.key === 'period'}
						{caption(list.validFrom, list.validTo)}
					{:else if column.key === 'count'}
						{list.items.length}
					{:else}
						<PriceListActions {list} onEdit={() => (editingList = list)} />
					{/if}
				{/snippet}
			</DataTable>
		</Card.Content></Card.Root
	>
	<Card.Root
		><Card.Content class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<h2 class="flex-1 text-2xl">Правила скидки</h2>
				<Button variant="secondary" onclick={() => (editingRule = 'new')}>Добавить скидку</Button>
			</div>
			<DataTable
				standard
				label="Правила скидки"
				columns={ruleColumns}
				rows={data.rules}
				total={data.rules.length}
				query={{ page: 1, perPage: Math.max(1, data.rules.length) }}
				onQueryChange={() => undefined}
				search={{ placeholder: 'Введите контрагента или категорию', text: scopeOf }}
				emptyTitle="Правил скидки пока нет"
			>
				{#snippet cell(rule, column)}
					{#if column.key === 'percent'}
						{rule.percent} %
					{:else if column.key === 'scope'}
						{scopeOf(rule)}
					{:else if column.key === 'period'}
						{caption(rule.validFrom, rule.validTo)}
					{:else}
						<RowActions
							name={scopeOf(rule)}
							items={[
								{ label: 'Изменить', run: () => (editingRule = rule) },
								{
									label: 'Удалить',
									destructive: true,
									action: '?/deleteRule',
									fields: { id: rule.id },
									toast: { success: 'Правило удалено' }
								}
							]}
						/>
					{/if}
				{/snippet}
			</DataTable>
		</Card.Content></Card.Root
	>
</div>

<Modal
	open={editingList !== null}
	title={currentList ? 'Изменить прайс-лист' : 'Новый прайс-лист'}
	onClose={() => (editingList = null)}
>
	{#snippet body()}
		{#key currentList?.id}
			<PriceListForm list={currentList} onDone={() => (editingList = null)} />
		{/key}
	{/snippet}
</Modal>

<Modal
	open={editingRule !== null}
	title={currentRule ? 'Изменить скидку' : 'Новое правило скидки'}
	onClose={() => (editingRule = null)}
>
	{#snippet body()}
		{#key currentRule?.id}
			<DiscountRuleForm
				rule={currentRule}
				categories={data.categories}
				choices={data.choices}
				onDone={() => (editingRule = null)}
			/>
		{/key}
	{/snippet}
</Modal>
