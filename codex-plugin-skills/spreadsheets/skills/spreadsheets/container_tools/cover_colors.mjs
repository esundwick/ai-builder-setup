// Shared colors for new, unbranded workbooks. Style names are lowercase motif IDs.
function theme(name, primary, secondaryName, secondary, title = primary) {
  return Object.freeze({name, primary, secondaryName, secondary, title});
}

export const workbookThemes = Object.freeze({
  wave:      theme('Dark Stone Blue', '#233B50', 'Light Stone Blue', '#336B87'),
  claw:      theme('Spruce',        '#445E59', 'Camel',        '#9C7956'),
  grid:      theme('Midnight Navy', '#01305C', 'Cornflower',   '#677AB5'),
  sharkskin: theme('Graphite',      '#5C5855', 'Steel Blue',   '#557F97'),
  pinstripe: theme('Indigo',        '#677AB5', 'Burnt Sienna', '#A05C43', '#596A9D'),
  birdseye:  theme('Espresso',      '#523331', 'Sage',         '#768966'),
  contour:   theme('Cocoa',         '#6B594E', 'Lake Blue',    '#377E96'),
  fold:      theme('Dark Olive',    '#546243', 'Ochre',        '#A5793F'),
  halftone:  theme('Burgundy',      '#613541', 'Dusty Rose',   '#AA7884'),
  strata:    theme('Copper',        '#9D5C2E', 'Slate Blue',   '#526B7D'),
});

const themes = Object.values(workbookThemes);
export const coverColors = Object.freeze(Object.fromEntries(themes.map(t => [t.name, t.primary])));
const namedColors = new Map([['stone blue', workbookThemes.wave.secondary]]);
for (const t of themes) {
  namedColors.set(t.name.toLowerCase(), t.primary);
  namedColors.set(t.secondaryName.toLowerCase(), t.secondary);
}

export function resolveCoverAccent(accent, style = 'wave') {
  if (accent === undefined) {
    const motif = typeof style === 'string' ? style.trim().toLowerCase() : 'wave';
    return (Object.hasOwn(workbookThemes, motif) ? workbookThemes[motif] : workbookThemes.wave).primary;
  }
  if (typeof accent === 'string') {
    const value = accent.trim();
    if (/^#[0-9a-f]{6}$/i.test(value)) return value;
    const named = namedColors.get(value.toLowerCase());
    if (named) return named;
  }
  throw new TypeError('Supply a six-digit hex accent or a named workbook color.');
}
