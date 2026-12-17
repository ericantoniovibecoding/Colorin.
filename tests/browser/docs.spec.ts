import {test,expect} from '@playwright/test';

test('welcome page shows local processing below the upload area without a status bar or documentation link', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});
  await page.addInitScript(()=>localStorage.setItem('chromadrop.theme',JSON.stringify('dark')));
  await page.goto('/');
  await expect(page.getByRole('link',{name:'Documentación',exact:true})).toHaveCount(0);
  await expect(page.locator('.statusbar')).toHaveCount(0);
  const privacy = page.locator('.welcome-content .welcome-privacy');
  await expect(privacy).toBeVisible();
  await expect(privacy).toHaveText('Tus imágenes se procesan solo en tu dispositivo.');
  await expect(page.locator('html')).toHaveAttribute('data-theme','classic');
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.locator('nav')).toContainText('Favoritos');
  await expect(page.locator('.welcome-content')).toHaveCSS('max-width','680px');
  await expect(page.locator('.welcome-drop .browse')).toHaveCSS('border-radius','3px');
  const field=await page.locator('.welcome-drop').boundingBox();
  const note=await privacy.boundingBox();
  expect(note!.y).toBeGreaterThan(field!.y+field!.height);
  expect(await page.locator('.welcome-content').evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(.01);
});

test('Pegar abre una imagen del portapapeles desde la caja de inicio', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 2;
    canvas.getContext('2d')!.fillRect(0, 0, 2, 2);
    Object.defineProperty(navigator.clipboard, 'read', {
      value: async () => [new ClipboardItem({
        'image/png': new Promise<Blob>(resolve => canvas.toBlob(blob => resolve(blob!)))
      })]
    });
  });
  const paste = page.getByRole('button', {name:'Pegar', exact:true});
  const field = await page.locator('.image-drop').boundingBox();
  expect((await paste.boundingBox())!.y).toBeGreaterThan(field!.y + field!.height);
  await paste.click();
  await expect(page.locator('.mode-main .filename')).toContainText('Imagen pegada');
});


test('Colorín uses the orange palette icon in the tab and welcome footer', async ({page}) => {
  await page.goto('/');
  const favicon = page.locator('link[rel="icon"]');
  await expect(favicon).toHaveAttribute('href', /favicon\.svg\?v=palette-2$/);
  const logo = page.locator('.welcome-footer img');
  await expect(logo).toBeVisible();
  await expect(logo).toHaveJSProperty('complete', true);
  expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const url = new URL(await favicon.getAttribute('href') ?? '', page.url()).href;
  const response = await page.request.get(url);
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).toContain('fill="#ff6719"');
});
