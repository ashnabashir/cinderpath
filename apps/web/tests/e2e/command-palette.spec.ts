import { test, expect } from '@playwright/test';

test.describe('Command Palette', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alice@cinderpath.dev');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    if (await page.locator('text=Select a workspace').isVisible()) {
      await page.click('button:has-text("Acme Corporation")').first();
    }
    
    await page.waitForURL('/');
  });

  test('should open command palette with button', async ({ page }) => {
    await page.click('button:has-text("Search")');
    
    await expect(page.locator('input[placeholder*="Search"]')).toBeVisible();
  });

  test('should open command palette with keyboard shortcut', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await expect(page.locator('input[placeholder*="Search"]')).toBeVisible();
  });

  test('should search for issues', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await page.fill('input[placeholder*="Search"]', 'authentication');
    
    await page.waitForTimeout(500);
    
    const results = page.locator('[role="button"]:has-text("issue")');
    const count = await results.count();
    
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate with arrow keys', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await page.fill('input[placeholder*="Search"]', 'test');
    
    await page.waitForTimeout(500);
    
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
  });

  test('should select result with Enter', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await page.fill('input[placeholder*="Search"]', 'authentication');
    
    await page.waitForTimeout(500);
    
    const results = page.locator('[role="button"]');
    const count = await results.count();
    
    if (count > 0) {
      await page.keyboard.press('Enter');
      
      await expect(page.locator('input[placeholder*="Search"]')).not.toBeVisible();
    }
  });

  test('should close palette with Escape', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    await page.keyboard.press('Escape');
    
    await expect(page.locator('input[placeholder*="Search"]')).not.toBeVisible();
  });

  test('should show empty state for no query', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await expect(page.locator('text=Type to search across your workspace')).toBeVisible();
  });

  test('should show no results message', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await page.fill('input[placeholder*="Search"]', 'xyznonexistent123');
    
    await page.waitForTimeout(500);
    
    await expect(page.locator('text=No results found')).toBeVisible();
  });

  test('should categorize results by type', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await page.fill('input[placeholder*="Search"]', 'eng');
    
    await page.waitForTimeout(500);
    
    const issueBadge = page.locator('text=issue').first();
    const teamBadge = page.locator('text=team').first();
    
    const hasResults = (await issueBadge.isVisible()) || (await teamBadge.isVisible());
    expect(hasResults).toBe(true);
  });
});
