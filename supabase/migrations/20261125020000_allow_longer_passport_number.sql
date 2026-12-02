-- Accept passport numbers of 13 letters and digits, such as prefixed document numbers.
-- A 13-digit value is still checked as a Thai national ID.

create or replace function public.is_booking_identity_number(p_value text)
returns boolean
language plpgsql
immutable
as $$
declare
  v_sum integer := 0;
  v_index integer;
  v_check integer;
begin
  if p_value ~ '^[0-9]{13}$' then
    for v_index in 1..12 loop
      v_sum := v_sum + substr(p_value, v_index, 1)::integer * (14 - v_index);
    end loop;
    v_check := (11 - (v_sum % 11)) % 10;
    return v_check = substr(p_value, 13, 1)::integer;
  end if;
  return p_value ~ '^[A-Z0-9]{6,13}$' and p_value ~ '[0-9]';
end;
$$;
