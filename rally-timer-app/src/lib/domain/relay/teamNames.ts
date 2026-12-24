/** The name itself, or with a number after it while another team has it. */
export function uniqueTeamName(wanted: string, takenNames: string[]): string {
	let name = wanted;
	for (let n = 2; takenNames.includes(name); n++) name = `${wanted} ${n}`;
	return name;
}
