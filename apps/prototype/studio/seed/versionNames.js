const pictureNames = {
  harbor: [
    "Wide harbor, Wren on the pier",
    "Low on the water, the ferry in front",
    "Lighthouse and sun, Wren small",
  ],
  tower: [
    "Odo at the tower door",
    "The tower from below, Odo waving",
    "Odo close, the tower behind",
  ],
  bell: [
    "The crack in lantern light",
    "The bell on the boathouse floor",
    "Close on the crack",
  ],
  deck: [
    "Wren at the wheel",
    "The deck from the bow",
    "Wren casts the rope off",
  ],
  fog: [
    "The fog wall ahead",
    "The ferry small against the fog",
    "Fog over the bow",
  ],
  drift: [
    "Pell's boat in the mist",
    "Pell waves from his boat",
    "A rope between two boats",
  ],
  stair: [
    "The iced stair from below",
    "Wren and Pell climbing",
    "Snow on the top steps",
  ],
  loft: [
    "Wren pulls the bell rope",
    "The ninth bell swings",
    "The bell loft at night",
  ],
};

export function versionName(options) {
  const { shot, kind, variant } = options;
  const picture = pictureNames[shot.art]?.[variant] ?? shot.title;
  return kind === "picture"
    ? picture
    : `${picture}, ${shot.presets.camera.toLowerCase()}`;
}

const fixes = {
  "Wrong face": "new face",
  "Wrong clothes": "new clothes",
  "Bad hands": "fixed hands",
  "Wrong place": "new place",
  "Bad framing": "reframed",
  "Style changed": "back in style",
  "Looks AI-made": "more natural",
};

export const markTags = Object.keys(fixes);

export function remadeName(asset) {
  const [tag] = asset.tags;
  return `${asset.name}, ${tag === undefined ? "remade" : fixes[tag]}`;
}
