"use client";

import { formValues, useHub, useSubmit } from "@/components/hub/client";
import { Empty, Field, Note, PageHeading, Select, TextArea, Toggle } from "@/components/hub/ui";
import { dateLabel } from "@/lib/cafe/model";

export default function FeedbackPage() {
  const { data, run } = useHub();
  const form = useSubmit();
  const publicReviews = data.reviews.filter(review => review.public);
  const visible = data.reviews.filter(review => review.public || (data.user && review.person === data.user.id));
  const average = publicReviews.reduce((sum, review) => sum + review.rating, 0) / publicReviews.length;
  return <div className="site-width page"><PageHeading eyebrow="Player feedback" title={<>HOW WAS <em>YOUR VISIT?</em></>} detail="Tell us about the games, equipment, food or service. You can leave your name off the review." />
    <div className="split even">
      <section className="panel stack"><h2>Write a review</h2><form className="form" onSubmit={async event => {
        const values = formValues(event), element = event.currentTarget;
        if (await form.submit(() => run("feedback.create", values), "Feedback sent to the café team.")) element.reset();
      }}>
        {!data.user && <Field label="Name (optional)" name="name" />}
        <div className="form-grid"><Select name="rating" label="Overall rating" defaultValue="5">{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</Select>
          <Select name="category" label="Topic"><option>Overall</option><option>Gaming</option><option>Equipment</option><option>Food</option><option>Staff</option><option>Suggestion</option><option>Problem</option></Select></div>
        <div className="form-grid">{["Gaming", "Equipment", "Food", "Staff"].map(topic => <Select label={`${topic} score (optional)`} name={topic} key={topic}><option value="">Skip</option>{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</Select>)}</div>
        <TextArea name="comment" label="What would you like us to know?" required /><Toggle name="anonymous" label="Keep my name off the review" /><Note message={form.message} error={form.error} />
        <button className="button primary" disabled={form.busy}>Send feedback</button>
      </form></section>
      <section className="panel stack"><h2>Community reviews</h2>{publicReviews.length > 0 && <p>{average.toFixed(1)} / 5 from {publicReviews.length} published reviews.</p>}
        {visible.length ? visible.map(review => <article key={review.id} className="panel stack">
          <div className="row-between row-wrap"><strong>{review.name}</strong><span className="review-stars" aria-label={`${review.rating} out of five stars`}>{"★".repeat(review.rating)}</span></div>
          <p>{review.comment}</p><small className="muted">{review.category} · {dateLabel(review.created)}{!review.public ? " · Awaiting moderation" : ""}</small>
          {review.reply && <p><strong className="accent">Vertex</strong> {review.reply}</p>}
        </article>) : <Empty>Published reviews will appear here.</Empty>}
      </section>
    </div>
  </div>;
}
