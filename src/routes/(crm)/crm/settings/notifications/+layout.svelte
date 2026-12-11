<script lang="ts">
	import SettingsTabs from '$lib/crm/notifications/SettingsTabs.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="crm-table-page">
	<SettingsTabs />
	{@render children()}
</div>
