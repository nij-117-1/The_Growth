import type { Exercise } from "../types";
import { ALL_STUDIOS, ANY_STUDIO, type Studio } from "./studios";

/** The five tools every studio gets. */
export const COMMON_TOOLS = [
  { key: "learn", title: "Learn a technique", blurb: "Try one technique step by step and say how it went.", minutes: 15 },
  { key: "drill", title: "Daily drill", blurb: "A short repeat-practice to do today.", minutes: 10 },
  { key: "master", title: "Study a master", blurb: "Look closely at great work and borrow one idea.", minutes: 15 },
  { key: "project", title: "Make a project", blurb: "Plan and make something small and finished.", minutes: 30 },
  { key: "feedback", title: "Get feedback", blurb: "Share your own work and get one thing to improve.", minutes: 5 },
] as const;

export type CommonKey = (typeof COMMON_TOOLS)[number]["key"];
export const commonId = (slug: string, key: CommonKey) => `studio-${slug}-${key}`;

/** Keeps a field remembered from "Any other field" out of the fixed studios. */
const fieldRule = (studio: Studio) =>
  studio.slug === ANY_STUDIO
    ? "Fit everything to the person's Field. If the Field is empty, keep it general."
    : `This is the ${studio.name} studio. Ignore the Field value unless it clearly belongs to ${studio.name}.`;

const SAFETY = "If tools, heat, blades, chemicals, electricity or physical strain are involved, include the key safety point.";
const NO_AUDIO = "You only get text (and maybe a photo). You cannot hear or watch the work, so never claim you did.";
const HONEST = "Name only real, well-known people and works. If unsure of a fact, say what to look for instead of inventing it.";

const COMMON_AI: Record<CommonKey, { challenge: string; coach: string; placeholder: string }> = {
  learn: {
    challenge: "Teach one technique: what it is, 3 short steps, and what to try now.",
    coach: "Check how the person applied the technique and correct any misunderstanding.",
    placeholder: "What did you try, and what happened?",
  },
  drill: {
    challenge: "Set one repeatable drill that takes about 10 minutes, with a clear way to know it went well.",
    coach: "Look at effort, accuracy and what to adjust in the next repeat.",
    placeholder: "How did the drill go? What was easy or hard?",
  },
  master: {
    challenge: `Suggest one master or great work to study and two things to notice. ${HONEST}`,
    coach: `Check the observations and help the person turn one into something to try. ${HONEST}`,
    placeholder: "What did you notice? What will you borrow?",
  },
  project: {
    challenge: "Set one small project that can be finished in one sitting, with one limit that makes it interesting.",
    coach: "Judge the plan or result: is it clear, finishable and more than a copy?",
    placeholder: "Describe your plan or what you made.",
  },
  feedback: {
    challenge: "Ask the person to share one recent piece of work, and name one thing to say about it (goal, hardest part or doubt).",
    coach: "Give craft feedback on the work, judged against the person's own goal.",
    placeholder: "Paste or describe your work, and what you wanted it to do.",
  },
};

function starters(studio: Studio, key: CommonKey): string[] {
  switch (key) {
    case "learn":
      return studio.techniques.map((t) => `Today's technique: ${t}. Find or recall how it works, try it for 10 minutes, then note what changed.`);
    case "drill":
      return studio.drills;
    case "master":
      return studio.masters.map((m) => `Study ${m}. Pick one piece of work. Write two things you notice and one you will try.`);
    case "project":
      return studio.projects.map((p) => `Make this: ${p}`);
    case "feedback":
      return [
        "Share a piece you finished recently. What did you want it to do?",
        "Share something unfinished. Where are you stuck?",
        "Share your latest practice. Which part felt weakest?",
        "Share a piece you are proud of. What would you still change?",
        "Share a second try at something. What did you change?",
      ];
  }
}

const common: Exercise[] = ALL_STUDIOS.flatMap((studio) =>
  COMMON_TOOLS.map((tool): Exercise => {
    const ai = COMMON_AI[tool.key];
    const any = studio.slug === ANY_STUDIO;
    const noAudio = studio.slug === "music";
    return {
      id: commonId(studio.slug, tool.key),
      app: "studio",
      group: studio.name,
      title: any ? tool.title : `${tool.title}: ${studio.name}`,
      blurb: noAudio ? `${tool.blurb} No audio is sent: the AI only reads your words.` : tool.blurb,
      minutes: tool.minutes,
      input: studio.photo ? "either" : "text",
      usesField: any,
      starters: starters(studio, tool.key),
      challenge: `${ai.challenge} ${fieldRule(studio)} ${SAFETY}`,
      coach: `${ai.coach} ${fieldRule(studio)} ${SAFETY} ${NO_AUDIO}`,
      placeholder: ai.placeholder,
    };
  }),
);

type Own = [studio: string, key: string, title: string, blurb: string, input: Exercise["input"], minutes: number, challenge: string, coach: string, placeholder: string, starters: string];

const OWN: Own[] = [
  ["art", "shapes", "Shape drills", "Build objects from simple shapes.", "either", 10,
    "Set a drawing drill that builds an everyday object from circles, boxes and cylinders.", "Look at proportion, line confidence and how well the simple shapes describe the object.", "Which shapes did you use? Add a photo if you can.",
    "Draw a kettle using only circles, boxes and cylinders.|Draw a chair as a set of boxes first, then add detail.|Fill a page with 20 boxes tilted in different directions.|Build a cat from five simple shapes.|Draw three fruits as spheres and ellipses, overlapping."],
  ["art", "perspective", "Perspective drills", "Make flat paper look deep.", "either", 15,
    "Set a perspective drawing drill using one, two or three vanishing points.", "Look at the horizon line, whether edges meet at vanishing points, and size with distance.", "How many vanishing points did you use? Add a photo if you can.",
    "Draw a road with poles going to one vanishing point.|Draw your room in one-point perspective.|Draw five boxes above, on and below the horizon.|Draw a street corner with two vanishing points.|Draw a tall building seen from the ground."],
  ["art", "style", "Style explorer", "Draw one subject in a new style.", "either", 20,
    "Pick one subject and one clear art style. Name two features of the style to copy.", "Look at which features of the style came through and one to push further.", "Which style did you try, and what did you change?",
    "Draw a tree as a flat paper cut-out: simple shapes, few colours.|Draw a teapot in the cubist way: two views at once.|Draw your shoe as an ink wash: few strokes, lots of space.|Draw a bicycle as a children's picture book page.|Draw a face using only dots."],
  ["music", "melody", "Melody and chord builder", "Write a short tune or chord loop.", "text", 15,
    "Set a small melody or chord task with a key, a length and a mood.", "Look at chord fit, tension and release, and whether the tune has a shape. Use note and chord names.", "Write notes or chords, e.g. C  Am  F  G",
    "Make a four-chord loop in C major that sounds hopeful.|Write an eight-note melody that ends on C.|Take C, Am, F, G and change one chord to surprise.|Write a question phrase and an answer phrase, four notes each.|Make a sad loop in A minor using three chords."],
  ["music", "songwriting", "Songwriting", "Write lyrics with a clear idea.", "text", 20,
    "Set a songwriting prompt: a subject, a feeling and one part (verse, chorus or bridge).", "Look at the central image, rhythm of the lines, rhyme that sounds natural and a memorable hook.", "Write your lyrics here.",
    "Write a chorus about coming home late.|Write a verse where an object remembers someone.|Write a bridge that changes your mind about something.|Write four lines that start with the same three words.|Write a chorus with a title of only two words."],
  ["music", "practice", "Practice feedback", "Describe what you played. No audio is sent; feedback is based only on your words.", "text", 5,
    "Ask the person to play something short and describe it: what, speed, where it broke and how it felt.", "Suggest one practice method for the problem described.", "What did you play, how fast, and where did it go wrong?",
    "Play your current piece once through. Where did you stop or slow down?|Play a scale with a metronome. At what speed did it get uneven?|Sing one song. Which notes were hard to reach?|Practise one hard bar ten times. What changed?|Record yourself, listen back, and describe the first thing you noticed."],
  ["writing", "story", "Story builder", "Grow a story from a small seed.", "text", 15,
    "Give a story seed with a person, a place and a problem.", "Look at the want, the obstacle, the turn and whether the ending follows.", "Write your story or outline.",
    "A baker finds a note inside a delivered bag of flour.|The last bus of the night takes a different road.|Two neighbours share one garden key, and it is gone.|A child's drawing starts coming true, but only the boring parts.|A lighthouse keeper receives a visitor who knows their name."],
  ["writing", "character", "Character maker", "Create someone who feels real.", "text", 10,
    "Ask for a character with a want, a fear and a habit that shows them.", "Look at contradiction, specific detail and how the character would act under pressure.", "Who are they? What do they want and fear?",
    "A retired referee who cannot stop judging small things.|A cheerful locksmith with one secret.|A teenager who keeps every receipt.|A doctor who is afraid of phone calls.|Someone who says sorry to furniture. Why?"],
  ["writing", "poetry", "Poetry workshop", "Write a short poem and sharpen it.", "text", 15,
    "Set a poem task with a subject and one gentle form limit.", "Look at images, sound, line breaks and words that can be cut.", "Write your poem.",
    "Write a haiku about the first cup of the day.|Write six lines about rain without using the word rain.|Write a poem addressed to an old coat.|Write four lines where each begins with a colour.|Write a poem that ends on a sound."],
  ["writing", "dialogue", "Dialogue practice", "Write talk that hides and shows.", "text", 10,
    "Set a two-person scene where one person wants something and will not say it directly.", "Look at subtext, distinct voices and lines that could be cut.", "A: …\nB: …",
    "Two siblings decide who keeps the family clock.|Someone asks for a day off without saying why.|Neighbours discuss a fence and really discuss a friendship.|A customer returns a gift that was never bought there.|Two friends meet after a year of silence."],
  ["design", "layout", "Layout and type trainer", "Arrange words so they read well.", "either", 15,
    "Set a layout and typography task with real content: what it is, the text and the size.", "Look at hierarchy, alignment, spacing, line length and type choice.", "Describe your layout, or add a photo of it.",
    "Lay out: 'Summer Fair', date, place, three activities, on an A5 flyer.|Set a recipe so it can be read from one metre away.|Lay out a train ticket: what must be seen first?|Design a contents page for a small magazine.|Lay out a museum label of 50 words."],
  ["design", "critique", "Design critique", "Judge a design and say why.", "either", 10,
    "Ask the person to critique one everyday design: what works, what fails, one change.", "Check the critique is specific, tied to the user's goal and offers a change.", "What works, what fails, and what would you change?",
    "Critique the home screen of an app you use daily.|Critique a microwave's buttons.|Critique a road sign near you.|Critique a food package.|Critique a form you recently filled in."],
  ["design", "redesign", "Redesign challenge", "Fix something that annoys people.", "either", 25,
    "Set a redesign challenge with a user, a problem and one constraint.", "Look at whether the redesign solves the stated problem and what new problem it may create.", "Describe the problem and your new design.",
    "Redesign a TV remote for someone who only wants three things.|Redesign a parking sign so it is clear in five seconds.|Redesign a shared fridge so food is not forgotten.|Redesign a queue at a small clinic.|Redesign a school timetable for a ten-year-old."],
  ["photo", "composition", "Composition trainer", "Frame a photo on purpose.", "either", 10,
    "Set one photo task that trains a single composition idea.", "Look at where the eye goes, balance, edges of the frame and light.", "What did you want the viewer to see first? Add a photo.",
    "Shoot a subject on a third line with space to look into.|Use a line in the scene to lead to your subject.|Fill the whole frame with one texture.|Make something small feel lonely with empty space.|Frame a person through a doorway or window."],
  ["photo", "shots", "Shot planner", "Plan the shots of a short scene.", "text", 15,
    "Give a tiny scene and ask for a shot list: size, angle and what each shot shows.", "Look at clarity of the action, variety of shots and why each one is needed.", "Shot 1: wide, …\nShot 2: close, …",
    "Someone realises they locked themselves out.|A parcel arrives that was long awaited.|Two people share the last slice of cake.|A runner decides whether to keep going.|A plant is watered for the first time in weeks."],
  ["photo", "story", "Visual story", "Tell a story with pictures only.", "either", 30,
    "Set a short photo story task of 3 to 6 frames with a beginning, change and end.", "Look at whether the story is clear without words and whether frames repeat.", "Describe each frame. You can add one photo.",
    "Tell the story of a meal in five photos.|Show a morning without showing a face.|Show something being repaired.|Show waiting in four frames.|Show a goodbye using only objects."],
  ["photo", "editing", "Editing practice", "Make an edit that serves the story.", "either", 15,
    "Set an editing task: what to cut, crop or change in tone, and what feeling to aim for.", "Look at whether each change serves the feeling and what was over-done.", "What did you change and why?",
    "Crop one photo until only the main idea remains.|Edit a day photo to feel like a memory, gently.|Cut a one-minute clip to 20 seconds.|Turn a colour photo black and white and fix the contrast.|Reorder five photos to change the story."],
  ["performance", "acting", "Acting scenes", "Play a short scene with a goal.", "text", 15,
    "Give a short scene: who, where, what the person wants, and two lines to say.", "Look at the choice of objective, the tactics tried and the use of the body and pauses.", "What did your character want, and how did you play it?",
    "You must return a borrowed coat you have ruined. Line: 'About your coat…'|You want to stay, but say goodbye. Line: 'Well. That's me.'|You found the surprise party early. Line: 'Oh. Hello.'|You ask for your old job back. Line: 'I was passing by.'|You must wake someone very gently with bad news. Line: 'Are you up?'"],
  ["performance", "improv", "Improv", "Make it up and keep it going.", "text", 5,
    "Give an improv game with a clear start and one rule.", "Look at accepting offers, adding detail and keeping the scene moving.", "What happened? Which offer did you build on?",
    "Sell a completely ordinary rock for one minute.|Tell a story where every sentence starts with the next letter.|You are a tour guide in your own kitchen.|Answer interview questions as a very proud cat expert.|Explain a sport you invented just now."],
  ["performance", "dance", "Dance ideas", "Build a short movement phrase.", "text", 15,
    "Suggest a short dance idea with counts, a quality of movement and a safe, adaptable option.", "Look at clarity, contrast and repetition. Offer a seated or gentler option.", "Describe your moves by counts.",
    "Make 8 counts that travel, then 8 that stay still.|Dance a word: melt. Use only your arms and back.|Copy an everyday action and make it big, slow, then fast.|Make a phrase with one high, one middle and one floor or seated shape.|Move to a slow song, changing direction every 4 counts."],
  ["performance", "presence", "Stage presence", "Practise being calm and clear.", "text", 10,
    "Set a short speaking or entrance exercise that builds calm, clear presence.", "Look at breath, posture, eye line, pace and one habit to notice.", "What did you do, and how did it feel?",
    "Walk in, stop, breathe once, and say your name and one sentence.|Speak for one minute about your breakfast, unhurried.|Look at three spots in the room as if at three people.|Say your opening line, then stay silent for three seconds.|Practise the last line and the bow or exit."],
  ["making", "cooking", "Cooking", "Cook one thing and learn from it.", "either", 30,
    "Set a small cooking task that teaches one skill. Mention allergens and food safety where relevant.", "Look at method, taste balance, texture and food safety. You cannot taste the food or tell from a photo whether it is cooked through or safe to eat: never say that it is.", "What did you cook? How did it taste?",
    "Make scrambled eggs two ways: low heat and high heat.|Make a dressing and balance sour, salty and sweet.|Cook rice without looking up the recipe, then compare.|Roast one vegetable and find the point where it browns.|Make a soup from three ingredients."],
  ["making", "home", "Home care", "Do one home job and learn from it.", "either", 30,
    "Set one small, low-risk home job: cleaning, laundry, or a very simple fix. Never set gas work, mains electrical work, roof or high ladder work. Say when to call a professional.", "Look at preparation, order of steps, the result and safety. For gas, mains electricity, structural damage or major leaks, say to call a professional and give no how-to. A photo cannot prove a repair is safe.", "What did you do, and how did it go? Add a before or after photo if you like.",
    "Read the care labels on five items and sort a wash.|Clean one room from top to bottom.|Find your water stop tap and label it.|Clear a slow sink with a plunger.|Sew a button back on."],
  ["making", "crafts", "Crafts", "Make something small by hand.", "either", 30,
    "Set a small craft task using cheap household materials.", "Look at planning, neatness, joins and one finishing step.", "What did you make and with what?",
    "Fold a box that holds your keys.|Braid three strands into a bookmark.|Make a card with a moving part.|Turn a jar into a lantern (use a battery light).|Bind eight folded sheets into a notebook."],
  ["making", "fashion", "Fashion", "Design and style clothes.", "either", 20,
    "Set a fashion design or styling task with a wearer and an occasion.", "Look at fit for the wearer and occasion, proportion, colour and comfort.", "Describe or sketch your design.",
    "Style one shirt three ways.|Design a jacket with five useful pockets.|Sketch an outfit for cycling to a celebration.|Pick a palette of three colours from a photo and build an outfit.|Plan how to repair a tear so it looks intended."],
  ["making", "woodwork", "Woodwork", "Plan and build safely.", "either", 30,
    "Set a beginner woodwork planning or hand-skill task. Always include eye protection and clamping advice.", "Check measurements, order of steps, grain direction, joint strength and safety.", "Your measurements, steps, or result.",
    "Write a cut list for a small wall shelf.|Sand one offcut to a smooth finish, grit by grit.|Plan a phone stand from a single board.|Mark and saw one straight cut, then check it with a square.|Choose a joint for a small box and say why."],
  ["business", "problems", "Problem finder", "Spot a problem worth solving.", "text", 10,
    "Ask the person to find and describe a real problem: who has it, when, and what they do today.", "Look at whether the problem is specific, real, frequent and not a solution in disguise.", "Who has the problem, when, and what do they do now?",
    "Find a problem in your morning routine.|Find something a shop worker does by hand again and again.|Find a problem older relatives have with a service.|Find a workaround someone near you invented.|Find something people complain about in a queue."],
  ["business", "idea-test", "Idea tester", "Find the weak spot in an idea early.", "text", 15,
    "Set an idea-testing task: state the idea, the riskiest assumption and a cheap test.", "Be a fair sceptic: name the riskiest assumption and a cheap test with a pass or fail line. Do not praise weak evidence.", "Idea, who pays, and how you could test it this week.",
    "Test: a lunch box swap for an office.|Test: a subscription for plant care visits.|Test: an app that lends tools between neighbours.|Test your own newest idea.|Test: repair evenings with a ticket price."],
  ["business", "pitch", "Pitch practice", "Say your idea clearly in a minute.", "text", 10,
    "Set a short pitch task with a named listener and a time limit.", "Look at the problem, the who, the proof, the ask and plain language. Ask one tough question back.", "Write your pitch as you would say it.",
    "Pitch to a busy shop owner in 30 seconds.|Pitch to a friend who loves to doubt.|Pitch to a school head in one minute.|Pitch for a small first order, not money.|Pitch your idea without using any jargon."],
  ["science", "hypothesis", "Hypothesis maker", "Turn a wondering into a testable claim.", "text", 10,
    "Give an observation and ask for a hypothesis: if, then, because, and what would prove it wrong.", "Check it is testable, names the variable and says what result would disprove it.", "If …, then …, because …",
    "Bread goes mouldy faster in some places.|Your phone battery drains faster on some days.|One window fogs up and another does not.|Ice melts faster in one glass.|You sleep worse after some evenings."],
  ["science", "experiment", "Experiment designer", "Plan a fair and safe test.", "text", 20,
    "Set a question that can be tested safely at home with cheap items.", "Check the control, the single changed variable, measurements, repeats and safety.", "Question, what you change, what you measure, what stays the same.",
    "Does water temperature change how fast sugar dissolves?|Which paper towel holds the most water?|Does a lid really make water boil sooner? Take care with heat.|Do plants lean faster toward brighter light?|Does paper shape change how much weight a bridge holds?"],
  ["science", "invention", "Invention lab", "Sketch something new that works.", "either", 25,
    "Set an invention challenge with a user, a need and one limit.", "Look at how it works, what could fail, what exists already and the first cheap prototype.", "What it does, how it works, and what you would build first.",
    "Invent a way to remember an umbrella.|Invent a tool for opening jars with one hand.|Invent a plant waterer with no electricity.|Invent a quieter way to wake one person in a shared room.|Invent a bag that tells you what you forgot."],
];

const own: Exercise[] = OWN.map(([slug, key, title, blurb, input, minutes, challenge, coach, placeholder, tasks]): Exercise => {
  const studio = ALL_STUDIOS.find((item) => item.slug === slug)!;
  return {
    id: `studio-${slug}-${key}`,
    app: "studio",
    group: studio.name,
    title,
    blurb,
    input,
    minutes,
    placeholder,
    starters: tasks.split("|"),
    challenge: `${challenge} ${fieldRule(studio)} ${SAFETY}`,
    coach: `${coach} ${fieldRule(studio)} ${SAFETY} ${NO_AUDIO}`,
  };
});

/** "Back" returns to the studio the exercise belongs to, not to the studio list. */
const withBack = (exercise: Exercise): Exercise => {
  const studio = ALL_STUDIOS.find((item) => item.name === exercise.group);
  return studio ? { ...exercise, back: { href: `/create/studio/${studio.slug}`, label: studio.name } } : exercise;
};

export const studioExercises: Exercise[] = [...own, ...common].map(withBack);
