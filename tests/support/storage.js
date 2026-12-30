const STORAGE_KEY = 'rateio_facil_state_v1';
const TUTORIAL_KEY = 'rateio_facil_tutorial_done_v1';

async function skipTutorial(page) {
  await page.addInitScript(key => localStorage.setItem(key, '1'), TUTORIAL_KEY);
}

async function seedRawState(page, raw) {
  await page.addInitScript(({ key, tutorial, raw }) => {
    localStorage.setItem(tutorial, '1');
    localStorage.setItem(key, raw);
  }, { key: STORAGE_KEY, tutorial: TUTORIAL_KEY, raw });
}

const readRawState = page => page.evaluate(key => localStorage.getItem(key), STORAGE_KEY);
const readState = async page => JSON.parse(await readRawState(page));

async function probeWriteError(page) {
  return page.evaluate(key => {
    try {
      localStorage.setItem(key, 'probe');
      return 'unexpected success';
    } catch (error) {
      return error.name;
    }
  }, STORAGE_KEY);
}

module.exports = { STORAGE_KEY, skipTutorial, seedRawState, readRawState, readState, probeWriteError };
