<script lang="ts">
	import { Badge, Card } from '$lib/ui';

	/* One figure of a report with the way to the report behind it. */
	let {
		label,
		value,
		hint,
		badge,
		featured = false,
		href,
		testid
	}: {
		label: string;
		value: string;
		hint?: string;
		badge?: string | undefined;
		featured?: boolean;
		/** Already resolved by the caller; may carry the period of the dashboard. */
		href?: string;
		testid: string;
	} = $props();
</script>

<Card.Root class={['gap-3', featured && 'bg-linear-to-b from-card to-muted/70']}>
	<Card.Header class={featured ? 'gap-y-2' : undefined}>
		<Card.Description>{label}</Card.Description>
		{#if badge}
			<Card.Action><Badge variant="outline" class="bg-card">{badge}</Badge></Card.Action>
		{/if}
		<Card.Title
			class={[
				'font-semibold tracking-tight tabular-nums',
				featured ? 'text-3xl sm:text-4xl' : 'text-2xl'
			]}
			data-testid={testid}
		>
			{value}
		</Card.Title>
	</Card.Header>
	{#if hint || href}
		<Card.Footer
			class={[
				'mt-auto flex-col items-start gap-1 border-border pb-(--card-spacing)',
				featured && 'border-0 bg-transparent pt-0'
			]}
		>
			{#if hint}<p class="text-sm text-muted-foreground">{hint}</p>{/if}
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves the route and adds the period -->
				<a class="text-sm text-primary underline-offset-4 hover:underline" {href}>Открыть отчёт</a>
			{/if}
		</Card.Footer>
	{/if}
</Card.Root>
