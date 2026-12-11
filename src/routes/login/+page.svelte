<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import { onMount, tick } from 'svelte';
	import CookieNotice from '$lib/legal/CookieNotice.svelte';
	import { BrandMark, Button, Card } from '$lib/ui';
	import { provideStandardUi } from '$lib/ui/appearance';
	import { Input } from '$lib/ui/base/input/index.js';
	import * as InputGroup from '$lib/ui/base/input-group/index.js';
	import { Label } from '$lib/ui/base/label/index.js';
	import type { ActionData, PageData, SubmitFunction } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	provideStandardUi();

	let mounted = $state(false);
	let showPassword = $state(false);
	let submitting = $state(false);

	const identifierError = $derived(form?.errors?.identifier?.join(', '));
	const passwordError = $derived(form?.errors?.password?.join(', '));
	const notice = $derived(
		page.url.searchParams.has('changed')
			? 'Пароль изменён. Войдите заново.'
			: page.url.searchParams.has('reset')
				? 'Пароль восстановлен. Войдите заново.'
				: null
	);

	onMount(() => {
		mounted = true;
	});

	const submitLogin: SubmitFunction = ({ cancel, formElement }) => {
		if (submitting) {
			cancel();
			return;
		}

		showPassword = false;
		submitting = true;

		return async ({ result, update }) => {
			try {
				await update();
			} finally {
				submitting = false;
			}

			if (result.type === 'failure') {
				await tick();
				formElement.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
			}
		};
	};
</script>

<svelte:head><title>Вход · Ангел</title></svelte:head>

<div data-login-shell class="flex min-h-svh flex-col">
	<main class="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
		<div class="flex w-full max-w-sm flex-col gap-6">
			<a
				href={resolve('/')}
				class="flex min-h-touch items-center gap-2.5 self-center rounded-md text-base font-semibold focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
				aria-label="Ангел — на главную сайта"
			>
				<BrandMark class="size-8" />
				Ангел
			</a>

			<Card.Root>
				<Card.Header>
					<h1 class="text-xl leading-tight font-semibold">Вход в систему</h1>
				</Card.Header>
				<Card.Content>
					<form method="POST" use:enhance={submitLogin} class="flex flex-col gap-5">
						<input type="hidden" name="redirectTo" value={data.redirectTo} />

						{#if notice}
							<p role="status" class="rounded-md bg-muted px-3 py-2 text-sm text-foreground">
								{notice}
							</p>
						{/if}

						{#if form?.formError}
							<p
								role="alert"
								tabindex="-1"
								data-testid="form-error"
								class="flex items-start gap-2 rounded-md border border-destructive/25 bg-tone-danger-soft px-3 py-2.5 text-sm text-destructive focus-visible:ring-3 focus-visible:ring-destructive/30 focus-visible:outline-none"
							>
								<CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								{form.formError}
							</p>
						{/if}

						<div class="grid gap-2">
							<Label for="login-identifier">Телефон или электронная почта</Label>
							<Input
								id="login-identifier"
								name="identifier"
								placeholder="Введите телефон или почту"
								type="text"
								autocomplete="username"
								autocapitalize="none"
								spellcheck={false}
								required
								readonly={submitting}
								value={form?.identifier ?? ''}
								aria-invalid={Boolean(identifierError)}
								aria-describedby={identifierError ? 'login-identifier-error' : undefined}
								class="h-12 border-fg-faint/75"
							/>
							{#if identifierError}
								<p id="login-identifier-error" class="text-sm text-destructive">
									{identifierError}
								</p>
							{/if}
						</div>

						<div class="grid gap-2">
							<div class="flex flex-wrap items-center justify-between gap-x-3">
								<Label for="login-password">Пароль</Label>
								<a
									href={resolve('/password/reset')}
									class="inline-flex min-h-touch items-center rounded-sm text-sm text-link hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
								>
									Забыли пароль?
								</a>
							</div>
							<InputGroup.Root class="h-12 rounded-md border-fg-faint/75 bg-popover shadow-xs">
								<InputGroup.Input
									id="login-password"
									name="password"
									placeholder="Введите пароль"
									type={showPassword ? 'text' : 'password'}
									autocomplete="current-password"
									required
									readonly={submitting}
									aria-invalid={Boolean(passwordError)}
									aria-describedby={passwordError ? 'login-password-error' : undefined}
									class="h-full"
								/>
								{#if mounted}
									<InputGroup.Addon align="inline-end">
										<InputGroup.Button
											size="icon-sm"
											class="min-h-touch min-w-touch"
											disabled={submitting}
											aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
											aria-controls="login-password"
											onclick={() => (showPassword = !showPassword)}
										>
											{#if showPassword}
												<EyeOffIcon aria-hidden="true" />
											{:else}
												<EyeIcon aria-hidden="true" />
											{/if}
										</InputGroup.Button>
									</InputGroup.Addon>
								{/if}
							</InputGroup.Root>
							{#if passwordError}
								<p id="login-password-error" class="text-sm text-destructive">{passwordError}</p>
							{/if}
						</div>

						<Button type="submit" class="h-11 w-full" loading={submitting}>
							{submitting ? 'Входим…' : 'Войти'}
						</Button>
					</form>
				</Card.Content>
			</Card.Root>

			<p
				class="px-1 text-center text-xs leading-relaxed text-muted-foreground [&_a]:rounded-sm [&_a]:underline [&_a]:underline-offset-2 [&_a:focus-visible]:ring-3 [&_a:focus-visible]:ring-ring/50 [&_a:focus-visible]:outline-none [&_a:hover]:text-foreground"
			>
				Входя, вы принимаете
				<a href={resolve('/legal/terms')}>пользовательское соглашение</a>
				и
				<a href={resolve('/legal/personal-data')}>политику обработки персональных данных</a>.
			</p>
		</div>
	</main>
	<CookieNotice placement="flow" />
</div>
