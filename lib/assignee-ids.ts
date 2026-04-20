export const UNASSIGNED_ID = "unassigned" as const

export const TEAM_MEMBER_SLOT_IDS = ["rm-0", "rm-1", "rm-2", "rm-3"] as const

export const ASSIGNEE_IDS = [
  UNASSIGNED_ID,
  ...TEAM_MEMBER_SLOT_IDS,
] as const

export type TeamMemberSlotId = (typeof TEAM_MEMBER_SLOT_IDS)[number]

export type AssigneeId = (typeof ASSIGNEE_IDS)[number]
