import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import AppMeta from "./shared/components/AppMeta";
import ScrollToTop from "./shared/components/ScrollToTop";
import { AuthProvider } from "./shared/context/AuthContext";
import { ToastProvider } from "./shared/context/ToastContext";
import ChatWidget from "./modules/chat/components/ChatWidget";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppMeta />
          <ScrollToTop />
          <AppRoutes />
          <ChatWidget />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
