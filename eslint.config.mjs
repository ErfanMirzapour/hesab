import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      "**/.claude/**",
      "**/.worktrees/**",
      ".next/**",
      "out/**",
      "build/**",
      "dist/**",
      ".vinext/**",
      ".output/**",
      ".nitro/**",
      ".vercel/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
