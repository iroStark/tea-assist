import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
async function login(page: any) {
  await page.goto('/entrar');
  await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
  await page.waitForURL('**/inicio');
}
async function choose(page: any, label: string, text: string) {
  const input = page.getByRole('combobox', { name: label });
  await input.fill(text);
  await page.getByRole('option').filter({ hasText: text }).first().click();
}
test('Percurso completo criança → avaliação → revisão → PDF', async ({ page }) => {
  await login(page);
  await page.goto('/criancas/nova');
  const name = `Verificação automática ${Date.now()}`;
  await page.getByLabel('Nome completo').fill(name);
  await page.getByLabel('Data de nascimento').fill('2019-06-12');
  await page.getByRole('textbox', { name: 'Representante legal' }).fill('Representante fictício');
  await page
    .getByLabel('Relação e evidência da autorização')
    .fill('Consentimento fictício para teste automatizado');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Guardar criança' }).click();
  await page.waitForURL(/\/criancas\/[a-f0-9-]+$/);
  await page.getByRole('button', { name: 'Nova avaliação', exact: true }).click();
  await page.waitForURL('**/preencher');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  for (let domain = 0; domain < 2; domain++) {
    await expect(page.locator('fieldset.frequency')).toHaveCount(domain === 0 ? 3 : 4);
    for (const group of await page.locator('fieldset.frequency').all())
      await group.locator('label').nth(2).click();
    await page.getByRole('button', { name: 'Continuar', exact: true }).click();
    if (domain === 0) await expect(page.getByRole('heading', { name: /B ·/ })).toBeVisible();
  }
  await choose(
    page,
    'Existem relatos destes sinais nos primeiros anos de desenvolvimento?',
    'Sim, existem relatos',
  );
  await choose(page, 'Qual é a fonte da informação sobre o desenvolvimento?', 'Relato do cuidador');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.locator('fieldset.frequency')).toHaveCount(2);
  for (const group of await page.locator('fieldset.frequency').all())
    await group.locator('label').nth(1).click();
  await choose(
    page,
    'Que apoio é actualmente necessário nas actividades do quotidiano?',
    'Apoio ocasional',
  );
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page
    .getByLabel('Observações do cuidador ou educador')
    .fill('Observação inteiramente fictícia para verificar a gravação.');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar exemplo' }).click();
  await page.waitForURL('**/resultado');
  await expect(page.getByText('Resultado de demonstração.', { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole('button', { name: 'Revisão profissional', exact: true }).click();
  await choose(page, 'Concorda com a classificação?', 'Concordo');
  await page
    .getByLabel('Observação profissional')
    .fill('Revisão fictícia do fluxo de demonstração.');
  await page.getByRole('button', { name: 'Registar revisão' }).click();
  await expect(page.getByText('Revisão profissional registada.')).toBeVisible();
  await page.getByRole('button', { name: 'Preparar relatório' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Gerar relatório PDF' }).click();
  await expect(
    page
      .locator('tr')
      .filter({ hasText: name })
      .getByRole('button', { name: 'Descarregar PDF' })
      .first(),
  ).toBeVisible({
    timeout: 20000,
  });
  const download = page.waitForEvent('download');
  await page
    .locator('tr')
    .filter({ hasText: name })
    .getByRole('button', { name: 'Descarregar PDF' })
    .first()
    .click();
  const file = await download;
  await file.saveAs('.var/qa/relatorio-exemplo.pdf');
  expect(file.suggestedFilename()).toMatch(/TEA-ASSIST.*\.pdf$/);
});
test('Layouts de telefone/tablet, teclado e acessibilidade do painel', async ({ page }) => {
  await login(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Olá, Dra. Ana.' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    ).toBeFalsy();
    if (width < 1200)
      await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeVisible();
  }
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    accessibility.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
  ).toEqual([]);
  await page.goto('/criancas');
  const combo = page.getByRole('combobox', { name: 'Faixa etária' });
  await combo.fill('7');
  await combo.press('Enter');
  await expect(combo).toHaveValue('7–8 anos');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'As minhas crianças' })).toBeVisible();
});

test('Rascunho retoma respostas e apresenta formulário móvel acessível', async ({ page }) => {
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/avaliacoes/nova');
  await choose(page, 'Criança', 'Mateus');
  await page.getByRole('button', { name: 'Iniciar avaliação' }).click();
  await page.waitForURL('**/preencher');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.locator('fieldset.frequency')).toHaveCount(3);
  const persisted = page.waitForResponse(
    (r) =>
      r.url().includes('/api/v1/avaliacoes/') &&
      r.request().method() === 'PATCH' &&
      r.status() === 200,
  );
  await page.locator('fieldset.frequency').first().locator('label').nth(3).click();
  await persisted;
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.locator('fieldset.frequency').first().getByRole('radio').nth(3)).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBeFalsy();
  await page.screenshot({ path: '.var/qa/avaliacao-mobile.png', fullPage: true });
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  );
});

test('Cuidador tem âmbito próprio e administração trata feedback', async ({ page }) => {
  await page.goto('/entrar');
  await choose(page, 'Explorar como', 'Cuidador');
  await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
  await page.waitForURL('**/inicio');
  await page.goto('/criancas');
  await expect(page.getByText('1 registos', { exact: true })).toBeVisible();
  await page.goto('/administracao');
  await page.waitForURL('**/inicio');
  await page.goto('/ajuda');
  const message = `Feedback fictício de verificação ${Date.now()}`;
  await page.getByLabel('Mensagem', { exact: false }).fill(message);
  const saved = page.waitForResponse(
    (r) => r.url().endsWith('/feedback') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Registar mensagem' }).click();
  expect((await saved).status()).toBe(201);
  await page.context().clearCookies();
  await page.goto('/entrar');
  await choose(page, 'Explorar como', 'Administrador');
  await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
  await page.waitForURL('**/inicio');
  await page.goto('/criancas');
  await expect(page.getByText('0 registos', { exact: true })).toBeVisible();
  await page.goto('/administracao');
  await expect(page.getByRole('heading', { name: 'Administração', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Feedback', exact: true }).click();
  const row = page.locator('tr').filter({ hasText: message });
  await expect(row).toBeVisible();
  await row.getByRole('combobox').fill('concluido');
  await row.getByRole('option', { name: 'concluido', exact: true }).click();
  await expect(row.getByRole('combobox')).toHaveValue('concluido');
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBeFalsy();
  await page.screenshot({ path: '.var/qa/administracao-tablet.png', fullPage: true });
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  );
});

test('Funções de email ocultas e apreciação clínica protegida', async ({ page }) => {
  await page.goto('/entrar');
  await expect(page.getByRole('link', { name: 'Recuperar acesso', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Criar uma conta', exact: true })).toHaveCount(0);
  await page.goto('/recuperar-acesso');
  await expect(
    page.getByRole('heading', { name: 'Função temporariamente desactivada' }),
  ).toBeVisible();
  await page.goto('/entrar');
  await choose(page, 'Explorar como', 'Cuidador');
  await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
  await page.waitForURL('**/inicio');
  await page.goto('/avaliacoes/nova');
  await choose(page, 'Criança', 'Mateus');
  await page.getByRole('button', { name: 'Iniciar avaliação' }).click();
  await page.waitForURL('**/preencher');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.locator('fieldset.frequency')).toHaveCount(3);
  await expect(page.getByRole('combobox', { name: /Apreciação profissional/ })).toHaveCount(0);
  const id = page.url().split('/').at(-2);
  const login = await page.request.post('/api/v1/auth/demo', { data: { perfil: 'cuidador' } });
  const token = (await login.json()).data.token;
  const forged = await page.request.patch(`/api/v1/avaliacoes/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { respostas: { clin_A1: 'sim' }, observacoes: '', revisao: 0 },
  });
  expect(forged.status()).toBe(403);
});
