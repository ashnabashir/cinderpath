import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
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

  test('should navigate to dashboard', async ({ page }) => {
    await page.click('text=Dashboard');
    
    await expect(page).toHaveURL('/');
    await expect(page.locator('h1:has-text("Dashboard")')).toBeVisible();
  });

  test('should navigate to issues page', async ({ page }) => {
    await page.click('text=Issues');
    
    await expect(page).toHaveURL('/issues');
    await expect(page.locator('h1:has-text("Issues")')).toBeVisible();
  });

  test('should navigate to board page', async ({ page }) => {
    await page.click('text=Board');
    
    await expect(page).toHaveURL('/board');
    await expect(page.locator('h1:has-text("Board")')).toBeVisible();
  });

  test('should navigate to teams page', async ({ page }) => {
    await page.click('text=Teams');
    
    await expect(page).toHaveURL('/teams');
    await expect(page.locator('h1:has-text("Teams")')).toBeVisible();
  });

  test('should navigate to projects page', async ({ page }) => {
    await page.click('text=Projects');
    
    await expect(page).toHaveURL('/projects');
    await expect(page.locator('h1:has-text("Projects")')).toBeVisible();
  });

  test('should highlight active navigation item', async ({ page }) => {
    await page.click('text=Issues');
    
    const issuesLink = page.locator('nav a:has-text("Issues")');
    const classes = await issuesLink.getAttribute('class');
    
    expect(classes).toContain('bg-surface-elevated');
  });

  test('should show Cinderpath logo', async ({ page }) => {
    const logo = page.locator('text=Cinderpath');
    await expect(logo).toBeVisible();
  });

  test('should show user name in header', async ({ page }) => {
    const userName = page.locator('text=Alice Chen');
    await expect(userName).toBeVisible();
  });

  test('should open command palette with keyboard shortcut', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    
    await expect(page.locator('text=Search issues, projects, teams')).toBeVisible();
  });

  test('should close command palette with Escape', async ({ page }) => {
    await page.keyboard.press('Meta+k');
    await expect(page.locator('text=Search issues, projects, teams')).toBeVisible();
    
    await page.keyboard.press('Escape');
    
    await expect(page.locator('text=Search issues, projects, teams')).not.toBeVisible();
  });
});
