import { defineConfig, mergeConfig } from "vitest/config";

import viteConfig from "./vite.config.js";

export default mergeConfig(
    viteConfig,
    defineConfig({
        test: {
            environment: "jsdom",

            globals: false,

            include: ["src/**/*.test.{js,jsx}"],

            setupFiles: ["./src/test/setup.js"],

            clearMocks: true,

            restoreMocks: true,

            isolate: true,

            coverage: {
                provider: "v8",

                reporter: ["text", "html", "json-summary"],

                reportsDirectory: "./coverage",

                include: ["src/components/**/*.{js,jsx}"],

                exclude: [
                    "**/*.test.{js,jsx}",
                    "**/index.js",
                ],
            },
        },
    })
);