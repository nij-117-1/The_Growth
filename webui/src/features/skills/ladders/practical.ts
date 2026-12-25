/** Practical life skills: digital skills, cooking, home care, driving and travel. */
import type { Ladder, SkillLink, SkillStep } from "../types";

type Extra = Pick<SkillStep, "link" | "stop" | "inPerson" | "reviewDays" | "why">;
const step = (id: string, title: string, canDo: string, how: string[], doneWhen: string, extra: Extra = {}): SkillStep => ({ id, title, canDo, how, doneWhen, ...extra });

const SCAM: SkillLink = { href: "/tools/spot-scam", title: "Spot the scam" };
const ASK: SkillLink = { href: "/tools/ask-ai", title: "Ask AI well" };
const COOK: SkillLink = { href: "/gym/x/studio-making-cooking", title: "Cooking practice with feedback" };
const RECIPES: SkillLink = { href: "/tools/recipe-finder", title: "Find a recipe" };
const BOOK: SkillLink = { href: "/tools/recipe-finder/cookbook", title: "My cookbook" };
const HOME: SkillLink = { href: "/gym/x/studio-making-home", title: "Home care practice with feedback" };
const ROUTINE: SkillLink = { href: "/tools/home-routine", title: "Home routine" };
const DRIVE: SkillLink = { href: "/tools/driving-log", title: "Driving practice log" };
const TRIP: SkillLink = { href: "/tools/trip-checklist", title: "Trip checklist" };
const TALK: SkillLink = { href: "/linguistic/roleplay", title: "Roleplay travel problems" };

export const LADDERS: Ladder[] = [
  {
    id: "digital-skills",
    group: "practical",
    title: "Digital skills and online safety",
    blurb: "Everyday computer and phone basics, staying safe, and using AI tools sensibly.",
    area: "life",
    safety: [
      "Never share a password or sign-in code, and never type a real one into this app.",
      "If you have paid a scammer or shared bank details, contact your bank at once.",
    ],
    sources: [
      { title: "UK National Cyber Security Centre: protect your accounts", href: "https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online/protect-your-accounts" },
      { title: "UK National Cyber Security Centre: phishing scams (reporting addresses and numbers are UK only)", href: "https://www.ncsc.gov.uk/collection/phishing-scams" },
    ],
    tools: [SCAM, ASK],
    steps: [
      step("files", "Save and find your files", "save a file, name it and find it again", ["Make one folder for something real, such as 'Home papers'.", "Save a file there with a clear name and date.", "Close everything, then find it again."], "You found the file a day later without help."),
      step("email", "Use email with care", "send an email with an attachment and check who it is from", ["Write a short email with a clear subject and attach a file.", "On a received email, open the sender details and read the full address."], "You sent an attachment and checked one sender's real address."),
      step("updates", "Keep devices updated and locked", "turn on automatic updates and a screen lock", ["In settings, turn on automatic updates.", "Set a PIN, password or fingerprint lock."], "Updates and screen lock are both on, on your own phone."),
      step("backup", "Back up what matters", "back up my photos and files and get one back", ["Turn on a backup, or copy files to a second place.", "Test it: open one file from the backup."], "You opened a file from the backup.", { reviewDays: 180 }),
      step("passwords", "Strong, separate passwords", "use a different strong password for important accounts", ["Start with your email: it can reset everything else.", "Use a password manager, or three random words. Use passkeys where offered."], "Your email has its own password that you use nowhere else."),
      step("two-step", "Two-step sign-in", "turn on two-step verification", ["Look in the account's security settings.", "Turn it on for email first, then money and social accounts.", "Keep the recovery codes somewhere safe, not in this app."], "Two-step sign-in is on for your email."),
      step("scams", "Spot a scam", "spot a scam message and check it another way", ["Practise with made-up messages.", "Slow down when a message is urgent, asks for money or a code, or surprises you.", "Check through an app, site or number you already know."], "You finished a practice round and checked one real message another way.", { link: SCAM, reviewDays: 90 }),
      step("recover", "Know what to do after a mistake", "act quickly if I clicked, paid or shared something", ["Money or card details: ring your bank using the number on your card.", "Password: change it everywhere it was used, and turn on two-step sign-in.", "Report it, and tell someone. It happens to careful people."], "You wrote down your bank's number and where to report."),
      step("ask-ai", "Ask an AI tool well", "write a clear request and improve it", ["Say who it is for, what you want, limits and the format.", "Leave out passwords, bank details, ID numbers and other people's private information."], "You improved a request and got a more useful answer.", { link: ASK }),
      step("check-ai", "Check what an AI tells you", "find a mistake in a confident AI answer", ["Redo sums and dates.", "Check facts that matter against an official source.", "Compare the answer with what you actually asked."], "You caught a planted mistake and checked one real answer.", { link: ASK }),
    ],
  },
  {
    id: "cooking",
    group: "practical",
    title: "Cooking: first 12 dishes",
    blurb: "Twelve simple dishes, each teaching one technique.",
    area: "life",
    safety: [
      "Wash hands, keep raw meat apart, and check meat is cooked with a thermometer: poultry 74°C / 165°F, minced meat 71°C / 160°F.",
      "Chill leftovers within 2 hours and use them in 3 to 4 days.",
      "If a pan of oil catches fire: turn off the heat only if safe, never add water, get out, close the door and call the fire service.",
    ],
    sources: [
      { title: "FoodSafety.gov: safe minimum internal temperatures (US)", href: "https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" },
      { title: "FoodSafety.gov: 4 steps to food safety (US)", href: "https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety" },
      { title: "GOV.UK: fire safety in the home (England)", href: "https://www.gov.uk/government/publications/make-your-home-safe-from-fire/fire-safety-in-the-home-accessible-version" },
    ],
    tools: [RECIPES, BOOK, COOK],
    steps: [
      step("kit", "Kitchen basics and a safe knife", "chop an onion safely", ["Put a damp cloth under the board.", "Curl your fingertips under when holding food.", "Cut slowly; speed comes later."], "You chopped an onion without rushing or cutting yourself."),
      step("eggs", "Boil and scramble eggs", "cook eggs the way I want", ["Boil until white and yolk are firm, and time it.", "Scramble on low heat, stirring."], "Both came out as you wanted.", { link: COOK }),
      step("rice", "Rice or pasta", "cook rice or pasta without guessing", ["Follow the packet once and note the water and time.", "Taste before draining pasta."], "You did it on two different days."),
      step("fry", "Fry vegetables", "stir-fry vegetables that still have bite", ["Cut to the same size.", "Heat the pan first and do not crowd it."], "Every piece was cooked and none burnt."),
      step("season", "Season and taste", "fix a dish that tastes flat", ["Add a little salt, taste, then try something sour such as lemon.", "Change one thing at a time."], "You improved a dish by tasting as you went.", { link: COOK }),
      step("dressing", "A dressing and salad", "make a dressing from scratch", ["Start with three parts oil to one part vinegar or lemon.", "Adjust to taste."], "Someone ate the salad and you would make it again."),
      step("roast", "Roast a tray", "roast vegetables until browned", ["Toss in a little oil, spread in one layer.", "Turn once."], "They were browned and soft inside.", { link: BOOK }),
      step("soup", "Simmer a soup", "make soup from what I have", ["Soften onion, add vegetables and stock, simmer until tender."], "You made a soup without buying much.", { link: RECIPES }),
      step("sauce", "A tomato or lentil sauce", "make one sauce I can reuse", ["Simmer slowly and stir so it does not catch."], "You used it in two meals."),
      step("chicken", "Cook meat or fish, or beans, fully", "cook a protein safely", ["Use a thermometer for meat and fish.", "No meat? Cook dried or tinned beans following the packet; dried kidney beans must be soaked and boiled hard."], "It reached the safe temperature, or the beans were fully tender.", { stop: "If you are not sure meat is cooked through, keep cooking and check again. Colour is not enough." }),
      step("leftovers", "Store and reheat leftovers", "keep and reheat leftovers safely", ["Split into shallow boxes, label the date, chill within 2 hours.", "Reheat until 74°C / 165°F all through."], "You stored a meal and ate it safely within 3 days."),
      step("meal", "Cook a full meal for someone", "plan and cook a balanced meal", ["Pick a protein, a vegetable and a starch.", "Ask about allergies first.", "Work backwards from the time you want to eat."], "Everything was ready close together and you saved it in your cookbook.", { link: BOOK }),
    ],
  },
  {
    id: "home-care",
    group: "practical",
    title: "Home care and simple repairs",
    blurb: "Keep a home clean and handle small problems, and know when to call someone.",
    area: "life",
    safety: [
      "Gas: never repair it yourself. If you smell gas, open windows, do not use flames or switches, leave, and call your gas emergency number (UK: 0800 111 999).",
      "Mains electricity: leave the work to a qualified electrician.",
      "Never mix bleach with other cleaners, and open a window.",
    ],
    sources: [
      { title: "HSE: gas safety for home owners (UK)", href: "https://www.hse.gov.uk/gas/domestic/faqownerocc.htm" },
      { title: "Electrical Safety First: advice for DIY (UK)", href: "https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/for-diy-ers" },
      { title: "CDC: cleaning and disinfecting with bleach", href: "https://www.cdc.gov/hygiene/about/cleaning-and-disinfecting-with-bleach.html" },
    ],
    tools: [ROUTINE, HOME],
    steps: [
      step("weekly", "A weekly clean", "keep a home clean with a weekly routine", ["Work from top to bottom, cleanest room to dirtiest.", "Add the weekly reminder."], "You followed the routine two weeks in a row.", { link: ROUTINE }),
      step("laundry", "Laundry and labels", "wash clothes without spoiling them", ["Read the care labels.", "Sort by colour and temperature."], "A full wash came out fine.", { link: HOME }),
      step("stains", "Treat a stain", "deal with a fresh stain", ["Blot, do not rub.", "Use cold water first and test cleaner on a hidden spot."], "You removed or reduced a real stain."),
      step("shutoffs", "Find the shut-offs", "find the water stop tap, fuse box and gas valve", ["Find each one now, not in an emergency.", "Label them and tell others in the home."], "You can walk to all of them.", { stop: "Do not take the cover off the fuse box. If a breaker keeps tripping, call an electrician." }),
      step("alarms", "Test the alarms", "test smoke and carbon monoxide alarms", ["Press the test button on each.", "Plan how you would get out."], "Every alarm sounded.", { reviewDays: 30 }),
      step("drain", "Clear a slow drain", "unblock a sink without chemicals", ["Remove what you can see.", "Use a plunger with some water in the sink."], "The water runs away freely.", { link: HOME, stop: "Call a plumber if water backs up elsewhere or the blockage returns quickly. Do not mix drain chemicals." }),
      step("toilet", "Stop a running toilet", "find why a toilet keeps running", ["Turn off the water to the toilet first.", "Lift the cistern lid gently and check the float and seal."], "It stopped running, or you booked a plumber.", { stop: "Call a plumber for leaks you cannot stop, or any sewage." }),
      step("hang", "Hang a shelf or picture", "fix something to a wall safely", ["Check for cables and pipes with a detector before drilling.", "Use fixings made for your wall type, and check it is level."], "It is level and holds its load.", { stop: "Do not drill above, below or beside sockets and switches. Ask your landlord first if you rent." }),
      step("call", "Know when to call a professional", "decide what to leave to an expert", ["Always call for gas, mains wiring, roofs, structural cracks, major leaks and spreading damp.", "Save the numbers of a plumber, an electrician and your landlord."], "The numbers are saved where you can find them."),
    ],
  },
  {
    id: "learner-driver",
    group: "practical",
    title: "Learner driver",
    blurb: "Track what you practise with a qualified person. The app does not teach you to drive.",
    area: "life",
    safety: [
      "Never use a phone or this app while driving.",
      "Only drive with the licence and supervision your country requires.",
    ],
    sources: [
      { title: "GOV.UK: The Highway Code (Great Britain; use your own country's official handbook)", href: "https://www.gov.uk/guidance/the-highway-code" },
      { title: "GOV.UK: learning to drive", href: "https://www.gov.uk/driving-lessons-learning-to-drive" },
    ],
    tools: [DRIVE],
    steps: [
      step("legal", "Get ready to learn", "meet the legal rules for learning", ["Check your licence, insurance, plates and who may supervise, on your government's site."], "You have what the law requires before your first drive."),
      step("handbook", "Read the official rules", "explain signs, priority and stopping distances", ["Use your country's official handbook, not an AI summary.", "Practise theory questions from official material."], "You read it and passed an official practice test."),
      step("safety-checks", "Check the car", "check tyres, lights, fluids and mirrors", ["Do the checks with your instructor using the car's handbook."], "You did the checks without prompting.", { inPerson: true }),
      step("control", "Move off, stop and steer", "control the car at low speed", ["Practise in a quiet place with a qualified person."], "Your instructor agrees it is smooth.", { inPerson: true, link: DRIVE }),
      step("junctions", "Junctions and roundabouts", "handle junctions and roundabouts", ["Mirrors, signal, position, speed, look."], "Your instructor agrees you do it safely.", { inPerson: true, link: DRIVE }),
      step("parking", "Parking and reversing", "park and reverse safely", ["Go slowly and keep looking all round."], "You did each manoeuvre on two different days.", { inPerson: true, link: DRIVE }),
      step("conditions", "Dark, rain and fast roads", "drive in harder conditions", ["Add one new condition at a time, with your instructor.", "Log each drive after parking."], "Your log shows practice in several conditions.", { inPerson: true, link: DRIVE }),
      step("independent", "Drive independently", "plan and drive a route with no prompts", ["Set the route before moving."], "Your instructor says you are ready for the test.", { inPerson: true, link: DRIVE }),
    ],
  },
  {
    id: "first-solo-trip",
    group: "practical",
    title: "Plan your first solo trip",
    blurb: "From choosing a place to handling a problem on the way.",
    area: "life",
    safety: [
      "Check your government's travel advice before booking and again before leaving.",
      "Someone you trust should have your plan.",
    ],
    sources: [{ title: "GOV.UK: foreign travel advice (for British nationals; use your own government's)", href: "https://www.gov.uk/foreign-travel-advice" }],
    tools: [TRIP, TALK],
    steps: [
      step("choose", "Choose a place and dates", "pick a trip that fits my time and comfort", ["Start small: one night, one direct journey."], "Place and dates are written down."),
      step("budget", "Make a budget", "estimate the whole cost with spare money", ["List travel, bed, food, local transport and a spare amount."], "You have a total you can afford.", { link: TRIP }),
      step("documents", "Sort documents and insurance", "check ID, entry rules and insurance", ["Use official government sites for entry rules."], "The document items are ticked.", { link: TRIP }),
      step("route", "Book and plan the route", "get from my door to the bed and back", ["Save bookings offline.", "Note the next option if a connection is missed."], "You can say each leg without looking.", { link: TRIP }),
      step("pack", "Pack and share the plan", "pack the essentials and tell someone", ["Medicines and documents in hand luggage.", "Send your plan to someone you trust."], "The checklist is complete.", { link: TRIP }),
      step("problems", "Practise when it goes wrong", "ask for help after a cancellation or lost bag", ["Roleplay a lost bag, directions and check-in.", "Keep receipts and ask the operator what you are entitled to."], "You practised two problems aloud.", { link: TALK }),
      step("go", "Take the trip", "travel on my own", ["Check the travel advice once more.", "Send a message when you arrive."], "You got there and back.", { link: TRIP }),
    ],
  },
];
