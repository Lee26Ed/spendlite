import { fromISODate, toISODate } from "./format"
import type {
    AppData,
    RecurringTransaction,
    RepeatFrequency,
    TransactionValues,
} from "./types"

export const repeatLabels: Record<RepeatFrequency, string> = {
    weekly: "Weekly",
    biweekly: "2 weeks",
    monthly: "Monthly",
}

export function nextOccurrence(schedule: RecurringTransaction) {
    const date = fromISODate(schedule.nextDate)
    if (schedule.frequency === "monthly") {
        const anchorDay = fromISODate(schedule.date).getDate()
        date.setMonth(date.getMonth() + 2, 0)
        date.setDate(Math.min(anchorDay, date.getDate()))
    } else {
        date.setDate(
            date.getDate() + (schedule.frequency === "weekly" ? 7 : 14),
        )
    }
    return toISODate(date)
}

export function reviewOccurrence(
    data: AppData,
    id: string,
    due: string,
    today: string,
    createdAt: string,
    values: TransactionValues | null,
): AppData {
    const schedule = data.recurring.find((item) => item.id === id)
    if (!schedule || schedule.nextDate !== due || due > today) return data
    if (
        values &&
        !data.accounts.some(
            (account) => account.id === values.accountId && !account.archived,
        )
    )
        return data
    const occurrenceId = `repeat:${id}:${due}`
    return {
        ...data,
        recurring: data.recurring.map((item) =>
            item.id === id ? { ...item, nextDate: nextOccurrence(item) } : item,
        ),
        transactions:
            values && !data.transactions.some((tx) => tx.id === occurrenceId)
                ? [
                      ...data.transactions,
                      { ...values, id: occurrenceId, createdAt },
                  ]
                : data.transactions,
    }
}

export function occurrenceValues(
    schedule: RecurringTransaction,
): TransactionValues {
    const { accountId, type, amount, category, note, nextDate } = schedule
    return { accountId, type, amount, category, note, date: nextDate }
}
