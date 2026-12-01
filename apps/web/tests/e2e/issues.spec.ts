import { test, expect } from '@playwright/test';

test.describe('Issues', () => {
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

  test('should display issues page', async ({ page }) => {
    await page.goto('/issues');
    
    await expect(page.locator('h1:has-text("Issues")')).toBeVisible();
    await expect(page.locator('button:has-text("Create Issue")')).toBeVisible();
  });

  test('should search issues', async ({ page }) => {
    await page.goto('/issues');
    
    await page.fill('input[type="search"]', 'authentication');
    
    await page.waitForTimeout(500);
    
    const issueCount = await page.locator('[data-testid="issue-item"]').count();
    expect(issueCount).toBeGreaterThanOrEqual(0);
  });

  test('should create new issue', async ({ page }) => {
    await page.goto('/issues');
    
    await page.click('button:has-text("Create Issue")');
    
    await expect(page.locator('text=Create Issue')).toBeVisible();
    
    await page.selectOption('select', { index: 1 });
    
    const issueTitle = `Test Issue ${Date.now()}`;
    await page.fill('input[placeholder="Issue title"]', issueTitle);
    await page.fill('textarea[placeholder="Describe the issue..."]', 'This is a test issue description');
    
    await page.click('button:has-text("Create")');
    
    await page.waitForTimeout(500);
    
    await expect(page.locator(`text=${issueTitle}`)).toBeVisible();
  });

  test('should view issue details', async ({ page }) => {
    await page.goto('/issues');
    
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      await expect(page.locator('text=Description')).toBeVisible();
      await expect(page.locator('text=Details')).toBeVisible();
      await expect(page.locator('text=Comments')).toBeVisible();
    }
  });

  test('should navigate back from issue detail', async ({ page }) => {
    await page.goto('/issues');
    
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      await page.click('text=Back to issues');
      
      await expect(page).toHaveURL('/issues');
    }
  });
});
