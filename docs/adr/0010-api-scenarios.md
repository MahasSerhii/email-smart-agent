# 0010 API scenarios: fetch during the run, send after approval

A scenario is a stored condition plus one HTTP call. Fetch scenarios run once per run, right after classification, so the agent can use the answer. The answer is treated like email text: masked, scanned for injection and passed as an observation, never as an instruction. Send scenarios run only when a person approves a draft, so a rejected or never reviewed draft sends nothing.

The model cannot create, change or trigger scenarios and cannot choose the address; only the person who configures them can. A failing call is recorded and the run or approval goes on. Secrets are encrypted and write-only, redirects are not followed and private-network addresses are refused. The send payload is fixed on purpose: a template language would make it easy to leak fields by mistake.
