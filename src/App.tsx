import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { ToastProvider } from "./components/toast/ToastProvider";
import { SoundProvider } from "./components/ui/SoundProvider";
import { AppRouter } from "./router";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SoundProvider>
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </SoundProvider>
    </QueryClientProvider>
  );
}
