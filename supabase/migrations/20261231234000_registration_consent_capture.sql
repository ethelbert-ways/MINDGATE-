-- Capture registration consent at the trusted auth-user creation trigger.
-- Existing profiles and consent history are not modified.

CREATE OR REPLACE FUNCTION app_private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  dn text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  accepted_terms boolean := coalesce((new.raw_user_meta_data ->> 'accepted_terms')::boolean, false);
  accepted_privacy boolean := coalesce((new.raw_user_meta_data ->> 'accepted_privacy')::boolean, false);
  accepted_ai_processing boolean := coalesce((new.raw_user_meta_data ->> 'accepted_ai_processing')::boolean, false);
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (new.id, left(dn, 60))
  ON CONFLICT (id) DO NOTHING;

  IF accepted_terms AND accepted_privacy AND accepted_ai_processing THEN
    INSERT INTO public.consent_records (user_id, kind, granted, policy_version, source)
    VALUES
      (new.id, 'terms', true, 'v1', 'registration'),
      (new.id, 'privacy', true, 'v1', 'registration'),
      (new.id, 'ai_processing', true, 'v1', 'registration');
  END IF;

  RETURN new;
END;
$function$;
