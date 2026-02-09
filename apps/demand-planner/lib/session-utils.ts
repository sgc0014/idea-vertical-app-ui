/**
 * Generates a unique session name by checking against existing sessions and incrementing a counter if needed
 */
export function generateUniqueSessionName(existingSessions: Array<{ session_name: string }>) {
  const baseSessionName = 'New Chat';
  let counter = 1;
  let newSessionName = baseSessionName;

  while (existingSessions.some(session => session.session_name === newSessionName)) {
    newSessionName = `${baseSessionName} ${counter}`;
    counter++;
  }

  return newSessionName;
}

/**
 * Generates a session name from a user message and/or files
 * @param message The user's message to base the session name on
 * @param files Array of file names to use if no message is provided
 * @param maxLength Maximum length of the session name before truncation
 */
export function generateSessionNameFromMessage(
  message?: string,
  files?: string[],
  maxLength: number = 50
) {
  let sessionName = '';

  if (message?.trim()) {
    sessionName = message.trim();
  } else if (files?.length) {
    // If no message but files exist, use the first file name
    sessionName = `File: ${files[0]}`;
  } else {
    sessionName = 'New Chat';
  }

  // If session name is longer than maxLength, truncate and add ellipsis
  if (sessionName.length > maxLength) {
    sessionName = sessionName.substring(0, maxLength - 3) + '...';
  }

  return sessionName;
}

