import type { Ladder, SkillLink, SkillStep } from "../types";

const step = (id: string, title: string, canDo: string, how: string[], doneWhen: string, extra: Partial<SkillStep> = {}): SkillStep => ({ id, title, canDo, how, doneWhen, ...extra });

const GENERAL = "General information, not financial, tax or legal advice. Rules differ by country, so check your country's official source.";
const PRIVATE = "Never type account numbers, card numbers or passwords into the app.";

const CHECK: SkillLink = { href: "/money", title: "Money start check" };
const MONTH: SkillLink = { href: "/money/practice", title: "Practice money month" };
const CALC: SkillLink = { href: "/money/calculators", title: "Money calculators" };
const BUDGET: SkillLink = { href: "/money/budget", title: "My budget sheet" };
const BOARD: SkillLink = { href: "/career", title: "Job-ready board" };
const CV: SkillLink = { href: "/career/cv", title: "CV builder" };
const CHOOSE: SkillLink = { href: "/career/choose", title: "Skill chooser" };
const INTERVIEW: SkillLink = { href: "/practice/interview", title: "Mock interview" };
const NEGOTIATE: SkillLink = { href: "/practice/negotiation", title: "Negotiation practice" };
const KNOWN: SkillLink = { href: "/path/known", title: "Get known" };

const CFPB = { title: "US Consumer Financial Protection Bureau: Your Money, Your Goals toolkit", href: "https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_financial-empowerment_toolkit.pdf" };
const SEC_INTRO = { title: "US Securities and Exchange Commission, Investor.gov: Introduction to investing", href: "https://www.investor.gov/introduction-investing" };
const SEC_SCAMS = { title: "Investor.gov: How to avoid investment scams", href: "https://www.investor.gov/protect-your-investments/fraud/protect-your-money" };
const FTC_JOBS = { title: "US Federal Trade Commission: Job scams", href: "https://consumer.ftc.gov/articles/job-scams" };
const NCS_CV = { title: "UK National Careers Service: How to write a CV", href: "https://nationalcareers.service.gov.uk/careers-advice/cv-sections" };
const NCS_JOBS = { title: "UK National Careers Service: Where to find job vacancies", href: "https://nationalcareers.service.gov.uk/careers-advice/advertised-job-vacancies" };

const ladder = (value: Omit<Ladder, "group" | "area">): Ladder => ({ group: "money", area: "life", ...value });

export const LADDERS: Ladder[] = [
  ladder({
    id: "money-budgeting",
    title: "Know where your money goes",
    blurb: "From noting what you spend to running a simple monthly plan.",
    safety: [GENERAL, PRIVATE],
    sources: [CFPB],
    tools: [CHECK, MONTH, BUDGET],
    steps: [
      step("practice", "Play a practice month", "make money choices for a month and see the result", ["Play the invented month once.", "Play it again and change one choice."], "You finished a month without borrowing.", { link: MONTH }),
      step("track", "Note three days of spending", "say what I spent in the last three days", ["Write down each thing you pay for, on paper or your phone.", "Do not try to change anything yet."], "You have three full days written down."),
      step("bills", "List your regular bills", "list my regular bills and when they are due", ["Look at last month's statements or receipts.", "Write each bill, its amount and its day."], "Every regular bill is on one list."),
      step("sheet", "Fill in one month", "show what comes in and goes out in a month", ["Enter money in, then money out.", "Look at what is left."], "You saved one month on your budget sheet.", { link: BUDGET }),
      step("cut", "Cut or cancel one cost", "find a cost to reduce and do it", ["Pick one bill or habit you will not miss much.", "Cancel it, switch it or set a limit."], "The change is made, not just planned."),
      step("plan", "Plan before pay day", "decide where my money goes before it arrives", ["Set amounts for bills, food, other spending and saving.", "Move the bill money aside if your bank allows it."], "You wrote next month's plan before it started.", { link: BUDGET }),
      step("review", "Do a monthly money check", "compare my plan with what happened", ["Spend five minutes at month end.", "Change one thing in the next plan."], "You checked two months in a row.", { link: BUDGET, reviewDays: 30 }),
    ],
  }),
  ladder({
    id: "money-saving",
    title: "Save for surprises",
    blurb: "Build a small cushion so a surprise does not become a debt.",
    safety: [GENERAL, PRIVATE],
    sources: [CFPB, SEC_INTRO],
    tools: [BUDGET, CALC],
    steps: [
      step("target", "Choose a first target", "name an amount that would cover a common surprise", ["Think of a repair or bill that has caught you out.", "Choose a target you can reach, even a small one."], "Your target is written down."),
      step("place", "Keep it apart", "keep savings separate from spending money", ["Use a separate savings account or another safe place.", "Check fees and whether your country protects deposits."], "The money has its own place."),
      step("first", "Save the first amount", "put something aside this week", ["Move a small amount now.", "Any amount counts."], "Money is in the savings place."),
      step("auto", "Save on pay day", "save before I spend", ["Choose an amount.", "Set an automatic transfer, or move it yourself on pay day."], "It happened on two pay days."),
      step("reach", "Reach the first target", "pay a surprise bill without borrowing", ["Add to it each pay day.", "Use it only for real emergencies."], "The target amount is saved."),
      step("refill", "Use it and refill it", "use savings for an emergency and build them back", ["After using it, restart the transfer.", "Raise the target when life costs more."], "You reviewed the target this quarter.", { reviewDays: 90 }),
    ],
  }),
  ladder({
    id: "money-debt",
    title: "Get out of costly debt",
    blurb: "List what you owe, protect the essentials, and clear one debt at a time.",
    safety: [GENERAL, PRIVATE, "If you cannot pay rent, food, energy or minimum payments, get free debt advice from an official or charity service now. Do not borrow from a high-cost lender to pay another."],
    sources: [CFPB],
    tools: [CALC, BUDGET],
    steps: [
      step("list", "List every debt", "say what I owe and what each debt costs", ["For each: balance, interest rate, minimum payment, due day.", "Include money owed to people."], "Every debt is on one list."),
      step("minimum", "Cover the minimums", "pay every minimum on time", ["Put each due day in your tasks.", "Pay essentials first: home, food, energy."], "A full month with no missed payment.", { stop: "If you cannot, contact a free debt advice service and tell your lenders early." }),
      step("order", "Choose an order", "explain which debt I will clear first and why", ["Compare highest interest rate first with smallest balance first.", "Highest rate usually costs less. Smallest balance gives an early win."], "You picked one and wrote it down.", { link: CALC }),
      step("extra", "Pay something extra", "pay more than the minimum on one debt", ["Find a small extra amount in your budget.", "Check for early repayment charges first."], "One extra payment is made."),
      step("ask", "Ask a lender for better terms", "ask a lender about a lower rate or a plan", ["Prepare what you can afford each month.", "Ask, and get the answer in writing."], "You made the call or sent the message."),
      step("clear", "Clear the first debt", "finish one debt and move its payment to the next", ["Keep paying the same total.", "Move the freed money to the next debt."], "One debt is at zero."),
    ],
  }),
  ladder({
    id: "money-pay-tax",
    title: "Understand your pay and tax",
    blurb: "Read your payslip, find the official rules, and never miss a deadline.",
    safety: [GENERAL, "Tax rules differ by country and change every year. Use your tax authority's own site, or a qualified adviser."],
    sources: [{ title: "Your own country's tax authority website (rules differ by country)" }, CFPB],
    steps: [
      step("gross-net", "Gross and net pay", "explain the difference between pay before and after deductions", ["Find both figures on a payslip or a sample one."], "You can explain the difference to someone."),
      step("payslip", "Read every line", "explain each line on my payslip", ["Mark any line you do not understand.", "Look it up on an official site or ask payroll."], "No line is a mystery."),
      step("official", "Find the official source", "find my tax authority's website and help line", ["Check the address carefully.", "Bookmark it."], "You opened the official guidance for your situation."),
      step("file", "Know if you must file", "say whether I must file a return and by when", ["Use the official guidance for your work type.", "Put the deadline in your tasks."], "You know the answer and the date is saved.", { link: { href: "/tasks", title: "Tasks" }, stop: "If you are self-employed, have several incomes or are unsure, ask a qualified adviser." }),
      step("records", "Keep your papers", "find last year's pay and tax papers in a few minutes", ["Make one folder.", "Keep payslips, statements and receipts the rules ask for."], "The folder exists and holds this year's papers."),
      step("yearly", "Check once a year", "check my tax position each year", ["Read what changed on the official site.", "Check your tax code or equivalent if your country uses one."], "Checked this year.", { reviewDays: 365 }),
    ],
  }),
  ladder({
    id: "money-investing",
    title: "Start investing carefully",
    blurb: "Understand risk, fees and scams before any money goes in. The app does not recommend investments.",
    safety: [GENERAL, "Investments can fall in value and you can lose money. Clear costly debt and keep an emergency fund first."],
    sources: [SEC_INTRO, SEC_SCAMS],
    tools: [CALC],
    steps: [
      step("ready", "Check you are ready", "show I have an emergency fund and no costly debt", ["Look at your savings and your debt list.", "If either is not ready, do those ladders first."], "Both are in place."),
      step("basics", "Saving or investing", "explain the difference between saving and investing, and what risk means", ["Read the introduction from an official investor education site."], "You explained it to someone."),
      step("growth", "See compounding and fees", "show how time and fees change a result", ["Try the growth calculator for 10 and 30 years.", "Change the fee and compare."], "You saw how much a small fee costs over time.", { link: CALC }),
      step("scams", "Spot a scam", "name the warning signs of an investment scam", ["Watch for guaranteed high returns, pressure to act now, and fees to get your money out."], "You can name three signs."),
      step("check-firm", "Check who you deal with", "check that a firm is authorised", ["Find your financial regulator's official register.", "Look up one firm."], "You looked a firm up on the register."),
      step("own-plan", "Write your own rules", "say what the money is for, for how long, and what loss I could bear", ["Write three lines before choosing anything.", "Consider an employer pension match if you have one."], "Your three lines are written.", { stop: "For large sums or if you are unsure, use an authorised adviser." }),
    ],
  }),
  ladder({
    id: "money-paid-skill",
    title: "Learn a skill people pay for",
    blurb: "Try before you commit, then build proof that you can do it.",
    safety: ["Demand and pay differ by place. Check them with official careers sources before spending money on a course."],
    sources: [{ title: "O*NET OnLine (US Department of Labor)", href: "https://www.onetonline.org/" }, { title: "UK National Careers Service", href: "https://nationalcareers.service.gov.uk/" }],
    tools: [CHOOSE, BOARD, KNOWN],
    steps: [
      step("choose", "Pick three to try", "name three skills I could try", ["Answer the chooser.", "Pick one to start."], "You chose one for a trial.", { link: CHOOSE }),
      step("trial", "Do a one-week trial", "say whether I enjoy the work after trying it", ["Do the trial task.", "Note what you liked and disliked."], "The trial task is finished."),
      step("ask", "Talk to someone who does it", "describe what the job is really like", ["Ask one person for 15 minutes.", "Ask what a beginner must be able to do."], "You had the conversation."),
      step("demand", "Check demand and pay", "show a source for demand and pay where I live", ["Look at an official careers site.", "Read five real adverts."], "You have the source and five adverts."),
      step("basics", "Learn the basics", "do a basic task in this skill without step by step help", ["Choose one course or plan.", "Practise every week."], "You did a task on your own."),
      step("proof", "Make something to show", "show a finished piece of work", ["Make one small real thing.", "Record it so it can go on your CV."], "It is saved as an entry you can show.", { link: KNOWN }),
      step("paid", "Do it for someone", "do the work for a real person", ["Volunteer or take a small agreed job.", "Ask for honest feedback."], "Someone used your work.", { stop: "Check age limits, licences and tax rules before taking payment." }),
    ],
  }),
  ladder({
    id: "money-job-ready",
    title: "Get ready for a job and apply",
    blurb: "From an advert to an application, interview and follow-up.",
    safety: ["An honest employer does not ask you to pay to get a job. Do not send identity or bank details before you have checked the employer."],
    sources: [NCS_CV, NCS_JOBS, FTC_JOBS],
    tools: [BOARD, CV, INTERVIEW],
    steps: [
      step("advert", "Break down one advert", "list what a job advert asks for", ["Add the job to your board.", "Mark each skill: can show, learning or missing."], "Every skill in one advert is marked.", { link: BOARD }),
      step("gap", "Close one gap", "show a skill I could not show before", ["Pick one missing skill.", "Practise it and keep the result."], "One skill moved to can show.", { link: BOARD }),
      step("cv", "Write your CV", "hand over a CV with only true facts in it", ["Keep it short and clear.", "Match it to the job."], "You saved and read through your CV.", { link: CV }),
      step("feedback", "Get one person to read it", "explain every line of my CV", ["Ask someone who hires or does the work.", "Change one thing."], "Someone else has read it."),
      step("apply", "Send an application", "apply for a real job", ["Follow the advert's instructions.", "Add it to your tracker with a follow-up date."], "The application is sent.", { link: BOARD }),
      step("mock", "Practise the interview", "answer common questions aloud", ["Paste the advert into the mock interview.", "Redo your weakest answer."], "You finished one mock interview.", { link: INTERVIEW, reviewDays: 30 }),
      step("follow-up", "Follow up", "send a short, polite follow-up", ["Wait until the date you set.", "Ask about the next step."], "The message is sent."),
      step("learn", "Learn from a real interview", "write down what I was asked and what to improve", ["The same day, note the questions.", "Run a mock from your notes."], "Your notes are saved in the tracker.", { link: BOARD }),
    ],
  }),
  ladder({
    id: "money-fair-pay",
    title: "Ask for fair pay",
    blurb: "Know your figures, practise the words, then ask.",
    safety: ["Employment rules differ by country. Get an offer in writing before you give up another job."],
    sources: [{ title: "Your country's official careers service and employment rights pages" }],
    tools: [NEGOTIATE],
    steps: [
      step("range", "Find the going rate", "give a pay range for a job with a source", ["Look at adverts and an official careers source."], "You have a range and where it came from."),
      step("floor", "Set your lowest yes", "say the lowest offer I would accept", ["Work out your real monthly costs.", "Write the number privately."], "You decided before any talk.", { link: BUDGET }),
      step("words", "Prepare your reasons", "give two facts that support what I ask", ["Use results you can show."], "Two facts are written."),
      step("rehearse", "Rehearse the talk", "ask for a figure aloud and handle a no", ["Practise twice.", "Say the number, then stop talking."], "You practised a yes and a no.", { link: NEGOTIATE }),
      step("ask", "Ask for real", "ask for pay, a rate or a raise", ["Choose a good moment.", "Ask once, clearly."], "You asked, whatever the answer."),
    ],
  }),
];
