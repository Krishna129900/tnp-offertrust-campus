import { test, expect } from '@playwright/test';

test.describe('TNP OfferTrust on Campus — E2E Suite', () => {
  test('Desktop & Mobile layout, Light/Dark toggle, 3D Flip + Zero-PII QR Certificate', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('link', { name: /TNP OfferTrust/i })).toBeVisible();
    await expect(page.getByText('TCS Digital').first()).toBeVisible();

    // Check zero header overlap & horizontal overflow on desktop
    const desktopMetrics = await page.evaluate(() => {
      const header = document.querySelector('header')!.getBoundingClientRect();
      const firstSection = document.querySelector('main section')!.getBoundingClientRect();
      return {
        headerBottom: header.bottom,
        firstSectionTop: firstSection.top,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(desktopMetrics.firstSectionTop).toBeGreaterThanOrEqual(desktopMetrics.headerBottom - 1);
    expect(desktopMetrics.scrollWidth).toBeLessThanOrEqual(desktopMetrics.innerWidth + 2);

    // Toggle Light & Dark mode
    await page.getByLabel('Toggle light or dark theme').click();
    await expect(page.locator('html')).toHaveClass(/light/);
    await page.getByLabel('Toggle light or dark theme').click();

    // 3D Flip Card -> Inspect QR Certificate
    await page.getByRole('button', { name: 'Flip for Proof' }).first().click();
    await expect(page.locator('img[alt*="QR for TNP-OT-2026-0001"]')).toBeVisible();
    await page.waitForTimeout(750);
    await page.getByRole('link', { name: 'Inspect QR Certificate' }).first().click();
    await page.waitForURL('**/verify/TNP-OT-2026-0001');
    await expect(page.getByText('VERIFIED AUTHENTIC OFFER')).toBeVisible();

    const certText = await page.locator('main').textContent();
    expect(certText).not.toContain('Aarav Sharma');

    // Mobile layout check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const mobileMetrics = await page.evaluate(() => {
      const header = document.querySelector('header')!.getBoundingClientRect();
      const firstSection = document.querySelector('main section')!.getBoundingClientRect();
      return {
        headerBottom: header.bottom,
        firstSectionTop: firstSection.top,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(mobileMetrics.firstSectionTop).toBeGreaterThanOrEqual(mobileMetrics.headerBottom - 1);
    expect(mobileMetrics.scrollWidth).toBeLessThanOrEqual(mobileMetrics.innerWidth + 2);
    expect(pageErrors).toEqual([]);
  });

  test('AI Forensic X-Ray Scanner & Zero-Knowledge Salary Proof', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // X-Ray Scanner (Tampered Fake PDF)
    await page.getByRole('button', { name: 'Upload & Scan' }).click();
    await page.getByRole('button', { name: 'Test Tampered Fake Offer PDF' }).click();
    await expect(page.getByText('Critical Risk', { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('88', { exact: true })).toBeVisible();

    // ZK Proof Generator + Verifier Modal
    await page.getByRole('button', { name: 'ZK Proof' }).click();
    await page.getByRole('button', { name: 'Generate ZK Salary Proof' }).click();
    await expect(page.getByText(/ZKP-OT26-/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Test in ZK Verifier' }).click();
    await page.getByRole('button', { name: 'Verify Cryptographic Claim' }).click();
    await expect(page.getByText(/Cryptographic Proof Valid/)).toBeVisible();
  });

  test('All 5 Demo Roles, Admin Tamper Attack Simulator & Tri-Mode AI Helpdesk', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // Teacher Role
    await page.getByRole('button', { name: 'Teacher', exact: true }).click();
    await expect(page.getByText(/Student Placement Progress/i)).toBeVisible();

    // TPO Staff Role + Analytics
    await page.getByRole('button', { name: 'TPO Staff', exact: true }).click();
    await page.getByRole('button', { name: 'Transparency & Analytics' }).click();
    await expect(page.getByText('Median Verified CTC')).toBeVisible();

    // HR / Company Role + Free Domain Block
    await page.getByRole('button', { name: 'HR / Company', exact: true }).click();
    await expect(page.getByText('Organization Identity Verification')).toBeVisible();
    const domainInput = page.getByPlaceholder('hr@razorpay.com or test gmail.com');
    await domainInput.fill('scammer@gmail.com');
    await page.getByRole('button', { name: 'Verify Domain' }).click();
    await expect(page.getByRole('main').getByText(/Blocked public webmail domain/i)).toBeVisible();

    // Admin Role + Audit Trail + Tamper Attack Simulator
    await page.getByRole('button', { name: 'Admin', exact: true }).click();
    await page.getByRole('button', { name: 'Hash-Chained Audit Trail & Tamper Simulator' }).click();
    await expect(page.getByText(/Cryptographic SHA-256 Hash Chain Intact/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Simulate Tamper Attack' }).click();
    await expect(page.getByText(/TAMPER DETECTED AT BLOCK #/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Restore Verified Chain' }).click();
    await expect(page.getByText(/Cryptographic SHA-256 Hash Chain Intact/i).first()).toBeVisible();

    // Tri-Mode AI Helpdesk Chatbot
    await page.getByLabel('Open Tri-Mode AI Helpdesk').click();
    await expect(page.getByText('OfferTrust AI Helpdesk')).toBeVisible();
    await page.getByRole('button', { name: 'Student', exact: true }).click();
    await page.getByRole('button', { name: /Mera CTC aur monthly in-hand break down karo/i }).click();
    await expect(page.getByText(/TCS Digital/i).first()).toBeVisible({ timeout: 20000 });
  });
});
