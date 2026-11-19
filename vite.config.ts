import { defineConfig } from "vite";
import vinext from "vinext";
import { nitro } from "nitro/vite";
import tailwindcss from "@tailwindcss/vite";

const useNitro = process.env.VERCEL === "1" || Boolean(process.env.NITRO_PRESET);

export default defineConfig({
  plugins: [tailwindcss(), vinext(), ...(useNitro ? [nitro()] : [])],
});
