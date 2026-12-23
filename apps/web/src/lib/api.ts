import type { ApiErrorResponse } from '@scriptflow/shared-types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiClientError extends Error {
  statusCode: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(payload: ApiErrorResponse) {
    super(payload.message);
    this.statusCode = payload.statusCode;
    this.code = payload.code;
    this.details = payload.details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errorBody: ApiErrorResponse = {
      statusCode: response.status,
      code: 'REQUEST_FAILED',
      message: response.statusText || 'Request failed',
    };

    try {
      const parsed = (await response.json()) as Partial<ApiErrorResponse>;
      errorBody = {
        statusCode: parsed.statusCode ?? response.status,
        code: parsed.code ?? 'REQUEST_FAILED',
        message: parsed.message ?? errorBody.message,
        details: parsed.details,
      };
    } catch {
      // keep default errorBody
    }

    throw new ApiClientError(errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
