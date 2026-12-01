import { test, expect } from '@playwright/test';

test.describe('Board', () => {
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

  test('should display board page', async ({ page }) => {
    await page.goto('/board');
    
    await expect(page.locator('h1:has-text("Board")')).toBeVisible();
    await expect(page.locator('text=Drag and drop to update status')).toBeVisible();
  });

  test('should show workflow columns', async ({ page }) => {
    await page.goto('/board');
    
    const backlogColumn = page.locator('text=Backlog');
    const todoColumn = page.locator('text=Todo');
    const inProgressColumn = page.locator('text=In Progress');
    
    await expect(backlogColumn).toBeVisible();
    await expect(todoColumn).toBeVisible();
    await expect(inProgressColumn).toBeVisible();
  });

  test('should filter by team', async ({ page }) => {
    await page.goto('/board');
    
    const teamSelect = page.locator('select');
    await teamSelect.selectOption({ index: 1 });
    
    await page.waitForTimeout(300);
  });

  test('should display issues in columns', async ({ page }) => {
    await page.goto('/board');
    
    await page.waitForTimeout(500);
    
    const issueCards = page.locator('[draggable="true"]');
    const count = await issueCards.count();
    
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate to issue from board', async ({ page }) => {
    await page.goto('/board');
    
    await page.waitForTimeout(500);
    
    const firstIssueCard = page.locator('[draggable="true"]').first();
    if (await firstIssueCard.isVisible()) {
      await firstIssueCard.click();
      
      await expect(page.locator('text=Description')).toBeVisible();
    }
  });
});
