import type { Ladder, SkillStep } from "../types";

const DRILLS = { href: "/practice/safety-training", title: "Safety drills and courses" };

/** A step that can only be done with a qualified instructor present. */
const course = (id: string, title: string, canDo: string, how: string[], stop?: string): SkillStep => ({
  id,
  title,
  canDo,
  how,
  doneWhen: "A qualified instructor watched you do it and said you did it.",
  inPerson: true,
  reviewDays: 365,
  stop,
});

export const LADDERS: Ladder[] = [
  {
    id: "self-defence",
    group: "safety",
    title: "Self-defence and staying safe",
    blurb: "Notice, avoid, leave and get help first. Physical skills are learned in a class.",
    area: "body",
    safety: [
      "In danger now? Get away if you can and call your emergency number (for example 999, 112 or 911).",
      "Leaving and getting help is always a good outcome. Property is not worth your safety.",
      "This ladder does not teach you to fight. Never practise strikes, holds or weapons on anyone without an instructor.",
    ],
    sources: [
      { title: "GOV.UK: Using reasonable force against intruders (England and Wales)", href: "https://www.gov.uk/reasonable-force-against-intruders" },
      { title: "Suzy Lamplugh Trust: personal safety", href: "https://www.suzylamplugh.org/" },
    ],
    tools: [DRILLS, { href: "/practice/martial-arts", title: "Boxing Coach (movement only)" }],
    steps: [
      { id: "notice", title: "Notice your surroundings", canDo: "say where the exits are and who is near when I arrive somewhere", how: ["When you arrive, find two ways out.", "Keep your phone and headphones from taking all your attention in quiet places."], doneWhen: "You did it in two different places.", link: DRILLS, reviewDays: 90 },
      { id: "plan", title: "Make a personal safety plan", canDo: "name who I would call and where I would go if I felt unsafe", how: ["Choose a person to contact and a safe place on routes you use.", "Tell someone when you expect to arrive.", "Write the plan in the private note."], doneWhen: "Your contact knows they are your contact.", reviewDays: 180 },
      { id: "leave", title: "Choose to leave early", canDo: "leave a situation that feels wrong without waiting to be sure", how: ["Decide on a simple line, such as \"I have to go\".", "Move towards people and light.", "If someone wants your things, let them have them and get away."], doneWhen: "You practised the line and the exit at home or used them for real." },
      { id: "voice", title: "Set a boundary out loud", canDo: "say \"Stop. Stay back.\" clearly and loudly", how: ["Stand tall, hands open in front of you.", "Say one short sentence, loudly, and repeat it.", "Practise where nobody will be alarmed."], doneWhen: "You said it at full voice on two different days.", reviewDays: 180 },
      { id: "help", title: "Get help clearly", canDo: "call for help and say where I am and what is happening", how: ["Ask one named person: \"You in the red coat, call the police.\"", "Learn how your phone's emergency call works.", "Say the place first."], doneWhen: "You rehearsed the call without dialling.", reviewDays: 180 },
      { id: "law", title: "Check the law where you live", canDo: "say what my local law allows in self-defence", how: ["Read an official government or police page for your country.", "In England and Wales the test is reasonable force; other places differ.", "Ask a solicitor or advice service if unsure."], doneWhen: "You wrote down the official page you read.", reviewDays: 365 },
      { id: "find-class", title: "Choose a class", canDo: "pick a beginner class with safe rules", how: ["Ask about the instructor's qualification and insurance.", "Ask how sparring is controlled and whether beginners can skip it.", "For under 18s, ask for the safeguarding policy.", "Record your booking under Safety drills and courses."], doneWhen: "You booked or attended a trial class.", link: DRILLS },
      course("class", "Practise escapes and contact in class", "escape a basic grab, as taught by my instructor", ["Learn grabs, holds, ground positions and strikes only in class.", "Tell the instructor about injuries first."], "Stop at once for chest pain, dizziness or a knock to the head, and get medical advice."),
    ],
  },
  {
    id: "swimming",
    group: "safety",
    title: "Swimming",
    blurb: "From first lesson to looking after yourself in the water. In-water steps need an instructor.",
    area: "body",
    safety: [
      "Never swim alone. Use lifeguarded water.",
      "Non-swimmers learn only with a qualified swimming instructor.",
      "No breath-holding challenges.",
      "Someone in trouble in the water: call your emergency number (at the UK coast, 999 and ask for the Coastguard). Do not go in after them.",
    ],
    sources: [
      { title: "RNLI: Float to Live (UK)", href: "https://rnli.org/water-safety/float" },
      { title: "American Red Cross: water safety, reach or throw, don't go", href: "https://www.redcross.org/take-a-class/teach-water-safety/whale-tales" },
    ],
    tools: [DRILLS],
    steps: [
      { id: "rules", title: "Know the water safety rules", canDo: "explain the water rules before going near water", how: ["Swim only where there is a lifeguard, and never alone.", "Check signs and flags; on UK beaches swim between the red and yellow flags.", "Cold water can take your breath away, even on a warm day."], doneWhen: "You explained the rules to someone.", link: DRILLS, reviewDays: 180 },
      { id: "float-know", title: "Learn Float to Live", canDo: "describe what to do if I fall into water", how: ["Tilt your head back with ears under.", "Relax and try to breathe normally until the cold shock passes.", "Then call for help, or swim to safety if you can."], doneWhen: "You can say the steps without looking.", reviewDays: 90 },
      { id: "book", title: "Book lessons", canDo: "book lessons with a qualified instructor", how: ["Tell them honestly what you can do and any health problem.", "Record the booking under Safety drills and courses."], doneWhen: "You have a lesson date.", link: DRILLS },
      course("confidence", "Be comfortable in shallow water", "put my face in and breathe out in shallow water", ["Do this in your lesson.", "Write what your instructor said in the note."]),
      course("float", "Float and stand up again", "float on my back and get back to my feet", ["Learn it with your instructor beside you."]),
      course("glide", "Move and breathe", "swim a short distance while breathing", ["Follow your instructor's order: glide, kick, arms, breathing."]),
      course("tread", "Tread water", "tread water calmly in deep water", ["Only when your instructor says you are ready."]),
      course("distance", "Swim 25 metres", "swim 25 metres without stopping", ["Ask your instructor to watch and confirm it."]),
    ],
  },
  {
    id: "first-aid",
    group: "safety",
    title: "First aid: CPR, bleeding, burns, choking",
    blurb: "Know what to do first, then learn it hands-on in a course.",
    area: "body",
    safety: [
      "Emergency: call first (999, 112 or 911 depending on your country). The call handler will guide you.",
      "These are reminders from UK sources, not training. Guidance differs by country and changes.",
      "Never practise chest compressions, abdominal thrusts or back blows on a real person.",
      "This app never certifies you. Take an in-person course with a manikin.",
    ],
    sources: [
      { title: "Resuscitation Council UK: 2025 adult basic life support", href: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines" },
      { title: "Resuscitation Council UK: 2025 paediatric basic life support", href: "https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/paediatric-basic-life-support-guidelines" },
      { title: "NHS: Burns and scalds", href: "https://www.nhs.uk/conditions/burns-and-scalds/" },
      { title: "British Red Cross: Bleeding heavily", href: "https://www.redcross.org.uk/first-aid/learn-first-aid/bleeding-heavily" },
      { title: "British Red Cross: Choking", href: "https://www.redcross.org.uk/first-aid/learn-first-aid/choking" },
      { title: "British Red Cross: Choking baby", href: "https://www.redcross.org.uk/first-aid/learn-first-aid-for-babies-and-children/choking-baby" },
    ],
    tools: [DRILLS],
    steps: [
      { id: "call", title: "Call for help", canDo: "call the emergency number and say where I am", how: ["Check it is safe for you.", "Call your emergency number on speaker and follow the call handler.", "Learn your local number."], doneWhen: "You said your number and address from memory.", reviewDays: 180 },
      { id: "cpr-know", title: "Adult CPR: what to do", canDo: "say what to do for an adult who is unresponsive", how: ["Call 999 (or your number) for anyone unresponsive, and send someone for a defibrillator.", "If breathing is not normal, start chest compressions.", "Push in the centre of the chest, 100 to 120 a minute, 5 to 6 cm deep.", "Switch the defibrillator on and follow its voice.", "Children and babies differ: CPR starts with 5 rescue breaths. Follow the call handler and take a course that covers children."], doneWhen: "You can say the order without looking.", link: DRILLS, reviewDays: 90 },
      { id: "bleeding", title: "Severe bleeding", canDo: "say what to do for heavy bleeding", how: ["Press firmly on the wound and keep pressing.", "Call your emergency number.", "Do not pull out an object stuck in the wound; press around it."], doneWhen: "You can say the steps without looking.", reviewDays: 90, stop: "Heavy bleeding is an emergency. Call first." },
      { id: "burns", title: "Burns and scalds", canDo: "say how to cool a burn", how: ["Cool under cool running water for 20 minutes, as soon as possible.", "Take off nearby clothing or jewellery, but nothing stuck to the skin.", "Cover loosely with cling film once cooled."], doneWhen: "You can say the steps without looking.", reviewDays: 90, stop: "Call 999 (or your number) for large or deep burns, burns to the face or genitals, and chemical or electrical burns." },
      { id: "choking", title: "Choking", canDo: "say what to do when someone is choking", how: ["Cannot cough, speak or breathe: call for help.", "Adult or child over 1: up to 5 back blows, then up to 5 abdominal thrusts, and repeat.", "Baby under 1: up to 5 back blows, then up to 5 chest thrusts. Never abdominal thrusts on a baby.", "Keep the call handler on the line; if they become unresponsive, start CPR."], doneWhen: "You can say the adult and baby difference without looking.", link: DRILLS, reviewDays: 90 },
      { id: "kit", title: "Find your kit and defibrillator", canDo: "say where the nearest first aid kit and defibrillator are", how: ["Check home, work and places you visit often.", "Write them in the private note."], doneWhen: "You saw them yourself.", reviewDays: 180 },
      { id: "book", title: "Book a course", canDo: "book an in-person first aid course", how: ["Look for a Red Cross, St John Ambulance or other accredited course with manikin practice.", "Record it under Safety drills and courses."], doneWhen: "You have a date.", link: DRILLS },
      course("course", "Practise hands-on on a course", "give CPR and choking first aid on a manikin", ["Attend the course and ask to repeat anything unsure.", "Record the certificate expiry date."]),
    ],
  },
];
