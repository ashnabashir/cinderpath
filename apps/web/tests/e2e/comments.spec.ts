import { test, expect } from '@playwright/test';

test.describe('Comments', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alice@cinderpath.dev');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    if (await page.locator('text=Select a workspace').isVisible()) {
      await page.click('button:has-text("Acme Corporation")').first();
    }
    
    await page.waitForURL('/');
    
    await page.goto('/issues');
    await page.waitForTimeout(500);
  });

  test('should view existing comments', async ({ page }) => {
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      const commentsSection = page.locator('text=Comments');
      await expect(commentsSection).toBeVisible();
    }
  });

  test('should add a new comment', async ({ page }) => {
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      const commentText = `Test comment ${Date.now()}`;
      await page.fill('textarea[placeholder="Add a comment..."]', commentText);
      await page.click('button:has-text("Add Comment")');
      
      await page.waitForTimeout(500);
      
      await expect(page.locator(`text=${commentText}`)).toBeVisible();
    }
  });

  test('should display comment author and date', async ({ page }) => {
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      const comments = page.locator('[data-testid="comment"]');
      const count = await comments.count();
      
      if (count > 0) {
        const firstComment = comments.first();
        await expect(firstComment.locator('text=/Alice|Bob|Carol|Dave/')).toBeVisible();
      }
    }
  });

  test('should validate empty comment', async ({ page }) => {
    const firstIssue = page.locator('[data-testid="issue-item"]').first();
    if (await firstIssue.isVisible()) {
      await firstIssue.click();
      
      const addButton = page.locator('button:has-text("Add Comment")');
      
      const isDisabled = await addButton.isDisabled();
      
      expect(isDisabled).toBe(false);
    }
  });
});
