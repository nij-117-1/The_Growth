# Spec accounts: e2e to qaNNN

Scope: specs in test_setup/e2e/specs that a redesign report names, changed to the account of that report's task (qa + task number). Only the sign-in account changed. Assertions were not changed, except where a check echoed the account name.

Changed: 174 specs (sorted by task). Format: spec-name qaNNN.

- think-daily qa002; think-puzzle qa003; think-maths qa006; think-session qa007; think-codes qa008; think-observation-trainer qa011; communicate-negotiation qa014; think-simulator qa014; think-guess-game qa015; think-focus-session qa016
- think-deduction qa017; think-cross-examine qa018; communicate-clarity-trainer qa019; communicate-extempore qa020; communicate-hard-talk qa021; communicate-confidence-builder qa022; communicate-debate qa023; communicate-executive-eq qa025; communicate-joke-coach qa026; communicate-flattery-trainer qa027
- communicate-everyday-talk qa028; communicate-real-situations qa029; communicate-chat-rooms-new qa030; linguistic-today qa031; linguistic-words qa032; linguistic-everyday qa033; linguistic-sounds qa034; linguistic-patterns qa035; linguistic-word-of-the-day qa036; linguistic-sentence-of-the-day qa037
- linguistic-snap qa038; linguistic-numbers qa039; linguistic-overheard qa040; linguistic-language-tester-roleplay qa041; linguistic-language-tester qa042; linguistic-language-tester-fib qa043; linguistic-language-tester-challenge qa044; linguistic-language-profiles qa045; linguistic qa046; create qa047
- gym-player qa048; create-idea-gym qa049; create-mixer qa050; create-studio qa051; create-studio-studio qa051; create-story-sayer qa052; create-story-sayer-id qa052; create-daily-task qa053; create-studio-figure-timer qa054; create-studio-colour-trainer qa055
- create-studio-ear-trainer qa056; create-studio-rhythm-trainer qa057; create-visual-feedback qa058; create-studio-metronome qa059; create-studio-chord-player qa060; create-studio-recorder qa061; learn-roadmap qa062; learn-roadmap-id qa062; learn-key-points qa064; learn-course-builder qa065
- learn-knowledge-map-id qa066; learn-how-to-be-1-percent qa067; learn-topic-of-the-day qa068; learn-topic-of-the-day-id qa068; learn-topic-of-the-day-id-new qa068; learn-topic-of-the-day-id-topicid qa068; learn-resource-suggestor qa069; learn-trends qa070; learn-arxiv qa071; learn-arxiv-paper-id qa071
- learn-reader qa072; learn-reader-id qa072; learn-topic-suggestions qa073; learn-tasks qa075; learn-tasks-new qa075; learn-tasks-tool-guide qa075; learn-milestones qa076; learn-sessions qa077; learn-skill-architect-id qa078; learn-skill-architect-new qa078
- learn qa079; learn-tools qa079; remember-memory-revision qa080; remember-memory-revision-id qa080; remember-memory-revision-sets qa080; remember-memory qa081; remember-memory-exercise qa081; remember-memory-palace qa082; remember-memory-helper qa083; remember-memory-quiz qa085
- test-yourself-mcq qa086; test-yourself-grader qa087; test-yourself-mastery qa088; test-yourself-theoretical qa089; test-yourself-challenges qa090; test-yourself-scores qa091; test-yourself-expert-answer qa092; test-yourself-solve-mcq qa093; wellbeing-martial-arts qa094; work-career-choose qa097
- money-practice qa098; work-interview qa099; work-projects qa100; path-known qa101; organise-practice-log qa102; gym-edge qa103; personal-feel qa104; personal-feel-stress qa105; personal-body qa106; personal-notes qa107
- habits qa109; habits-id qa109; tasks-habits qa109; tasks-habits-id qa109; tools-habit-tracker qa109; personal-money-first-step qa110; personal-feel-pause qa111; personal-feel-wait qa112; personal-feel-bounce-back qa113; personal-body-sleep qa114
- personal-body-timer qa115; personal-feel-check-in qa116; personal-feel-patterns qa117; path-recovery qa118; personal-review qa119; personal-log qa120; personal-brain-check-in qa121; personal-food-diary qa122; personal-nutrition qa123; personal-ingredients qa124
- personal-recipe-finder qa125; personal-promises qa126; tasks-reminders qa127; path-coach qa131; path-coach-view qa131; personal-trip-checklist qa132; personal-budget qa133; personal-calculators qa134; personal-decisions qa135; general-web-search qa137
- general-diagram qa138; general-vision qa139; general-charts qa140; general-markdown-viewer qa141; general-text-to-speech qa143; path qa147; start qa147; gym qa148; gym-progress qa148; skills qa152
- settings qa153; settings-account qa153; settings-quest qa153; agent-builder-setup qa155; agent-builder-setup-agentid qa155; agent-builder-setup-build qa155; agent-builder-setup-new qa155; agent-builder-prompts qa156; agent-builder-prompts-itemid qa156; agent-builder-skills qa156
- agent-builder-skills-itemid qa156; agent-builder-a2a qa157; agent-builder-memory qa157; agent-builder-traces qa157; agent-builder-traces-traceid qa157; agent-builder-by-skill qa158; agent-builder-dashboard qa158; agent-builder-prebuilt qa158; agent-builder-profile qa158; agent-builder-subject qa158
- admin-pages qa159; admin-users qa159; admin-billing qa160; admin-settings qa160

Notes on the change:
- Changed in place: literal sign-ins, USER/ADMIN constants, and E2E_ACCOUNT fallbacks (the env override still works).
- Account-name checks now expect the new name: settings (qa153), communicate-chat-rooms-new (qa030). remember-memory-revision-id uses qa080 for its own data; owner e2e008 kept on purpose.
- Judgement calls: settings-quest = qa153 (report 162 also names it; say if you want qa162); learn-milestones = qa076; personal-feel-patterns = qa117.

Sample run (QA server 8120, --workers=1, one spec at a time), all pass:
- learn-tasks (qa075): 6 passed; remember-memory-quiz (qa085): 7 passed
- personal-recipe-finder (qa125): 8 passed; admin-billing (qa160): 4 passed
- settings-quest (qa153): 6 passed; learn-topic-of-the-day (qa068): 4 passed
Not run: the other 168 changed specs. create-daily-task (qa053) may fail: it assumes no master subject, and report 053 seeded one on qa053.

Not changed:
- No report names these specs; they still use e2e accounts: admin, example, example-settings, general, home, login, register, personal, _smoke, catchall, agent-builder, agent-builder-chat/-admin-approvals, gym-work, gym-x-* (all), learn-pareto-topics*, learn-knowledge-map, linguistic (most), think-* (most), tools*, utilities, work-projects-*.
- Already on qa accounts before this run: tasks-counters, promise-land, tasks-promise-land, personal-motivation-*, dashboard.spec (qa146).
- e2e369 (named in the brief) does not appear anywhere in the repo.
- Shared code and the data folder were not touched. No git command that changes anything was run.
