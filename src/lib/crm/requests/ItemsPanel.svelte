<script lang="ts">
	import RowActions from '$lib/crm/RowActions.svelte';
	import LineModal from './LineModal.svelte';
	import LineShop from './LineShop.svelte';
	import EntityList from '$lib/crm/EntityList.svelte';
	import { Button, PriceCell } from '$lib/ui';
	import type { CrmRequestCardDto, CrmRequestVariantChoice } from '$lib/types/crm-request';
	import type { RequestItemDto } from '$lib/types/request';

	let {
		card,
		variants,
		withMoney
	}: {
		card: CrmRequestCardDto;
		variants: readonly CrmRequestVariantChoice[];
		withMoney: boolean;
	} = $props();

	const editable = $derived(card.itemsEdit !== 'closed');
	const rows = $derived([...card.items]);
	const shopOf = $derived(new Map(card.shop.map((line) => [line.itemId, line])));

	let modalOpen = $state(false);
	let editing = $state<RequestItemDto | null>(null);

	function openLine(line: RequestItemDto | null): void {
		editing = line;
		modalOpen = true;
	}
</script>

<section class="crm-table-section">
	<header class="flex flex-row flex-wrap items-center gap-3">
		<div class="flex flex-1 flex-col gap-2">
			<h2 class="text-xl leading-tight font-semibold">Состав</h2>
			<p class="text-sm text-muted-foreground">
				{#if card.itemsEdit === 'free'}
					До приёма в работу цены пересчитываются по текущему прайсу.
				{:else if card.itemsEdit === 'controlled'}
					Заявка в работе: цены зафиксированы, изменение требует причины.
				{:else}
					Состав закрыт: изделие изготовлено или заявка вышла из потока.
				{/if}
			</p>
		</div>
		{#if editable}
			<Button variant="secondary" onclick={() => openLine(null)}>Добавить позицию</Button>
		{/if}
	</header>
	<div class="crm-table-results">
		<EntityList
			label="Позиция заявки"
			search={{
				placeholder: 'Введите изделие, артикул или материал',
				text: (row) => [row.productTitle, row.sku, row.materialTitle].join(' ')
			}}
			{rows}
			emptyTitle="В заявке нет позиций"
			actions={editable ? edit : undefined}
		>
			{#snippet item(row: RequestItemDto)}
				<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
					<div class="min-w-0">
						<div class="font-medium">{row.productTitle}</div>
						<div class="text-sm text-fg-muted">
							{[row.sizeCode, row.materialTitle, ...row.options.map((option) => option.title)].join(
								' · '
							)}
						</div>
						<div class="text-xs text-fg-faint">{row.sku}</div>
						{#if shopOf.get(row.id)}
							{@const shop = shopOf.get(row.id)}
							{#if shop}<LineShop {shop} />{/if}
						{/if}
					</div>
					<div class="text-right tabular-nums">
						<div class="font-medium">{row.qty} шт</div>
						{#if withMoney}
							<div class="text-sm text-fg-muted">
								<PriceCell valueMinor={row.unitPriceMinor} /> за штуку
							</div>
							<div><PriceCell valueMinor={row.lineTotalMinor} /></div>
						{/if}
					</div>
				</div>
			{/snippet}
		</EntityList>
		{#if withMoney}
			<dl
				class="grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm"
				data-testid="request-totals"
			>
				<dt class="text-fg-muted">Позиции</dt>
				<dd class="text-right"><PriceCell valueMinor={card.itemsTotalMinor} /></dd>
				<dt class="text-fg-muted">
					Скидка{card.discountPercent ? `, ${card.discountPercent} %` : ''}
				</dt>
				<dd class="text-right"><PriceCell valueMinor={card.discountMinor} /></dd>
				<dt class="font-medium">К оплате</dt>
				<dd class="text-right font-medium"><PriceCell valueMinor={card.totalMinor} /></dd>
			</dl>
		{/if}
	</div>
</section>

{#snippet edit(row: RequestItemDto)}
	<RowActions name={row.productTitle} items={[{ label: 'Изменить', run: () => openLine(row) }]} />
{/snippet}

{#key editing}
	<LineModal bind:open={modalOpen} line={editing} mode={card.itemsEdit} {variants} />
{/key}
