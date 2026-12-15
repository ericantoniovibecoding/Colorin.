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
  await expect(page.locator('.welcome-drop .browse')).toHaveCSS('border-radius','0px');
  const field=await page.locator('.welcome-drop').boundingBox();
  const note=await privacy.boundingBox();
  expect(note!.y).toBeGreaterThan(field!.y+field!.height);
  expect(await page.locator('.welcome-content').evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(.01);
});
