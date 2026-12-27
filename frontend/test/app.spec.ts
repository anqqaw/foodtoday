import { test, expect, type Page } from '@playwright/test';

// These run against a mocked API, so they need neither a login nor a database.
const dinners = [
  { id: 1, title: 'Lihapullat', preparationTime: 15, totalTime: 45, serves: 4, images: null, description: null,
    ingredients: [{ qty: 800, unit: 'g', name: 'jauhelihaa' }, { name: 'suolaa' }], steps: ['Pyörittele', 'Paista'] },
  { id: 2, title: 'Karjalanpaisti', preparationTime: 30, totalTime: 180, serves: 4, images: null, description: null,
    ingredients: [], steps: [] },
];

const mockApi = async (page: Page) => {
  let bookmarks: number[] = [];
  let items = [
    { id: 1, title: 'Maitoa', completed: false },
    { id: 2, title: 'Leipää', completed: true },
  ];
  const requests: string[] = [];

  await page.addInitScript(() => localStorage.setItem('googleAuthToken', 'test-token'));
  await page.route(/\/api\//, async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    const path = url.pathname.replace('/api', '');
    requests.push(`${method} ${path}${url.search}`);
    const json = (body: unknown) =>
      route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } });

    if (path === '/dinners') {
      const max = Number(url.searchParams.get('maxPrepTime')) || Infinity;
      const query = (url.searchParams.get('query') ?? '').toLowerCase();
      return json({ dinners: dinners.filter((d) => d.preparationTime <= max && d.title.toLowerCase().includes(query)) });
    }
    if (path === '/dinners/random') {
      const seen = (url.searchParams.get('exclude') ?? '').split(',');
      return json({ dinner: dinners.find((d) => !seen.includes(String(d.id))) ?? dinners[0] });
    }
    if (path.endsWith('/addtoshoppinglist')) return json({ added: 2 });
    if (path.startsWith('/dinners/')) return json(dinners.find((d) => path === `/dinners/${d.id}`));
    if (path.startsWith('/users/bookmarks')) {
      const id = Number(path.split('/')[3]);
      if (method === 'PUT') bookmarks = [...bookmarks, id];
      if (method === 'DELETE') bookmarks = bookmarks.filter((b) => b !== id);
      return json({ dinnerIds: bookmarks });
    }
    if (path === '/users/clearshoppinglist') {
      items = url.searchParams.get('completed') ? items.filter((i) => !i.completed) : [];
    }
    if (path === '/users/createShoppingListItem') {
      const item = { id: 100 + items.length, title: url.searchParams.get('title')!, completed: false };
      items = [...items, item];
      return json(item);
    }
    if (path.endsWith('/toggle')) {
      items = items.map((i) => (path.includes(`/${i.id}/`) ? { ...i, completed: !i.completed } : i));
    }
    if (path === '/users/settings') return json({ settings: { darkMode: false } });
    return json({ shoppingList: items });
  });
  return requests;
};

test('the circle opens suggestions that scroll down and keep their place', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'FoodToday' }).click();
  await expect(page).toHaveURL(/\/today$/);
  const first = page.getByRole('region', { name: 'Lihapullat' }).first();
  const second = page.getByRole('region', { name: 'Karjalanpaisti' }).first();
  await expect(first).toBeInViewport({ ratio: 0.9 });

  await page.mouse.move(640, 200);
  await page.mouse.wheel(0, 600);
  await expect(second).toBeInViewport({ ratio: 0.9 });
  await expect(first).not.toBeInViewport({ ratio: 0.1 });

  await second.getByRole('link', { name: 'Tehdään tämä' }).click();
  await expect(page).toHaveURL(/\/dinner\/2$/);
  await page.getByRole('button', { name: 'Takaisin' }).click();
  await expect(second).toBeInViewport({ ratio: 0.9 });
});

test('recipes can be searched, filtered and saved as favourites', async ({ page }) => {
  await mockApi(page);
  await page.goto('/dinners');
  const recipes = page.getByRole('main').getByRole('listitem');
  await expect(recipes).toHaveCount(2);

  await page.getByRole('button', { name: 'Valmistelu enintään 15 min' }).click();
  await expect(recipes).toHaveCount(1);
  await page.getByRole('button', { name: 'Valmistelu enintään 15 min' }).click();

  await page.getByRole('searchbox').fill('karjalan');
  await expect(recipes).toHaveText([/Karjalanpaisti/]);
  await recipes.getByRole('button', { name: 'Suosikki' }).click();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Suosikit' }).click();
  await expect(recipes).toHaveCount(1);
  await expect(recipes).toContainText('Karjalanpaisti');
});

test('ingredients scale with servings and go to the shopping list', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/dinner/1');
  await expect(page.getByText('800 g')).toBeVisible();

  await page.getByRole('button', { name: 'Enemmän annoksia' }).click();
  await page.getByRole('button', { name: 'Enemmän annoksia' }).click();
  await expect(page.getByText(/1\s200 g/)).toBeVisible();

  await page.getByRole('button', { name: 'Lisää ostoslistalle' }).click();
  await expect(page.getByText('Lisätty 2 tuotetta')).toBeVisible();
  expect(requests).toContain('GET /dinners/1/addtoshoppinglist?serves=6');
});

test('shopping list items can be added, ticked off and cleared', async ({ page }) => {
  await mockApi(page);
  await page.goto('/shoppinglist');

  await page.getByRole('textbox', { name: 'Uusi tuote' }).fill('Juustoa');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Juustoa')).toBeVisible();

  await page.getByText('Maitoa').click();
  await expect(page.getByRole('heading', { name: 'Otettu (2)' })).toBeVisible();

  await page.getByRole('button', { name: 'Poista otetut' }).click();
  await expect(page.getByText('Maitoa')).toBeHidden();
  await expect(page.getByText('Juustoa')).toBeVisible();

  await page.getByRole('button', { name: 'Tyhjennä lista' }).click();
  await page.getByRole('button', { name: 'Poista kaikki' }).click();
  await expect(page.getByText('Lista on tyhjä')).toBeVisible();
});

test('shopping list items can be swiped left to tick off and right to delete', async ({ page }) => {
  await mockApi(page);
  await page.goto('/shoppinglist');

  const swipe = async (title: string, distance: number) => {
    const box = (await page.getByText(title).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + distance, y, { steps: 8 });
    await page.mouse.up();
  };

  // Too short a swipe does nothing
  await swipe('Maitoa', -40);
  await expect(page.getByRole('heading', { name: 'Otettu (1)' })).toBeVisible();

  await swipe('Maitoa', -120);
  await expect(page.getByRole('heading', { name: 'Otettu (2)' })).toBeVisible();

  await swipe('Maitoa', 120);
  await expect(page.getByText('Maitoa')).toBeHidden();
  await expect(page.getByText('Leipää')).toBeVisible();
});

test('visitors without a token are sent to the login page', async ({ page }) => {
  await page.goto('/shoppinglist');
  await expect(page).toHaveURL(/\/login$/);
});
