// A picture of every model on its own, from the model lab: each item, a guest with each condition, each role of
// staff, each kind of visitor, how people look as they feel (a waiting guest's patience, a face, staff with nothing to
// do, a guest on a really bad trip), a crowd, a room's doorway and sign, and the scenery, puddles of kombucha, flood
// water and accidents among it. A change to a shared part shows up in every model that uses it.
import { expect, type Page, test } from '@playwright/test';

import { CENTERS, CONDITIONS, ITEMS, ROLE_ORDER } from '../../src/core/data';

/** The faces people make, other than at ease, and eyes shut, each seen close up. */
const FACES = ['delighted', 'unhappy', 'wince', 'scared', 'shut'].map((face) => `face:${face}`);

/** Every model the lab shows, by its id there. */
const IDS = [
  ...Object.keys(ITEMS).map((type) => `item:${type}`),
  // a painting of each center's view, the sandbox's being the painting's own
  ...Object.keys(CENTERS)
    .filter((c) => c !== 'sandbox')
    .map((c) => `item:landscape_painting:${c}`),
  // each kind of potted plant, the bush being the plant's own
  ...[1, 2, 3].map((look) => `item:plant:${look}`),
  // each machine playing its gag, with a guest inside it if it takes one
  ...Object.entries(ITEMS).flatMap(([type, def]) => (def.machine ? [`machine:${type}`] : [])),
  ...CONDITIONS.map((c) => `guest:${c.id}`),
  ...ROLE_ORDER.map((role) => `staff:${role}`),
  'staff:amanda',
  // a crowd of every guest's top among one of each role of staff, none of them dressed alike
  'crowd',
  ...[
    'long',
    'bob',
    'ponytail',
    'curls',
    'short',
    'bald',
    'moustache',
    'beard',
    'quiff',
    'topknot',
    'slight',
    'stocky',
    'glasses-round',
    'glasses-square',
    'shoes',
  ].map((look) => `staff:look-${look}`),
  'visitor:vip',
  'visitor:inspector',
  'visitor:firefighter',
  // someone sitting at each kind of seat, once for each who sits there
  ...Object.entries(ITEMS).flatMap(([type, def]) =>
    def.access.flatMap((a, i, all) =>
      a.pose === 'sit' && all.findIndex((b) => b.pose === 'sit' && b.role === a.role) === i
        ? [`seated:${type}:${a.role}`]
        : [],
    ),
  ),
  // a waiting guest's patience running out, standing and on a bench; a face, seen close up; staff passing the time
  ...['restless', 'impatient', 'fed-up'].flatMap((mood) => [`mood:${mood}`, `mood:${mood}-seated`]),
  ...FACES,
  ...['stretch', 'look', 'watch'].map((act) => `idle:${act}`),
  // a guest on a really bad trip, running round with nothing on, a woman and a man, and one healed, their symptom going
  // in a puff
  'mood:runaway',
  'mood:runaway-man',
  // a Caretaker mopping up a flooded restroom
  'mood:mopping',
  'mood:cured',
  // what people do at an item, a receptionist and a guest at a reception desk among them
  ...['checkin', 'drink', 'eat', 'play', 'shop', 'litter', 'water', 'repair', 'hose'].map((act) => `act:${act}`),
  // a guest lying on everything that is not a machine: face down on the tables, on their back elsewhere
  ...Object.entries(ITEMS).flatMap(([type, def]) =>
    !def.machine && def.access.some((a) => a.pose === 'lie') ? [`lying:${type}`] : [],
  ),
  // a guest climbing onto a table, face down and on their back, partway up, and back off it, partway down
  'climb:massage_table',
  'climb:reiki_table',
  'climb-off:massage_table',
  'climb-off:reiki_table',
  // a guest walking round corners
  'walk:guest',
  // how people walk as they feel
  'walk:states',
  'room:door',
  'scenery:puddles',
  // a poop and a puddle of pee, as a guest leaves them who could not find a toilet in time
  'scenery:accidents',
  'scenery:trees',
  'scenery:pines',
  'scenery:orchard',
  'scenery:beach',
  'scenery:downtown',
  'scenery:storefront',
  'scenery:for-sale',
  'scenery:site',
  'scenery:fire-truck',
];

// a small window keeps the pictures small; the stage is what is left beside the list of models
test.use({ viewport: { width: 900, height: 600 } });

/** Open the lab on one model, held still, with only the stage in view (a face close up, anything else whole), and any of its settings given. */
async function openLab(page: Page, id: string, settings = '') {
  await page.goto(
    `/lab.html?model=${encodeURIComponent(id)}&still${FACES.includes(id) ? '&view=head' : ''}${settings}`,
  );
  await page.addStyleTag({ content: '.caption, .lab-panel { display: none !important; }' });
  await page.waitForFunction(() => window.lab?.ready);
}

test('the lab shows every model, and nothing more', async ({ page }) => {
  await openLab(page, 'item:bench');
  const ids = await page.evaluate(() => window.lab?.ids ?? []);
  expect([...ids].sort()).toEqual([...IDS].sort());
});

test.describe('every model', () => {
  for (const id of IDS) {
    test(id, async ({ page }) => {
      // twenty people drawn in full, with no batches as the game has, are slow to settle in software rendering
      const crowd = id === 'crowd';
      if (crowd) test.slow();
      await openLab(page, id);
      await expect(page.locator('canvas.stage')).toHaveScreenshot(['models', `${id.replaceAll(':', '-')}.png`], {
        ...(crowd ? { timeout: 90_000 } : {}),
      });
    });
  }
});

/**
 * Items showing what they are doing, as the scene shows it with no overlay open: a machine wearing out, one that has
 * broken, a mat growing grimy, an arcade a guest is playing, a radiator heating, a generator carrying the center, and a
 * kiln on fire and burnt out. Each is held at the same moment.
 */
const STATES = [
  ['item:snack_machine', 'worn', '&wear=85'],
  ['item:arcade_machine', 'broken', '&wear=100'],
  ['item:sound_mat', 'dirty', '&dirt=65'],
  ['item:arcade_machine', 'played', '&inUse=1'],
  ['item:radiator', 'heating', '&heating=1'],
  ['item:generator', 'running', '&chugging=1'],
  ['item:stone_kiln', 'burning', '&fire=burning'],
  ['item:stone_kiln', 'burnt', '&fire=burnt'],
] as const;

/** Each machine upgraded as far as it goes, with its plate of stars, as the scene shows one a Mechanic has upgraded. */
const UPGRADED = Object.entries(ITEMS).flatMap(([type, def]) => (def.machine && def.upgrade ? [`item:${type}`] : []));

test.describe('machines upgraded', () => {
  for (const id of UPGRADED) {
    test(`${id}, upgraded`, async ({ page }) => {
      await openLab(page, id, '&level=3');
      await expect(page.locator('canvas.stage')).toHaveScreenshot([
        'models',
        `${id.replaceAll(':', '-')}-upgraded.png`,
      ]);
    });
  }
});

test.describe('items showing their state', () => {
  for (const [id, state, settings] of STATES) {
    test(`${id}, ${state}`, async ({ page }) => {
      await openLab(page, id, settings);
      await expect(page.locator('canvas.stage')).toHaveScreenshot([
        'models',
        `${id.replaceAll(':', '-')}-${state}.png`,
      ]);
    });
  }
});

/**
 * A room's doorway and sign with its lamp in each state, and in a wall cut low, where the sign stands on a post beside
 * the door. Each is held at the same moment, so a pulsing lamp is caught at the same brightness every time.
 */
const SIGNS = [
  ['idle', '&lamp=idle'],
  ['broken', '&lamp=broken'],
  ['unfinished', '&lamp=unfinished'],
  ['low', '&low=1'],
] as const;

test('a guest calmed down after a really bad trip, dressed again', async ({ page }) => {
  await openLab(page, 'mood:runaway', '&calmed=1');
  await expect(page.locator('canvas.stage')).toHaveScreenshot(['models', 'mood-runaway-calmed.png']);
});

test('a poop left uncleaned a while, with flies round it', async ({ page }) => {
  await openLab(page, 'scenery:accidents', '&flies=1');
  await expect(page.locator('canvas.stage')).toHaveScreenshot(['models', 'scenery-accidents-flies.png']);
});

test.describe("a room's sign showing how the room is doing", () => {
  for (const [state, settings] of SIGNS) {
    test(`room:door, ${state}`, async ({ page }) => {
      await openLab(page, 'room:door', settings);
      await expect(page.locator('canvas.stage')).toHaveScreenshot(['models', `room-door-${state}.png`]);
    });
  }
});
