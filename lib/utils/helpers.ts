export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusColor(status: string): string {
  const colors = {
    OPEN: 'bg-yellow-100 text-yellow-800',
    ASSIGNED: 'bg-blue-100 text-blue-800',
    IN_PROGRESS: 'bg-purple-100 text-purple-800',
    RESOLVED: 'bg-green-100 text-green-800',
    CLOSED: 'bg-gray-100 text-gray-800',
  };
  return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
}

export function getPriorityColor(priority: string): string {
  const colors = {
    LOW: 'text-gray-500',
    MEDIUM: 'text-yellow-500',
    HIGH: 'text-orange-500',
    CRITICAL: 'text-red-500',
  };
  return colors[priority as keyof typeof colors] || 'text-gray-500';
}

export function getPriorityBadge(priority: string): string {
  const badges = {
    LOW: 'bg-gray-100 text-gray-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    HIGH: 'bg-orange-100 text-orange-800',
    CRITICAL: 'bg-red-100 text-red-800',
  };
  return badges[priority as keyof typeof badges] || 'bg-gray-100 text-gray-800';
}

export function getCategoryLabel(category: string): string {
  return category.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

export function getStatusLabel(status: string): string {
  return status.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
}

export function truncateText(text: string, maxLength: number = 100): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function isValidStatusTransition(from: string, to: string): boolean {
  const transitions: Record<string, string[]> = {
    'OPEN': ['ASSIGNED'],
    'ASSIGNED': ['IN_PROGRESS', 'OPEN'],
    'IN_PROGRESS': ['RESOLVED', 'ASSIGNED'],
    'RESOLVED': ['CLOSED', 'OPEN'],
    'CLOSED': ['OPEN'],
  };
  return transitions[from]?.includes(to) || false;
}