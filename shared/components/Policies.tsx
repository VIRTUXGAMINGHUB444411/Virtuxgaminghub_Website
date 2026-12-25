"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { policies, policyVersion, type Language } from "../lib/legal";
import { useHub } from "./hub/client";

const languages: [Language, string][] = [["en", "English"], ["bn", "বাংলা"]];
/** The full policies, on the sign-in service and on the public website. */
export function Policies() {
  const asked = useSearchParams().get("lang");
  const [language, setLanguage] = useState<Language>(asked === "bn" ? "bn" : "en");
  return <div className="policies" lang={language}>
    <div className="filter-row" role="group" aria-label="Language">{languages.map(([key, name]) => <button type="button" key={key} lang={key} aria-pressed={language === key} onClick={() => setLanguage(key)}>{name}</button>)}</div>
    <PolicySections language={language} />
  </div>;
}

export function PolicySections({ language }: { language: Language }) {
  const { data: { settings } } = useHub();
  const sections = policies(language, settings);
  return <>
    <nav aria-label={language === "bn" ? "সূচি" : "Contents"}>{sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}</nav>
    {sections.map(section => <section className="panel" id={section.id} key={section.id}><h2>{section.title}</h2><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></section>)}
    <p className="inline-small">{language === "bn" ? "সংস্করণ" : "Version"} {policyVersion}</p>
  </>;
}
