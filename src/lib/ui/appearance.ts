import { getContext, setContext } from 'svelte';

const standardAppearance = Symbol('standard UI appearance');

export function provideStandardUi(): void {
	setContext(standardAppearance, true);
}

export function usesStandardUi(): boolean {
	return getContext<boolean>(standardAppearance) === true;
}
