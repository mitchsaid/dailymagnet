/* Daily Magnet word bank.
 * Each group says how many words a pack draws from it, which sizes those
 * words come in, and which colours they tend to be printed in.
 * Sizes: xl (headline), l, m, s.  Styles: "" (white), shock (red), hi (yellow), inv (black).
 */
window.WORD_GROUPS = [
  {
    name: "interjections",
    pick: 4,
    sizes: { xl: 5, l: 5 },
    styles: { shock: 45, hi: 35, "": 20 },
    words: ["Haibo!", "Yoh!", "Eish!", "Shame!", "Hayi!", "Aowa!", "Jislaaik!", "Sies!",
            "Ayeye!", "Halala!", "Hawu!", "Shuu!", "Askies!", "Eita!", "Ag no!", "Hau!"],
  },
  {
    name: "flavour",
    pick: 2,
    sizes: { l: 6, m: 4 },
    styles: { shock: 60, inv: 40 },
    words: ["Exclusive", "Shock", "Horror", "Drama", "Scandal", "Miracle", "Breaking",
            "Mystery", "Revealed", "Caught!", "Tragedy", "Bombshell"],
  },
  {
    name: "people",
    pick: 6,
    sizes: { xl: 2, l: 5, m: 3 },
    styles: { "": 70, hi: 12, inv: 10, shock: 8 },
    words: ["gogo", "mkhulu", "mamazala", "sangoma", "pastor", "prophet", "mayor",
            "councillor", "neighbour", "husband", "wife", "makhwapheni", "boyfriend",
            "girlfriend", "baby", "twins", "driver", "ancestors", "cops", "tsotsi",
            "learners", "teacher", "landlord", "ex", "bride", "groom", "choir", "inyanga",
            "granny", "uncle", "aunty", "cousin", "bestie", "tenant"],
  },
  {
    name: "creatures",
    pick: 4,
    sizes: { xl: 3, l: 5, m: 2 },
    styles: { "": 70, hi: 12, inv: 10, shock: 8 },
    words: ["tokoloshe", "zombie", "ghost", "witch", "aliens", "snake", "goat", "chicken",
            "baboon", "cow", "donkey", "dog", "monkey", "crocodile", "hippo", "rat",
            "tikoloshe", "mermaid", "spirit", "owl", "pig", "bees"],
  },
  {
    name: "things",
    pick: 5,
    sizes: { xl: 1, l: 5, m: 4 },
    styles: { "": 70, hi: 12, inv: 10, shock: 8 },
    words: ["taxi", "minibus", "bakkie", "shack", "toilet", "muthi", "lightning", "river",
            "grave", "coffin", "church", "tavern", "spaza", "cake", "braai", "ring", "lobola",
            "money", "R10", "wedding", "funeral", "umbrella", "cellphone", "airtime", "fridge",
            "magnet", "pants", "curse", "love", "pap", "vetkoek", "kota", "WhatsApp", "blanket",
            "wig", "stokvel", "doek"],
  },
  {
    name: "verbs",
    pick: 7,
    sizes: { xl: 2, l: 4, m: 4 },
    styles: { "": 70, hi: 12, inv: 10, shock: 8 },
    words: ["stole", "ate", "bewitched", "married", "attacked", "kidnapped", "chased", "bit",
            "slapped", "buried", "cursed", "dumped", "sued", "haunted", "robbed", "kissed",
            "swallowed", "sold", "hid", "flew", "fell", "danced", "cried", "vanished",
            "arrested", "saved", "blames", "demands", "shocks", "wants", "begs", "refuses",
            "claims", "wins", "loses", "eats", "steals", "speaks", "sings", "marries", "rises"],
  },
  {
    name: "adjectives",
    pick: 3,
    sizes: { l: 5, m: 5 },
    styles: { "": 60, hi: 20, inv: 12, shock: 8 },
    words: ["naked", "flying", "angry", "crying", "giant", "tiny", "hungry", "jealous",
            "possessed", "haunted", "magic", "lucky", "rich", "broke", "holy", "evil", "big",
            "old", "young", "secret", "fake", "talking", "dancing", "two-headed", "invisible"],
  },
  {
    name: "places",
    pick: 2,
    sizes: { l: 5, m: 5 },
    styles: { "": 70, hi: 15, inv: 15 },
    words: ["Soweto", "kasi", "Mzansi", "Tembisa", "Umlazi", "Khayelitsha", "Mamelodi",
            "Joburg", "Durban", "Bloem", "Limpopo", "village", "township", "rank", "hostel",
            "mall", "Gqeberha", "Polokwane", "Mthatha", "Diepsloot"],
  },
  {
    name: "connectors",
    pick: 10,
    sizes: { m: 6, s: 4 },
    styles: { "": 85, inv: 15 },
    // repeats make the common ones more likely (and allow duplicates on the fridge)
    words: ["my", "my", "the", "the", "a", "a", "is", "in", "on", "with", "by", "at", "for",
            "and", "and", "of", "to", "from", "his", "her", "our", "says", "after", "when",
            "was", "not", "no", "I", "we", "you", "they", "me", "as", "over", "all"],
  },
  {
    name: "endings",
    pick: 4,
    sizes: { m: 1 },
    styles: { "": 80, inv: 20 },
    words: ["'s", "'s", "-ed", "-s", "-ing", "!", "!", "?", "!!", "2", "3", "100%"],
  },
];

/* The front page shown on a first visit: [text, size, style, x, zone, row, tilt].
 * x is inside the frame; the word sits on the given row of the zone. */
window.STARTER_PAGE = [
  ["Haibo!", "xl", "shock", 14, "head", 0, -3],
  ["Tokoloshe", "xl", "", 16, "head", 1, 1],
  ["stole", "xl", "hi", 236, "head", 1, -2],
  ["Gogo's", "xl", "", 22, "head", 2, -1],
  ["taxi!", "xl", "", 186, "head", 2, 2],
  ["village", "s", "", 204, "sub", 0, -2],
  ["in", "s", "", 268, "sub", 0, 1],
  ["shock", "s", "shock", 292, "sub", 0, -1],
  ["as", "s", "", 204, "sub", 1, 2],
  ["sangoma", "s", "inv", 232, "sub", 1, -1],
  ["blames", "s", "", 310, "sub", 1, 1],
  ["goat", "s", "hi", 204, "sub", 2, -2],
];
