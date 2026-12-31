const AUTOSAVE_KEY = 'the-public-city:save:v1';
const { state } = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) ?? '{}');

// Someone who picked a later Era from the title screen has no 1682 city to carry on.
if (state?.eraId && state.eraId !== 'era1' && state.turn === 0) {
  document.querySelector('#title').textContent = 'That Era is in the full game';
  document.querySelector('#story').textContent = 'The demo covers the first 112 years, from 1682 to 1794.';
}

document.querySelector('#again').addEventListener('click', () => {
  localStorage.removeItem(AUTOSAVE_KEY);
  location.href = '/';
});
document.querySelector('#quit').addEventListener('click', () => window.publicCityDesktop.quit());
