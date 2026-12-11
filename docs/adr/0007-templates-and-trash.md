# 0007 Templates are snapshotted per run, trash comes before delete

Tone and instruction templates, mailboxes and labels belong to a visitor and can be edited, hidden or deleted at any time. A run therefore stores the tone name, the tone text and the instruction it used, and never references a template. Old runs, drafts and recordings stay readable and replayable after a template changes.

Deleting an email in the UI moves it to the trash first (`trashed_at`). Only the trash view offers delete forever and empty trash. The API keeps `DELETE /api/emails/{id}` as the permanent delete.
