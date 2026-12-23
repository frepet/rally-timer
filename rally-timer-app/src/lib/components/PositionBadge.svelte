<script lang="ts">
	const PODIUM_PLACES = 3;

	/** A placing, in gold, silver or bronze for the podium. */
	let {
		position,
		podium = true,
		class: extraClass = ''
	}: {
		position: number;
		/** False keeps the tile plain, for a placing that means nothing yet. */
		podium?: boolean;
		class?: string;
	} = $props();
</script>

<span class="pos {podium && position <= PODIUM_PLACES ? `pos--${position}` : ''} {extraClass}"
	>{position}</span
>
