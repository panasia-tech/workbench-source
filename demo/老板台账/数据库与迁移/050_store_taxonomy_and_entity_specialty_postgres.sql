-- 050: 店铺三大类目（虚拟 / 实物 / 服务）与「一本执照专营一类店」铺货谱系迁移
-- 对齐老板全量台账 V3.3+ 业务逻辑：三大类 -> 子品类 -> 具体商品 <-> 店铺 <-> 营业执照 <-> 委托客户

ALTER TABLE business_entities
    ADD COLUMN IF NOT EXISTS biz_major_type TEXT NOT NULL DEFAULT '';

ALTER TABLE business_entities
    ADD COLUMN IF NOT EXISTS biz_sub_category TEXT NOT NULL DEFAULT '';

ALTER TABLE platform_accounts
    ADD COLUMN IF NOT EXISTS biz_major_type TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_pa_taxonomy
    ON platform_accounts (biz_major_type, selling_category, business_entity_id);

-- 回填基准受托营业执照主营赛道（同主体下所有在售店铺默认继承同一主营赛道）
UPDATE business_entities SET biz_major_type = 'virtual',  biz_sub_category = '餐饮茶饮券'       WHERE id = 'ent-ljg-01' AND biz_major_type = '';
UPDATE business_entities SET biz_major_type = 'physical', biz_sub_category = '3C数码与配件'     WHERE id = 'ent-ljg-02' AND biz_major_type = '';
UPDATE business_entities SET biz_major_type = 'service',  biz_sub_category = 'CAD描图与AI设计'  WHERE id = 'ent-ljg-03' AND biz_major_type = '';
UPDATE business_entities SET biz_major_type = 'virtual',  biz_sub_category = '影音会员与生活票券' WHERE id = 'ent-ljg-04' AND biz_major_type = '';
UPDATE business_entities SET biz_major_type = 'service',  biz_sub_category = '远程刷机与游戏排障' WHERE id = 'ent-wyq-01' AND biz_major_type = '';

UPDATE platform_accounts AS pa
SET biz_major_type = COALESCE(
    NULLIF((SELECT be.biz_major_type FROM business_entities AS be WHERE be.id = pa.business_entity_id), ''),
    'virtual'
)
WHERE pa.account_role = 'sales_only' AND pa.biz_major_type = '';

UPDATE platform_accounts SET biz_major_type = 'procurement' WHERE account_role = 'purchase_only' AND biz_major_type = '';
UPDATE platform_accounts SET biz_major_type = 'marketing'   WHERE account_role = 'marketing_only' AND biz_major_type = '';
