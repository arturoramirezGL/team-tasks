"use client"

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import {
  ASSIGNEE_IDS,
  TEAM_MEMBER_SLOT_IDS,
  UNASSIGNED_ID,
  type AssigneeId,
  type TeamMemberSlotId,
} from "@/lib/assignee-ids"
import {
  fetchTeamMemberSlotsFromRandomUser,
  type TeamMemberSlotProfile,
} from "@/lib/random-user-assignees"

type TeamMemberDisplay = {
  name: string
  thumbnailUrl: string | null
}

type TeamAssigneesContextValue = {
  loading: boolean
  error: string | null
  assigneeSelectOrder: readonly AssigneeId[]
  getMember: (id: AssigneeId) => TeamMemberDisplay
}

const TeamAssigneesContext = createContext<TeamAssigneesContextValue | null>(
  null
)

function slotFallbackLabel(slotId: TeamMemberSlotId): string {
  const index = TEAM_MEMBER_SLOT_IDS.indexOf(slotId)
  return `Team member ${index >= 0 ? index + 1 : 1}`
}

export function TeamAssigneesProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [slots, setSlots] = useState<
    Record<TeamMemberSlotId, TeamMemberSlotProfile | null>
  >({
    "rm-0": null,
    "rm-1": null,
    "rm-2": null,
    "rm-3": null,
  })

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const next = await fetchTeamMemberSlotsFromRandomUser()
        if (cancelled) {
          return
        }
        setSlots({
          "rm-0": next["rm-0"] ?? null,
          "rm-1": next["rm-1"] ?? null,
          "rm-2": next["rm-2"] ?? null,
          "rm-3": next["rm-3"] ?? null,
        })
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Failed to load assignees"
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo<TeamAssigneesContextValue>(() => {
    function getMember(id: AssigneeId): TeamMemberDisplay {
      if (id === UNASSIGNED_ID) {
        return { name: "Unassigned", thumbnailUrl: null }
      }
      const profile = slots[id]
      if (profile?.thumbnailUrl) {
        return {
          name: profile.name,
          thumbnailUrl: profile.thumbnailUrl,
        }
      }
      if (profile?.name) {
        return { name: profile.name, thumbnailUrl: null }
      }
      return {
        name: slotFallbackLabel(id),
        thumbnailUrl: null,
      }
    }
    return {
      loading,
      error,
      assigneeSelectOrder: ASSIGNEE_IDS,
      getMember,
    }
  }, [loading, error, slots])

  return (
    <TeamAssigneesContext.Provider value={value}>
      {children}
    </TeamAssigneesContext.Provider>
  )
}

export function useTeamAssignees() {
  const context = useContext(TeamAssigneesContext)
  if (!context) {
    throw new Error("useTeamAssignees must be used within TeamAssigneesProvider")
  }
  return context
}
