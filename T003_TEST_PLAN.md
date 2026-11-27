# T-003: can your ChatGPT scheduled agents use the API?

Goal: find out, with evidence, which agents can call the Ops API on their own (`verified`) and which need you or Grok to relay for them (`relay_only`). Use staging and synthetic data only. No production secrets in chat.

## A. API side (already scripted)
`KX_TOKEN=<owner token> npm run t003 -- https://STAGING-URL` must print ten PASS lines.

## B. Real ChatGPT test (do for ONE agent first, for example SEO)
1. Dashboard (staging), Agents tab: add an agent named `t003-seo` with type ChatGPT role. Copy its token.
2. Board tab: create task `T003-SYNTH-1`, owner `t003-seo`, title "T-003 synthetic task".
3. In that agent's ChatGPT project, add an Action from `openapi.yaml`, server URL = staging URL, Bearer auth with the token.
4. Run this prompt by hand first:
   > Test only. Using the Kinexis Ops action: (1) call syncRun with an empty body and tell me the HTTP status and the first line of do_next. (2) call syncRun with updates [{"task_id":"T003-SYNTH-1","status":"Working","done":"Received the synthetic task","proof_label":"UNVERIFIED"}] and tell me whether results.updates[0].ok is true. (3) try requestApproval with type "other" and target "T-003 test" and tell me the status. (4) try to call listApprovals and say whether it worked. Report each result exactly. Do nothing else.
5. Now the part that matters: create a **scheduled task** with that same prompt, set for 5 minutes from now, and do not touch ChatGPT. After it runs, open the dashboard Board tab: the task should show a "Received the synthetic task" update from `t003-seo`, and the Activity table should show its calls.

## Pass criteria
- Steps 1 to 3 work from the scheduled run (not only when you are present).
- The update appears in the dashboard with the agent's own name.
- The agent cannot approve anything (it can request one).

## Record the result (Ops tab, Business facts)
- Worked: key `t003.seo`, value `verified: scheduled run on <date>, update visible in dashboard`.
- Failed or blocked: key `t003.seo`, value `relay_only: <what failed>`. Then use the dashboard's **Copy task packet** and **Import result** boxes for that agent. Nothing else changes.

## Repeat for the other agents
Copywriter, Sales, Content & Social, QA, then Grok. Only grant real scopes after the test passes. Delete the synthetic agent and task at the end (Agents tab, Revoke).

## If ChatGPT cannot do it
Use the manual relay: Board tab, open the task, **Copy task packet**, paste it to the agent, paste its JSON reply into **Import result**. Same data, same rules, one extra click. Do not buy separate AI API usage for this unless the numbers justify it.
