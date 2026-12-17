<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	import { Button, toast, TouchButton } from '$lib/ui';
	import { pushStateFor } from './push-state.svelte';

	let { publicKey, settings }: { publicKey: string; settings: ResolvedPathname } = $props();
	const push = $derived(pushStateFor(publicKey));

	async function enable(): Promise<void> {
		try {
			await push.enable();
			if (push.status === 'on') toast.success('Уведомления включены');
		} catch {
			toast.error('Не удалось включить уведомления', {
				action: { label: 'Настройки', href: settings }
			});
		}
	}
</script>

{#if push.showPermissionPrompt}
	<aside
		data-testid="push-banner"
		aria-label="Уведомления"
		class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-muted/50 px-4 py-2 text-sm"
	>
		{#if push.status === 'blocked'}
			<p class="min-w-[min(100%,14rem)] flex-1">
				Разрешите уведомления в настройках сайта в браузере, обновите страницу и
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved by the contour layout -->
				<a class="text-link underline" href={settings}>включите их на этом устройстве</a>.
			</p>
		{:else}
			<p class="min-w-[min(100%,14rem)] flex-1">
				Включите уведомления, чтобы сразу узнавать о новых заявках и изменениях.
			</p>
			<TouchButton loading={push.busy} data-testid="push-banner-enable" onclick={enable}
				>Включить</TouchButton
			>
		{/if}
		<Button
			class="min-h-11"
			variant="ghost"
			disabled={push.busy}
			onclick={() => push.dismissPrompt()}>Не сейчас</Button
		>
	</aside>
{/if}
