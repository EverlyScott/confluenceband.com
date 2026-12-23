export function kebabCase(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function idSlug(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required to generate a record ID.`);
  }

  const slug = kebabCase(value);
  if (!slug) {
    throw new Error(`${label} must contain letters or numbers.`);
  }

  return slug;
}

export function idDate(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(
      "A valid performance date is required to generate a record ID.",
    );
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(
      "A valid performance date is required to generate a record ID.",
    );
  }

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function performanceRecordId(values: Record<string, unknown>): string {
  return `${idDate(values.date)}-${idSlug(values.name, "Performance name")}`;
}

export function memberRecordId(values: Record<string, unknown>): string {
  if (typeof values.name !== "string" || !values.name.trim()) {
    throw new Error("Member name is required to generate a record ID.");
  }

  const id = values.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  if (!id) {
    throw new Error("Member name must contain letters or numbers.");
  }

  return id;
}
