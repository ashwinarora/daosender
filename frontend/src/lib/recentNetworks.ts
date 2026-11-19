const KEY = 'daosender.recent-networks';

/// Networks used most recently, newest first: picked in the picker or sent on
export const loadRecentNetworks = (): number[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'number') : [];
  } catch {
    return [];
  }
};

export const rememberNetwork = (id: number) => {
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...loadRecentNetworks().filter((r) => r !== id)].slice(0, 4)));
  } catch {
    // Recents are a convenience; nothing depends on them being saved
  }
};
