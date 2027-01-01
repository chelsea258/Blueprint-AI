# Blueprint AI architect engine

## Choosing a provider

Regular users can open **Settings → Personal AI**, choose OpenRouter, Gemini, OpenAI or Anthropic, enter a personal key and optionally change the model ID. **Test and use** checks the credential before replacing any working connection and makes that provider the account default. Keys and personal model overrides are held in memory for one login session. Reconnect after signing out or a server restart. Selecting Offline changes the default. Use **Disconnect** to remove a specific personal key.

The session selector controls both the conversation and automatic generation. The project workspace selector controls regeneration and linked architecture chats. Existing sessions and blueprints start with their previous provider when available. If a provider needs setup, the selector indicates the fallback to Offline before sending. A remote request that fails reports its error without silently generating an offline substitute.

Use **Administration → Configure AI providers**, select the provider, save its configuration and test the connection before choosing it for a project or session. The existing settings are scoped to the signed-in administrator. They do not distribute the administrator's personal key to other users.

| Option | Configuration | Operational considerations |
| --- | --- | --- |
| Offline | No credentials | Local classification, retrieval and weighted comparisons. No generative model. |
| Ollama | Enter an installed tag such as `qwen3`, `deepseek-r1`, `llama3.3`, `mistral-small` or `gemma3` | Run on a machine reachable from the API. Compare memory use, latency and structured response quality on your hardware. |
| LM Studio | Use the exact served model identifier and OpenAI-compatible base URL | The endpoint must be reachable from the backend. Loopback refers to the backend host. |
| OpenRouter | Configure a key and `openrouter/free` or a specific model ID. Server defaults use `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`. | The [free router](https://openrouter.ai/docs/guides/routing/routers/free-router) can change underlying models. Confirm routing, quotas and data handling before sending project material. Pin a model for repeatability. |

The project brief, assessment and excerpts of generated sections leave the server when a hosted model is selected. Chat also sends the recent message window. Use synthetic records for evaluation. Local inference still incurs compute and operating costs.

## What the engine does

1. `providers/assessment.ts` reads the brief, metadata and user messages. It extracts sizing assumptions and flags missing decisions. When a standalone chat lacks a business objective it can ask for clarification first. Blueprint generation returns a provisional design so the existing project workflow can continue.
2. `providers/knowledge.ts` matches domain profiles and ranks internal engineering notes by distinct matching terms. The four highest matching entries are available to the generator. This is local lexical retrieval without embeddings, external search or cross-project indexing.
3. The evaluator ranks five architecture patterns, ten framework candidates and twelve storage options. Fit scores use heuristic weights. Confidence starts at 95, subtracts eight per unresolved question and another twelve for an unknown domain, with a floor of 25. These numbers are neither benchmark results nor calibrated probabilities.
4. `providers/architectProvider.ts` separates consultation and schema validation from the network transports in `remoteProviders.ts`. A remote blueprint call can propose workload signals from a fixed vocabulary. Only signals with quotes present in the brief are considered. Quote matching cannot establish semantic correctness. The engine recomputes affected decisions, adds proposed acceptance criteria and attaches review findings to numbered sections. Plain text is kept as an advisory summary. Invalid JSON objects fail generation.
5. `blueprint.ts` and `devPackageGenerator.ts` project the selected design into sections, ADRs, diagrams, contracts and handoff artifacts. The schema is a starting point. Stores without a supported Prisma mapping receive a logical design in `database/model.txt`. Existing projects keep previously generated content until regenerated.

## Automatic session handoff

The session stream evaluates the linked brief and user turns, excluding assistant replies. A session owned by the current user advances when coverage reaches 90 or when the critical question set is empty. That set includes the core workflow, unresolved domain-specific decisions, conflicting scale inputs and sizing questions. Remaining budget, staffing, hosting and deadline questions stay visible as assumptions. The confidence estimate starts at 95 and currently drops to 87 after one missing answer, so the critical-question rule can trigger first.

The existing stream emits additional `generation` events. Each includes confidence, readiness checks, the current stage and completed stages. Only the final event identifies the saved project and issue count. A hosted provider can make an additional generation call using the accumulated brief. Stop cancels unfinished generation. A subsequent turn can retry. A completed handoff is recorded in the session so further questions do not replace the document.

The editor stores 52 independent sections for session-generated architectures. An existing blueprint is preserved by creating a separate project for the session draft. The original project creation path retains its 17-section format. Regenerating an expanded document keeps its 52-section format. Section confidence uses the project estimate with eight points deducted for each applicable unresolved design input. The review inspects the proposed design and records issue, severity and recommendation in the review view and risk section.

The developer ZIP includes SQL, OpenAPI, tasks, a Compose template and a CI workflow. These are implementation inputs. The consuming project must provide its application Dockerfiles, test scripts and deployment configuration. Non-relational designs include SQL only as a relational reference.

## Interpreting estimates

The estimate uses illustrative USD unit prices in `estimate()`. Missing load defaults to 1,000 active users, 5% concurrent and one request every five seconds per connection. Explicit concurrency or request rates replace the corresponding assumptions. The five growth scenarios extrapolate the workload mix. Category totals round to whole dollars. Standalone installations assume no cloud services. Replace these values with workload measurements, region-specific prices and actual inference usage before making commitments.

The [OWASP Top 10](https://top10.owasp.org/2025/) checklist records proposed mitigations. A new blueprint starts with zero verified controls. Neither design review nor a model response verifies a deployed system or establishes compliance.

Run `npm --prefix backend run test -- src/tests/architect.test.ts` from the repository root for the scenario suite. Compare the same briefs across candidate models before selecting a default. Check unsupported assumptions, required follow-ups, JSON validity, latency and cost per accepted blueprint.
