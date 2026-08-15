import { QueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "./errors";
import { pushToast } from "./toastBus";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
    mutations: {
      onError: (error) => {
        pushToast("error", { message: getErrorMessage(error, "Something went wrong. Please try again.") });
      },
    },
  },
});
