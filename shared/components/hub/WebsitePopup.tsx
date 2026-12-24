"use client";

import { ArrowRight, Ticket, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dateLabel, money, type PopupView } from "../../lib/cafe/model";
import { signInAddress } from "../../lib/services";
import { useHub } from "./client";

const key = "virtux-popup", day = 86400000;
/** Which popup this browser has already answered, and until when that counts. */
const answered = (id: string) => { try { const [seen, until] = (localStorage.getItem(key) ?? "").split("|"); return seen === id && Number(until) > Date.now(); } catch { return false; } };
const remember = (id: string, days: number) => { try { localStorage.setItem(key, `${id}|${Date.now() + days * day}`); } catch { /* It simply opens again at the next visit. */ } };

/** The words and buttons of the popup. The staff desk shows the same thing as a preview. */
export function PopupCard({ popup, href, onOpen, onSkip }: { popup: PopupView; href?: string; onOpen?: () => void; onSkip?: () => void }) {
  return <div className="popup-card">
    <button type="button" className="popup-close" aria-label="Close" onClick={onSkip}><X size={18} /></button>
    {popup.coupon && <div className="popup-coupon"><Ticket size={20} aria-hidden="true" /><b>{popup.coupon.worth}</b><small>{popup.coupon.minimum ? `On a bill of ${money(popup.coupon.minimum)} or more. ` : ""}Use it by {dateLabel(popup.coupon.end)}</small></div>}
    <h2 id="popup-title">{popup.title}</h2>{popup.text && <p>{popup.text}</p>}
    <div className="popup-buttons"><a className="button primary" href={href} onClick={onOpen}>{popup.button} <ArrowRight size={16} aria-hidden="true" /></a>
      <button type="button" className="button ghost" onClick={onSkip}>Skip</button></div>
  </div>;
}
/** Opens once over the public website while staff keep it on. Its button leads to the sign-in page, and from there the coupon is added by itself. */
export function WebsitePopup() {
  const { data } = useHub(), popup = data.popup;
  const box = useRef<HTMLDialogElement>(null);
  const [closed, setClosed] = useState("");
  const show = !!popup && popup.id !== closed;
  useEffect(() => {
    if (!show || !popup || answered(popup.id)) return;
    const dialog = box.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [show, popup]);
  if (!show || !popup) return null;
  const skip = () => { remember(popup.id, 1); box.current?.close(); setClosed(popup.id); };
  return <dialog ref={box} className="popup" aria-labelledby="popup-title" onCancel={event => { event.preventDefault(); skip(); }} onClick={event => { if (event.target === event.currentTarget) skip(); }}>
    <PopupCard popup={popup} href={signInAddress(`/dashboard${popup.coupon ? `?coupon=${popup.coupon.id}` : ""}`)} onOpen={() => remember(popup.id, 7)} onSkip={skip} /></dialog>;
}
