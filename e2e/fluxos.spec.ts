import { test, expect } from '@playwright/test'
import fs from 'node:fs'

const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
declare const window: { axe: { run(o: unknown): Promise<{ violations: { id: string }[] }> }; innerWidth: number }

test('apresentação é pública e leva ao Jardim sem conta', async ({ page }) => {
  await page.goto('#/sobre'); await expect(page.getByRole('heading', { name: 'Yoga, no seu tempo.' })).toBeVisible()
  await page.getByRole('link', { name: 'Explorar sem conta' }).click(); await expect(page.getByRole('heading', { name: 'Jardim de ásanas' })).toBeVisible()
})
test('Jardim: 164 posturas, busca ignora diacríticos e abre a ficha', async ({ page }) => {
  await page.goto('#/jardim'); await expect(page.getByText('de 164 posturas')).toBeVisible()
  await page.getByLabel(/Buscar por nome/).fill('triangulo'); await expect(page.getByRole('link', { name: /Trikonasana/ }).first()).toBeVisible()
  await page.getByRole('link', { name: /Trikonasana/ }).first().click(); await expect(page.getByRole('tab', { name: 'Cuidados' })).toBeVisible()
})
test('ficha traz execução, adaptações e cuidados da pesquisa', async ({ page }) => {
  await page.goto('#/jardim/tadasana'); await page.getByRole('tab', { name: 'Execução' }).click(); await expect(page.getByText(/Ficar de pé com base confortável/)).toBeVisible()
  await page.getByRole('tab', { name: 'Adaptações' }).click(); await expect(page.getByText(/Evitar travar joelhos/)).toBeVisible()
  await page.getByRole('tab', { name: 'Cuidados' }).click(); await expect(page.getByText(/Adapte a prática ao seu corpo/)).toBeVisible()
  await page.getByRole('tab', { name: 'Simbolismo' }).click(); await expect(page.getByText(/Leitura simbólica e contemplativa/)).toBeVisible()
})
test('versão apoiada aparece dentro da postura-base', async ({ page }) => {
  await page.goto('#/jardim/savasana'); await page.getByRole('tab', { name: 'Adaptações' }).click(); await expect(page.getByRole('heading', { name: 'Savasana com apoio' })).toBeVisible()
})
test('posturas avançadas mostram aviso de estudo', async ({ page }) => {
  await page.goto('#/jardim/sirsasana'); await expect(page.getByRole('note')).toContainText('orientação qualificada')
})
test('check-in e sugestão com motivo, trocável com um toque', async ({ page }) => {
  await page.goto('#/hoje'); await expect(page.getByText(/Ainda não conheço seu ritmo/)).toBeVisible()
  await page.getByRole('radio', { name: /Energia 1 de 5/ }).click(); await page.getByRole('button', { name: 'Registrar' }).click(); await expect(page.getByText(/Registrado/)).toBeVisible()
  await expect(page.getByText(/pouca energia/)).toBeVisible()
  const antes = await page.locator('ol').first().innerText(); await page.getByRole('button', { name: 'Trocar' }).click()
  await expect.poll(async () => page.locator('ol').first().innerText()).not.toBe(antes)
})
test('nenhuma tela usa linguagem de cobrança', async ({ page }) => {
  for (const r of ['hoje', 'jornada', 'estudio']) { await page.goto(`#/${r}`); await expect(page.locator('body')).not.toContainText(/streak|dias seguidos|você falhou|meta perdida/i) }
})
test('sem rolagem lateral e sem violações axe nas telas principais', async ({ page }) => {
  for (const r of ['sobre', 'hoje', 'jardim', 'jardim/tadasana', 'respirar', 'conhecimento', 'estudio', 'jornada', 'perfil']) {
    await page.goto(`#/${r}`); await page.waitForTimeout(500)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `overflow em ${r}`).toBe(true)
    await page.evaluate(axe); const v = await page.evaluate(async () => (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag22aa'] })).violations.map((x) => x.id))
    expect(v, `axe em ${r}`).toEqual([])
  }
})
test('técnicas vigorosas ficam ocultas até confirmar o aviso', async ({ page }) => {
  await page.goto('#/respirar'); await expect(page.getByRole('button', { name: /Kapalabhati/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Mostrar técnicas vigorosas/ }).click(); await page.getByRole('button', { name: 'Entendi, mostrar' }).click(); await expect(page.getByRole('button', { name: /Kapalabhati/ })).toBeVisible()
})
test('exportar → apagar → importar restaura o progresso', async ({ page }) => {
  await page.goto('#/estudio'); await page.getByLabel('Título').fill('Prática de teste')
  await page.getByLabel('Buscar postura').fill('tadasana'); await page.getByRole('button', { name: /Tadasana/ }).first().click(); await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await page.getByRole('tab', { name: 'Histórico' }).click(); await expect(page.getByText('Prática de teste')).toBeVisible()
  await page.goto('#/perfil'); const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exportar tudo/ }).click()]); const caminho = await dl.path()
  page.once('dialog', (d) => d.accept()); await page.getByRole('button', { name: 'Apagar dados deste aparelho' }).click()
  await page.goto('#/estudio'); await page.getByRole('tab', { name: 'Histórico' }).click(); await expect(page.getByText('Prática de teste')).toHaveCount(0)
  await page.goto('#/perfil'); await page.getByLabel('Arquivo de backup').setInputFiles(caminho!); await expect(page.getByText(/Este arquivo tem 1 sessões/)).toBeVisible()
  await page.getByRole('button', { name: 'Importar', exact: true }).click()
  await page.goto('#/estudio'); await page.getByRole('tab', { name: 'Histórico' }).click(); await expect(page.getByText('Prática de teste')).toBeVisible()
})
test('arquivo corrompido é recusado com mensagem clara', async ({ page }) => {
  await page.goto('#/perfil'); await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{ quebrado') })
  await expect(page.getByRole('alert')).toContainText('corrompido')
})
