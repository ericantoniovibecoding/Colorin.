import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function image(page: Page) {
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 65;
    canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = 'rgb(' + i + ',0,0)';
      ctx.fillRect(i, 0, 1, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(64, 0, 1, 1);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  return { name: 'muestra.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') };
}

test('classic picker, color table, pagination, copy and exports', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/');
  const file = await image(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Examinar...', { exact: true }).click();
  await (await chooser).setFiles(file);
  await expect(page.getByText(file.name, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Extraer colores' }).click();
  await page.getByRole('button', { name: 'Modo experto', exact: true }).click();

  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader')).toHaveText(['Color', 'HEX', 'RGB', 'Acciones']);
  await page.getByRole('button', { name: 'Todos', exact: true }).click();
  await expect(table.locator('tbody tr')).toHaveCount(60);
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await expect(table.locator('tbody tr')).toHaveCount(5);
  const white = table.getByRole('row').filter({ hasText: '#FFFFFF80' });
  await expect(white).toContainText('255,255,255');
  await white.getByRole('button', { name: /Copiar/ }).click();
  await expect(page.getByRole('status')).toContainText('Copiado: #FFFFFF80');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('#FFFFFF80');
  await white.getByRole('button', { name: /Guardar/ }).click();
  await page.locator('.tabs').getByText('Favoritos').click();
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table).toContainText('#FFFFFF80');

  for (const format of ['PNG', 'CSS', 'JSON']) {
    const download = page.waitForEvent('download');
    await page.locator('.exports').getByText(format, { exact: true }).click();
    const result = await download;
    expect(result.suggestedFilename()).toBe('chromadrop-favoritos.' + format.toLowerCase());
    const data = await readFile(await result.path());
    if (format === 'JSON') expect(JSON.parse(data.toString()).colors[0].HEX).toBe('#FFFFFF80');
    if (format === 'CSS') expect(data.toString()).toContain('--color-01: #FFFFFF80;');
    if (format === 'PNG') expect(data.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test('paste, drag and drop, keyboard shortcuts and zoom', async ({ page }) => {
  await page.goto('/');
  const file = await image(page);
  for (const event of ['paste', 'drop']) {
    await page.evaluate(
      ({ type, data }) => {
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], type + '.png', { type: 'image/png' })
        );
        const ev =
          type === 'paste'
            ? new ClipboardEvent(type, { bubbles: true, clipboardData: transfer })
            : new DragEvent(type, { bubbles: true, dataTransfer: transfer });
        document.querySelector('.app-shell')!.dispatchEvent(ev);
      },
      { type: event, data: file.buffer.toString('base64') }
    );
    await page.getByRole('button', { name: 'Modo experto', exact: true }).click();
    await expect(page.getByRole('heading', { name: event + '.png' })).toBeVisible();
    await expect(page.locator('.selected-info strong')).toHaveText('#000000');
    await page.keyboard.press('h');
    await expect(page.getByRole('button', { name: 'Desplazar imagen' })).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('i');
    await page.getByRole('button', { name: 'Aumentar zoom' }).click();
    await expect(page.locator('.zoom-value')).toHaveText('125 %');
    await page.keyboard.press('f');
    await expect(page.locator('.zoom-value')).toHaveText('100 %');
    await page.locator('.viewport').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.loupe-grid > div')).toHaveCount(81);
    await page.keyboard.press('Enter');
    await expect(page.locator('.selected-info strong')).toHaveText('#210000');
  }
});
