/**
 * Shared helpers for gallery-style workbench views (thumbnail resolution, quiet normal queue behavior).
 */

/**
 * Resolve a physical SKU thumbnail from `storeData` by exact skuCode, spuCode, or model keyword.
 * @param {object} storeData
 * @param {{ skuCode?: string, spuCode?: string, model?: string }} criteria
 * @returns {string}
 */
export function resolveProductThumb(storeData, { skuCode = '', spuCode = '', model = '' } = {}) {
  const skus = storeData?.skus || []
  if (skuCode) {
    const bySku = skus.find(s => s.code === skuCode && s.realThumb)
    if (bySku) return bySku.realThumb
    const byInsp = (storeData?.inspections || []).find(i => i.skuCode === skuCode && i.realPhotos?.[0])
    if (byInsp) return byInsp.realPhotos[0]
  }
  if (spuCode) {
    const bySpu = skus.find(s => s.spuCode === spuCode && s.realThumb)
    if (bySpu) return bySpu.realThumb
  }
  if (model) {
    const tokens = model.toLowerCase().split(/[\s/()（）+]+/).filter(t => t.length >= 3)
    const hit = skus.find(s => {
      if (!s.realThumb) return false
      const hay = `${s.brand} ${s.model}`.toLowerCase()
      return tokens.some(tok => hay.includes(tok))
    })
    if (hit) return hit.realThumb
  }
  return ''
}
