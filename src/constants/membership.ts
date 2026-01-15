import type { PackageItemDTO, PackagesResponse } from '@/api/globals'

export const Membership = {
  VIP_FREE: {
    code: 'vip_free',
    name: '基础会员',
    description: '基础会员',
  },

  VIP_MONTHLY: {
    code: 'vip_monthly',
    name: 'VIP月付会员',
    description: 'VIP会员月度订阅',
  },
  VIP_QUARTERLY: {
    code: 'vip_quarterly',
    name: 'VIP季付会员',
    description: 'VIP会员季度订阅',
  },
  VIP_YEARLY: {
    code: 'vip_yearly',
    name: 'VIP年付会员',
    description: 'VIP会员年度订阅',
  },

  SVIP_MONTHLY: {
    code: 'svip_monthly',
    name: 'SVIP月付会员',
    description: 'SVIP会员月度订阅',
  },
  SVIP_QUARTERLY: {
    code: 'svip_quarterly',
    name: 'SVIP季付会员',
    description: 'SVIP会员季度订阅',
  },
  SVIP_YEARLY: {
    code: 'svip_yearly',
    name: 'SVIP年付会员',
    description: 'SVIP会员年度订阅',
  },
} as const

export type MembershipCode
  = typeof Membership[keyof typeof Membership]['code']

export type MembershipItem
  = typeof Membership[keyof typeof Membership]

export const MembershipByCode = Object.fromEntries(
  Object.values(Membership).map(item => [item.code, item]),
) as Record<MembershipCode, MembershipItem>

export type MembershipLevel = 'FREE' | 'VIP' | 'SVIP'

export function getMembershipLevel(code: MembershipCode): MembershipLevel {
  if (code.startsWith('svip_'))
    return 'SVIP'

  if (code.startsWith('vip_') && code !== Membership.VIP_FREE.code)
    return 'VIP'

  return 'FREE'
}

export function isVip(code: MembershipCode): boolean {
  return getMembershipLevel(code) !== 'FREE'
}

export function isSvip(code: MembershipCode): boolean {
  return getMembershipLevel(code) === 'SVIP'
}

export function isFree(code: MembershipCode): boolean {
  return code === Membership.VIP_FREE.code
}

export function getMembershipMeta(code: MembershipCode): MembershipItem {
  return MembershipByCode[code]
}

export type LevelEntitlements = Record<
  MembershipLevel,
  Record<string, number | string>
>

export function extractLevelEntitlements(
  response?: PackagesResponse,
): LevelEntitlements {
  const empty: LevelEntitlements = {
    FREE: {},
    VIP: {},
    SVIP: {},
  }

  if (!response)
    return empty

  for (const pkg of response.packages) {
    const level = getMembershipLevel(pkg.code as MembershipCode)

    // 同等级只取一份
    if (Object.keys(empty[level]).length === 0) {
      empty[level] = pkg.entitlements
    }
  }

  return empty
}
