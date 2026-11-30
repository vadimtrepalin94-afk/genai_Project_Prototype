import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SpcSlice } from "@/components/spc-slice";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SpcSlice />
    </QueryClientProvider>
  );
}

export default App;
