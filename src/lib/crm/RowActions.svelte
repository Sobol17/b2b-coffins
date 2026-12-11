<script lang="ts" module>
	import type { ResolvedPathname } from '$app/types';
	import type { FormToastOptions } from '$lib/ui/form-toast';

	export type CrmRowAction = {
		readonly label: string;
		readonly destructive?: boolean;
	} & (
		| { readonly run: () => void }
		| { readonly href: ResolvedPathname }
		| {
				readonly action: string;
				readonly fields: Readonly<Record<string, string | number>>;
				readonly toast: Pick<FormToastOptions, 'success'>;
		  }
	);
</script>

<script lang="ts">
	import { enhance } from '$app/forms';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import { SvelteMap } from 'svelte/reactivity';
	import { Button, DropdownMenu, withToast } from '$lib/ui';

	let { name, items }: { name: string; items: readonly CrmRowAction[] } = $props();
	let trigger = $state<HTMLElement | null>(null);
	let pending = $state(false);
	let afterClose: (() => void) | undefined;
	const forms = new SvelteMap<number, HTMLFormElement>();

	function registerForm(form: HTMLFormElement, index: number) {
		forms.set(index, form);
		return { destroy: () => forms.delete(index) };
	}
</script>

{#if items.length > 0}
	<div class="flex justify-end">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger bind:ref={trigger}>
				{#snippet child({ props })}
					<Button
						{...props}
						standard
						variant="ghost"
						class="size-9 p-0 text-primary has-[>svg]:px-0"
						aria-label={`Действия: ${name}`}
						aria-busy={pending}
					>
						<Ellipsis aria-hidden="true" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				align="end"
				loop
				aria-label={`Действия: ${name}`}
				onCloseAutoFocus={(event) => {
					if (!afterClose) return;
					event.preventDefault();
					const run = afterClose;
					afterClose = undefined;
					trigger?.focus();
					run();
				}}
			>
				{#each items as item, index (index)}
					{#if 'href' in item}
						<DropdownMenu.Item>
							{#snippet child({ props })}
								<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers supply a resolved path -->
								<a {...props} href={item.href}>{item.label}</a>
							{/snippet}
						</DropdownMenu.Item>
					{:else}
						<DropdownMenu.Item
							variant={item.destructive ? 'destructive' : 'default'}
							disabled={pending}
							onSelect={() =>
								(afterClose = 'run' in item ? item.run : () => forms.get(index)?.requestSubmit())}
						>
							{item.label}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		{#each items as item, index (index)}
			{#if 'action' in item}
				<form
					hidden
					method="POST"
					action={item.action}
					use:registerForm={index}
					use:enhance={(submission) =>
						withToast({
							...item.toast,
							pending: (value) => (pending = value),
							onApplied: () => trigger?.focus()
						})(submission)}
				>
					{#each Object.entries(item.fields) as [key, value] (key)}
						<input type="hidden" name={key} {value} />
					{/each}
				</form>
			{/if}
		{/each}
	</div>
{/if}
