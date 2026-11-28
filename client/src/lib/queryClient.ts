import { QueryClient, QueryFunction } from "@tanstack/react-query";

export const APP_BASE_PATH = "/apps/democrazia-2-0";

export function appPath(path: string) {
  return `${APP_BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const requestUrl = url.startsWith("http") ? url : appPath(url);
  const res = await fetch(requestUrl, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = Array.isArray(queryKey)
      ? queryKey.map((part) => String(part).replace(/(^\/|\/$)/g, "")).join("/")
      : String(queryKey);
    const normalizedUrl = url.startsWith("http") || url.startsWith("/") ? url : `/${url}`;
    const requestUrl = normalizedUrl.startsWith("http") ? normalizedUrl : appPath(normalizedUrl);

    const res = await fetch(requestUrl, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
