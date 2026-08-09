import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: [
      "**/routeTree.gen.ts",
      ".agents/**",
      ".claude/**",
      ".github/skills/**",
      ".cursor/skills/**",
    ],
  },
  lint: {
    ignorePatterns: [".agents/**", ".claude/**", ".github/skills/**", ".cursor/skills/**"],
    options: { typeAware: true, typeCheck: true },
  },
  run: {
    cache: true,
  },
});
