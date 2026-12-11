<script lang="ts">
	import { Card } from '$lib/ui';

	/* One figure of a report with the way to the report behind it. */
	let {
		label,
		value,
		hint,
		href,
		testid
	}: {
		label: string;
		value: string;
		hint?: string;
		/** Already resolved by the caller; may carry the period of the dashboard. */
		href?: string;
		testid: string;
	} = $props();
</script>

<Card.Root class="gap-3">
	<Card.Header>
		<Card.Description>{label}</Card.Description>
		<Card.Title class="text-2xl font-semibold tracking-tight tabular-nums" data-testid={testid}>
			{value}
		</Card.Title>
	</Card.Header>
	{#if hint || href}
		<Card.Footer class="flex-col items-start gap-1 border-border pb-(--card-spacing)">
			{#if hint}<p class="text-sm text-muted-foreground">{hint}</p>{/if}
			{#if href}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves the route and adds the period -->
				<a class="text-sm text-primary underline-offset-4 hover:underline" {href}>Открыть отчёт</a>
			{/if}
		</Card.Footer>
	{/if}
</Card.Root>
