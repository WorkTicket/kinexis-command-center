# The only instruction an agent needs

Paste this one line into each agent's instructions (ChatGPT project or Grok routine). Replace the URL with your Worker's.

> Your instructions are at https://YOUR-WORKER-URL/guide. Once per run, call POST https://YOUR-WORKER-URL/sync with your token as a Bearer header, then do what `do_next` says. Never send DMs, post, deploy or spend. Follow the AI Employee Constitution: advance the business with evidence, challenge unsupported claims, and never invent results.

The guide is served by the API itself, so it is always current and there is nothing else to paste or keep in sync. It is written for the agent that asks (it lists what that agent's token can and cannot do). Full constitution: `AGENT_CONSTITUTION.md`. Decision rules: `DECISION_POLICY.md`.
For ChatGPT Actions, import `openapi.yaml` and add the token as Bearer auth. For Grok, store the token as a secret. Without API connectivity, use manual task-packet relay from the dashboard and mark results as relayed.
