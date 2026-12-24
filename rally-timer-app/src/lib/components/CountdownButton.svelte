<script lang="ts">
	import { Button, type ButtonProps } from 'flowbite-svelte';
	import { PlayOutline } from 'flowbite-svelte-icons';

	import { runCountdown } from '$lib/audio/startCountdown';
	import { t } from '$lib/stores/locale.svelte';
	import type { UserAction } from '$lib/ui/userAction.svelte';

	/** Counts down with sound, showing the seconds, and then starts something. */
	let {
		action,
		label,
		onstart,
		onclick,
		failedText,
		disabled = false,
		size,
		title
	}: {
		/** Runs during the countdown and the start, so that the page can block other buttons. */
		action: UserAction;
		label: string;
		onstart: () => Promise<unknown>;
		/** Runs on the click itself, before the countdown. */
		onclick?: () => void;
		failedText?: string;
		disabled?: boolean;
		size?: ButtonProps['size'];
		title?: string;
	} = $props();

	let secondsLeft = $state<number | null>(null);

	function start(): void {
		onclick?.();
		// What to start is decided by the click, not by what the page shows afterwards.
		const work = onstart;
		action.run(async () => {
			await runCountdown((left) => (secondsLeft = left));
			await work();
		}, failedText);
	}
</script>

<Button {size} {title} onclick={start} disabled={disabled || action.running}>
	<PlayOutline size="sm" class="mr-1" />
	{secondsLeft ?? (action.running ? t.starting : label)}
</Button>
