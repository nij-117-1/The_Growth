/** Short made-up talks for listening practice, easiest first. Fixed text, no AI. */
export const TALKS = [
  {
    id: "parcel",
    title: "A missed parcel (slower)",
    rate: 0.85,
    text: "So, I waited at home all morning for that parcel. I even moved my doctor's appointment. Then I found a card saying nobody was in. I was right here! Now I have to go across town on Saturday, which was the one day I wanted to rest.",
    point: "They stayed in for a delivery, it was marked as missed, and now they lose their rest day.",
    feeling: "Frustrated, and a bit unheard.",
    question: "When do you need what is in the parcel?",
  },
  {
    id: "rota",
    title: "A change at work",
    rate: 1,
    text: "Quick update on the rota. From next month we are moving the late shift to start an hour earlier. I know some of you pick up children, so nothing is final until Friday. If it causes you a real problem, come and tell me. I would rather adjust it now than find out in week two.",
    point: "The late shift may start an hour earlier; say by Friday if that is a problem.",
    feeling: "Careful and open, a little worried about how it lands.",
    question: "What would you change if someone cannot make the earlier start?",
  },
  {
    id: "garden",
    title: "A friend's news",
    rate: 1,
    text: "You know the allotment I put my name down for? Three years ago. They rang yesterday. It is mine! It is completely overgrown, there is a broken shed, and honestly I have no idea where to begin. But I walked round it last night until it got dark.",
    point: "After three years they got an allotment, and it needs a lot of work.",
    feeling: "Delighted, slightly overwhelmed.",
    question: "What do you most want to grow there?",
  },
  {
    id: "meeting",
    title: "Two ideas at once (faster)",
    rate: 1.1,
    text: "I like the new booking form, I really do, it is much quicker. My only thing is that people over the phone cannot use it, and that is about half of our regulars. So before we switch the phone line off, could we try both for a month and count who uses what?",
    point: "Keep the phone line for a month alongside the new form and measure use.",
    feeling: "Supportive but concerned for some customers.",
    question: "How should we count the phone bookings during the trial?",
  },
] as const;
