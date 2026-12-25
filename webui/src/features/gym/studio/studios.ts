/** The studios and the data their five common tools are built from. Client-safe. */

export const ANY_STUDIO = "any";

export interface Studio {
  slug: string;
  name: string;
  blurb: string;
  /** Whether a photo of the work makes sense for feedback. */
  photo: boolean;
  /** At least 5 of each: they become the ready-made tasks of the common tools. */
  techniques: string[];
  drills: string[];
  masters: string[];
  projects: string[];
}

const list = (text: string) => text.split("|");

export const STUDIOS: Studio[] = [
  {
    slug: "art",
    name: "Drawing and art",
    blurb: "Shapes, perspective, colour, figures and style.",
    photo: true,
    techniques: list("hatching and cross-hatching|one-point perspective|drawing with values (light to dark)|gesture drawing|contour drawing"),
    drills: list("Fill a page with straight lines and ellipses, drawn from the shoulder.|Draw one mug from five angles.|Shade a sphere with five clear values.|Draw your other hand without lifting the pencil.|Make ten tiny thumbnail sketches of the view from a window."),
    masters: list("Leonardo da Vinci|Katsushika Hokusai|Käthe Kollwitz|Henri Matisse|Vincent van Gogh"),
    projects: list("A still life with three objects and one light.|A self-portrait in only two colours.|A postcard of your street.|A creature invented from two animals.|A four-panel comic about your morning."),
  },
  {
    slug: "music",
    name: "Music",
    blurb: "Ear, rhythm, melody, songs and practice.",
    photo: false,
    techniques: list("playing with a metronome|slow practice in small chunks|singing intervals|dynamics (loud and soft)|improvising over two chords"),
    drills: list("Play or sing one scale slowly and evenly, three times.|Clap the beat of a song, then clap between the beats.|Hum a short tune and find it on your instrument.|Play four bars at half speed with no mistakes.|Improvise for two minutes using only three notes."),
    masters: list("Johann Sebastian Bach|Clara Schumann|Ravi Shankar|Nina Simone|Joni Mitchell"),
    projects: list("An eight-bar melody with a clear ending.|A short song with one verse and one chorus.|A new arrangement of a tune you know.|A one-minute piece that shows a rainy day.|A rhythm piece using only your hands and a table."),
  },
  {
    slug: "writing",
    name: "Writing",
    blurb: "Stories, characters, poems and dialogue.",
    photo: false,
    techniques: list("show, don't tell|strong verbs|point of view|subtext in dialogue|a hooking first line"),
    drills: list("Describe a kitchen using only sounds and smells.|Write one scene in exactly 100 words.|Rewrite a dull sentence five different ways.|List ten first lines for ten different stories.|Write about a key without using the word key."),
    masters: list("Anton Chekhov|Toni Morrison|Matsuo Bashō|Ursula K. Le Guin|George Orwell"),
    projects: list("A 300-word story with a surprise that feels fair.|A letter from a character who is hiding something.|A poem about a place you left.|A two-person scene set at a bus stop.|A short guide written by an unreliable narrator."),
  },
  {
    slug: "design",
    name: "Design",
    blurb: "Layout, type, critique and redesigns.",
    photo: true,
    techniques: list("visual hierarchy|alignment to a grid|pairing two typefaces|using white space|colour contrast for reading"),
    drills: list("Lay out an event poster three ways using boxes only.|Set one paragraph so it is easy to read, then explain why.|Sketch six app icons for one idea.|Find a confusing sign and sketch a clearer one.|Design a business card using only type."),
    masters: list("Dieter Rams|Saul Bass|Paula Scher|Massimo Vignelli|Charles and Ray Eames"),
    projects: list("A poster for a neighbourhood book swap.|A menu for a tiny café.|A sign system for a shared office kitchen.|A one-screen app for watering plants.|Packaging for a bar of soap."),
  },
  {
    slug: "photo",
    name: "Photo and film",
    blurb: "Composition, shots, visual stories and editing.",
    photo: true,
    techniques: list("the rule of thirds|leading lines|using window light|shot sizes: wide, medium, close|cutting on action"),
    drills: list("Take five photos of one object, each from a new height.|Find three natural frames and shoot through them.|Photograph the same spot with light from two directions.|Plan a ten-second scene in three shots.|Crop one old photo three ways and pick the best."),
    masters: list("Henri Cartier-Bresson|Dorothea Lange|Gordon Parks|Agnès Varda|Akira Kurosawa"),
    projects: list("A five-photo story about someone making tea.|A 30-second film with no words.|A portrait that shows what a person loves.|A series of six photos in one colour.|A before-and-after edit of a dull scene."),
  },
  {
    slug: "performance",
    name: "Performance",
    blurb: "Acting, improv, dance and stage presence.",
    photo: true,
    techniques: list("breathing from the belly|acting with an objective|saying yes, and|using pauses|posture and eye line"),
    drills: list("Say one line five ways: happy, afraid, bored, proud, secretive.|Walk as three different characters.|Tell a one-minute story with no filler words.|Make eight counts of movement, then repeat it exactly.|Read a paragraph aloud and pause twice on purpose."),
    masters: list("Charlie Chaplin|Pina Bausch|Konstantin Stanislavski|Viola Spolin|Meryl Streep"),
    projects: list("A one-minute monologue about a lost object.|A short improv scene with a friend in a lift.|A dance phrase that shows waiting.|A two-minute welcome speech.|A silent scene where something goes wrong."),
  },
  {
    slug: "making",
    name: "Making",
    blurb: "Cooking, crafts, fashion and woodwork.",
    photo: true,
    techniques: list("safe knife grip and chopping|balancing salt, acid and fat|a basic hand stitch|measuring twice before cutting|sanding through the grits"),
    drills: list("Chop one onion slowly into even pieces.|Sew ten even stitches on scrap fabric.|Fold a paper box with sharp creases.|Measure and mark five lines exactly 2 cm apart.|Taste a sauce, change one thing, taste again."),
    masters: list("Julia Child|William Morris|Coco Chanel|George Nakashima|Ruth Asawa"),
    projects: list("A simple soup from what is already at home.|A fabric pouch.|A hand-bound notebook.|A small shelf or stand (plan it first).|An old garment given a new use."),
  },
  {
    slug: "business",
    name: "Business and innovation",
    blurb: "Find problems, test ideas, practise pitches.",
    photo: false,
    techniques: list("asking about past behaviour in interviews|writing a one-line value statement|finding the riskiest assumption|estimating a market from the bottom up|telling a pitch as a story"),
    drills: list("List five annoyances from today.|Explain one product in a single sentence.|Name three cheap ways to test one idea this week.|Write five questions that do not lead the answer.|Guess the yearly spend of 100 customers and show your sums."),
    masters: list("Peter Drucker|Muhammad Yunus|Madam C. J. Walker|Akio Morita|Anita Roddick"),
    projects: list("A one-page plan for a weekend service.|An interview script and three imagined answers.|A landing page draft for one idea.|A price test with two options.|A two-minute pitch for a local problem."),
  },
  {
    slug: "science",
    name: "Science and technology",
    blurb: "Hypotheses, experiments and inventions.",
    photo: true,
    techniques: list("writing a testable hypothesis|changing one variable at a time|using a control|estimating uncertainty|drawing a system as boxes and arrows"),
    drills: list("Ask three why questions about something in your room.|Estimate how many steps you take in a year.|Turn an opinion into a testable claim.|Name two other explanations for wet grass.|Measure one thing five times and note the spread."),
    masters: list("Marie Curie|Michael Faraday|Ibn al-Haytham|Rosalind Franklin|Grace Hopper"),
    projects: list("A safe kitchen experiment about dissolving.|A week-long log of one thing you can measure.|A sketch of a device that saves water.|A simple program plan that automates a chore.|A fair test of two paper aeroplane designs."),
  },
];

const ANY: Studio = {
  slug: ANY_STUDIO,
  name: "Any other field",
  blurb: "Type any field and get five tools for it.",
  photo: true,
  techniques: list("one basic technique every beginner needs|a technique that fixes a common mistake|a technique that experts use to save effort|a way to check your own work|a technique you have avoided because it feels hard"),
  drills: list("Practise the most basic move of your field slowly for 10 minutes.|Do one small part five times and note what changes.|Explain one idea from your field in plain words.|Do a familiar task with one new limit.|Recall the last mistake you made and practise that exact moment."),
  masters: list("someone widely respected in your field|a teacher or colleague you admire|a pioneer of your field|someone whose style is unlike yours|someone who started late and became very good"),
  projects: list("Something small you can finish today.|Something you could show one other person.|A version of a classic piece of work in your field.|Something that helps a beginner.|Something that uses a skill you learned this week."),
};

export const ALL_STUDIOS: Studio[] = [...STUDIOS, ANY];
export const findStudio = (slug: string) => ALL_STUDIOS.find((studio) => studio.slug === slug);

/** Tools elsewhere in the app that help a studio. */
export const RELATED_TOOLS: Record<string, { href: string; title: string; blurb: string }[]> = {
  art: [
    { href: "/practice/visual-feedback", title: "Visual Feedback", blurb: "Score a drawing and compare it with an earlier one." },
    { href: "/practice/observation-trainer", title: "Observation Trainer", blurb: "Look at a picture and find what you missed." },
  ],
  photography: [{ href: "/practice/observation-trainer", title: "Observation Trainer", blurb: "Look at a picture and find what you missed." }],
  music: [
    { href: "/practice/practice-log", title: "Practice Log", blurb: "Time your practice and note how it went." },
    { href: "/practice/visual-feedback", title: "Posture check", blurb: "Get comments on a photo of how you sit or hold it." },
    { href: "/practice/daily-task", title: "Task of the Day", blurb: "A small task for your instrument and level." },
  ],
};

/** The studio a typed field belongs to, or null. */
export function studioForField(field: string): "art" | "music" | null {
  const words = field.toLowerCase();
  if (/\b(music|sing|singing|song|songs|guitar|piano|keyboard|violin|flute|drum|drums|tabla|ukulele)\b/.test(words)) return "music";
  if (/\b(art|draw|drawing|paint|painting|sketch|sketching|illustration)\b/.test(words)) return "art";
  return null;
}

/** Interactive tools that run in the browser. */
export const BROWSER_TOOLS = [
  { studio: "art", slug: "colour-trainer", title: "Colour trainer", blurb: "Mix a colour by eye and find opposite colours." },
  { studio: "art", slug: "figure-timer", title: "Figure drawing timer", blurb: "Draw timed poses, one after another." },
  { studio: "music", slug: "ear-trainer", title: "Ear trainer", blurb: "Listen and name notes, intervals and chords." },
  { studio: "music", slug: "rhythm-trainer", title: "Rhythm trainer", blurb: "Listen to a rhythm, then tap it back." },
  { studio: "music", slug: "metronome", title: "Metronome", blurb: "A steady click, with silent bars to test you." },
  { studio: "music", slug: "chord-player", title: "Chord and tune player", blurb: "Type chords or notes and hear them." },
  { studio: "music", slug: "recorder", title: "Record and listen", blurb: "Record yourself and compare with your first take." },
];
