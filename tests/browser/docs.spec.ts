import {test,expect} from '@playwright/test';

test('welcome page shows local processing below the upload area without a status bar or documentation link', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
  await page.addInitScript(()=>localStorage.setItem('chromadrop.theme',JSON.stringify('light')));
  await page.goto('/');
  await expect(page.getByRole('link',{name:'Documentación',exact:true})).toHaveCount(0);
  await expect(page.locator('.statusbar')).toHaveCount(0);
  const privacy = page.locator('.welcome-drop + .welcome-privacy');
  await expect(privacy).toBeVisible();
  await expect(privacy).toHaveText('Tus imágenes se procesan solo en tu dispositivo.');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.locator('.welcome-content').evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(.01);
});
