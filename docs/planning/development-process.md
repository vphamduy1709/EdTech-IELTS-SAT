**Working with the specs**

How each member of Group 11 uses the feature folders in specs/. The assignment follows the RESPONSIBLE column of the Agile plan (Google Sheet): for a development task the first name builds the backend and the second builds the frontend.

## **1. What a feature folder is**

Each folder specs/NNN-name/ describes one development task of the plan.

- **spec.md**: What the feature does and why: user stories, acceptance scenarios (Given / When / Then), requirements FR-…, success criteria. Before anything else.
- **plan.md**: How it is built: files to add or change, design decisions, database rules that can refuse a request, open questions. Before you write code.
- **data-model.md**: Which tables, columns and states the feature uses. When you touch the database or a service.
- **contracts/api.md**: Every endpoint: who may call it, request, response, errors. When backend and frontend agree on the interface.
- **quickstart.md**: How to check the feature by hand on a local setup. When you test or demo.
- **tasks.md**: The ordered work list; each task names its file and how to verify it. Every day.

The rules for all features are in .specify/memory/constitution.md; the shared conventions (folder layout, API envelope, status codes, tests) are in specs/[README.md](http://README.md).

![2. The steps for one feature](../assets/develop-process-04-kix-u7xjmnjqzhiz.png)

![2. The steps for one feature](../assets/develop-process-30-kix-2dsdbockbtdd.png)

## **2. The steps for one feature**

1. **Approve.** The Product Owner approves spec.md; the Tech Lead approves plan.md. Questions are answered in Questions\_Human.md first (a copy to tick online: https://docs.google.com/document/d/1u6dWjH1aT0ci75inCJ-AmU0c\_M5C1oK6MFibxSVyIHA/edit). No code before both approvals.
1. **Make cards.** The Scrum Master turns tasks.md into Trello cards: one card per phase (or per task for the long phases), with the task ids in the card title, for example "003 T021–T027 roster import, backend". The "Depends on" line at the top of tasks.md gives the order between features.
1. **Build.** Take a card, create a branch (feat/bp1-roster-import), and do the tasks in order. Tests come first: write the test of a task, see it fail, then write the code. Tasks marked \[P\] can be done at the same time by different people.
1. **Tick.** In the same pull request, change - \[ \] to - \[x\] for the tasks you finished in tasks.md.
1. **Check.** The tester follows quickstart.md and the table at the end of tasks.md that maps every acceptance scenario to a test.
1. **Change.** If the code cannot follow the spec, or the spec is wrong, do not work around it silently: open a Trello card, get the Product Owner's or Tech Lead's decision, and change the spec in the same pull request as the code (change control in CONTRIBUTING.md).

A feature is done when every task is ticked, the acceptance scenarios pass, and the Definition of Done is met.

![3. With a coding assistant (optional)](../assets/develop-process-15-kix-p5t3pw2ddjdf.png)

## **3. With a coding assistant (optional)**

The repository contains the Spec Kit skills in .claude/skills/. A member who uses Claude Code can run /speckit-implement inside a feature branch to work through tasks.md, /speckit-analyze to check that spec, plan and tasks agree, and /speckit-converge to list what is still missing. The assistant follows the same constitution. You stay responsible for the code: read it, run the tests, and be able to explain it in the review. A member who does not use an assistant simply follows tasks.md by hand.
