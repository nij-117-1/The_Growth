import type { Ladder, SkillLink, SkillStep } from "../types";

const step = (id: string, title: string, canDo: string, how: string[], doneWhen: string, extra: Partial<SkillStep> = {}): SkillStep => ({ id, title, canDo, how, doneWhen, ...extra });
const link = (href: string, title: string): SkillLink => ({ href, title });

const BODY = link("/body", "Body page and 5 minute check");
const TIMER = (preset: string, title: string) => link(`/body/timer?preset=${preset}`, title);
const EXERCISE_SAFETY = [
  "Stop for chest pain, faintness, unusual breathlessness or sharp pain, and get medical help. Call your local emergency number if it is severe.",
  "With a heart, lung or joint condition, during pregnancy, or after a long break, ask a doctor or physiotherapist before starting.",
];
const WHO = { title: "WHO guidelines on physical activity", href: "https://www.who.int/initiatives/behealthy/physical-activity" };

export const LADDERS: Ladder[] = [
  {
    id: "strength", group: "body", area: "body", title: "Strength", blurb: "Get stronger at home, from your first wall push-up.",
    safety: EXERCISE_SAFETY,
    sources: [{ title: "NHS: strength exercises", href: "https://www.nhs.uk/live-well/exercise/strength-exercises/" }, { title: "NHS: Strength and Flex videos", href: "https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/" }, WHO],
    tools: [BODY, TIMER("strength", "Strength circuit timer")],
    steps: [
      step("warm-up", "Warm up first", "warm up for 5 minutes before exercise", ["March on the spot, circle your shoulders and hips, and do a few easy knee bends.", "Start gently and build up."], "You warmed up before three sessions"),
      step("sit-stand", "Sit to stand", "stand up from a chair 8 times without using my hands", ["Sit near the front of a steady chair, feet hip width apart.", "Lean forward a little, stand up, then sit down slowly.", "Use your hands at first if you need to."], "8 smooth repetitions on two days", { link: TIMER("strength", "Strength circuit timer") }),
      step("wall-push", "Wall push-up", "do 10 wall push-ups with a straight body", ["Hands on a wall at shoulder height, step back a little.", "Bend your elbows to bring your chest towards the wall, then push away."], "2 sets of 10 on two days"),
      step("bridge", "Glute bridge", "lift my hips from the floor 10 times", ["Lie on your back, knees bent, feet flat.", "Squeeze your bottom and lift your hips, then lower slowly."], "2 sets of 10 on two days"),
      step("row", "Pull something", "row a backpack 10 times with a flat back", ["Fill a backpack lightly.", "Hinge at the hips with a flat back and pull the bag towards your ribs.", "Lower slowly."], "2 sets of 10 on two days"),
      step("core", "Dead bug", "move opposite arm and leg while keeping my back still", ["Lie on your back, arms up, knees bent above hips.", "Slowly reach one arm and the other leg away, then swap."], "2 sets of 6 each side on two days"),
      step("squat", "Squat", "do 10 bodyweight squats with my heels down", ["Feet about shoulder width.", "Push your hips back and bend your knees as far as is comfortable.", "Stand up fully."], "2 sets of 10 on two days"),
      step("raised-push", "Raised push-up", "do 8 push-ups with hands on a table or step", ["Use something that cannot slide.", "Go lower as it gets easier."], "2 sets of 8 on two days"),
      step("floor-push", "Push-up from knees or toes", "do 5 floor push-ups with good form", ["Start on your knees.", "Keep a straight line from head to knees or heels."], "2 sets of 5 on two days"),
      step("routine", "Twice a week", "do a full-body strength session twice a week", ["Choose 4 or 5 moves covering push, pull, squat, hips and middle.", "Add a repetition or a set only when the last one felt controlled."], "Two sessions a week for 4 weeks", { link: BODY, reviewDays: 30 }),
    ],
  },
  {
    id: "stamina", group: "body", area: "body", title: "Stamina", blurb: "From a short walk to 30 minutes of walking or running.",
    safety: EXERCISE_SAFETY,
    sources: [{ title: "NHS: Couch to 5K running plan", href: "https://www.nhs.uk/live-well/exercise/running-and-aerobic-exercises/get-running-with-couch-to-5k/" }, WHO],
    tools: [BODY, TIMER("walk-run", "Walk and run timer")],
    steps: [
      step("walk-10", "10 minute brisk walk", "walk briskly for 10 minutes", ["Brisk means you can talk but not sing."], "Done on three days"),
      step("walk-20", "20 minute brisk walk", "walk briskly for 20 minutes", ["Add a few minutes at a time."], "Done on three days"),
      step("walk-30", "30 minute brisk walk", "walk briskly for 30 minutes", ["Three 10 minute walks also help if 30 is too long at first."], "Done on three days"),
      step("week-target", "A full active week", "be active for about 150 minutes in a week", ["This is the adult guidance. Ages 5 to 17: about 60 minutes a day.", "Walking, cycling, dancing and games all count."], "One week reached the target", { link: BODY }),
      step("run-1", "Short runs", "alternate 1 minute of running with 90 seconds of walking", ["Walk briskly for 5 minutes first.", "Do 8 rounds, running slowly.", "Leave a rest day between runs."], "Three sessions finished", { link: TIMER("walk-run", "Walk and run timer") }),
      step("run-3", "Longer runs", "run for 3 minutes at a time", ["Set your own times on the Practice log timer, or follow the NHS plan week by week.", "Repeat any week as often as you like."], "Three sessions finished"),
      step("run-8", "8 minute runs", "run for 8 minutes without stopping", ["Slow down rather than stop."], "Done on two days"),
      step("run-20", "20 minutes", "run or walk briskly for 20 to 30 minutes without stopping", ["Running is optional. Fast walking, cycling or swimming are fine."], "Done on two days"),
      step("retest", "Repeat your own test", "compare this month's walk or run with last month's", ["Use the same route or time, and compare only with yourself."], "You repeated the check a month later", { link: BODY, reviewDays: 30 }),
    ],
  },
  {
    id: "flexibility", group: "body", area: "body", title: "Flexibility", blurb: "Move more freely with short stretching routines.",
    safety: ["Stretch to mild tightness, never pain. Do not bounce.", "With a recent injury, surgery or a joint condition, ask a physiotherapist or doctor first."],
    sources: [{ title: "NHS: flexibility exercises", href: "https://www.nhs.uk/live-well/exercise/flexibility-exercises/" }, { title: "NHS: how to improve strength and flexibility", href: "https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/" }],
    tools: [BODY, TIMER("mobility-5", "5 minute stretch"), TIMER("mobility-10", "10 minute stretch"), TIMER("mobility-15", "15 minute stretch")],
    steps: [
      step("check", "Know your start", "say how far I can reach today", ["Do the toe reach, shoulder reach and squat checks on the Body page."], "Your check is saved", { link: BODY }),
      step("five", "5 minute routine", "finish a 5 minute stretch routine", ["Move gently for a minute first so you are warm.", "Breathe slowly in each hold."], "Done on three days", { link: TIMER("mobility-5", "5 minute stretch") }),
      step("legs", "Legs and calves", "stretch my thighs and calves with good form", ["Hold a wall or chair for balance."], "Done on three days"),
      step("ten", "10 minute routine", "finish a 10 minute stretch routine", ["Include hips and upper back."], "Done on three days", { link: TIMER("mobility-10", "10 minute stretch") }),
      step("fifteen", "15 minute routine", "finish a 15 minute routine", ["Spend extra time where you feel stiff, without forcing."], "Done on two days", { link: TIMER("mobility-15", "15 minute stretch") }),
      step("retest", "Repeat the checks", "compare my reach with a month ago", ["Same time of day, warmed the same way."], "A second check is saved a month after the first", { link: BODY, reviewDays: 30 }),
    ],
  },
  {
    id: "sleep", group: "body", area: "body", title: "Sleep", blurb: "Regular times and a calmer evening.",
    safety: ["See a doctor if poor sleep lasts for weeks and affects your days, if you stop breathing or snore loudly in sleep, or feel sleepy while driving."],
    sources: [{ title: "CDC: about sleep", href: "https://www.cdc.gov/sleep/about/index.html" }, { title: "NHLBI: how much sleep is enough", href: "https://www.nhlbi.nih.gov/health/sleep/how-much-sleep" }, { title: "NHS: how to fall asleep faster and sleep better", href: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/" }],
    tools: [link("/body/sleep", "Sleep log and trend"), link("/tools/reminders", "Reminders")],
    steps: [
      step("log", "Notice your sleep", "say what time I slept and woke this week", ["Log bed and wake time each morning. Rough times are fine."], "7 nights logged", { link: link("/body/sleep", "Sleep log") }),
      step("wake", "Steady wake time", "get up at about the same time every day", ["Pick a time you can keep at weekends too."], "5 mornings in a week within about an hour"),
      step("bedtime", "Set a bedtime", "choose a bedtime that gives enough hours", ["Count back from your wake time: adults 7 or more hours, teenagers 8 to 10."], "Target bedtime saved", { link: link("/body/sleep", "Set bedtime") }),
      step("wind-down", "Wind down", "spend the last 30 minutes before bed quietly", ["Dim lights, put screens away, do something calm."], "5 nights in a week"),
      step("caffeine", "Watch caffeine and alcohol", "avoid caffeine later in the day", ["Tea, coffee, cola and energy drinks all count.", "Alcohol can make sleep worse."], "5 days in a week"),
      step("room", "A restful room", "make my room dark, quiet and comfortably cool", ["Curtains, an eye mask or earplugs can help."], "You changed one thing and kept it"),
      step("experiment", "Test one change", "try one change for 5 nights and compare", ["Use the weekly experiment. It shows a pattern, not proof."], "One experiment finished", { link: link("/body/sleep", "Weekly experiment"), reviewDays: 60 }),
    ],
  },
  {
    id: "nutrition", group: "body", area: "body", title: "Eating well", blurb: "Balanced plates first. Counting calories is optional.",
    safety: ["If food, weight or body shape is causing you worry, or you skip or purge meals, talk to a doctor or an eating disorder support service.", "Food allergies, diabetes, pregnancy and other conditions need personal advice from a professional.", "Under 18: do not diet to lose weight without medical advice."],
    sources: [{ title: "NHS: the Eatwell Guide (UK)", href: "https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/the-eatwell-guide/" }, { title: "NHS: how to get more fibre", href: "https://www.nhs.uk/live-well/eat-well/digestive-health/how-to-get-more-fibre-into-your-diet/" }, { title: "NICE: overweight and obesity management (UK)", href: "https://www.nice.org.uk/guidance/ng246" }],
    tools: [link("/body", "Plate habits and water"), link("/tools/food-diary", "Food diary"), link("/tools/recipe-finder", "Recipe finder"), link("/tools/ingredients", "Ingredient checker")],
    steps: [
      step("water", "Drink through the day", "drink enough fluid through the day", ["UK advice is about 6 to 8 glasses, more when hot or active."], "3 days tracked", { link: link("/body", "Water counter") }),
      step("two-veg", "Vegetables twice", "eat vegetables or fruit at two meals a day", ["Frozen and tinned count."], "5 days in a week", { link: link("/body", "Plate habits") }),
      step("five-a-day", "5 a day", "eat 5 portions of fruit and vegetables in a day", ["A portion is about 80 g."], "3 days in a week"),
      step("plate", "Balanced plate", "put together a plate with vegetables, a starch and a protein", ["About a third vegetables and fruit, about a third starchy foods, some protein and dairy or alternatives."], "3 meals on different days"),
      step("fibre", "More fibre", "choose a higher fibre food in place of a low fibre one", ["Wholegrain bread or pasta, oats, beans, lentils, fruit with skin."], "3 swaps made"),
      step("labels", "Read a label", "compare salt and sugar on two packets", ["Compare per 100 g."], "Compared two products", { link: link("/tools/ingredients", "Ingredient checker") }),
      step("cook", "Plan and cook", "cook 3 simple balanced meals", ["Pick meals you like and can afford."], "3 meals cooked", { link: link("/tools/recipe-finder", "Recipe finder"), reviewDays: 60 }),
    ],
  },
  {
    id: "hygiene", group: "body", area: "body", title: "Hygiene", blurb: "Small daily care for your teeth, skin and health. Take what helps.",
    safety: ["See a dentist for bleeding gums or tooth pain that continues, and a doctor for sores, rashes or infections that do not heal."],
    sources: [{ title: "NHS: how to keep your teeth clean", href: "https://www.nhs.uk/live-well/healthy-teeth-and-gums/how-to-keep-your-teeth-clean/" }, { title: "CDC: handwashing", href: "https://www.cdc.gov/clean-hands/about/index.html" }],
    tools: [link("/tools/reminders", "Reminders, with calendar files")],
    steps: [
      step("hands", "Wash your hands", "wash my hands properly for 20 seconds", ["Wet, soap, scrub all parts for at least 20 seconds, rinse, dry.", "Before food, and after the toilet, coughing or rubbish."], "You did it through one full day"),
      step("teeth", "Brush twice a day", "brush for 2 minutes morning and night", ["Use fluoride toothpaste, last thing at night and one other time.", "Spit, do not rinse."], "7 days in a row or close to it", { link: link("/tools/reminders", "Teeth reminder") }),
      step("between", "Clean between teeth", "clean between my teeth daily", ["Use interdental brushes or floss, gently.", "Ask a dentist to show you the right size."], "5 days in a week"),
      step("wash", "Wash and fresh clothes", "keep a washing routine with clean underwear and socks", ["Bath, shower or a basin wash all work. Dry skin folds and feet."], "A week of your own routine"),
      step("nails", "Nails and small items", "keep nails short and clean and not share razors or toothbrushes", ["Change your toothbrush about every 3 months."], "Checked once", { reviewDays: 90 }),
      step("checks", "Check-ups", "book dental and eye checks when due", ["How often depends on you and your country. Ask your dentist and optician."], "Next dates written in your calendar", { reviewDays: 180 }),
    ],
  },
];
