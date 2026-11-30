-- 051: 实物采购/销售资金拆分、有限公司 API 转账 vs 个体户资金管家同执照归集、年龄驱动个人采购支付宝配额
-- 1. 仅有限公司支持支付宝转账 API；个体工商户使用支付宝商家平台「资金管家 · 账户集管理」将同营业执照多户资金汇入唯一主池并开通「因公支付」。
-- 2. 实物商品业务拆分采购与销售；一般客户 (<60岁) 留1个个人支付宝自用、可配2个因公采购；60岁以上客户最多可配3个个人支付宝采购。

ALTER TABLE ledger_legal_persons
    ADD COLUMN IF NOT EXISTS birth_year INTEGER NOT NULL DEFAULT 1985;

ALTER TABLE ledger_legal_persons
    ADD COLUMN IF NOT EXISTS personal_alipay_quota INTEGER NOT NULL DEFAULT 2 CHECK (personal_alipay_quota BETWEEN 1 AND 3);

ALTER TABLE ledger_business_entities
    ADD COLUMN IF NOT EXISTS fund_pooling_mode VARCHAR(32) NOT NULL DEFAULT 'fund_manager_pool'
    CHECK (fund_pooling_mode IN ('api_transfer', 'fund_manager_pool', 'manual_sweep'));

ALTER TABLE ledger_business_entities
    ADD COLUMN IF NOT EXISTS needs_procurement_split SMALLINT NOT NULL DEFAULT 0 CHECK (needs_procurement_split IN (0, 1));

ALTER TABLE ledger_alipay_accounts
    ADD COLUMN IF NOT EXISTS account_ownership VARCHAR(32) NOT NULL DEFAULT 'enterprise'
    CHECK (account_ownership IN ('enterprise', 'personal_procurement'));

ALTER TABLE ledger_alipay_accounts
    ADD COLUMN IF NOT EXISTS pooling_mode VARCHAR(32) NOT NULL DEFAULT '';

-- 阻断个体户/非公司主体使用转账 API 归集
CREATE OR REPLACE FUNCTION fn_block_individual_api_transfer()
RETURNS TRIGGER AS $$
DECLARE
    v_entity_type TEXT;
BEGIN
    IF TG_TABLE_NAME = 'ledger_business_entities' THEN
        IF NEW.entity_type <> 'company' AND NEW.fund_pooling_mode = 'api_transfer' THEN
            RAISE EXCEPTION '个体工商户无支付宝转账 API 权限：请改用资金管家同营业执照归集 (fund_manager_pool)';
        END IF;
    ELSIF TG_TABLE_NAME = 'ledger_alipay_accounts' THEN
        IF NEW.pooling_mode = 'api_transfer' THEN
            SELECT entity_type INTO v_entity_type FROM ledger_business_entities WHERE id = NEW.business_entity_id;
            IF v_entity_type IS NOT NULL AND v_entity_type <> 'company' THEN
                RAISE EXCEPTION '个体工商户无支付宝转账 API 权限：请改用资金管家同营业执照归集 (fund_manager_pool)';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_block_individual_api_transfer_ent ON ledger_business_entities;
CREATE TRIGGER trg_block_individual_api_transfer_ent
    BEFORE INSERT OR UPDATE ON ledger_business_entities
    FOR EACH ROW EXECUTE FUNCTION fn_block_individual_api_transfer();

DROP TRIGGER IF EXISTS trg_block_individual_api_transfer_ali ON ledger_alipay_accounts;
CREATE TRIGGER trg_block_individual_api_transfer_ali
    BEFORE INSERT OR UPDATE ON ledger_alipay_accounts
    FOR EACH ROW EXECUTE FUNCTION fn_block_individual_api_transfer();

-- 个人采购支付宝年龄配额强约束（<60岁上限2个，>=60岁上限3个）
CREATE OR REPLACE FUNCTION fn_personal_alipay_age_quota()
RETURNS TRIGGER AS $$
DECLARE
    v_quota INTEGER;
    v_used INTEGER;
BEGIN
    IF NEW.account_ownership = 'personal_procurement' AND NEW.account_status <> 'retired' THEN
        IF NEW.trade_direction <> 'purchase_only' OR NEW.corporate_pay_enabled <> 1 OR NEW.master_alipay_id IS NULL THEN
            RAISE EXCEPTION '个人采购支付宝必须设为 purchase_only 并开启同执照主户因公支付';
        END IF;
        SELECT personal_alipay_quota INTO v_quota FROM ledger_legal_persons WHERE id = NEW.legal_person_id;
        v_quota := COALESCE(v_quota, 2);
        SELECT COUNT(*) INTO v_used
        FROM ledger_alipay_accounts
        WHERE legal_person_id = NEW.legal_person_id
          AND account_ownership = 'personal_procurement'
          AND account_status <> 'retired'
          AND id <> COALESCE(NEW.id, '');
        IF v_used >= v_quota THEN
            RAISE EXCEPTION '超出该委托客户个人采购支付宝配额上限 (%/% 个)', v_used, v_quota;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_personal_alipay_age_quota ON ledger_alipay_accounts;
CREATE TRIGGER trg_personal_alipay_age_quota
    BEFORE INSERT OR UPDATE ON ledger_alipay_accounts
    FOR EACH ROW EXECUTE FUNCTION fn_personal_alipay_age_quota();
