import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router";
import { Toaster } from "sonner";
import { AppShell } from "./components/AppShell";
import { Notice } from "./components/States";
import { PatientPage } from "./pages/PatientPage";
import { RosterPage } from "./pages/RosterPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: true } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<RosterPage />} />
            <Route path="/patients/:id" element={<PatientPage />} />
            <Route
              path="*"
              element={<Notice title="Page not found" body="That address doesn't lead anywhere." linkTo="/" linkLabel="Go to all patients" />}
            />
          </Routes>
        </AppShell>
      </BrowserRouter>
      <Toaster position="bottom-center" toastOptions={{ style: { fontFamily: "inherit" } }} />
    </QueryClientProvider>
  );
}
