/** Fixed "what would you do?" scenes. Not written by AI. The first option is the safe answer. */
export interface Scene {
  id: string;
  topic: "Staying safe" | "Water" | "First aid";
  question: string;
  options: [string, string, string];
  why: string;
}

export const SCENES: Scene[] = [
  { id: "follow", topic: "Staying safe", question: "You think someone has been following you for a few streets.", options: ["Go into a busy, lit place and call someone or the police", "Turn round and confront them", "Take the quiet shortcut to get home faster"], why: "Get to people and help. Do not lead them somewhere quiet." },
  { id: "bag", topic: "Staying safe", question: "Someone demands your bag and looks ready to hurt you.", options: ["Give it up, get away, then call the police", "Pull the bag back hard", "Try a punch you practised"], why: "Property is not worth your safety." },
  { id: "row", topic: "Staying safe", question: "A stranger is shouting at you and coming closer.", options: ["Step back, say \"Stop, stay back\", and move to an exit and people", "Shout insults back", "Stand still and say nothing until it ends"], why: "Make space, be clear and leave." },
  { id: "friend", topic: "Water", question: "A friend is struggling in deep water and no lifeguard is near.", options: ["Call for help, then reach or throw something that floats", "Swim out and grab them", "Wait to see if they manage"], why: "Rescuers who go in can drown too." },
  { id: "fall", topic: "Water", question: "You fall into cold water.", options: ["Float on your back and get your breathing under control first", "Swim as hard as you can at once", "Hold your breath and dive"], why: "Cold shock passes. Floating keeps your airway clear." },
  { id: "down", topic: "First aid", question: "An adult collapses and does not respond. What comes first, once it is safe?", options: ["Call emergency services and send for a defibrillator", "Give them a drink", "Wait five minutes to see"], why: "Call first. The call handler guides you." },
  { id: "cut", topic: "First aid", question: "A deep cut is bleeding heavily.", options: ["Press firmly on it and call emergency services", "Rinse it under the tap for a long time", "Pull out whatever is stuck in it"], why: "Pressure and help. Leave stuck objects in place." },
  { id: "burn", topic: "First aid", question: "Someone spills boiling water on their arm.", options: ["Cool it under cool running water for 20 minutes", "Put butter on it", "Hold ice directly on it"], why: "Cool water for 20 minutes is the NHS advice." },
  { id: "baby", topic: "First aid", question: "A baby under 1 is choking and back blows have not worked.", options: ["Give chest thrusts and get emergency help", "Give abdominal thrusts", "Sweep blindly inside the mouth with a finger"], why: "Never use abdominal thrusts on a baby." },
];
