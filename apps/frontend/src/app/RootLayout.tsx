import { Outlet } from "react-router-dom";
import { AuthProvider } from "@/features/auth/AuthProvider";

function RootLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

export { RootLayout };
