-- Owner's decision (27 Nov 2026): Israel is not in the app's country list, so its universities are hidden.
-- Rows are kept (status 'rejected' hides them from search and requests) so this can be undone.
update public.universities set status = 'rejected' where country = 'IL' and status <> 'rejected';
