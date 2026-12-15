import {test,expect} from '@playwright/test';

test('workspace has no documentation link and a borderless status bar', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
  await page.addInitScript(()=>localStorage.setItem('chromadrop.theme',JSON.stringify('light')));
  await page.goto('/');
  await expect(page.getByRole('link',{name:'Documentación',exact:true})).toHaveCount(0);
  await expect(page.locator('.statusbar')).toContainText('Procesamiento local');
  await expect(page.locator('.statusbar')).toHaveCSS('border-top-width','0px');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.locator('.welcome-content').evaluate(el=>parseFloat(getComputedStyle(el).animationDuration))).toBeLessThan(.01);
});
