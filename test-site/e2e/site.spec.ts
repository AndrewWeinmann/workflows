import { expect, test } from "@playwright/test";

test("serves the built page", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello, CI");
});

test("the dist artifact includes hidden files", async ({ request }) => {
	const response = await request.get("/.well-known/test.txt");
	expect(response.status()).toBe(200);
});
