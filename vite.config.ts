import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Production denetimi — kaynak haritası bundle'a gömülmesin (dosya yapısı/orijinal
    // kaynak kodu tarayıcıdan incelenebilir hale gelmesin). Vite varsayılanı zaten false,
    // burada bilinçli/açık hale getirildi.
    sourcemap: false,
  },
});
