import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntApp, ConfigProvider } from "antd";
import { BrowserRouter, Route, Routes } from "react-router";
import { AppShell } from "./components/AppShell";
import { Notice } from "./components/States";
import { PatientPage } from "./pages/PatientPage";
import { RosterPage } from "./pages/RosterPage";
import { theme } from "./theme";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: true } },
});

export function App() {
  return (
    <ConfigProvider theme={theme}>
      {/* AntApp gives every component access to toast messages through App.useApp(). */}
      <AntApp>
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
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}
