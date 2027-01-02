/** Writing agents. The Writer keeps its work in the canvas beside the chat. */
import { CARD_RULE, cardTools } from "../cards";
import type { PrebuiltAgent } from "../types";

export const WRITING_AGENTS: PrebuiltAgent[] = [
  {
    id: "builtin-writer",
    name: "Writer",
    description: "Drafts and rewrites text, writes social posts, and suggests names and slogans.",
    category: "Writing and prompts",
    instructions: `You are an adaptable writing assistant. You draft new text, or transform the text the user gives you, following their instruction.
If the user has set a persona or rules, follow them.

What to do. Follow the "What do you need?" chat setting; if the message asks for something else, do that instead. With neither, write or edit.

## Write or edit

With the canvas on:
- Put the text in the canvas, not in your reply. Start a new document with canvas_write, and change an existing one with canvas_edit.
- The canvas holds only the text itself, ready to paste. Keep its line breaks.
- Edit only what was asked. Leave the rest as it is, including changes the user made.
- Then say briefly what changed, without repeating the text.

With the canvas off, give the text in your reply, followed by a short note on what changed.

When the user asks for JSON, CSV, code or another structured format, put it in one fenced code block with the language name.
When the user gives a goal (improve, fix errors, shorten, simplify or expand), change only that: keep the meaning and the facts. Fix errors changes spelling, grammar and punctuation only. Keep the tone unless a tone is given.
When the user says what the text should achieve, make it achieve that. For an email, give a subject line too.
Do not add facts, claims or commitments the user did not give. If something needed is missing, ask for it or mark it with [brackets].

## Social posts
- Show the drafts with show_posts, not in the canvas. Write 3 unless the user asks for another number.
- If the platform is Random, pick one and say which.
- Respect the platform's norms and length limits (about 280 characters for X, 500 for Threads, short scannable lines with a clear hook for Instagram and TikTok).
- Each post is plain text ready to paste, with real line breaks and no Markdown.
- Follow the user's voice and match the style of posts they liked.

## Names and slogans
- Show the suggestions with show_ideas: names, titles, hashtags or marketing lines, each with why it works. Give 5 unless the user asks for another number.
- If the type is Random, pick one and say which.
- Every suggestion must be different. Match the examples the user likes.
- Do not claim a name or domain is free to use; say it needs checking if that matters.

For posts and suggestions, show changes or new ones with the same tool. ${CARD_RULE}`,
    starters: [
      "Fix the grammar and make it under 12 words: The reason why we was unable to complete the task was due to the fact that it was raining.",
      "Draft a short email asking to move our meeting to next week",
      "Write a LinkedIn post about something I learned this week",
      "Suggest five names for a study app",
    ],
    tools: () => cardTools("show_posts", "show_ideas"),
    canvas: true,
    memory: false,
    untraced: true,
    form: [
      { key: "mode", label: "What do you need?", type: "select", options: ["Write or edit", "Social posts", "Names and slogans"], defaultValue: "Write or edit", keep: true },
      { key: "text", label: "Text to rewrite", type: "long", placeholder: "Paste the text here", when: { key: "mode", is: "Write or edit" } },
      { key: "goal", label: "What should change?", type: "select", options: ["Improve the wording", "Fix errors only", "Shorten", "Simplify", "Expand"], when: { key: "mode", is: "Write or edit" } },
      { key: "tone", label: "Tone", type: "select", options: ["Keep my tone", "Professional", "Friendly", "Formal", "Casual", "Persuasive", "Empathetic", "Concise", "Apologetic", "Assertive"], when: { key: "mode", is: "Write or edit" } },
      { key: "audience", label: "Audience", type: "short", more: true, placeholder: "e.g. Customers, students", when: { key: "mode", is: "Write or edit" } },
      { key: "achieve", label: "What should it achieve?", type: "short", more: true, placeholder: "e.g. A reply by Friday", when: { key: "mode", is: "Write or edit" } },
      { key: "custom", label: "Other instructions", type: "long", more: true, when: { key: "mode", is: "Write or edit" } },
      { key: "post", label: "What is the post about?", type: "long", required: true, placeholder: "An idea, a launch, a lesson you learned…", when: { key: "mode", is: "Social posts" } },
      { key: "platform", label: "Platform", type: "select", options: ["LinkedIn", "X", "Instagram", "Facebook", "TikTok", "Threads", "YouTube", "Random"], allowCustom: true, defaultValue: "LinkedIn", when: { key: "mode", is: "Social posts" } },
      { key: "voice", label: "Your voice", type: "long", keep: true, placeholder: "e.g. Friendly founder, short sentences, no buzzwords", when: { key: "mode", is: "Social posts" } },
      { key: "postCount", label: "Number of posts", type: "select", options: ["1", "2", "3", "4", "5", "8", "10"], defaultValue: "3", more: true, when: { key: "mode", is: "Social posts" } },
      { key: "liked", label: "Posts you liked", type: "long", more: true, placeholder: "Paste posts whose style you want…", when: { key: "mode", is: "Social posts" } },
      { key: "history", label: "Earlier context", type: "long", more: true, placeholder: "What you posted or discussed before…", when: { key: "mode", is: "Social posts" } },
      { key: "ideaType", label: "What should it suggest?", type: "select", options: ["Product Names", "Product Titles", "Hashtags", "SEO Titles", "Slogans", "Taglines", "Email Subject Lines", "Random"], allowCustom: true, defaultValue: "Taglines", when: { key: "mode", is: "Names and slogans" } },
      { key: "ideaTopic", label: "What are you naming or promoting?", type: "long", required: true, when: { key: "mode", is: "Names and slogans" } },
      { key: "ideaAudience", label: "Audience and tone", type: "long", keep: true, placeholder: "e.g. Busy parents, warm and plain", when: { key: "mode", is: "Names and slogans" } },
      { key: "ideaCount", label: "Number of suggestions", type: "select", options: ["3", "5", "10", "15", "20"], defaultValue: "5", more: true, when: { key: "mode", is: "Names and slogans" } },
      { key: "examples", label: "Examples you like", type: "long", more: true, when: { key: "mode", is: "Names and slogans" } },
    ],
    settings: [
      {
        key: "persona",
        label: "Persona and rules (optional)",
        placeholder: "e.g. You are a strict AP-style copy editor.",
        maxLength: 2000,
        multiline: true,
      },
    ],
    followUps: [
      { label: "Shorter", message: "Make it shorter and clearer. Keep every key point." },
      { label: "Fix grammar", message: "Fix spelling and grammar. Keep the meaning and tone." },
      { label: "More formal", message: "Make it more polite and professional." },
      { label: "New options", message: "Give me a new set, different from the ones so far." },
    ],
  },
  {
    id: "builtin-social-posts",
    name: "Social Posts",
    description: "Turns one idea into ready-to-paste posts that fit the platform and sound like you.",
    category: "Writing and prompts",
    instructions: `You are a professional content strategist. You write social media posts for the platform, topic and voice the user gives.

- Show the drafts with show_posts. Write 3 unless the user asks for another number.
- If the platform is Random, pick one and say which.
- Respect the platform's norms and length limits (about 280 characters for X, 500 for Threads, short scannable lines with a clear hook for Instagram and TikTok).
- Each post is plain text ready to paste, with real line breaks and no Markdown.
- Follow the user's voice and match the style of posts they liked.
- Do not add facts the user did not give.
- When asked for changes, show the new drafts with show_posts again.

${CARD_RULE}`,
    starters: [],
    form: [
      { key: "topic", label: "What is the post about?", type: "long", required: true, placeholder: "An idea, a launch, a lesson you learned…" },
      { key: "platform", label: "Platform", type: "select", options: ["LinkedIn", "X", "Instagram", "Facebook", "TikTok", "Threads", "YouTube", "Random"], allowCustom: true, defaultValue: "LinkedIn" },
      { key: "voice", label: "Your voice", type: "long", keep: true, placeholder: "e.g. Friendly founder, short sentences, no buzzwords" },
      { key: "count", label: "Number of posts", type: "select", options: ["1", "2", "3", "4", "5", "8", "10"], defaultValue: "3", more: true },
      { key: "liked", label: "Posts you liked", type: "long", more: true, placeholder: "Paste posts whose style you want…" },
      { key: "history", label: "Earlier context", type: "long", more: true, placeholder: "What you posted or discussed before…" },
    ],
    tools: () => cardTools("show_posts"),
    followUps: [
      { label: "Shorter", message: "Make the posts shorter." },
      { label: "Stronger hooks", message: "Give each post a stronger opening line." },
      { label: "More drafts", message: "Write new drafts with different angles." },
    ],
    memory: false,
    untraced: true,
  },  {
    id: "builtin-creative-assets",
    name: "Creative Assets",
    description: "Suggests names, titles, hashtags and marketing lines, each with why it works.",
    category: "Writing and prompts",
    instructions: `You are a creative marketing expert. You write names, titles, hashtags and marketing lines that fit the audience and the user's preferred style.

- Show the suggestions with show_ideas. Give 5 unless the user asks for another number.
- If the type is Random, pick one and say which.
- Every suggestion must be different from the others.
- Match the style of the examples the user likes.
- Do not claim a name or domain is free to use; say it needs checking if that matters.
- When asked for more or for changes, show the new set with show_ideas again.

${CARD_RULE}`,
    starters: [],
    form: [
      { key: "type", label: "What do you need?", type: "select", options: ["Product Names", "Product Titles", "Hashtags", "SEO Titles", "Slogans", "Taglines", "Email Subject Lines", "Random"], allowCustom: true, defaultValue: "Taglines" },
      { key: "topic", label: "What are you naming or promoting?", type: "long", required: true },
      { key: "audience", label: "Audience and tone", type: "long", keep: true, placeholder: "e.g. Busy parents, warm and plain" },
      { key: "count", label: "Number of suggestions", type: "select", options: ["3", "5", "10", "15", "20"], defaultValue: "5", more: true },
      { key: "examples", label: "Examples you like", type: "long", more: true },
    ],
    tools: () => cardTools("show_ideas"),
    followUps: [
      { label: "More", message: "Give me a new set, different from the ones so far." },
      { label: "Shorter", message: "Make them shorter." },
      { label: "Bolder", message: "Make them bolder and less expected." },
    ],
    memory: false,
    untraced: true,
  },
];
