# Vision discovery

Use this to understand what the user wants before designing anything. The goal is a Vision brief the user recognizes as their own.

## How to ask
- Ask 2 to 4 questions at a time, not a form of 20. Start with the ones whose answers change the most.
- Offer a recommended answer or a guess first ("I would assume this is for you alone at first. Correct me if not."). People react faster than they invent.
- Prefer concrete prompts over abstract ones. "Walk me through the first five minutes of a new user" beats "what is your UX vision".
- Skip any question the repo, the README, or an earlier message already answers.
- If the user is unsure, do not stall. Record it as an open question, make a labelled assumption, and move on.
- Play back what you heard in your own words before moving to the next theme.

## Question bank
Pick from these by relevance. Each has a reason, so you can drop it when the reason does not apply.

### People and problem
- Who is this for? Describe one real person who would use it. (Decides tone, complexity, and platform.)
- What are they trying to get done, and how do they do it today? (Reveals the real competitor, often a spreadsheet or a habit.)
- What is painful or missing about that today? (The reason this app should exist.)
- Is it for you, a small group, or the public? (Decides sign-in, privacy, scale, and support needs.)

### Outcome and success
- If this works perfectly, what is different for the user after a month of use?
- How would you know it is working? What would you look at? (Gives a success measure without inventing a metric.)
- What would make someone stop using it?

### Core experience
- What is the one moment that must feel great? (This is the centre of the Core scope.)
- Describe the first five minutes of a new user. What do they see and do?
- What does a typical return visit look like?

### Scope
- What must be there on day one for it to be useful at all?
- What is exciting but could wait?
- What is explicitly not part of this? (Prevents scope creep later.)

### Constraints
- Platform: web, phone app, desktop, or several? Phone or desktop first?
- Existing stack, services, or code that must be reused or kept?
- Who builds it and who maintains it? (Team size and skills shape the architecture.)
- Budget limits for hosting, paid APIs, or AI model usage?
- Data and rules: personal data, children, health, money, or regulated areas? Where must data live?
- Anything that must integrate with another system (calendar, payments, email, a company system)?

### Context and inspiration
- Which two or three apps are closest? What do you like and what would you change?
- Any look and feel, tone, or brand to follow?
- Is there something that must not feel like those apps?

### AI features (only if relevant)
- What should the AI do that a normal feature cannot? Who checks its output?
- What user data would it see, and is the user told?
- What should happen when it is wrong or unavailable?

### Unknowns and risks
- What are you least sure will work?
- What would you be embarrassed to find out late?

## Vision brief template
Keep to 10 lines or fewer. Write it in the user's words where you can.

```
# Vision brief: <working name>

For:            <who, in one line>
Problem / job:  <what they are trying to get done and why today is painful>
Outcome:        <what is different when it works>
Heart of it:    <the one moment or flow that must feel great>
Core scope:     <3 to 6 must-haves, one line each>
Later:          <ideas parked on purpose>
Not doing:      <explicit exclusions>
Constraints:    <platform, stack, budget, data rules, team>
Inspired by:    <close apps, and what to copy or avoid>
Open questions: <what is still unknown>
```

End with: "Is this right? What did I miss?" Revise until the user says yes.

## You understand enough when
- You can describe the user and their problem without hedging.
- You know what the first working version must do and what it must not.
- You know the constraints that would rule out an option (platform, data rules, stack, budget).
- The remaining unknowns are written down as open questions or assumptions, not hidden.
