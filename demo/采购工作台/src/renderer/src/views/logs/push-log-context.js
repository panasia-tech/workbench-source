import { h, inject } from 'vue'
import { NAvatar, NButton, NTag } from 'naive-ui'
import { truncateText } from '@/utils/format.js'
import { collectItemImages } from '@/utils/keywords.js'

export const PUSH_LOG_CONTEXT = Symbol('pushLogExpandCtx')

export function usePushLogContext() {
  return inject(PUSH_LOG_CONTEXT)
}

export const YANHUOBAO_ICON = 'https://gw.alicdn.com/imgextra/i3/O1CN01gVzTNw1nMrFzcRUFt_!!6000000005076-2-tps-123-48.png'
export const FREE_SHIPPING_ICON = 'https://gw.alicdn.com/imgextra/i1/O1CN017BILHl1VNARooBnhe_!!6000000002640-2-tps-84-60.png'
export const STRICT_SELECTION_ICON = 'https://gw.alicdn.com/imgextra/i2/O1CN01V8UW8I29a4E9bdKba_!!6000000008083-2-tps-96-48.png'
export const RESALE_ICON = 'https://gw.alicdn.com/imgextra/i4/O1CN01XvCqH21nK6t1i8suh_!!6000000005070-2-tps-84-60.png'

export function itemPicUrls(item) {
  return collectItemImages(item)
}

export function listingPicUrlsForDisplay(item) {
  return collectItemImages(item)
}

export function createPushLogRenderers(ctx) {
  function resolveSellerAvatar(item) {
    const avatar = String(item?.sellerAvatar || '').trim()
    if (avatar) return avatar
    const userId = String(item?.sellerPlainUserId || item?.sellerUserId || '').trim()
    return userId
      ? `https://api.goofish.com/m/userAvatar.action?id=${encodeURIComponent(userId)}&needHttps=1&suffix=_120x120.jpg`
      : ''
  }

  function renderSellerCorner(item, compact = false) {
    const sellerKey = String(item.sellerUserId || item.sellerBlacklistId || '').trim()
    const plainUserId = ctx.resolveGoofishPersonalUserIdFromPushItem(item)
    const sellerName = String(item.seller || '').trim()
    if (!sellerKey && !sellerName) return null
    const title = sellerName || (sellerKey ? `卖家 ${sellerKey}` : '卖家')
    const clickable = !!plainUserId
    const avatar = resolveSellerAvatar(item)
    const credit = truncateText(item.sellerCredit, 36)
    const titleProps = clickable
      ? { title: `${title}\n点击展开菜单，选择账号后在本软件窗口打开卖家主页` }
      : { title }
    const textColumn = h(
      'div',
      { class: 'push-log-seller-textcol flex flex-1 min-w-0 max-w-full flex-col items-end gap-0.5 overflow-hidden' },
      [
        h(
          'span',
          {
            class: [
              'push-log-seller-name-line block w-full min-w-0 max-w-full font-medium truncate text-right',
              compact ? 'text-xs' : 'text-sm',
              clickable ? 'push-log-seller--click push-log-seller-name' : 'opacity-75'
            ].join(' '),
            ...titleProps
          },
          title
        ),
        credit
          ? h(
              'span',
              { class: 'text-xs opacity-70 truncate max-w-full text-right leading-tight', title: credit },
              credit
            )
          : null
      ].filter(Boolean)
    )
    const corner = h(
      'div',
      {
        class: compact
          ? 'push-log-seller-corner flex items-center gap-2 min-w-0 w-full max-w-full justify-end'
          : 'push-log-seller-corner flex items-center gap-2 min-w-0 max-w-[48%] justify-end ml-auto'
      },
      [
        textColumn,
        h(
          'div',
          {
            class: [
              'push-log-seller-corner__avatar leading-none flex-shrink-0',
              clickable ? 'push-log-seller--click' : ''
            ].filter(Boolean).join(' '),
            ...titleProps
          },
          [
            h(NAvatar, {
              round: true,
              size: compact ? 26 : 32,
              src: avatar || undefined,
              alt: title,
              objectFit: 'cover',
              imgProps: { decoding: 'async', referrerPolicy: 'no-referrer' }
            })
          ]
        )
      ]
    )
    let wrapped = corner
    if (clickable) {
      wrapped = h(
        ctx.PushLogGoofishMenuWrap,
        { url: ctx.goofishPersonalUrl(plainUserId), failKind: 'seller' },
        { default: () => h('div', { class: 'min-w-0 max-w-full cursor-pointer' }, [corner]) }
      )
    }
    return compact
      ? h('div', { class: 'push-log-seller-strip min-w-0 w-full max-w-full rounded-[4px] px-2 py-1.5 box-border' }, [wrapped])
      : wrapped
  }

  function serviceIcons(item) {
    const result = []
    const seen = new Set()
    const yanhuobaoLabel = truncateText(item?.yanhuobaoLabel, 48) || ''
    const yanhuobaoIcon =
      String(item?.yanhuobaoIconUrl || '').trim() ||
      (yanhuobaoLabel && /验货/.test(yanhuobaoLabel) ? YANHUOBAO_ICON : '')
    if (yanhuobaoIcon) {
      result.push({ url: yanhuobaoIcon, label: yanhuobaoLabel || '验货宝' })
      seen.add(yanhuobaoIcon)
    }
    const icons = Array.isArray(item?.serviceIcons) ? item.serviceIcons : []
    for (const icon of icons) {
      const url = String(icon?.url || '').trim()
      if (!url || seen.has(url)) continue
      seen.add(url)
      result.push({ url, label: String(icon?.label || '').trim() || '服务' })
    }
    const hasFreeShipping = result.some((icon) => {
      const url = String(icon?.url || '')
      const label = String(icon?.label || '')
      return url === FREE_SHIPPING_ICON || label === '包邮' || /包邮/.test(label)
    })
    const serviceLabels = Array.isArray(item?.serviceLabels) ? item.serviceLabels : []
    if (serviceLabels.some((label) => String(label || '').includes('包邮')) && !hasFreeShipping) {
      const url = FREE_SHIPPING_ICON
      if (!seen.has(url)) {
        seen.add(url)
        result.push({ url, label: '包邮' })
      }
    }
    const hasStrictSelection = result.some((icon) => {
      const url = String(icon?.url || '')
      const label = String(icon?.label || '')
      return url === STRICT_SELECTION_ICON || label === '严选' || /严选/.test(label)
    })
    if (serviceLabels.some((label) => String(label || '').includes('严选')) && !hasStrictSelection) {
      const url = STRICT_SELECTION_ICON
      if (!seen.has(url)) {
        seen.add(url)
        result.push({ url, label: '严选' })
      }
    }
    const hasResale = result.some((icon) => {
      const url = String(icon?.url || '')
      const label = String(icon?.label || '')
      return url === RESALE_ICON || label === '转卖' || /转卖/.test(label)
    })
    if (serviceLabels.some((label) => String(label || '').includes('转卖')) && !hasResale) {
      const url = RESALE_ICON
      if (!seen.has(url)) {
        seen.add(url)
        result.push({ url, label: '转卖' })
      }
    }
    return result
  }

  function serviceIconRow(item, icons = serviceIcons(item)) {
    if (!icons.length) return null
    return h(
      'div',
      { class: 'flex flex-wrap items-center gap-1.5 mb-1.5' },
      icons.map((icon, index) =>
        h('img', {
          key: `svc-icon-${item.itemId || index}-${index}`,
          src: icon.url,
          alt: icon.label,
          title: icon.label,
          class: 'push-log-service-icon object-contain flex-shrink-0 select-none',
          referrerPolicy: 'no-referrer',
          decoding: 'async',
          loading: 'lazy',
          style: { height: '15px', width: 'auto', maxWidth: '96px', verticalAlign: 'middle' }
        })
      )
    )
  }

  function renderItemMeta(item) {
    const icons = serviceIcons(item)
    const children = []
    const iconRow = serviceIconRow(item, icons)
    if (iconRow) children.push(iconRow)
    const price = String(item.price || '').trim()
    let priceText = ''
    if (price) priceText = price.includes('¥') || price.includes('待') ? price : `¥${price}`
    const metaParts = [item.city, item.timeDisplay]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
    const wantLabel = truncateText(item.wantLabel, 32)
    if (wantLabel) metaParts.push(wantLabel)
    const buyerCreditLabel = truncateText(item.buyerCreditLabel, 40)
    if (buyerCreditLabel) metaParts.push(`买家信用 ${buyerCreditLabel}`)
    const metaText = metaParts.join(' · ')
    const labelSet = new Set(icons.map((icon) => icon.label).filter(Boolean))
    const hasFreeShipping = icons.some(
      (icon) => String(icon?.url || '') === FREE_SHIPPING_ICON || String(icon?.label || '') === '包邮' || /包邮/.test(String(icon?.label || ''))
    )
    const hasStrictSelection = icons.some(
      (icon) => String(icon?.url || '') === STRICT_SELECTION_ICON || String(icon?.label || '') === '严选' || /严选/.test(String(icon?.label || ''))
    )
    const hasResale = icons.some(
      (icon) => String(icon?.url || '') === RESALE_ICON || String(icon?.label || '') === '转卖' || /转卖/.test(String(icon?.label || ''))
    )
    const tags = []
    const yanhuobaoLabel = truncateText(item.yanhuobaoLabel, 48)
    const hasYanhuobaoIcon = !!String(item.yanhuobaoIconUrl || '').trim() || !!(yanhuobaoLabel && /验货/.test(yanhuobaoLabel))
    if (yanhuobaoLabel && !hasYanhuobaoIcon) {
      tags.push(h(NTag, { size: 'tiny', type: 'info', bordered: true }, { default: () => yanhuobaoLabel }))
    }
    const serviceLabels = Array.isArray(item.serviceLabels) ? item.serviceLabels : []
    for (const label of serviceLabels) {
      const text = truncateText(label, 48)
      if (!text) continue
      if (labelSet.has(text)) continue
      if (text === '包邮' && hasFreeShipping) continue
      if (text === '严选' && hasStrictSelection) continue
      if (text === '转卖' && hasResale) continue
      tags.push(h(NTag, { size: 'tiny', bordered: true }, { default: () => text }))
    }
    if (priceText) {
      children.push(h('div', { class: 'push-log-expand-price', style: { color: ctx.themeVars.value.errorColor } }, priceText))
    }
    if (tags.length) children.push(h('div', { class: 'flex flex-wrap gap-1 mb-1' }, tags))
    if (metaText) children.push(h('div', { class: 'text-xs opacity-75 leading-relaxed' }, metaText))
    if (!priceText && !metaText && !tags.length && !iconRow) {
      children.push(h('div', { class: 'text-xs opacity-75' }, '—'))
    }
    return h('div', { class: 'min-w-0' }, children)
  }

  function splitSummary(value) {
    return String(value || '')
      .trim()
      .split('；')
      .map((part) => part.trim())
      .filter(Boolean)
  }

  function isEllipsis(value) {
    const text = String(value || '').trim()
    return (
      text === '…' ||
      text === '...' ||
      /^…另有\d+项$/.test(text) ||
      /^\.{3}另有\d+项$/.test(text)
    )
  }

  function collapseSummary(parts) {
    if (parts.length <= 3) return parts
    const rest = parts.length - 2
    return [parts[0], `…另有${rest}项`, parts[parts.length - 1]]
  }

  function summaryTagType(value) {
    const text = String(value || '').trim()
    if (!text || isEllipsis(text) || /^原始\d+条/.test(text)) return 'default'
    if (/^剩余\d+条/.test(text)) return 'info'
    if (/已推送去重/.test(text)) return 'warning'
    if (/钉钉通知/.test(text)) return /钉钉通知0条/.test(text) ? 'default' : 'success'
    if (/过滤\d+条/.test(text) && !/过滤0条/.test(text)) return 'warning'
    return 'default'
  }

  function renderSummaryTag(value, key) {
    if (isEllipsis(value)) {
      return h(
        'span',
        { key, class: 'push-log-filter-summary-ellipsis opacity-45 text-xs px-0.5' },
        String(value)
      )
    }
    return h(
      NTag,
      {
        key,
        size: 'small',
        bordered: false,
        type: summaryTagType(value),
        class: 'push-log-filter-summary-tag'
      },
      { default: () => value }
    )
  }

  function renderSummaryToggle(rowId, expanded, total) {
    return h(
      NButton,
      {
        class: 'push-log-filter-summary-toggle',
        size: 'tiny',
        type: 'primary',
        text: true,
        onClick: (event) => toggleSummary(rowId, event)
      },
      { default: () => (expanded ? '收起' : `展开（${total}项）`) }
    )
  }

  function toggleSummary(rowId, event) {
    event?.stopPropagation?.()
    event?.preventDefault?.()
    const key = String(rowId || '')
    if (!key) return
    ctx.summaryExpanded[key] = !ctx.summaryExpanded[key]
    ctx.summaryVersion.value += 1
  }

  function renderFilterSummaryCell(value, { sizeClass = 'text-xs', rowId = '', collapsible = false, variant = 'list' } = {}) {
    const text = String(value || '').trim()
    if (!text) return h('span', { class: `${sizeClass} opacity-50` }, '—')
    const parts = splitSummary(text)
    const className = `push-log-filter-summary ${sizeClass} leading-relaxed whitespace-normal break-words min-w-0 w-full`
    if (!parts.length) return h('div', { class: className }, text)
    if (variant === 'tags') {
      return h(
        'div',
        { class: `${className} push-log-filter-summary--tags` },
        parts.map((part, index) => renderSummaryTag(part, `${part}-${index}`))
      )
    }
    const shouldCollapse = collapsible && parts.length >= 4
    const expanded = shouldCollapse ? !!ctx.summaryExpanded[String(rowId || '')] : true
    const shown = shouldCollapse && !expanded ? collapseSummary(parts) : parts
    const lines = shown.map((part, index) =>
      h(
        'div',
        {
          key: `${part}-${index}`,
          class: [
            'push-log-filter-summary-line',
            isEllipsis(part) ? 'push-log-filter-summary-ellipsis opacity-45 text-[11px]' : ''
          ]
        },
        part
      )
    )
    if (shouldCollapse) {
      lines.push(
        h('div', { key: 'toggle', class: 'push-log-filter-summary-toggle-wrap mt-0.5' }, [
          renderSummaryToggle(rowId, expanded, parts.length)
        ])
      )
    }
    return h('div', { class: className }, lines)
  }

  return {
    renderSellerCorner,
    renderItemMeta,
    renderFilterSummaryCell,
    serviceIcons,
    serviceIconRow
  }
}
