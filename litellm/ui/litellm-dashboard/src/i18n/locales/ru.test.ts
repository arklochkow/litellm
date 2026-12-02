import i18next from "i18next";
import { describe, expect, it } from "vitest";

import { registerFormats } from "../formats";
import { LOCALES, resolveLanguage, supportedLanguages, type Messages } from "../languages";
import en from "./en.json";
import ru from "./ru.json";

function entries(messages: Messages, prefix = ""): readonly (readonly [string, string])[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [[fullKey, value] as const] : entries(value, fullKey);
  });
}

const markers = (value: string) => ({
  placeholders: [...value.matchAll(/\{\{([^}]+)\}\}/g)].map((match) => match[1]).sort(),
  tags: [...value.matchAll(/<\/?[\w-]+[^>]*>/g)].map((match) => match[0]).sort(),
  references: [...value.matchAll(/\$t\(([^)]+)\)/g)].map((match) => match[1]).sort(),
  urls: (value.match(/https?:\/\/[\w][^\s<>"\]}()「」＂，。；、“”（）]+/g) ?? []).sort(),
});

// Russian needs `_few` and `_many` where English only has `_one` and `_other`.
const canonical = (key: string): string => key.replace(/_(?:few|many)$/, "_other");

const russianOptions = {
  lng: "ru",
  fallbackLng: "en",
  resources: { en: { translation: en }, ru: { translation: ru } },
  interpolation: { escapeValue: false },
};

const instance = async () => {
  const created = i18next.createInstance();
  await created.init(russianOptions);
  const formatter = created.services.formatter;
  if (!formatter) throw new Error("i18next formatter is not initialized");
  registerFormats(formatter);
  return created;
};

describe("ru locale", () => {
  it("translates every English key and keeps its placeholders, rich-text tags, references, and URLs", () => {
    const english = new Map(entries(en));
    const russian = entries(ru);
    const translated = new Set(russian.map(([key]) => key));
    const missing = [...english.keys()].filter((key) => !translated.has(key));
    expect(missing).toEqual([]);

    const incompatible = russian.filter(([key, value]) => {
      const source = english.get(canonical(key));
      return (
        source === undefined ||
        value.trim() === "" ||
        JSON.stringify(markers(value)) !== JSON.stringify(markers(source))
      );
    });
    expect(russian.length).toBeGreaterThan(0);
    expect(incompatible).toEqual([]);
  });

  it("writes all four Russian plural forms for every counted string", () => {
    const keys = new Set(entries(ru).map(([key]) => key));
    const counted = [...keys].filter((key) => key.endsWith("_one"));
    const incomplete = counted.flatMap((key) => {
      const stem = key.slice(0, -"_one".length);
      return ["_one", "_few", "_many", "_other"]
        .filter((suffix) => !keys.has(stem + suffix))
        .map((suffix) => stem + suffix);
    });
    expect(counted.length).toBeGreaterThan(0);
    expect(incomplete).toEqual([]);
  });

  it("loads through the language registry, picks the right plural form, and falls back to English", async () => {
    expect(supportedLanguages(LOCALES)).toContain("ru");
    expect(resolveLanguage("ru", LOCALES)).toBe("ru");
    const load = LOCALES.get("ru");
    if (!load) throw new Error("ru is not registered in LOCALES");
    const messages = await load();
    const i18n = await instance();
    expect(i18n.t("shell.sidebarAccountMenu.language.label")).toBe("Язык");
    expect(i18n.t("shell.sidebarAccountMenu.logout")).toBe("Выйти");

    const files = ru.vectorStores.table.files;
    expect(i18n.t("vectorStores.table.files.count", { count: 1 })).toBe(files.count_one.replace("{{count}}", "1"));
    expect(i18n.t("vectorStores.table.files.count", { count: 2 })).toBe(files.count_few.replace("{{count}}", "2"));
    expect(i18n.t("vectorStores.table.files.count", { count: 5 })).toBe(files.count_many.replace("{{count}}", "5"));
    expect(i18n.t("vectorStores.table.files.count", { count: 1.5 })).toBe(
      files.count_other.replace("{{count}}", "1.5"),
    );

    const date = new Date("2026-11-11T04:03:02Z");
    const dateOptions: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    };
    expect(i18n.t("format.date", { val: date, timeZone: "UTC" })).toBe(
      new Intl.DateTimeFormat("ru", dateOptions).format(date),
    );

    expect(messages).toBe(ru);
    i18n.removeResourceBundle("ru", "translation");
    expect(i18n.t("shell.sidebarAccountMenu.logout")).toBe(en.shell.sidebarAccountMenu.logout);
  });
});
