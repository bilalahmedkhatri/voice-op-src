CREATE TABLE IF NOT EXISTS app_schema_migrations (
  version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS credit_operations (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  operation_key text NOT NULL, fingerprint text NOT NULL, action_type text NOT NULL,
  amount integer NOT NULL CHECK (amount >= 0), chars integer NOT NULL DEFAULT 0 CHECK (chars >= 0),
  state text NOT NULL CHECK (state IN ('reserved','submitted','completed','rejected','uncertain')),
  result jsonb, status_code integer, quota_period timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id, operation_key)
);
CREATE OR REPLACE FUNCTION genzee_credit_change(
  uid text, delta integer, action text, description text, ref text, meta jsonb, upgrade text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE balance integer; current_tier text; old credit_history%ROWTYPE;
BEGIN
  IF delta = 0 OR delta IS NULL THEN RAISE EXCEPTION 'INVALID_CREDIT_AMOUNT'; END IF;
  SELECT available_credits, tier INTO balance, current_tier FROM users WHERE id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'USER_NOT_FOUND'; END IF;
  IF ref IS NOT NULL THEN
    SELECT * INTO old FROM credit_history WHERE user_id=uid AND action_type=action AND reference_id=ref LIMIT 1;
    IF FOUND THEN
      IF old.amount <> delta THEN RAISE EXCEPTION 'CREDIT_REFERENCE_CONFLICT'; END IF;
      RETURN jsonb_build_object('balance',balance,'tier',current_tier,'replayed',true);
    END IF;
  END IF;
  IF balance + delta < 0 THEN RAISE EXCEPTION 'INSUFFICIENT_CREDITS'; END IF;
  current_tier := CASE WHEN current_tier='pro' OR upgrade='pro' THEN 'pro'
    WHEN current_tier='starter' OR upgrade='starter' THEN 'starter' ELSE 'free' END;
  UPDATE users SET available_credits=balance+delta,tier=current_tier,updated_at=now() WHERE id=uid;
  INSERT INTO credit_history(id,user_id,amount,balance_after,action_type,description,reference_id,metadata)
    VALUES('crd_'||replace(gen_random_uuid()::text,'-',''),uid,delta,balance+delta,action,description,ref,COALESCE(meta,'{}'));
  RETURN jsonb_build_object('balance',balance+delta,'tier',current_tier,'replayed',false);
END $$;
CREATE OR REPLACE FUNCTION genzee_reserve_operation(
  uid text, opkey text, fingerprint text, action text, cost integer, char_count integer
) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE old credit_operations%ROWTYPE; q user_quotas%ROWTYPE; balance integer;
BEGIN
  IF cost < 0 OR char_count < 0 OR opkey IS NULL OR fingerprint IS NULL THEN RAISE EXCEPTION 'INVALID_OPERATION'; END IF;
  SELECT available_credits INTO balance FROM users WHERE id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'USER_NOT_FOUND'; END IF;
  SELECT * INTO old FROM credit_operations WHERE user_id=uid AND operation_key=opkey;
  IF FOUND THEN
    IF old.fingerprint <> fingerprint OR old.action_type <> action OR old.amount <> cost THEN
      RETURN jsonb_build_object('error','IDEMPOTENCY_CONFLICT','status',409);
    END IF;
    RETURN to_jsonb(old)||jsonb_build_object('replayed',true,'balance',balance);
  END IF;
  IF char_count > 0 THEN
    SELECT * INTO q FROM user_quotas WHERE user_id=uid FOR UPDATE;
    IF NOT FOUND THEN RETURN jsonb_build_object('error','QUOTA_UNAVAILABLE','status',503); END IF;
    IF q.reset_at <= now() THEN
      q.generations_used:=0; q.chars_used_today:=0;
      q.reset_at:=date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + interval '1 day';
    END IF;
    IF (q.max_daily_generations>0 AND q.generations_used+1>q.max_daily_generations)
      OR (q.max_daily_chars>0 AND q.chars_used_today+char_count>q.max_daily_chars) THEN
      RETURN jsonb_build_object('error','DAILY_QUOTA_EXCEEDED','status',429,'retry_after',greatest(1,ceil(extract(epoch FROM q.reset_at-now()))));
    END IF;
  END IF;
  IF balance < cost THEN RETURN jsonb_build_object('error','INSUFFICIENT_CREDITS','status',402,'availableCredits',balance,'requiredCredits',cost); END IF;
  IF cost > 0 THEN PERFORM genzee_credit_change(uid,-cost,action,'Reserved '||action,opkey,'{}',NULL); END IF;
  IF char_count > 0 THEN
    UPDATE user_quotas SET generations_used=q.generations_used+1,chars_used_today=q.chars_used_today+char_count,
      reset_at=q.reset_at,updated_at=now() WHERE user_id=uid;
  END IF;
  INSERT INTO credit_operations(user_id,operation_key,fingerprint,action_type,amount,chars,state,quota_period)
    VALUES(uid,opkey,fingerprint,action,cost,char_count,'reserved',q.reset_at) RETURNING * INTO old;
  RETURN to_jsonb(old)||jsonb_build_object('replayed',false,'balance',balance-cost);
END $$;
CREATE OR REPLACE FUNCTION genzee_finish_operation(
  uid text, opkey text, new_state text, result jsonb, response_status integer
) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE op credit_operations%ROWTYPE;
BEGIN
  PERFORM 1 FROM users WHERE id=uid FOR UPDATE;
  SELECT * INTO op FROM credit_operations WHERE user_id=uid AND operation_key=opkey FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OPERATION_NOT_FOUND'; END IF;
  IF op.state IN ('completed','rejected') THEN RETURN to_jsonb(op); END IF;
  IF new_state NOT IN ('submitted','completed','rejected','uncertain') THEN RAISE EXCEPTION 'INVALID_OPERATION_STATE'; END IF;
  IF new_state='rejected' AND op.state <> 'reserved' THEN RAISE EXCEPTION 'UNSAFE_REFUND'; END IF;
  IF new_state='rejected' THEN
    IF op.amount>0 THEN PERFORM genzee_credit_change(uid,op.amount,'reservation_refund','Rejected operation refund',opkey,'{}',NULL); END IF;
    IF op.chars>0 THEN
      UPDATE user_quotas SET generations_used=greatest(0,generations_used-1),
        chars_used_today=greatest(0,chars_used_today-op.chars),updated_at=now()
      WHERE user_id=uid AND reset_at=op.quota_period;
    END IF;
  END IF;
  UPDATE credit_operations SET state=new_state,result=genzee_finish_operation.result,
    status_code=response_status,updated_at=now() WHERE user_id=uid AND operation_key=opkey RETURNING * INTO op;
  RETURN to_jsonb(op);
END $$;
CREATE OR REPLACE FUNCTION genzee_guard_meta_limit() RETURNS trigger
LANGUAGE plpgsql SET search_path=public AS $$
DECLARE user_tier text; max_accounts integer; linked integer;
BEGIN
  IF NOT NEW.is_active THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND OLD.is_active AND OLD.user_id=NEW.user_id AND OLD.page_id=NEW.page_id THEN RETURN NEW; END IF;
  SELECT tier INTO user_tier FROM users WHERE id=NEW.user_id FOR UPDATE;
  max_accounts:=CASE user_tier WHEN 'pro' THEN 50 WHEN 'starter' THEN 10 ELSE 3 END;
  SELECT count(*) INTO linked FROM facebook_pages WHERE user_id=NEW.user_id AND is_active AND id<>NEW.id;
  IF linked>=max_accounts THEN RAISE EXCEPTION 'META_ACCOUNT_LIMIT_REACHED'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS genzee_meta_limit ON facebook_pages;
CREATE TRIGGER genzee_meta_limit BEFORE INSERT OR UPDATE ON facebook_pages
FOR EACH ROW EXECUTE FUNCTION genzee_guard_meta_limit();
INSERT INTO app_schema_migrations(version) VALUES('202610280001_p1_operations') ON CONFLICT DO NOTHING;
