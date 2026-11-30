-- ============================================================================
-- 053: 运营商「一主4副」主副号绑定与“只充主号”话费池强约束（PostgreSQL）
-- 业务规则：
--   1. 一张主卡（company_master）名下最多绑定 4 张正常在用副卡（company_sub）。
--   2. 副卡必须归属同一实名人、同一运营商的在用主卡，计费模式强制为 shared_master。
--   3. 副卡随主卡统一扣费、免单独充值；严禁直接向 shared_master 副卡录入充值流水。
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_sim_cards_master_sim_id
    ON sim_cards (master_sim_id)
    WHERE master_sim_id IS NOT NULL;

CREATE OR REPLACE FUNCTION fn_enforce_sim_master_sub_rules()
RETURNS TRIGGER AS $$
DECLARE
    v_master_cat TEXT;
    v_master_carrier TEXT;
    v_master_holder TEXT;
    v_master_status TEXT;
    v_sub_cnt INTEGER;
BEGIN
    IF NEW.card_category = 'company_sub' THEN
        IF NEW.master_sim_id IS NULL OR NEW.master_sim_id = '' THEN
            RAISE EXCEPTION 'RULE_SIM_SUB_REQUIRES_MASTER: 新开副卡必须选择归属主卡 (master_sim_id)';
        END IF;
        IF NEW.master_sim_id = NEW.id THEN
            RAISE EXCEPTION 'RULE_SIM_SUB_SELF_LOOP: 副卡不能绑定自己为主卡';
        END IF;
        SELECT card_category, carrier, real_name_holder, sim_status
          INTO v_master_cat, v_master_carrier, v_master_holder, v_master_status
          FROM sim_cards
         WHERE id = NEW.master_sim_id;
        IF NOT FOUND OR v_master_cat <> 'company_master' OR v_master_status = 'retired' THEN
            RAISE EXCEPTION 'RULE_SIM_MASTER_INVALID: 所属主卡不存在、已退网或不是主卡类型';
        END IF;
        IF v_master_carrier <> NEW.carrier OR v_master_holder <> NEW.real_name_holder THEN
            RAISE EXCEPTION 'RULE_SIM_MASTER_MISMATCH: 副卡必须与主卡同运营商且同实名人';
        END IF;
        SELECT COUNT(*) INTO v_sub_cnt
          FROM sim_cards
         WHERE master_sim_id = NEW.master_sim_id
           AND card_category = 'company_sub'
           AND sim_status <> 'retired'
           AND id <> NEW.id;
        IF NEW.sim_status <> 'retired' AND v_sub_cnt >= 4 THEN
            RAISE EXCEPTION 'RULE_SIM_1M4S_LIMIT: 单张主卡名下最多只能绑定 4 张在用副卡';
        END IF;
        NEW.billing_mode := 'shared_master';
    ELSIF NEW.card_category IN ('company_master', 'external_contract') THEN
        NEW.master_sim_id := NULL;
        NEW.billing_mode := 'independent';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_sim_master_sub_rules ON sim_cards;
CREATE TRIGGER trg_enforce_sim_master_sub_rules
    BEFORE INSERT OR UPDATE ON sim_cards
    FOR EACH ROW EXECUTE FUNCTION fn_enforce_sim_master_sub_rules();

CREATE OR REPLACE FUNCTION fn_block_sub_sim_direct_recharge()
RETURNS TRIGGER AS $$
DECLARE
    v_cat TEXT;
    v_mode TEXT;
BEGIN
    SELECT card_category, billing_mode INTO v_cat, v_mode
      FROM sim_cards
     WHERE id = NEW.sim_card_id;
    IF NEW.change_type = 'recharge' AND (v_cat = 'company_sub' OR v_mode = 'shared_master') THEN
        RAISE EXCEPTION 'RULE_SIM_RECHARGE_MASTER_ONLY: 副卡随主号扣费，只需给主号充值，禁止直接给副卡记充值流水';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_block_sub_sim_direct_recharge ON sim_fee_records;
CREATE TRIGGER trg_block_sub_sim_direct_recharge
    BEFORE INSERT ON sim_fee_records
    FOR EACH ROW EXECUTE FUNCTION fn_block_sub_sim_direct_recharge();
