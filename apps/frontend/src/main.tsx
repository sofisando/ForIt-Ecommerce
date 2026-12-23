import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";
import { queryClient } from "@/app/query-client";
import { router } from "@/app/router";
import "@/styles/globals.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("No se encontró el elemento #root");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        richColors
        closeButton
        expand
        offset={{ top: 20, right: 20 }}
        toastOptions={{
          style: {
            width: "min(440px, calc(100vw - 2rem))",
            padding: "16px 18px",
            fontSize: "15px",
            borderRadius: "14px",
          },
          classNames: {
            title: "text-base font-semibold",
            description: "text-sm",
          },
        }}
      />
    </QueryClientProvider>
  </StrictMode>,
);
