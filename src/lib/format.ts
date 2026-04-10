const compactCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const integerFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const dateLabelFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timestampFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export function formatCurrencyCompact(value: number) {
  return compactCurrencyFormatter.format(value);
}

export function formatCurrency(value: number, maximumFractionDigits = 2) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits,
  }).format(value);
}

export function formatNumberCompact(value: number) {
  return compactNumberFormatter.format(value);
}

export function formatInteger(value: number) {
  return integerFormatter.format(value);
}

export function formatPercent(value: number, fractionDigits = 2) {
  return `${value >= 0 ? "+" : ""}${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(value)}%`;
}

export function formatPercentPlain(value: number, fractionDigits = 2) {
  return `${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(value)}%`;
}

export function formatBasisPoints(value: number) {
  return `${Math.round(value)} bps`;
}

export function formatDateLabel(date: string) {
  return dateLabelFormatter.format(new Date(date));
}

export function formatLongDate(date: string) {
  return longDateFormatter.format(new Date(date));
}

export function formatTimestamp(date: string) {
  return timestampFormatter.format(new Date(date));
}

export function formatAgoHours(date: string) {
  const deltaHours = Math.floor(
    (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60)
  );

  if (deltaHours < 1) {
    return "Updated just now";
  }

  if (deltaHours < 24) {
    return `Updated ${deltaHours}h ago`;
  }

  const deltaDays = Math.floor(deltaHours / 24);
  return `Updated ${deltaDays}d ago`;
}
