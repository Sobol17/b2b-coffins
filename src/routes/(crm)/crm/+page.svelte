<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { crmNav } from '$lib/crm/nav';
	import { Card } from '$lib/ui';
	import { groupLinks } from '$lib/ui/shell/groups';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const sections = $derived(groupLinks(crmNav(data.can)));
</script>

<svelte:head><title>Мастерская</title></svelte:head>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-7 md:gap-8">
	<h1 data-testid="crm-home" class="text-3xl font-semibold tracking-tight">Главная</h1>

	{#each sections as section (section.name)}
		<section aria-labelledby="home-{section.name}" class="flex flex-col gap-3">
			<h2 id="home-{section.name}" class="text-base font-semibold">
				{section.name}
			</h2>
			<ul class="grid grid-cols-1 gap-3 @xl/main:grid-cols-2 @4xl/main:grid-cols-3">
				{#each section.items as link (link.href)}
					<li>
						<a
							href={link.href}
							data-testid="home-tile"
							class="group block h-full rounded-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<Card.Root size="sm" class="h-full gap-0 transition-colors group-hover:bg-muted/50">
								<Card.Content class="flex items-start gap-3">
									{#if link.icon}
										<span
											class="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-background text-foreground"
										>
											<link.icon class="size-4" aria-hidden="true" />
										</span>
									{/if}
									<div class="min-w-0 flex-1 space-y-0.5">
										<Card.Title class="text-sm font-semibold group-data-[size=sm]/card:text-sm"
											>{link.label}</Card.Title
										>
										<Card.Description>{link.hint}</Card.Description>
									</div>
									<ChevronRight
										class="mt-0.5 size-4 shrink-0 text-muted-foreground"
										aria-hidden="true"
									/>
								</Card.Content>
							</Card.Root>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
