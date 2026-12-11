<script lang="ts">
	import EntityList from '$lib/crm/EntityList.svelte';
	import RowActions from '$lib/crm/RowActions.svelte';
	import SectionTabs from '$lib/crm/SectionTabs.svelte';
	import { CATALOG_TABS } from '$lib/crm/sections';
	import { enhance } from '$app/forms';
	import { Button, Card, Modal, Input, NumberInput, Select, withToast } from '$lib/ui';
	import type { CrmCategoryDto } from '$lib/types/crm-catalog';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// null: closed; 'new': a new category; a category: the edit of that one.
	let editing = $state<CrmCategoryDto | 'new' | null>(null);
	const current = $derived(editing === 'new' ? null : editing);
	const parents = $derived([
		{ value: '', label: 'Корневая категория' },
		...data.categories
			.filter((row) => row.id !== current?.id)
			.map((row) => ({ value: String(row.id), label: row.title }))
	]);
</script>

<svelte:head><title>Категории каталога</title></svelte:head>

<div class="mx-auto flex w-full max-w-5xl flex-col gap-6">
	<SectionTabs tabs={CATALOG_TABS} label="Каталог" />
	<div class="flex flex-wrap items-end gap-4">
		<div>
			<h1 class="mb-2 text-3xl">Категории</h1>
			<p class="max-w-2xl text-fg-muted">
				Разделы каталога, по которым контрагент выбирает модель.
			</p>
		</div>
		<Button standard class="sm:ml-auto" onclick={() => (editing = 'new')}>Добавить категорию</Button
		>
	</div>
	<Card.Root>
		<Card.Content>
			<EntityList
				label="Категория"
				rows={data.categories}
				search={{ placeholder: 'Введите название', text: (row) => row.title }}
				emptyTitle="Категорий пока нет"
			>
				{#snippet item(row)}
					<strong>{row.title}</strong>
					<p class="text-sm text-fg-muted">
						{data.categories.find((parent) => parent.id === row.parentId)?.title ?? 'Корень'} · порядок
						{row.sortOrder}
					</p>
				{/snippet}
				{#snippet actions(row)}
					<RowActions
						name={row.title}
						items={[
							{ label: 'Изменить', run: () => (editing = row) },
							{
								label: 'Удалить',
								destructive: true,
								action: '?/delete',
								fields: { id: row.id },
								toast: { success: 'Категория удалена' }
							}
						]}
					/>
				{/snippet}
			</EntityList>
		</Card.Content>
	</Card.Root>
</div>

<Modal
	open={editing !== null}
	title={current ? 'Изменить категорию' : 'Новая категория'}
	onClose={() => (editing = null)}
>
	{#snippet body()}
		{#key current?.id}
			<form
				method="POST"
				action={current ? '?/update' : '?/create'}
				class="grid gap-4"
				use:enhance={withToast({
					success: current ? 'Категория сохранена' : 'Категория добавлена',
					onSuccess: () => (editing = null)
				})}
			>
				{#if current}<input type="hidden" name="id" value={current.id} />{/if}
				<Input
					name="title"
					label="Название"
					placeholder="Введите название"
					value={current?.title ?? ''}
					required
				/>
				<Select
					name="parentId"
					label="Родитель"
					placeholder="Выберите родителя"
					options={parents}
					value={String(current?.parentId ?? '')}
				/>
				<NumberInput
					name="sortOrder"
					label="Порядок"
					placeholder="Введите число"
					value={current?.sortOrder ?? 0}
					min={0}
				/>
				<div class="flex items-end gap-2">
					<Button type="submit">{current ? 'Сохранить' : 'Добавить'}</Button>
				</div>
			</form>
		{/key}
	{/snippet}
</Modal>
