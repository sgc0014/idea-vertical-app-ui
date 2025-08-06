export interface Chat {
  id: string;
  title: string;
  group: string;
}

export interface SessionWithDate {
  value: string;
  label: string;
  updated_on: string;
}

export function groupSessionsByDate(
  sessions: SessionWithDate[],
  tempChat?: Chat | null
): Record<string, Array<Chat>> {
  if (!sessions.length) return {};

  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(b.updated_on).getTime() - new Date(a.updated_on).getTime()
  );

  // Get current date in local time
  const now = new Date();

  // Create reference dates at midnight local time
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  // Calculate start of this week (Monday)
  const startOfThisWeek = new Date(today);
  const dayOfWeek = today.getDay(); // 0 (Sunday) to 6 (Saturday)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  startOfThisWeek.setDate(today.getDate() + diffToMonday);
  startOfThisWeek.setHours(0, 0, 0, 0);

  // Calculate start of last week
  const startOfLastWeek = new Date(startOfThisWeek);
  startOfLastWeek.setDate(startOfThisWeek.getDate() - 7);

  // Initialize result with predefined group order
  const result: Record<string, Array<Chat>> = {
    Today: [],
    Yesterday: [],
    'This week': [],
    'Last week': [],
    Older: [],
  };

  sortedSessions.forEach(session => {
    // Convert UTC time to local browser time
    const date = new Date(session.updated_on);

    let group = 'Older';

    if (date >= today) {
      group = 'Today';
    } else if (date >= yesterday) {
      group = 'Yesterday';
    } else if (date >= startOfThisWeek) {
      group = 'This week';
    } else if (date >= startOfLastWeek) {
      group = 'Last week';
    }

    result[group].push({
      id: session.value,
      title: session.label,
      group,
    });
  });

  // Add temporary chat if it exists
  if (tempChat) {
    result[tempChat.group] = [tempChat, ...result[tempChat.group]];
  }

  // Remove empty groups
  Object.keys(result).forEach(key => {
    if (result[key].length === 0) {
      delete result[key];
    }
  });

  return result;
}
