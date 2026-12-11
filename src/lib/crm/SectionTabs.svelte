<script lang="ts">
	import { page } from '$app/state';
	import type { ResolvedPathname } from '$app/types';
	import { getButtonClasses } from '$lib/ui';

	/* Pages of one section, the same strip everywhere: reports, payroll, stock, catalog, alerts. */
	let {
		tabs,
		label,
		testId
	}: {
		tabs: readonly { href: ResolvedPathname; label: string }[];
		label: string;
		testId?: string | undefined;
	} = $props();
</script>

<nav
	aria-label={label}
	data-testid={testId}
	class="flex gap-1 overflow-x-auto border-b border-border pb-2 pl-1"
>
	{#each tabs as tab (tab.href)}
		{@const isCurrent = page.url.pathname === tab.href}
		<a
			href={tab.href}
			aria-current={isCurrent ? 'page' : undefined}
			class={[
				getButtonClasses({ standard: true, variant: isCurrent ? 'secondary' : 'ghost' }),
				'max-sm:min-h-touch',
				isCurrent ? 'text-primary' : 'text-muted-foreground'
			]}
		>
			{tab.label}
		</a>
	{/each}
</nav>
