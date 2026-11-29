---
name: bodies-and-contacts
description: Write person prompts that name limbs, hands, and contact, and review those pictures for extra limbs and objects through solids. Use on every yumekit video with a person.
---

# Bodies and contacts

Use this on every video with a person. The runtime gives the prompt passage to the lead and the story guide, and the review passage to the critic.

A good prompt is the guard. The evals in `scripts/skills/promptEval.test.ts` score the failure classes: both arms swing while a hand holds, one hand both holds and swings, an extra hand, a person with no limb count, and a close view that does not say only one hand is in frame.

Follow `references/prompts.md` when you write a picture or a clip. Follow `references/review.md` when you review one.
