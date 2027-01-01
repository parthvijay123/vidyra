-- Create a private bucket named vidyra-files in Supabase Storage first.
-- Replace the placeholder with the SHA-256 hex digest of the server token.
-- Keep the original token out of the SQL editor and out of the browser.
begin;
drop policy if exists "Vidyra backend objects" on storage.objects;
create policy "Vidyra backend objects" on storage.objects
for all to anon
using (
    bucket_id = 'vidyra-files'
    and sha256(convert_to(current_setting('request.headers', true)::jsonb
        ->> 'x-vidyra-storage', 'UTF8')) = decode('<hex digest>', 'hex')
);
commit;
