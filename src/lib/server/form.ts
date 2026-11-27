import { fail } from '@sveltejs/kit';
import { isDataError } from './errors';

export function getFormString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === 'string' ? value : '';
}

export function getOptionalFormString(formData: FormData, key: string): string | undefined {
	const value = formData.get(key);
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export function actionErrorResponse<TValues extends Record<string, string>>(
	err: unknown,
	values?: TValues
) {
	if (isDataError(err)) {
		return fail(err.status, {
			error: err.message,
			fieldErrors: (err.fieldErrors ?? {}) as Record<string, string[]>,
			values
		});
	}

	return fail(500, {
		error: 'Ocurrió un error inesperado al procesar la solicitud.',
		fieldErrors: {} as Record<string, string[]>,
		values
	});
}
