# 0011 Reference pages: addresses come from the reviewer, not from the email

A reviewer can give a run up to three web addresses. The agent reads them once, after classification, and uses the text as background for the reply.

Addresses are never taken from the email body. An attacker could otherwise make the server fetch any address they like, or steer the agent to a page they control. Only the person using the app chooses what is read.

The page text is handled like any other untrusted input: masked, capped, scanned for injection and passed as an observation, never as an instruction. Only text types are read, redirects are followed by the reader itself so each hop is checked, and private-network addresses are refused unless the local-testing switch is on. A failing page is recorded and the run goes on.

We did not add robots.txt handling or a browser for scripted pages. That keeps the feature small; the cost is that some pages come back empty.
