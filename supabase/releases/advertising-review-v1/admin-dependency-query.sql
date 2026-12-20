WITH columns(name) AS (VALUES ('is_active'),('user_id'))
SELECT jsonb_agg(jsonb_build_object('relation','public.admin_users','name',c.name,'type',format_type(a.atttypid,a.atttypmod)) ORDER BY c.name COLLATE "C") AS result
 FROM columns c LEFT JOIN pg_attribute a ON a.attrelid=to_regclass('public.admin_users') AND a.attname=c.name AND a.attnum>0 AND NOT a.attisdropped;
