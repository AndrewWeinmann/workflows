import { defineConfig } from "@playwright/test";

export default defineConfig({
	testDir: "test-site/e2e",
	forbidOnly: true,
	reporter: [["list"], ["html", { open: "never" }]],
	webServer: {
		// Serves dist/ as it is, without building, so the tests see what the artifact holds
		command: `bun -e 'Bun.serve({ port: 4173, routes: { "/*": { dir: "dist" } } })'`,
		port: 4173,
	},
});
