import {test,expect} from '@playwright/test';

test('documentation navigation, search, dark-only theme, code and reduced motion',async({page,context})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'light'});
  await page.addInitScript(()=>localStorage.setItem('chromadrop.theme',JSON.stringify('light')));
  await page.goto('/');
  const motion=await page.locator('.welcome-content').evaluate(el=>parseFloat(getComputedStyle(el).animationDuration));
  expect(motion).toBeLessThan(.01);
  await page.getByRole('link',{name:'Documentación',exact:true}).click();
  await expect(page).toHaveURL(/\/docs\/$/);
  await expect(page).toHaveTitle('Documentación — ChromaDrop');
  await expect(page.getByRole('heading',{name:'Documentación',exact:true})).toBeVisible();
  const search=page.getByRole('searchbox',{name:'Buscar en la documentación'});
  await search.fill('gotero');
  await expect(page.locator('.doc-results')).toBeVisible();
  await page.locator('.doc-results').getByRole('button',{name:/^Gotero y lupa/}).click();
  await expect(page).toHaveURL(/#gotero$/);
  await expect(page.locator('#gotero')).toBeInViewport();
  await search.fill('imposible-xyz-123');
  await expect(page.getByText('No se encontraron coincidencias.')).toBeVisible();
  await page.getByRole('button',{name:'Limpiar búsqueda'}).click();
  const html=page.locator('html');
  await expect(html).toHaveAttribute('data-theme','dark');
  expect(await html.evaluate(el=>getComputedStyle(el).colorScheme)).toBe('dark');
  await expect(page.locator('.theme-btn')).toHaveCount(0);
  if(await page.getByRole('button',{name:'Menú de documentación'}).isVisible()){
    await page.getByRole('button',{name:'Menú de documentación'}).click();
    await expect(page.locator('#doc-mobile-nav')).toBeVisible();
    await page.locator('#doc-mobile-nav').getByRole('link',{name:'Requisitos e instalación',exact:true}).click();
    await expect(page.locator('#doc-mobile-nav')).toBeHidden();
  } else {
    await page.locator('.doc-sidebar').getByRole('link',{name:'Requisitos e instalación',exact:true}).click();
  }
  await expect(page).toHaveURL(/#instalacion$/);
  await expect(page.locator('#instalacion pre')).toContainText('npm run dev');
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.locator('#instalacion').getByRole('button',{name:'Copiar código Bash'}).click();
  await expect(page.locator('#instalacion .doc-copy')).toHaveText('Copiado');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('npm run dev');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.locator('.doc-header').getByRole('link',{name:'Volver a ChromaDrop',exact:true}).click();
  await expect(page.locator('#welcome-title')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme)).toBe('dark');
  await expect(page.locator('.theme-btn')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('capture real basic and expert views for the manual',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Desktop documentation screenshots');
  await page.setViewportSize({width:1200,height:760});
  await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});
  await page.goto('/');
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=640;c.height=400;
    const ctx=c.getContext('2d')!;
    const colors=['#243C36','#426D62','#7EA698','#C6D9A5','#F0DFB4','#D99F80','#B56E64','#78596A','#879DB2','#D5C9E0','#E4E8DE','#384D62'];
    colors.forEach((color,i)=>{ctx.fillStyle=color;ctx.fillRect(i%4*160,Math.floor(i/4)*134,160,134);});
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('input[type=file]').setInputFiles({name:'paleta-ejemplo.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.getByRole('button',{name:/Modo básico/}).click();
  await expect(page.locator('.basic-color')).toHaveCount(12);
  await page.screenshot({path:'dist/docs/screenshots/basic.png',animations:'disabled'});
  await page.getByRole('button',{name:'Cambiar a modo experto'}).click();
  await expect(page.locator('.workspace')).toBeVisible();
  await expect(page.locator('.palette-panel .section-heading')).toContainText('12 únicos');
  await expect(page.locator('.source-canvas')).toBeVisible();
  await page.screenshot({path:'dist/docs/screenshots/expert.png',animations:'disabled'});
});

test('continuous manual reveals chapters once and synchronizes its single index',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Desktop sticky index');
  await page.setViewportSize({width:1200,height:760});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/docs/');
  await expect(page.locator('.doc-sidebar')).toBeVisible();
  await expect(page.locator('.doc-index')).toHaveCount(0);
  const sections=page.locator('.doc-section');
  expect(await sections.count()).toBeGreaterThan(5);
  const target=page.locator('#instalacion');
  await expect(target.locator('h2')).not.toHaveClass(/doc-revealed/);
  await target.evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await expect(target.locator('h2')).toHaveClass(/doc-revealed/);
  await expect(page.locator('.doc-sidebar a[href="#instalacion"]')).toHaveAttribute('aria-current','location');
  await expect.poll(()=>page.locator('.doc-sidebar progress').evaluate(el=>(el as HTMLProgressElement).value)).toBeGreaterThan(0);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect(target.locator('h2')).toHaveClass(/doc-revealed/);
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await target.locator('h2').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
