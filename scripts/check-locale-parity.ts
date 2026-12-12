import en from "../src/locales/en.json";
import te from "../src/locales/te.json";

function collectShape(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) {
    const keys: string[] = [`${prefix}[]::length=${obj.length}`];
    obj.forEach((item, idx) => {
      keys.push(...collectShape(item, `${prefix}[${idx}]`));
    });
    return keys;
  }
  if (obj && typeof obj === "object") {
    const keys: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      keys.push(next);
      keys.push(...collectShape(v, next));
    }
    return keys;
  }
  return [];
}

const enShape = collectShape(en).sort();
const teShape = collectShape(te).sort();

const missingInTe = enShape.filter((k) => !teShape.includes(k));
const extraInTe = teShape.filter((k) => !enShape.includes(k));

if (missingInTe.length > 0 || extraInTe.length > 0) {
  console.error("Locale parity check failed!");
  if (missingInTe.length > 0) {
    console.error("Missing in te.json:", missingInTe);
  }
  if (extraInTe.length > 0) {
    console.error("Extra in te.json:", extraInTe);
  }
  process.exit(1);
}

console.log(`Locale parity check passed (${enShape.length} structural keys match).`);
