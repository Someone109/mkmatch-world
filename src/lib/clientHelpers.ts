export function getRankString(rank: number): string {
  const rankTiers = [
    { threshold: 2000, label: 'Copper' },
    { threshold: 3000, label: 'Iron' },
    { threshold: 5000, label: 'Bronze' },
    { threshold: 7000, label: 'Silver' },
    { threshold: 9000, label: 'Gold' },
  ];

  for (const tier of rankTiers) {
    if (rank < tier.threshold) {
      return tier.label;
    }
  }

  return 'Champion';
}

export function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${
    mins !== 0 ? `${mins} minute${mins !== 1 ? 's' : ''}` : ''
  } ${secs} second${secs !== 1 ? 's' : ''}`;
}

export function insertDashInMiddle(str: string) {
  //cancel if string length is l
  if (str.length <= 1) return str;

  const middle = Math.floor(str.length / 2);
  return str.slice(0, middle) + '-' + str.slice(middle);
}

