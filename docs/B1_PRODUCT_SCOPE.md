# Babble Bazaar B1 Product Scope

## Current status

The current build is a polished browser vertical slice, not a complete CEFR B1 course.

It now demonstrates the core product path:

- no visible in-game text
- audio-only English input
- recognisable pixel-art items
- customer request loop
- forgiving correction
- multi-item orders
- quantity repetition through repeated targets
- phrase progression from A1 noun requests to B1-bridge listening prompts
- data-driven lessons, orders, items, and audio manifest
- localStorage progression and adaptive review

## Honest B1 claim

Babble Bazaar can support progress toward B1-level listening comprehension and constrained everyday interaction if expanded with enough content and assessment.

It cannot honestly certify full CEFR B1 by itself while keeping zero written text, because CEFR B1 includes reading, writing, spoken production, and open spoken interaction. Those require either companion activities, microphone/ASR, teacher review, or external assessment.

Safe product wording:

> Babble Bazaar is an audio-first English acquisition game that guides learners from first words toward B1-style listening comprehension in familiar everyday situations.

Avoid claiming:

> This game alone guarantees complete CEFR B1 English.

## Playable vertical-slice curriculum

The current playable build has six lesson bands:

1. A1 nouns and polite single-item requests
2. A1 two-item conjunction requests
3. A1/A2 descriptions and adjectives
4. A1/A2 quantities and plurals
5. A2 polite/action/category requests
6. B1-bridge contrast, conditionals, relative-clause-like listening prompts

The game uses icon-only progress pips, not written day labels.

## Content required for a full B1-path product

Minimum credible B1-path product:

- 700-900 controlled lexical items for a vertical-slice course
- 2,000+ high-frequency word families/items for a robust B1 path
- 120-180 reusable spoken chunks
- 35-50 embedded grammar constructions
- 12-16 scenario families beyond the shop counter
- multiple voices and speech speeds
- delayed retention gates
- audio-only assessment quests
- external reading/writing/speaking assessment if claiming full CEFR B1

## Required scenario families

1. Shop counter
2. Stockroom/shelves
3. Market/bakery
4. Home cooking needs
5. Delivery/order system
6. Directions around a small town
7. Weather and plans
8. Health/comfort needs
9. Family/friend errands
10. Lost/found problems
11. Returns/refunds/complaints
12. Short story/event quests

## Pedagogical guardrails

- Keep the player acting, not studying.
- Teach through audio + visual context + action.
- Mistakes must produce more comprehensible input, not shame.
- Track mastery by item, phrase, grammar construction, replay count, response time, error type, delayed retention, and transfer to new voices/scenes.
- Reduce visual support gradually, never abruptly.
- Never render vocabulary, subtitles, menus, quest logs, or translation text inside the game.

## Current technical architecture

- `src/content.js`: data-only curriculum, items, orders, lessons, roadmap.
- `src/game.js`: canvas runtime, audio playback, progression, spaced repetition, handoff validation.
- `assets/audio/manifest.json`: Edge TTS phrase/audio manifest.
- `scripts/generate_audio.py`: regenerates all TTS files.
- `tests/validate.js`: validates no-text guardrails, content references, audio files, order references, and package scripts.

## Next production milestones

1. Add true placement validators: in/on/under/next-to.
2. Add crafting stations: sink, cutting board, oven, pot.
3. Add multi-scene town errands.
4. Add multiple Edge TTS voices per phrase.
5. Add mastery model by concept, not only by item.
6. Add audio-only assessment days with reduced hints.
7. Add teacher/parent dashboard outside the game, where written text is allowed.
