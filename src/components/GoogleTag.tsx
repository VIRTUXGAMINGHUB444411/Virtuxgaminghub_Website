/** Google Tag Manager container of the public website. It is on this site only: the player app and the staff desk hold personal data. */
const container = "GTM-M4FQW43W";
export function GoogleTag() {
  // Visits to a copy on a developer's computer would only spoil the statistics.
  if (process.env.NODE_ENV !== "production") return null;
  return <>
    <script async src={`https://www.googletagmanager.com/gtm.js?id=${container}`} />
    <script dangerouslySetInnerHTML={{ __html: "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());" }} />
  </>;
}
