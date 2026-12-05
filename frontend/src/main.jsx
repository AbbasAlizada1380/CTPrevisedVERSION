import App from "./App.jsx";
import "./index.css";
import { store, persistor } from "./state/store.js";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import ThemeProvider from "./components/common/ThemeProvider.jsx";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupHttpAuth } from "./utils/httpAuth.js";
import SocketProvider from "./realtime/SocketProvider.jsx";

// Send the JWT with every API request (axios + fetch)
setupHttpAuth(store);

// Create a client instance
const queryClient = new QueryClient();

createRoot(document.getElementById("root")).render(
  <PersistGate persistor={persistor}>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SocketProvider>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </SocketProvider>
      </QueryClientProvider>
    </Provider>
  </PersistGate>
);