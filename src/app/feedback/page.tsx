"use client";

import { ComingSoon } from "@/components/ComingSoon";
import { comingSoon } from "@virtux/shared/lib/services";
import { formValues, useHub, useSubmit } from "@virtux/shared/components/hub/client";
import { Empty, Field, Note, PageHeading, Select, TextArea, Toggle } from "@virtux/shared/components/hub/ui";
import { dateLabel } from "@virtux/shared/lib/cafe/model";

export default function FeedbackPage() {
  const { data, run } = useHub();
  const form = useSubmit();
  const publicReviews = data.reviews.filter(review => review.public);
  const average = publicReviews.reduce((sum, review) => sum + review.rating, 0) / publicReviews.length;
  // The website is static files with no café service behind it, so reviews wait for the player app.
  if (comingSoon || !data.settings.launched) return <ComingSoon image="/arena/red-hero.webp" title={<>Your <i>R</i>eviews.</>} detail="Played or ate with us? Tell us how it went on WhatsApp."
    message="Hi VIRTUX Gaming, I have an idea for you: " />;
  return <div className="site-width page"><PageHeading title={<>How was the <i>G</i>ame?</>} detail="Tell us about the games, equipment, food or service. You can leave your name off the review." />
    <div className="split even">
      <section className="panel stack"><h2>Write a review</h2><form className="form" onSubmit={async event => {
        const values = formValues(event), element = event.currentTarget;
        if (await form.submit(() => run("feedback.create", values), "Feedback sent to the café team.")) element.reset();
      }}>
        <Field label="Name (optional)" name="name" />
        <div className="form-grid"><Select name="rating" label="Overall rating" defaultValue="5">{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</Select>
          <Select name="category" label="Topic"><option>Overall</option><option>Gaming</option><option>Equipment</option><option>Food</option><option>Staff</option><option>Suggestion</option><option>Problem</option></Select></div>
        <div className="form-grid">{["Gaming", "Equipment", "Food", "Staff"].map(topic => <Select label={`${topic} score (optional)`} name={topic} key={topic}><option value="">Skip</option>{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</Select>)}</div>
        <TextArea name="comment" label="What would you like us to know?" required /><Toggle name="anonymous" label="Keep my name off the review" /><Note message={form.message} error={form.error} />
        <button className="button primary" disabled={form.busy}>Send feedback</button>
      </form></section>
      <section className="panel stack"><h2>Community reviews</h2>{publicReviews.length > 0 && <p>{average.toFixed(1)} / 5 from {publicReviews.length} published reviews.</p>}
        {publicReviews.length ? publicReviews.map(review => <article key={review.id} className="panel stack">
          <div className="row-between row-wrap"><strong>{review.name}</strong><span className="review-stars" aria-label={`${review.rating} out of five stars`}>{"★".repeat(review.rating)}</span></div>
          <p>{review.comment}</p><small className="muted">{review.category} · {dateLabel(review.created)}</small>
          {review.reply && <p><strong className="accent">VIRTUX</strong> {review.reply}</p>}
        </article>) : <Empty>Published reviews will appear here.</Empty>}
      </section>
    </div>
  </div>;
}
