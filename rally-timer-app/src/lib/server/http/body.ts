import { error, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		throw error(400, 'Invalid JSON');
	}
}

/** `message`, followed by the fields that are wrong and why. */
function withFields(message: string, { issues }: z.ZodError): string {
	const fields = issues
		.filter((issue) => issue.path.length > 0)
		.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
	return fields.length > 0 ? `${message} (${fields.join('; ')})` : message;
}

/** Validates `value`, or answers 400 with `message` and what was wrong with each field. */
export function parseInput<Schema extends z.ZodType>(
	schema: Schema,
	value: unknown,
	message = 'Invalid request body'
): z.output<Schema> {
	const parsed = schema.safeParse(value);
	if (!parsed.success)
		throw error(400, {
			message: withFields(message, parsed.error),
			errors: z.flattenError(parsed.error)
		});
	return parsed.data;
}

/** The request's JSON body, validated; see `parseInput`. */
export async function readBody<Schema extends z.ZodType>(
	event: Pick<RequestEvent, 'request'>,
	schema: Schema,
	message?: string
): Promise<z.output<Schema>> {
	return parseInput(schema, parseJson(await event.request.text()), message);
}

/** Like `readBody`, and also gives the exact text that a request signature covers. */
export async function readSignedBody<Schema extends z.ZodType>(
	event: Pick<RequestEvent, 'request'>,
	schema: Schema
): Promise<{ text: string; body: z.output<Schema> }> {
	const text = await event.request.text();
	return { text, body: parseInput(schema, parseJson(text)) };
}
