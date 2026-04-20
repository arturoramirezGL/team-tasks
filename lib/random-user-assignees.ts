import { TEAM_MEMBER_SLOT_IDS, type TeamMemberSlotId } from "@/lib/assignee-ids"

export const RANDOM_USER_TEAM_URL =
  "https://randomuser.me/api/?seed=teamtasks-board&results=4&noinfo" as const

type RandomUserApiRow = {
  name: { title: string; first: string; last: string }
  picture: { thumbnail: string }
  login: { username: string }
}

type RandomUserApiResponse = {
  results: RandomUserApiRow[]
}

export type TeamMemberSlotProfile = {
  name: string
  thumbnailUrl: string
}

function displayNameFromRow(row: RandomUserApiRow): string {
  const parts = [row.name.first, row.name.last].filter(
    (part) => typeof part === "string" && part.trim().length > 0
  )
  if (parts.length > 0) {
    return parts.join(" ")
  }
  return row.login.username
}

export async function fetchTeamMemberSlotsFromRandomUser(): Promise<
  Record<TeamMemberSlotId, TeamMemberSlotProfile>
> {
  const response = await fetch(RANDOM_USER_TEAM_URL)
  if (!response.ok) {
    throw new Error(`Random User API returned ${response.status}`)
  }
  const data = (await response.json()) as RandomUserApiResponse
  const rows = Array.isArray(data.results) ? data.results : []
  const out = {} as Record<TeamMemberSlotId, TeamMemberSlotProfile>
  for (let i = 0; i < TEAM_MEMBER_SLOT_IDS.length; i++) {
    const slotId = TEAM_MEMBER_SLOT_IDS[i]
    const row = rows[i]
    if (row) {
      out[slotId] = {
        name: displayNameFromRow(row),
        thumbnailUrl: row.picture.thumbnail,
      }
    } else {
      out[slotId] = {
        name: `Team member ${i + 1}`,
        thumbnailUrl: "",
      }
    }
  }
  return out
}
