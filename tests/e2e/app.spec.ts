import { expect, test } from '@playwright/test';

test.describe('Little Habits PWA E2E', () => {
  test('completes onboarding, creates and logs a habit, and works offline', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    // 1. Onboarding: select Guinea Pig and name it
    await expect(page.getByText('Pequeños pasos, grandes cambios')).toBeVisible();
    await page.getByTestId('select-species-guinea-pig').click();
    await page.getByPlaceholder(/Ej\./).fill('Pochita');
    await page.getByRole('button', { name: 'Comenzar mi camino' }).click();

    // 2. Dashboard visible with pet
    await expect(page.getByText('Pochita')).toBeVisible();
    await expect(page.getByTestId('pet-sprite')).toHaveAttribute('data-species', 'guinea-pig');

    // 3. Create a boolean habit
    await page.getByRole('button', { name: 'Hábito', exact: true }).click();
    await page.getByPlaceholder('Ej. Leer 20 páginas').fill('Beber agua');
    await page.getByRole('button', { name: 'Crear hábito' }).click();

    // 4. Mark habit completed on dashboard
    await expect(page.getByText('Beber agua')).toBeVisible();
    await page.getByRole('button', { name: 'Marcar Beber agua' }).click();
    await expect(page.getByText('Objetivo alcanzado (100%)')).toBeVisible();

    // 5. Navigate to Calendar & Analytics
    await page.getByRole('button', { name: 'Calendario' }).click();
    await expect(page.getByRole('heading', { name: 'Calendario' })).toBeVisible();

    await page.getByRole('button', { name: 'Estadísticas' }).click();
    await expect(page.getByText('Cumplimiento por hábito (%)')).toBeVisible();

    // 6. Verify PWA manifest is served
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toBe('Little Habits');

    // 7. Verify offline functionality after load (IndexedDB & cached app remain usable)
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Home' }).click();
    await expect(page.getByText('Beber agua')).toBeVisible();
    await expect(page.getByText('Pochita')).toBeVisible();
    await context.setOffline(false);
  });
});
