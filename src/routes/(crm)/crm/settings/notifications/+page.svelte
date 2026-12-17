<script lang="ts">
	import RuleMatrix from '$lib/crm/notifications/RuleMatrix.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Матрица уведомлений</title></svelte:head>

<div class="flex min-w-0 flex-col gap-6">
	<div>
		<h1 class="mb-2 text-3xl">Матрица уведомлений</h1>
		<p class="max-w-3xl text-fg-muted">
			События видны в колокольчике. Пуши приходят на устройства, где включены уведомления.
		</p>
	</div>
	<div data-testid="notification-matrix">
		<RuleMatrix cells={data.cells} />
	</div>
</div>
