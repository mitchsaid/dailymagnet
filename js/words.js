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

/* The front page shown on a first visit: headline rows and a sub-headline, as [word, style]. */
window.STARTER_PAGE = {
  head: [
    [["Haibo!", "shock"]],
    [["Tokoloshe", ""], ["stole", "hi"]],
    [["Gogo's", ""], ["taxi!", ""]],
  ],
  sub: [["village", ""], ["in", ""], ["shock", "shock"], ["as", ""], ["sangoma", "inv"], ["blames", ""], ["goat", "hi"]],
};

/* Word lists for the "Make headline" button. */
window.HEADLINE_BITS = {
  interj: ["Haibo!", "Yoh!", "Eish!", "Hayi!", "Aowa!", "Jislaaik!", "Sies!", "Halala!", "Hawu!", "Shuu!", "Ag no!", "Hau!"],
  flavour: ["Exclusive", "Shock", "Horror", "Drama", "Scandal", "Miracle", "Bombshell", "Breaking"],
  person: ["gogo", "mkhulu", "mamazala", "sangoma", "pastor", "prophet", "mayor", "councillor", "neighbour",
           "husband", "wife", "makhwapheni", "boyfriend", "girlfriend", "baby", "driver", "tsotsi", "teacher",
           "landlord", "ex", "bride", "groom", "inyanga", "uncle", "aunty", "cousin", "bestie", "tenant"],
  creature: ["tokoloshe", "zombie", "ghost", "witch", "snake", "goat", "chicken", "baboon", "cow", "donkey",
             "dog", "monkey", "crocodile", "hippo", "rat", "mermaid", "owl", "pig", "alien"],
  thing: ["taxi", "minibus", "bakkie", "shack", "toilet", "muthi", "cake", "ring", "lobola", "money", "wedding",
          "umbrella", "cellphone", "airtime", "fridge", "pants", "vetkoek", "kota", "blanket", "wig", "stokvel",
          "doek", "braai", "coffin"],
  place: ["Soweto", "Tembisa", "Umlazi", "Khayelitsha", "Mamelodi", "Joburg", "Durban", "Bloem", "Limpopo",
          "Gqeberha", "Polokwane", "Mthatha", "Diepsloot", "kasi", "village"],
  pastT: ["stole", "ate", "bewitched", "married", "attacked", "kidnapped", "chased", "bit", "slapped", "buried",
          "cursed", "dumped", "sued", "haunted", "robbed", "kissed", "swallowed", "sold", "hid"],
  passive: ["kidnapped", "bewitched", "attacked", "chased", "slapped", "cursed", "dumped", "haunted", "robbed",
            "kissed", "swallowed", "arrested", "married", "sued"],
  presT: ["steals", "eats", "marries", "blames", "sues", "chases", "haunts", "kisses", "bewitches", "robs"],
  intrans: ["vanished!", "flew!", "danced!", "cried!", "sang!", "exploded!", "spoke!", "fainted!", "prayed!"],
  adj: ["naked", "flying", "angry", "crying", "giant", "tiny", "hungry", "jealous", "possessed", "haunted",
        "magic", "lucky", "rich", "broke", "holy", "evil", "talking", "dancing", "invisible", "two-headed"],
};

/* Templates: "/" starts a new headline row. A {list} is filled from HEADLINE_BITS.
 * A leading ^ prints the word on red, * on yellow, # on black. */
window.HEADLINE_TEMPLATES = {
  head: [
    "^{interj} / {creature} *{pastT} / {person}'s {thing}!",
    "My {person} / is a *{creature}!",
    "^{interj} / {person} *marries / {creature}!",
    "{adj} {creature} / *{pastT} my / {person}!",
    "^{flavour}: / {person} *{passive} / by {creature}!",
    "{creature} *{pastT} / my {thing}!",
    "^{interj} / {person}'s / {thing} *{intrans}",
    "{person}'s / {adj} *{thing}!",
    "*{creature} {presT} / {person}'s / {thing}!",
    "^{flavour}! / {person} / was a *{creature}!",
    "{person} / *{pastT} / {creature}!",
    "^{interj} / {creature} in / my *{thing}!",
    "{adj} {person} / *{pastT} / {creature}!",
    "^{interj} / {creature} *{presT} / {person}!",
  ],
  sub: [
    "{place} in ^shock as {person} blames #{creature}",
    "cops baffled in {place}",
    "ancestors not happy, says #{person}",
    "{person} demands {thing} back",
    "'I saw it with my own eyes' says #{person}",
    "neighbours in ^shock in {place}",
    "{person} speaks out: '{interj}'",
    "village calls in #{person}",
    "{creature} still on the loose in {place}",
    "family says it's true love",
    "church in uproar after {thing} vanishes",
    "{place} residents demand answers",
    "'It was the ^muthi' claims {person}",
  ],
};
