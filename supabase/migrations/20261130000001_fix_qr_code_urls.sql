-- Fix qr_codes.target_url: old format used ?table=<id>, current routing expects /<id> as path segment.
UPDATE qr_codes
SET target_url = regexp_replace(target_url, '\?table=([^&]+)$', '/\1')
WHERE target_url ~ '\?table=';
